import type { VoiceEngine } from "@/components/game-audio/primitives";
import { NARRATOR_LINES } from "@/lib/hardpoint/walker/origin";
import { clipFor } from "@/lib/hardpoint/voice/clips";
import { createSpeaker } from "../commanderVoice";
import {
  filmAudio,
  FILM_MUSIC,
  RETRY_S,
  MUSIC_GAIN,
  narratorSetting,
  setFilmEngine,
} from "../filmAudio";

const [FIRST] = NARRATOR_LINES;

const bufferOf = (seconds: number) => {
  const length = Math.round(seconds * 24_000);
  const samples = new Float32Array(length);
  return {
    duration: seconds,
    length,
    sampleRate: 24_000,
    numberOfChannels: 1,
    getChannelData: () => samples,
  };
};

interface FakeSource {
  buffer: unknown;
  start: jest.Mock;
  stop: jest.Mock;
  disconnect: jest.Mock;
  connect: (next: unknown) => unknown;
  onended: (() => void) | null;
}

/** Just enough of Web Audio to hear what plays and what stops. */
function fakeEngine() {
  const sources: FakeSource[] = [];
  const gains: {
    gain: { value: number; linearRampToValueAtTime: jest.Mock };
  }[] = [];
  const ctx = {
    currentTime: 0,
    createGain: () => {
      const gain = {
        connect: (next: unknown) => next,
        disconnect: jest.fn(),
        gain: {
          value: 1,
          setTargetAtTime: jest.fn(),
          setValueAtTime: jest.fn(),
          cancelScheduledValues: jest.fn(),
          linearRampToValueAtTime: jest.fn(),
        },
      };
      gains.push(gain);
      return gain;
    },
    createBufferSource: () => {
      const source: FakeSource = {
        buffer: null,
        connect: (next) => next,
        disconnect: jest.fn(),
        start: jest.fn(),
        stop: jest.fn(),
        onended: null,
      };
      sources.push(source);
      return source;
    },
    decodeAudioData: jest.fn((_: ArrayBuffer, done: (b: unknown) => void) =>
      done(bufferOf(40))
    ),
    createBuffer: (_: number, length: number) => bufferOf(length / 24_000),
  };
  return {
    engine: {
      ctx,
      bus: { connect: (next: unknown) => next },
    } as unknown as VoiceEngine,
    ctx,
    sources,
    gains,
  };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("the opening's sound (0.87.0)", () => {
  const realFetch = global.fetch;
  let fetched: string[];
  beforeEach(() => {
    window.localStorage.clear();
    narratorSetting.resetMemory();
    fetched = [];
    global.fetch = jest.fn(async (url: string) => {
      fetched.push(url);
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
    }) as unknown as typeof fetch;
  });
  afterEach(() => {
    filmAudio().music(null, 0);
    setFilmEngine(null, { hasMusic: false, hasVoice: false });
    global.fetch = realFetch;
  });

  it("has every narrated line recorded", () => {
    for (const line of NARRATOR_LINES)
      expect(clipFor("narrator", line)).not.toBeNull();
  });

  it("does nothing with no audio at all", () => {
    expect(filmAudio().narrate(FIRST)).toBeNull();
    expect(() => filmAudio().music("war")).not.toThrow();
    expect(() => filmAudio().hush()).not.toThrow();
    expect(() => filmAudio().preload(["war"], [FIRST])).not.toThrow();
    expect(fetched).toEqual([]);
  });

  it("narrates a recorded line, timed as it is heard", () => {
    const { engine } = fakeEngine();
    setFilmEngine(() => engine, { hasMusic: true, hasVoice: true });
    const said = filmAudio().narrate(FIRST);
    expect(said?.seconds).toBeGreaterThan(1);
    expect(said!.seconds).toBeLessThan(clipFor("narrator", FIRST)!.seconds);
  });

  it("is quiet with the narrator off, sound effects off, no engine or no clip", () => {
    const { engine } = fakeEngine();
    setFilmEngine(() => engine, { hasMusic: true, hasVoice: true });
    expect(filmAudio().narrate("A line nobody recorded.")).toBeNull();
    narratorSetting.set(false);
    expect(filmAudio().narrate(FIRST)).toBeNull();
    narratorSetting.set(true);
    setFilmEngine(() => engine, { hasMusic: true, hasVoice: false });
    expect(filmAudio().narrate(FIRST)).toBeNull();
    setFilmEngine(() => null, { hasMusic: true, hasVoice: true });
    expect(filmAudio().narrate(FIRST)).toBeNull();
  });

  it("stops the voice at once when the narrator is turned off mid-line", () => {
    const { engine } = fakeEngine();
    const speaker = createSpeaker(() => engine);
    const hush = jest.spyOn(speaker, "hush");
    setFilmEngine(() => engine, { hasMusic: true, hasVoice: true, speaker });
    filmAudio().narrate(FIRST);
    hush.mockClear();
    narratorSetting.set(false);
    expect(hush).toHaveBeenCalled();
  });

  it("plays a cue through the bus, under the voice, and cuts it dead", async () => {
    const { engine, sources, gains } = fakeEngine();
    setFilmEngine(() => engine, { hasMusic: true, hasVoice: true });
    filmAudio().music("war", 1.5);
    await settle();
    await settle();
    expect(fetched).toContain(FILM_MUSIC.war);
    expect(sources).toHaveLength(1);
    expect(sources[0].start).toHaveBeenCalledWith(0);
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(
      MUSIC_GAIN,
      1.5
    );
    filmAudio().music(null, 0);
    expect(sources[0].stop).toHaveBeenCalled();
    expect(sources[0].disconnect).toHaveBeenCalled();
  });

  it("only changes the level of the cue already playing", async () => {
    const { engine, sources, gains } = fakeEngine();
    setFilmEngine(() => engine, { hasMusic: true, hasVoice: true });
    filmAudio().music("war");
    await settle();
    await settle();
    filmAudio().music("war", 1, 0.5);
    expect(sources).toHaveLength(1);
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(
      MUSIC_GAIN * 0.5,
      1
    );
  });

  it("starts the cue again before it ends, so a held beat never goes quiet", async () => {
    jest.useFakeTimers();
    try {
      const { engine, ctx, sources } = fakeEngine();
      setFilmEngine(() => engine, { hasMusic: true, hasVoice: true });
      filmAudio().music("salt");
      // The fetch and the decode.
      await jest.advanceTimersByTimeAsync(0);
      expect(sources).toHaveLength(1);
      ctx.currentTime = 36;
      jest.advanceTimersByTime(36_000);
      expect(sources).toHaveLength(2);
      // The next copy overlaps the last three seconds of this one.
      expect(sources[1].start).toHaveBeenCalledWith(37);
    } finally {
      jest.useRealTimers();
    }
  });

  it("plays no music with the Music switch off, and the cue once it is on", async () => {
    const { engine, sources } = fakeEngine();
    setFilmEngine(() => engine, { hasMusic: false, hasVoice: true });
    filmAudio().music("after");
    await settle();
    await settle();
    expect(sources).toHaveLength(0);
    setFilmEngine(() => engine, { hasMusic: true, hasVoice: true });
    await settle();
    await settle();
    expect(sources).toHaveLength(1);
  });

  it("keeps only the cue playing and the next one decoded", async () => {
    const { engine, ctx } = fakeEngine();
    setFilmEngine(() => engine, { hasMusic: true, hasVoice: true });
    const decodes = ctx.decodeAudioData as jest.Mock;
    filmAudio().music("war");
    await settle();
    await settle();
    // The war, and the cue after it, made ready.
    expect(decodes).toHaveBeenCalledTimes(2);
    filmAudio().music("after", 0);
    await settle();
    await settle();
    // Already there: only the salt is decoded ahead.
    expect(decodes).toHaveBeenCalledTimes(3);
    filmAudio().music("war", 0);
    await settle();
    await settle();
    // The war was let go of: decoded again (the cue after it is still held).
    expect(decodes).toHaveBeenCalledTimes(4);
  });
});

/** The sound comes late: the first tap after the film opened, or a rebuild. */
describe("the opening's sound, once the sound is there", () => {
  const realFetch = global.fetch;
  beforeEach(() => {
    window.localStorage.clear();
    narratorSetting.resetMemory();
    global.fetch = jest.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    })) as unknown as typeof fetch;
  });
  afterEach(() => {
    filmAudio().music(null, 0);
    setFilmEngine(null, { hasMusic: false, hasVoice: false });
    global.fetch = realFetch;
    jest.restoreAllMocks();
  });

  /** An engine that isn't there yet, and tells of each new one. */
  function lateAudio() {
    let current: VoiceEngine | null = null;
    const listeners = new Set<(engine: VoiceEngine) => void>();
    return {
      engineNow: () => current,
      onEngine: (listener: (engine: VoiceEngine) => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      arrive(engine: VoiceEngine) {
        current = engine;
        listeners.forEach((listener) => listener(engine));
      },
    };
  }

  it("starts the cue wanted and says the line on screen when it arrives", async () => {
    const audio = lateAudio();
    setFilmEngine(audio.engineNow, {
      hasMusic: true,
      hasVoice: true,
      onEngine: audio.onEngine,
    });
    filmAudio().music("war");
    const onLate = jest.fn();
    expect(filmAudio().narrate(FIRST, 0, onLate)).toBeNull();
    const { engine, sources } = fakeEngine();
    audio.arrive(engine);
    expect(onLate).toHaveBeenCalledWith(
      expect.objectContaining({ seconds: expect.any(Number) })
    );
    await settle();
    await settle();
    // The line and the war, both on the new engine.
    expect(sources.length).toBeGreaterThanOrEqual(2);
  });

  it("leaves a line quiet once it is too late for it", () => {
    const audio = lateAudio();
    setFilmEngine(audio.engineNow, {
      hasMusic: true,
      hasVoice: true,
      onEngine: audio.onEngine,
    });
    const now = jest.spyOn(Date, "now").mockReturnValue(1000);
    const onLate = jest.fn();
    filmAudio().narrate(FIRST, 0, onLate);
    now.mockReturnValue(1000 + RETRY_S * 1000 + 100);
    audio.arrive(fakeEngine().engine);
    expect(onLate).not.toHaveBeenCalled();
  });

  it("says nothing late for a line already gone", () => {
    const audio = lateAudio();
    setFilmEngine(audio.engineNow, {
      hasMusic: true,
      hasVoice: true,
      onEngine: audio.onEngine,
    });
    const onLate = jest.fn();
    filmAudio().narrate(FIRST, 0, onLate);
    filmAudio().hush();
    audio.arrive(fakeEngine().engine);
    expect(onLate).not.toHaveBeenCalled();
  });

  it("moves the music onto a rebuilt engine", async () => {
    const audio = lateAudio();
    const first = fakeEngine();
    audio.arrive(first.engine);
    setFilmEngine(audio.engineNow, {
      hasMusic: true,
      hasVoice: true,
      onEngine: audio.onEngine,
    });
    filmAudio().music("salt");
    await settle();
    await settle();
    expect(first.sources).toHaveLength(1);
    const second = fakeEngine();
    audio.arrive(second.engine);
    expect(first.sources[0].stop).toHaveBeenCalled();
    await settle();
    await settle();
    expect(second.sources).toHaveLength(1);
    expect(second.sources[0].start).toHaveBeenCalled();
  });
});
