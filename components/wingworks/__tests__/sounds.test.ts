import type { ResilientAudio } from "@/components/game-audio/resilientAudio";
import {
  createSounds,
  humPitch,
  soundAllowed,
  windLook,
} from "../audio/sounds";

function fakeAudio(engine: unknown): ResilientAudio {
  return { engine: jest.fn(() => engine) } as unknown as ResilientAudio;
}

describe("Wingworks sounds", () => {
  it("the hum rises with airspeed and throttle; the wind with speed", () => {
    expect(humPitch(1, 0)).toBeGreaterThan(humPitch(0.5, 0));
    expect(humPitch(0.5, 0)).toBeGreaterThan(humPitch(0, 0));
    expect(humPitch(0.5, 1)).toBeGreaterThan(humPitch(0.5, 0));
    expect(humPitch(Number.NaN, 5)).toBe(humPitch(0, 1));
    const slow = windLook(0.1);
    const fast = windLook(0.9);
    expect(fast.gain).toBeGreaterThan(slow.gain);
    expect(fast.freq).toBeGreaterThan(slow.freq);
    expect(windLook(9).gain).toBe(windLook(1).gain);
  });

  it("stays quiet before a gesture has unlocked the audio", () => {
    const audio = fakeAudio(null);
    const s = createSounds(audio);
    expect(() => {
      s.attach();
      s.remove();
      s.tear(20);
      s.crash();
      s.splash();
      s.touch(2);
      s.boost(4);
      s.chute();
      s.balloon(true);
      s.balloon(false);
      s.splashSoft();
      s.chime();
      s.star(1);
      s.star(3);
      s.fly(0.5, 1);
      s.hush();
    }).not.toThrow();
  });

  it("asks for no audio at all while sound is off", () => {
    const audio = fakeAudio(null);
    const s = createSounds(audio);
    s.setEnabled(false);
    s.attach();
    s.fly(0.5, 1);
    expect(audio.engine).not.toHaveBeenCalled();
    s.setEnabled(true);
    s.attach();
    expect(audio.engine).toHaveBeenCalled();
  });

  it("is silent in a browser driven by tests, whatever the setting", () => {
    expect(soundAllowed(true, { webdriver: true })).toBe(false);
    expect(soundAllowed(true, { webdriver: false })).toBe(true);
    expect(soundAllowed(true, undefined)).toBe(true);
    expect(soundAllowed(false, { webdriver: false })).toBe(false);
  });

  it("the booster's roar is cut by hush (a crash, leaving the flight)", () => {
    const fake = fakeEngine();
    const s = createSounds(fakeAudio(fake.engine));
    s.boost(4);
    const roar = fake.sources.filter((n) => n.kind === "buffer");
    expect(roar.length).toBeGreaterThan(0);
    // Scheduled to the end of the burn...
    for (const n of roar) expect(n.stoppedAt).toBeGreaterThan(3.9);
    fake.engine.ctx.currentTime = 1;
    s.hush();
    // ...and cut now, by the hush.
    for (const n of roar) expect(n.stoppedAt).toBeLessThan(1.5);
  });

  it("the roar is cut when sound is switched off", () => {
    const fake = fakeEngine();
    const s = createSounds(fakeAudio(fake.engine));
    s.boost(4);
    s.setEnabled(false);
    for (const n of fake.sources.filter((m) => m.kind === "buffer"))
      expect(n.stoppedAt).toBeLessThan(0.5);
  });
});

interface FakeSource {
  kind: "buffer" | "osc";
  stoppedAt: number;
}

/** Just enough Web Audio to schedule voices and see when they stop. */
function fakeEngine() {
  const sources: FakeSource[] = [];
  const param = () => ({
    value: 0,
    setValueAtTime: jest.fn(),
    linearRampToValueAtTime: jest.fn(),
    exponentialRampToValueAtTime: jest.fn(),
    setTargetAtTime: jest.fn(),
    cancelScheduledValues: jest.fn(),
  });
  const node = () => ({
    connect: jest.fn(function (this: unknown, to: unknown) {
      return to;
    }),
    disconnect: jest.fn(),
  });
  const source = (kind: FakeSource["kind"]) => {
    const rec: FakeSource = { kind, stoppedAt: Infinity };
    sources.push(rec);
    return {
      ...node(),
      buffer: null,
      loop: false,
      type: "sine",
      frequency: param(),
      detune: param(),
      onended: null,
      start: jest.fn(),
      stop: jest.fn((t: number) => {
        rec.stoppedAt = Math.min(rec.stoppedAt, t ?? 0);
      }),
    };
  };
  const ctx = {
    currentTime: 0,
    sampleRate: 44100,
    createBufferSource: () => source("buffer"),
    createOscillator: () => source("osc"),
    createBiquadFilter: () => ({
      ...node(),
      type: "lowpass",
      Q: param(),
      frequency: param(),
    }),
    createGain: () => ({ ...node(), gain: param() }),
  };
  const engine = { ctx, bus: node(), white: {}, brown: {} };
  return { engine, sources };
}
