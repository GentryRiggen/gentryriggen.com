import type { VoiceEngine } from "@/components/game-audio/primitives";
import { HORN_IDS } from "@/lib/tides-out/cars";
import { SOUND_IDS } from "../effects";
import { createTideSound } from "../tideSound";
import type { MotorState } from "../types";

const mockSay = jest.fn(() => true);
const mockHush = jest.fn();
jest.mock("../narrator", () => ({
  createNarrator: () => ({
    say: (...asked: unknown[]) => mockSay(...(asked as [])),
    hush: () => mockHush(),
    loadAll: jest.fn(),
  }),
}));

interface FakeNode {
  onended: (() => void) | null;
  start: jest.Mock;
  stop: jest.Mock;
  gain: { value: number; setTargetAtTime: jest.Mock };
  isGone: boolean;
}

/** A context that counts what is made; every curve must be a sane one. */
function fakeEngine() {
  const nodes: FakeNode[] = [];
  const sources: FakeNode[] = [];
  const param = () => {
    const ok = (v: number) => {
      if (!Number.isFinite(v)) throw new Error(`not a number: ${v}`);
    };
    return {
      value: 0,
      setValueAtTime: jest.fn(ok),
      setTargetAtTime: jest.fn(ok),
      linearRampToValueAtTime: jest.fn(ok),
      exponentialRampToValueAtTime: jest.fn((v: number) => {
        if (!(v > 0)) throw new Error("an exponential ramp to nothing");
      }),
      setValueCurveAtTime: jest.fn((curve: Float32Array) => curve.forEach(ok)),
      cancelScheduledValues: jest.fn(),
    };
  };
  const node = (isSource: boolean) => () => {
    const made = {
      gain: param(),
      frequency: param(),
      playbackRate: param(),
      detune: param(),
      Q: param(),
      threshold: param(),
      ratio: param(),
      attack: param(),
      release: param(),
      pan: param(),
      onended: null,
      isGone: false,
      connect: jest.fn((to: unknown) => to),
      disconnect: jest.fn(() => {
        made.isGone = true;
      }),
      start: jest.fn(),
      stop: jest.fn(),
    };
    nodes.push(made);
    if (isSource) sources.push(made);
    return made;
  };
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    createGain: node(false),
    createBiquadFilter: node(false),
    createDynamicsCompressor: node(false),
    createWaveShaper: node(false),
    createConvolver: node(false),
    createStereoPanner: node(false),
    createOscillator: node(true),
    createBufferSource: node(true),
    createBuffer: (_: number, length: number, rate: number) => ({
      length,
      duration: length / rate,
      getChannelData: () => new Float32Array(length),
    }),
  };
  const buffer = { duration: 3 };
  const engine = {
    ctx,
    bus: node(false)(),
    white: buffer,
    brown: buffer,
  } as unknown as VoiceEngine;
  return { ctx, engine, nodes, sources };
}

const driving: MotorState = {
  pace: 0.7,
  slide: 0.2,
  isAir: false,
  isTurbo: false,
  engine: 1,
  ground: "sand",
};

describe("the game's sound", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });
  afterEach(() => jest.useRealTimers());

  it("plays every sound and honk, and each clears up after itself", () => {
    for (const id of SOUND_IDS)
      for (let n = 0; n < (id === "honk" ? HORN_IDS.length : 3); n += 1) {
        const { engine, sources, nodes } = fakeEngine();
        const sound = createTideSound(() => engine);
        sound.play(id, n);
        expect(sources.length).toBeGreaterThan(0);
        expect(sources.length).toBeLessThan(70);
        for (const source of sources) {
          expect(source.stop).toHaveBeenCalled();
          source.onended?.();
        }
        // All but the bus and the two faders.
        expect(nodes.filter((made) => !made.isGone)).toHaveLength(3);
      }
  });

  it("is silent before the first tap, and with the effects off", () => {
    const { engine, sources } = fakeEngine();
    let isLocked = true;
    const sound = createTideSound(() => (isLocked ? null : engine));
    sound.play("pop");
    sound.motor(driving);
    sound.sea(1);
    sound.music("level", "coral");
    sound.tick();
    isLocked = false;
    sound.setMusicOn(false);
    sound.setEffectsOn(false);
    sound.play("pop");
    sound.motor(driving);
    sound.tick();
    expect(sources).toHaveLength(0);
  });

  it("starts what was asked for while it was locked", () => {
    const { engine, sources } = fakeEngine();
    let isLocked = true;
    const sound = createTideSound(() => (isLocked ? null : engine));
    sound.music("level", "coral");
    isLocked = false;
    sound.tick();
    expect(sources.length).toBeGreaterThan(5);
  });

  it("does not pile a sound up on itself", () => {
    const { ctx, engine, sources } = fakeEngine();
    const sound = createTideSound(() => engine);
    sound.play("bump");
    const once = sources.length;
    for (let i = 0; i < 10; i += 1) sound.play("bump");
    expect(sources).toHaveLength(once);
    ctx.currentTime = 1;
    sound.play("bump");
    expect(sources).toHaveLength(once * 2);
  });

  it("keeps one motor, and stops it when nobody drives any more", () => {
    const { ctx, engine, sources } = fakeEngine();
    const sound = createTideSound(() => engine);
    for (let i = 0; i < 30; i += 1) {
      ctx.currentTime = i / 10;
      sound.motor({ ...driving, pace: i / 20 });
      sound.tick();
    }
    const running = sources.length;
    expect(running).toBeLessThanOrEqual(6);
    expect(sources.every((s) => s.stop.mock.calls.length === 0)).toBe(true);
    ctx.currentTime += 1;
    sound.tick();
    expect(sources.every((s) => s.stop.mock.calls.length === 1)).toBe(true);
  });

  it("changes motor under way: the old one stops, the new one runs", () => {
    const { ctx, engine, sources } = fakeEngine();
    const sound = createTideSound(() => engine);
    sound.motor(driving);
    const petrol = [...sources];
    for (const car of ["big", "race", "electric", "putter", "space"] as const) {
      const before = sources.length;
      ctx.currentTime += 0.1;
      sound.motor({ ...driving, car });
      const running = sources.length;
      expect(running).toBeGreaterThan(before);
      ctx.currentTime += 0.1;
      sound.motor({ ...driving, car });
      expect(sources).toHaveLength(running);
    }
    // All but the tyres, which roll on whatever is on top of them.
    const stopped = petrol.filter((s) => s.stop.mock.calls.length > 0);
    expect(stopped).toHaveLength(petrol.length - 1);
    sound.motor(null);
    expect(sources.every((s) => s.stop.mock.calls.length === 1)).toBe(true);
  });

  it("builds itself again on a new context", () => {
    const first = fakeEngine();
    const second = fakeEngine();
    let engine = first.engine;
    const sound = createTideSound(() => engine);
    sound.music("free", "ice");
    sound.tick();
    engine = second.engine;
    sound.tick();
    expect(second.sources.length).toBeGreaterThan(0);
  });

  it("speaks only with the voices on, and hushes when they go off", () => {
    const sound = createTideSound(() => null);
    sound.say("Pull!");
    expect(mockSay).toHaveBeenCalledWith("Pull!", expect.any(Function));
    sound.setVoiceOn(false);
    expect(mockHush).toHaveBeenCalled();
    sound.say("Again");
    expect(mockSay).toHaveBeenCalledTimes(1);
  });
});
