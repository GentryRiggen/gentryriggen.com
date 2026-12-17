import type { VoiceEngine } from "@/components/game-audio/primitives";
import { COMMANDER_VOICES } from "@/lib/hardpoint/commander/commanderLines";
import { createSpeaker } from "../commanderVoice";

const [FIRST, SECOND] = COMMANDER_VOICES.brix.lines.intro;

const clipOf = (length: number) => {
  const samples = new Float32Array(length);
  return {
    duration: length / 24_000,
    sampleRate: 24_000,
    numberOfChannels: 1,
    getChannelData: () => samples,
  };
};

/** Just enough of Web Audio to hear who is talking. */
function fakeEngine() {
  const sources: { start: jest.Mock; stop: jest.Mock }[] = [];
  const node = () => ({ connect: (next: unknown) => next, disconnect() {} });
  const ctx = {
    currentTime: 0,
    createGain: () => ({
      ...node(),
      gain: { value: 1, setTargetAtTime: jest.fn() },
    }),
    createBufferSource: () => {
      const source = { ...node(), start: jest.fn(), stop: jest.fn() };
      sources.push(source);
      return source;
    },
    decodeAudioData: (_: ArrayBuffer, done: (b: unknown) => void) =>
      done(clipOf(48_000)),
    createBuffer: (_: number, length: number) => clipOf(length),
  };
  return {
    engine: { ctx, bus: node() } as unknown as VoiceEngine,
    ctx,
    sources,
  };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("a commander's voice", () => {
  const realFetch = global.fetch;
  beforeEach(() => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    })) as unknown as typeof fetch;
  });
  afterEach(() => {
    global.fetch = realFetch;
  });

  it("says a recorded line, and is done when it ends", async () => {
    const { engine, ctx, sources } = fakeEngine();
    const speaker = createSpeaker(() => engine);
    const line = speaker.speak("brix", FIRST);
    expect(line?.seconds).toBeGreaterThan(1);
    expect(line?.heard()).toBeNull();
    await settle();
    ctx.currentTime = 0.5;
    expect(line?.heard()).toBe(0.5);
    expect(sources[0].start).toHaveBeenCalled();
    expect(speaker.isTalking()).toBe(true);
    ctx.currentTime = 2.1;
    expect(speaker.isTalking()).toBe(false);
  });

  it("carries on from the same word when it speeds up (0.62.0)", async () => {
    const { engine, ctx, sources } = fakeEngine();
    const speaker = createSpeaker(() => engine);
    const line = speaker.speak("brix", FIRST);
    await settle();
    ctx.currentTime = 0.5;
    speaker.setPace(2);
    expect(sources[0].stop).toHaveBeenCalled();
    expect(sources[1].start).toHaveBeenCalledWith(0.5, 0.25);
    expect(line?.heard()).toBe(0.5);
    // Half a second on, a whole second further.
    ctx.currentTime = 1;
    expect(line?.heard()).toBe(1.5);
    ctx.currentTime = 1.3;
    expect(speaker.isTalking()).toBe(false);
    speaker.setPace(1);
    expect(sources).toHaveLength(2);
  });

  it("never talks over itself", async () => {
    const { engine, sources } = fakeEngine();
    const speaker = createSpeaker(() => engine);
    speaker.speak("brix", FIRST);
    await settle();
    speaker.speak("brix", SECOND);
    expect(sources[0].stop).toHaveBeenCalled();
    await settle();
    expect(sources).toHaveLength(2);
    // Cut off before it had loaded: it never starts.
    speaker.speak("brix", FIRST);
    speaker.hush();
    await settle();
    expect(sources).toHaveLength(2);
    expect(speaker.isTalking()).toBe(false);
  });

  it("stays quiet without a clip, without sound, or offline", async () => {
    const { engine, sources } = fakeEngine();
    expect(
      createSpeaker(() => engine).speak("brix", "No such line")
    ).toBeNull();
    expect(createSpeaker(() => null).speak("brix", FIRST)).toBeNull();
    global.fetch = jest.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    createSpeaker(() => engine).speak("brix", FIRST);
    await settle();
    expect(sources).toHaveLength(0);
  });

  it("fetches each clip once", async () => {
    const { engine } = fakeEngine();
    const speaker = createSpeaker(() => engine);
    speaker.load("brix", [FIRST, SECOND]);
    await settle();
    await settle();
    speaker.speak("brix", SECOND);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
