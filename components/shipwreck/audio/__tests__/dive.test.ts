import { createFakeAudio } from "@/components/game-audio/testing/fakeAudio";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import {
  DIVE_BED_LEVEL,
  DIVE_CUE_GAP_S,
  DIVE_VOICE_MAX,
  MOTOR_HZ,
  createDiveBeds,
  createDiveCueGate,
  diveBedTargets,
  playDiveCue,
  type DiveCue,
} from "../dive";

const CUES: DiveCue[] = ["ping", "chime", "thud"];

describe("the dive's held sounds", () => {
  it("is silent when sound is off or not diving", () => {
    const off = diveBedTargets({ diving: true, speed01: 1 }, false);
    expect([off.hum, off.motor]).toEqual([0, 0]);
    const ashore = diveBedTargets({ diving: false, speed01: 1 }, true);
    expect([ashore.hum, ashore.motor]).toEqual([0, 0]);
  });

  it("hums under water, the motor's level and pitch following the speed", () => {
    const rest = diveBedTargets({ diving: true, speed01: 0 }, true);
    const full = diveBedTargets({ diving: true, speed01: 1 }, true);
    expect(rest.hum).toBe(DIVE_BED_LEVEL.hum);
    expect(rest.motor).toBeGreaterThan(0);
    expect(full.motor).toBe(DIVE_BED_LEVEL.motor);
    expect(full.motor).toBeGreaterThan(rest.motor);
    expect(rest.motorHz).toBe(MOTOR_HZ.rest);
    expect(full.motorHz).toBe(MOTOR_HZ.full);
    // A bad speed is a quiet idle, never NaN.
    const bad = diveBedTargets({ diving: true, speed01: Number.NaN }, true);
    expect(bad.motor).toBe(rest.motor);
  });

  it("keeps every bed well under 0.2", () => {
    for (const v of Object.values(DIVE_BED_LEVEL)) expect(v).toBeLessThan(0.2);
  });
});

describe("the dive's one-shots", () => {
  const audio = createFakeAudio();
  beforeEach(() => {
    audio.install();
    audio.reset();
  });
  afterEach(() => audio.uninstall());

  function engine(): VoiceEngine {
    const ctx = new (
      window as unknown as { AudioContext: new () => AudioContext }
    ).AudioContext();
    return {
      ctx,
      bus: ctx.createGain(),
      white: ctx.createBuffer(1, 1, 100),
      brown: ctx.createBuffer(1, 1, 100),
    };
  }

  it("plays the ping, the chime and the thud under 0.2 gain, and they disconnect", () => {
    const e = engine();
    for (const cue of CUES) {
      audio.nodes.length = 0;
      audio.sources.length = 0;
      playDiveCue(e, cue);
      expect(audio.sources.length).toBeGreaterThan(0);
      for (const g of audio.nodes)
        for (const call of [
          ...g.gain.linearRampToValueAtTime.mock.calls,
          ...g.gain.setValueAtTime.mock.calls,
        ]) {
          expect(call[0]).toBeLessThan(0.2);
          expect(call[0]).toBeLessThanOrEqual(DIVE_VOICE_MAX + 1e-9);
        }
      for (const s of audio.sources) {
        s.onended?.();
        expect(s.stop).toHaveBeenCalled();
      }
    }
  });

  it("rate-limits each: two pings 100 ms apart play one", () => {
    const gate = createDiveCueGate();
    expect(gate("ping", 10)).toBe(true);
    expect(gate("ping", 10.1)).toBe(false);
    // Each cue has its own wait.
    expect(gate("chime", 10.1)).toBe(true);
    expect(gate("ping", 10 + DIVE_CUE_GAP_S.ping + 1e-6)).toBe(true);
    expect(gate("thud", 20)).toBe(true);
    expect(gate("thud", 20.5)).toBe(false);
    expect(gate("thud", 21)).toBe(true);
    expect(gate("chime", Number.NaN)).toBe(false);
  });

  it("builds the hum and motor once, glides them, and tears them down", () => {
    const e = engine();
    audio.nodes.length = 0;
    const beds = createDiveBeds(e);
    const gains = audio.nodes.filter((n) => n.gain.setTargetAtTime);
    beds.apply({ diving: true, speed01: 1 }, true);
    for (const g of gains)
      for (const call of g.gain.setTargetAtTime.mock.calls)
        expect(call[0]).toBeLessThan(0.2);
    const n = audio.nodes.length;
    beds.apply({ diving: true, speed01: 0.5 }, true);
    expect(audio.nodes.length).toBe(n);
    beds.dispose();
    for (const node of audio.nodes) expect(node.disconnect).toHaveBeenCalled();
  });
});
