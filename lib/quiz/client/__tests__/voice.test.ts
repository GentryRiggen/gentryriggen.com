import {
  createFakeAudio,
  FakeContext,
} from "@/components/game-audio/testing/fakeAudio";
import { fileFor } from "../../voice/clips";
import { clipKey } from "../../voice/sentences";
import type { Said } from "../speech";
import { GAP_S, LATE_MS } from "../voice";
import { saveVoiceFor } from "../voiceChoice";

/** Two sentences of one second, a word every 0.2 s. */
const ONE = "One two three.";
const TWO = "Four five.";

function mockList(sentences: string[]) {
  const { clipKey: keyOf } = jest.requireActual("../../voice/sentences");
  const { pack } = jest.requireActual("../../voice/clips");
  return {
    often: [],
    clips: Object.fromEntries(
      sentences.map((text) => [
        keyOf(text),
        pack(
          "abcde",
          1,
          text.split(" ").map((_, i) => i * 0.2)
        ),
      ])
    ),
  };
}
jest.mock("../../voice/woman.json", () => ({
  __esModule: true,
  default: mockList(["One two three.", "Four five."]),
}));
jest.mock("../../voice/man.json", () => ({
  __esModule: true,
  default: mockList(["One two three."]),
}));

const fake = createFakeAudio();
const deviceSay = jest.fn<Promise<Said>, [string, unknown?]>(
  async () => "finished"
);
const device = { say: deviceSay, hush: jest.fn() };
const fetched = jest.fn();
let isClockStopped = false;
let clock: ReturnType<typeof setInterval>;

const wait = (ms: number) => jest.advanceTimersByTimeAsync(ms);
const session = () =>
  (navigator as unknown as { audioSession: { type: string } }).audioSession
    .type;

beforeAll(() => {
  Object.assign(FakeContext.prototype, {
    decodeAudioData: (_: ArrayBuffer, done: (made: unknown) => void) =>
      done({ sampleRate: 100, getChannelData: () => new Float32Array([1, 1]) }),
  });
});

/** A new page, tapped once, with a clock that goes. */
async function page({ isTapped = true } = {}) {
  jest.resetModules();
  const { createVoice } = await import("../voice");
  const voice = createVoice(device);
  if (isTapped) window.dispatchEvent(new Event("click"));
  await wait(100);
  return voice;
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  localStorage.clear();
  fake.reset();
  fake.install();
  isClockStopped = false;
  Object.assign(navigator, { audioSession: { type: "ambient" } });
  fetched.mockImplementation(async () => ({
    ok: true,
    arrayBuffer: async () => new ArrayBuffer(4),
  }));
  Object.assign(globalThis, { fetch: fetched });
  clock = setInterval(() => {
    for (const ctx of fake.contexts) {
      if (ctx.state === "running" && !isClockStopped) ctx.currentTime += 0.01;
    }
  }, 10);
});
afterEach(() => {
  clearInterval(clock);
  fake.uninstall();
  jest.useRealTimers();
});

/** Not the noise a context is made with: only what has been started. */
const played = () => fake.sources.filter(({ start }) => start.mock.calls[0]);

it("plays the clips one after the other, and marks each word", async () => {
  const voice = await page();
  const onWord = jest.fn();
  const over = jest.fn();
  void voice.say(`${ONE} ${TWO}`, onWord).then(over);
  await wait(100);
  expect(fetched.mock.calls.map(([file]) => file)).toEqual([
    expect.stringContaining(`/dunno-voice/v1/af_heart/${clipKey(ONE)}-`),
    expect.stringContaining(`/dunno-voice/v1/af_heart/${clipKey(TWO)}-`),
  ]);
  const [first, second] = played().map(({ start }) => start.mock.calls[0][0]);
  expect(second - first).toBeCloseTo(1 + GAP_S);
  expect(onWord.mock.lastCall).toEqual([0]);
  await wait(300);
  expect(onWord.mock.lastCall).toEqual([1]);
  // The second sentence's words are counted on from the first one's.
  await wait(1_400);
  expect(onWord.mock.lastCall).toEqual([4]);
  expect(over).not.toHaveBeenCalled();
  await wait(1_200);
  expect(over).toHaveBeenCalledWith("finished");
  expect(deviceSay).not.toHaveBeenCalled();
});

it("leaves the whole text to the iPad if one sentence isn't there", async () => {
  const voice = await page();
  const onWord = jest.fn();
  await expect(voice.say(`${ONE} Never made.`, onWord)).resolves.toBe(
    "finished"
  );
  expect(deviceSay).toHaveBeenCalledWith(`${ONE} Never made.`, onWord);
  expect(played()).toHaveLength(0);
});

it("leaves it to the iPad if a clip is late, and stays quiet when it comes", async () => {
  const voice = await page();
  let arrive: (reply: unknown) => void = () => {};
  fetched.mockReturnValue(
    new Promise((done) => {
      arrive = done;
    })
  );
  void voice.say(`${ONE} ${TWO}`);
  await wait(LATE_MS - 100);
  expect(deviceSay).not.toHaveBeenCalled();
  await wait(200);
  expect(deviceSay).toHaveBeenCalledTimes(1);
  arrive({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) });
  await wait(1_000);
  expect(played()).toHaveLength(0);
});

it("asks again for a clip that didn't come", async () => {
  const voice = await page();
  fetched.mockResolvedValueOnce({ ok: false, status: 503 });
  void voice.say(ONE);
  await wait(50);
  expect(deviceSay).toHaveBeenCalledTimes(1);
  void voice.say(ONE);
  await wait(100);
  expect(played()).toHaveLength(1);
});

it("is the iPad's voice where nobody has tapped, and where there are no clips to play", async () => {
  const locked = await page({ isTapped: false });
  void locked.say(ONE);
  await wait(LATE_MS + 100);
  expect(deviceSay).toHaveBeenCalledTimes(1);
  fake.uninstall();
  const old = await page();
  void old.say(ONE);
  // At once: it may need the tap it was asked from.
  expect(deviceSay).toHaveBeenCalledTimes(2);
  old.ready?.([ONE]);
  await wait(100);
  expect(fetched.mock.calls.length).toBeLessThan(2);
});

it("stops when it is hushed or talked over, and says so", async () => {
  const voice = await page();
  const first = voice.say(ONE);
  await wait(100);
  const second = voice.say(TWO);
  await expect(first).resolves.toBe("stopped");
  expect(played()[0].stop).toHaveBeenCalled();
  voice.hush();
  await expect(second).resolves.toBe("stopped");
  await wait(LATE_MS + 100);
  expect(played()).toHaveLength(1);
  expect(deviceSay).not.toHaveBeenCalled();
});

it("ends by itself when the sound is taken away", async () => {
  const voice = await page();
  const said = voice.say(ONE);
  await wait(200);
  isClockStopped = true;
  await wait(5_000);
  await expect(said).resolves.toBe("stopped");
});

it("carries on after a short interruption", async () => {
  const voice = await page();
  const over = jest.fn();
  void voice.say(ONE).then(over);
  await wait(200);
  isClockStopped = true;
  await wait(2_000);
  expect(over).not.toHaveBeenCalled();
  isClockStopped = false;
  await wait(1_500);
  expect(over).toHaveBeenCalledWith("finished");
});

it("is heard with the sound switched off, but not while the microphone is on", async () => {
  const voice = await page();
  const { micTakes, micGives } = await import("../session");
  void voice.say(ONE);
  expect(session()).toBe("playback");
  micTakes();
  expect(session()).toBe("auto");
  void voice.say(TWO);
  expect(session()).toBe("auto");
  micGives();
  void voice.say(ONE);
  expect(session()).toBe("playback");
});

it("speaks as each child likes it", async () => {
  saveVoiceFor("robin", "man");
  const voice = await page();
  voice.forKid?.("robin");
  void voice.say(ONE);
  await wait(100);
  expect(fetched.mock.lastCall?.[0]).toBe(
    fileFor("man", clipKey(ONE), mockList([ONE]).clips)
  );
  voice.forKid?.("sky");
  void voice.say(ONE);
  await wait(100);
  expect(fetched.mock.lastCall?.[0]).toContain("/af_heart/");
});

it("fetches what comes next ahead of time, and only once", async () => {
  const voice = await page();
  voice.ready?.([ONE, "Never made."]);
  await wait(50);
  expect(fetched).toHaveBeenCalledTimes(1);
  void voice.say(ONE);
  await wait(100);
  expect(fetched).toHaveBeenCalledTimes(1);
  expect(played()).toHaveLength(1);
});
