import {
  loopingNoise,
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";

/**
 * The dive's sound (spec R28): a low under-water hum (filtered noise),
 * the sub's motor (a soft tone whose pitch and level follow its speed),
 * and three one-shots: the sonar's ping, a gentle chime on a find and a
 * soft thud on a bump. No music, no alarms. Everything plays on the
 * night's bus (silenced at once when sound goes off), every voice well
 * under 0.2 gain, each one-shot rate-limited.
 */

/** The held sounds' loudest levels (each well under 0.2). */
export const DIVE_BED_LEVEL = { hum: 0.06, motor: 0.035 } as const;
/** The motor's share at rest: a quiet idle, so the sub feels alive. */
export const MOTOR_IDLE = 0.2;
/** The motor's pitch at rest and at full speed (Hz). */
export const MOTOR_HZ = { rest: 70, full: 120 } as const;
/** The loudest any one voice of a dive one-shot gets. */
export const DIVE_VOICE_MAX = 0.08;

export type DiveCue = "ping" | "chime" | "thud";

/** Each one-shot plays at most once in this long (s). */
export const DIVE_CUE_GAP_S: Record<DiveCue, number> = {
  ping: 0.6,
  chime: 0.5,
  thud: 1,
};

/** What the dive's sound follows. */
export interface DiveSoundState {
  diving: boolean;
  /** 0..1 of the sub's full speed. */
  speed01: number;
}

/** The held sounds' targets (pure, so it is testable): silent when off. */
export function diveBedTargets(s: DiveSoundState, on: boolean) {
  const live = on && s.diving;
  const v = Number.isFinite(s.speed01)
    ? Math.min(1, Math.max(0, s.speed01))
    : 0;
  return {
    hum: live ? DIVE_BED_LEVEL.hum : 0,
    motor: live
      ? DIVE_BED_LEVEL.motor * (MOTOR_IDLE + (1 - MOTOR_IDLE) * v)
      : 0,
    motorHz: MOTOR_HZ.rest + (MOTOR_HZ.full - MOTOR_HZ.rest) * v,
  };
}

/**
 * A gate for the one-shots: true when `cue` may play at `nowS` (seconds,
 * any clock that only goes forward), and it then counts as played.
 */
export function createDiveCueGate(): (cue: DiveCue, nowS: number) => boolean {
  const last: Record<DiveCue, number> = {
    ping: -Infinity,
    chime: -Infinity,
    thud: -Infinity,
  };
  return (cue, nowS) => {
    if (!Number.isFinite(nowS) || nowS - last[cue] < DIVE_CUE_GAP_S[cue])
      return false;
    last[cue] = nowS;
    return true;
  };
}

type Voice = (e: VoiceEngine, t: number, level: number) => void;

const VOICES: Record<DiveCue, Voice> = {
  // A soft sonar ping: a pure high tone with a quieter echo after it.
  ping(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.9,
      freq: 1180,
      freqEnd: 1100,
      gain: 0.07 * l,
      attack: 0.01,
    });
    tone(e, {
      type: "sine",
      start: t + 0.45,
      duration: 0.7,
      freq: 1150,
      freqEnd: 1080,
      gain: 0.025 * l,
      attack: 0.01,
    });
  },
  // A gentle chime: two bell-like notes going up.
  chime(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 1.2,
      freq: 784,
      gain: 0.06 * l,
      attack: 0.01,
    });
    tone(e, {
      type: "sine",
      start: t + 0.16,
      duration: 1.4,
      freq: 1047,
      gain: 0.055 * l,
      attack: 0.01,
    });
    tone(e, {
      type: "triangle",
      start: t + 0.16,
      duration: 0.8,
      freq: 2094,
      gain: 0.015 * l,
      attack: 0.01,
    });
  },
  // A soft thud on her plates or the floor, muffled by the water.
  thud(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.45,
      freq: 90,
      freqEnd: 45,
      gain: 0.08 * l,
      attack: 0.01,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 0.35,
      filter: "lowpass",
      freq: 220,
      gain: 0.06 * l,
      attack: 0.01,
    });
  },
};

/** Plays a dive one-shot now on `engine` (level 0..1). */
export function playDiveCue(
  engine: VoiceEngine,
  cue: DiveCue,
  level = 1
): void {
  const l = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
  VOICES[cue](engine, engine.ctx.currentTime + 0.02, l);
}

export interface DiveBeds {
  apply(s: DiveSoundState, on: boolean): void;
  dispose(): void;
}

/** How fast the beds glide to a new level (s). */
const GLIDE_S = 0.25;

/**
 * The held hum and motor: built once (the first dive), only their gains
 * and the motor's pitch move.
 */
export function createDiveBeds(engine: VoiceEngine): DiveBeds {
  const { ctx, bus } = engine;
  const nodes: AudioNode[] = [];

  const hum = ctx.createGain();
  hum.gain.value = 0;
  hum.connect(bus);
  const humSrc = loopingNoise(ctx, engine.brown);
  const humFilter = ctx.createBiquadFilter();
  humFilter.type = "lowpass";
  humFilter.frequency.value = 160;
  humFilter.Q.value = 0.8;
  humSrc.connect(humFilter).connect(hum);
  nodes.push(hum, humSrc, humFilter);

  const motor = ctx.createGain();
  motor.gain.value = 0;
  motor.connect(bus);
  const motorOsc = ctx.createOscillator();
  motorOsc.type = "triangle";
  motorOsc.frequency.value = MOTOR_HZ.rest;
  const motorFilter = ctx.createBiquadFilter();
  motorFilter.type = "lowpass";
  motorFilter.frequency.value = 380;
  motorFilter.Q.value = 0.7;
  motorOsc.connect(motorFilter).connect(motor);
  motorOsc.start();
  nodes.push(motor, motorOsc, motorFilter);

  return {
    apply(s, on) {
      const t = diveBedTargets(s, on);
      const now = ctx.currentTime;
      hum.gain.setTargetAtTime(t.hum, now, GLIDE_S);
      motor.gain.setTargetAtTime(t.motor, now, GLIDE_S);
      motorOsc.frequency.setTargetAtTime(t.motorHz, now, GLIDE_S);
    },
    dispose() {
      try {
        humSrc.stop();
        motorOsc.stop();
      } catch {
        /* already stopped */
      }
      for (const n of nodes) n.disconnect();
    },
  };
}
