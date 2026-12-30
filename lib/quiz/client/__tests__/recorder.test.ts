import { runMic } from "../micRunner";
import { MicError, createRecorder, type Recorder } from "../recorder";
import { sessionNow } from "../session";
import { toWav } from "../wav";

jest.mock("../wav", () => ({ toWav: jest.fn() }));
const converted = toWav as jest.MockedFunction<typeof toWav>;

interface FakeTrack {
  label: string;
  muted: boolean;
  stop: jest.Mock;
  onended: (() => void) | null;
  onmute: (() => void) | null;
}

function fakeStream(label = "iPad Microphone") {
  const track: FakeTrack = {
    label,
    muted: false,
    stop: jest.fn(),
    onended: null,
    onmute: null,
  };
  const stream = {
    getTracks: () => [track],
    getAudioTracks: () => [track],
  } as unknown as MediaStream;
  return { track, stream };
}

/** A recorder that starts at once unless told not to. */
class FakeMediaRecorder {
  static isTypeSupported = () => true;
  static saysStart = true;
  static made: FakeMediaRecorder[] = [];
  constructor() {
    FakeMediaRecorder.made.push(this);
  }
  state = "inactive";
  mimeType = "audio/mp4";
  onstart: (() => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  start() {
    this.state = "recording";
    if (FakeMediaRecorder.saysStart)
      void Promise.resolve().then(() => this.onstart?.());
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["sound"]) });
    this.onstop?.();
  }
}

let opening: {
  asked: MediaStreamConstraints;
  resolve: (stream: MediaStream) => void;
  reject: (error: Error) => void;
}[];

beforeEach(() => {
  jest.useFakeTimers();
  opening = [];
  FakeMediaRecorder.saysStart = true;
  FakeMediaRecorder.made = [];
  converted.mockReset();
  Object.assign(window, { MediaRecorder: FakeMediaRecorder });
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: (asked: MediaStreamConstraints) =>
        new Promise<MediaStream>((resolve, reject) => {
          opening.push({ asked, resolve, reject });
        }),
      enumerateDevices: async () => [
        { kind: "audiooutput", deviceId: "loud", label: "iPad Speaker" },
        { kind: "audioinput", deviceId: "buds", label: "Kid’s Headphones" },
        { kind: "audioinput", deviceId: "own", label: "iPad Microphone" },
      ],
    },
  });
  converted.mockResolvedValue({ wav: new Blob(["wav"]), ms: 900, peak: 0.4 });
});
afterEach(() => jest.useRealTimers());

const settle = () => jest.advanceTimersByTimeAsync(0);
const named = (name: string) => Object.assign(new Error(name), { name });

describe("the real microphone", () => {
  it("closes a stream that opens after it was given up on", async () => {
    const recorder = createRecorder();
    const late = recorder.open().catch((error: MicError) => error.why);
    recorder.release();
    const { track, stream } = fakeStream();
    opening[0].resolve(stream);
    expect(await late).toBe("broken");
    expect(track.stop).toHaveBeenCalled();
  });

  it.each([
    ["NotAllowedError", "denied"],
    ["NotFoundError", "none"],
    ["NotReadableError", "broken"],
  ])("calls %s %s", async (name, why) => {
    const failed = createRecorder().open();
    opening[0].reject(named(name));
    await expect(failed).rejects.toMatchObject({ why });
  });

  it("has none where the browser has none", async () => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: undefined,
    });
    await expect(createRecorder().open()).rejects.toMatchObject({
      why: "none",
    });
  });

  async function started() {
    const recorder = createRecorder();
    const open = recorder.open();
    const { track, stream } = fakeStream();
    opening[0].resolve(stream);
    await open;
    const start = recorder.start();
    await jest.advanceTimersByTimeAsync(300);
    await start;
    return { recorder, track };
  }

  it("knows it is running even when the recorder never says so", async () => {
    FakeMediaRecorder.saysStart = false;
    await expect(started()).resolves.toBeDefined();
  });

  it("has the iPad's sound to itself, and gives it back to the voice", async () => {
    // Safari opens no microphone in "playback", which the voice needs.
    const { recorder } = await started();
    expect(sessionNow()).toBe("auto");
    await jest.advanceTimersByTimeAsync(1_000);
    const clip = recorder.stop();
    await jest.advanceTimersByTimeAsync(500);
    await clip;
    expect(sessionNow()).toBe("playback");
    const refused = createRecorder().open();
    expect(sessionNow()).toBe("auto");
    opening[1].reject(named("NotAllowedError"));
    await expect(refused).rejects.toMatchObject({ why: "denied" });
    expect(sessionNow()).toBe("playback");
  });

  it("lets go of the microphone before the file is made", async () => {
    const { recorder, track } = await started();
    let wasStopped = false;
    converted.mockImplementation(async () => {
      wasStopped = track.stop.mock.calls.length > 0;
      return { wav: new Blob(["wav"]), ms: 900, peak: 0.4 };
    });
    await jest.advanceTimersByTimeAsync(1_000);
    const clip = recorder.stop();
    await jest.advanceTimersByTimeAsync(500);
    expect((await clip).ms).toBe(900);
    expect(wasStopped).toBe(true);
  });

  it.each([
    [100, 0.4, "too_short"],
    [2_000, 0, "silent"],
  ])("held for %i ms and as loud as %f is %s", async (heldMs, peak, why) => {
    const { recorder } = await started();
    converted.mockResolvedValue({ wav: new Blob(["wav"]), ms: 2_000, peak });
    await jest.advanceTimersByTimeAsync(heldMs);
    const clip = expect(recorder.stop()).rejects.toMatchObject({ why });
    await jest.advanceTimersByTimeAsync(500);
    await clip;
  });

  it("asks for the voice as it is, not as a telephone would have it", async () => {
    await started();
    expect(opening[0].asked.audio).toMatchObject({ echoCancellation: false });
  });

  it("keeps a little from before the press, and no more", async () => {
    const recorder = createRecorder();
    const open = recorder.open();
    opening[0].resolve(fakeStream().stream);
    await open;
    expect(FakeMediaRecorder.made).toHaveLength(1);
    // Nobody presses for a while: what it has so far is thrown away.
    await jest.advanceTimersByTimeAsync(25_000);
    expect(FakeMediaRecorder.made).toHaveLength(2);
    expect(FakeMediaRecorder.made[0].state).toBe("inactive");
    await recorder.start();
    expect(FakeMediaRecorder.made).toHaveLength(2);
    // Not begun afresh while they talk, however long it takes.
    await jest.advanceTimersByTimeAsync(30_000);
    const clip = recorder.stop();
    await jest.advanceTimersByTimeAsync(500);
    await clip;
    expect(FakeMediaRecorder.made).toHaveLength(2);
    expect(converted).toHaveBeenCalledWith(expect.any(Blob), 30_800);
  });

  describe("with headphones on", () => {
    async function openedWith(last: string) {
      const recorder = createRecorder();
      const open = recorder.open();
      const buds = fakeStream("Kid’s Headphones");
      opening[0].resolve(buds.stream);
      await settle();
      expect(buds.track.stop).toHaveBeenCalled();
      expect(opening[1].asked.audio).toMatchObject({
        deviceId: { exact: "own" },
      });
      if (last === "opens") {
        opening[1].resolve(fakeStream().stream);
      } else {
        opening[1].reject(named("OverconstrainedError"));
        await settle();
        opening[2].resolve(fakeStream("Kid’s Headphones").stream);
      }
      await open;
      return recorder;
    }

    it("uses the iPad's own microphone, and remembers it", async () => {
      const recorder = await openedWith("opens");
      const again = recorder.open();
      expect(opening[2].asked.audio).toMatchObject({
        deviceId: { exact: "own" },
      });
      opening[2].resolve(fakeStream().stream);
      await again;
      expect(opening).toHaveLength(3);
    });

    it("makes do with theirs when that one won't open", async () => {
      await expect(openedWith("won't")).resolves.toBeDefined();
    });
  });

  it("tells of a call, but not of a moment's mute", async () => {
    const { recorder, track } = await started();
    recorder.onLost = jest.fn();
    track.muted = true;
    track.onmute?.();
    track.muted = false;
    jest.advanceTimersByTime(1_000);
    expect(recorder.onLost).not.toHaveBeenCalled();
    track.muted = true;
    track.onmute?.();
    jest.advanceTimersByTime(1_000);
    expect(recorder.onLost).toHaveBeenCalledTimes(1);
  });
});

describe("the runner", () => {
  const recorder = () =>
    ({
      onLost: null,
      open: jest.fn().mockResolvedValue(undefined),
      start: jest.fn().mockResolvedValue(undefined),
      stop: jest.fn().mockResolvedValue({ wav: new Blob(["a"]), ms: 900 }),
      level: () => null,
      release: jest.fn(),
    }) satisfies Recorder;

  it("opens, records and hands over the clip", async () => {
    const real = recorder();
    const onClip = jest.fn();
    const seen: string[] = [];
    const mic = runMic({
      recorder: real,
      onClip,
      onChange: ({ at }) => seen.push(at),
    });
    mic.warm();
    await settle();
    mic.press();
    await settle();
    await jest.advanceTimersByTimeAsync(1_000);
    mic.lift();
    await settle();
    expect(seen).toEqual([
      "warming",
      "ready",
      "opening",
      "listening",
      "finishing",
      "closed",
    ]);
    expect(onClip).toHaveBeenCalledTimes(1);
    expect(real.release).toHaveBeenCalled();
  });

  it("gives the button back after five seconds, and works on the next go", async () => {
    const real = recorder();
    real.open.mockReturnValueOnce(new Promise(() => {}));
    const mic = runMic({
      recorder: real,
      onClip: jest.fn(),
      onChange: () => {},
    });
    mic.press();
    await jest.advanceTimersByTimeAsync(1_600);
    expect(mic.get()).toMatchObject({ at: "opening", isSlow: true });
    await jest.advanceTimersByTimeAsync(3_500);
    expect(mic.get()).toMatchObject({ at: "closed", note: "slow" });
    expect(real.release).toHaveBeenCalled();
    mic.press();
    await settle();
    expect(mic.get().at).toBe("listening");
  });

  it("stops by itself after a minute", async () => {
    const real = recorder();
    const mic = runMic({
      recorder: real,
      onClip: jest.fn(),
      onChange: () => {},
    });
    mic.press();
    await settle();
    await jest.advanceTimersByTimeAsync(60_000);
    expect(real.stop).toHaveBeenCalledTimes(1);
  });
});
