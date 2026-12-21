import type { ResilientAudio } from "@/components/game-audio/resilientAudio";
import {
  cutVoice,
  loopingNoise,
  noise,
  tone,
  type VoiceEngine,
  type VoiceHandle,
} from "@/components/game-audio/primitives";

/**
 * Whether sound may play: the save's setting, and never in a browser
 * driven by tests (`navigator.webdriver`), so e2e runs stay silent.
 */
export function soundAllowed(
  setting: boolean,
  nav: { webdriver?: boolean } | undefined = typeof navigator === "undefined"
    ? undefined
    : navigator
): boolean {
  return setting && nav?.webdriver !== true;
}

/**
 * Wingworks' sounds, all synthesised (no files): soft and low, tuned for a
 * tablet's small speakers (little below 150 Hz), nothing cartoony. Voices
 * only fire once a gesture has unlocked the audio and the game's sound
 * setting is on; otherwise every call is a quiet no-op.
 */
export interface WingworksSounds {
  /** The save's sound setting (the hangar's toggle). */
  setEnabled(on: boolean): void;
  /** A part clicks on. */
  attach(): void;
  /** A part is taken off. */
  remove(): void;
  /** Parts torn off by a hit; `speed` is the hit, m/s. */
  tear(speed: number): void;
  /** A crash into the ground. */
  crash(): void;
  /** A crash into the sea. */
  splash(): void;
  /** Wheels meet the runway; `sink` is the sink rate, m/s. */
  touch(sink: number): void;
  /** Boosters lit: a roar for `seconds`, cut off as they burn out. */
  boost(seconds: number): void;
  /** The parachute opens: a pop and the canopy fluttering full. */
  chute(): void;
  /** The balloon fills (`on`) or lets its gas out: a hiss. */
  balloon(on: boolean): void;
  /** Floats touching down on the sea: a soft wash. */
  splashSoft(): void;
  /** New parts opened, or something found: one soft, rising two-note chime. */
  chime(): void;
  /** A delivery's star `n` (1 to 3) fills: one bright note, higher each star. */
  star(n: number): void;
  /** The engine hum and the wind: call each frame while flying. */
  fly(speed01: number, throttle01: number): void;
  /** Silence the engine, wind and a booster's roar (crash, pause, leaving). */
  hush(): void;
}

/** Airspeed (m/s) that counts as "full" for pitch and wind. */
export const FULL_SPEED = 70;

const clamp01 = (v: number): number =>
  Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;

/** Engine hum pitch (Hz) for an airspeed fraction and a throttle. */
export function humPitch(speed01: number, throttle01: number): number {
  return 62 + 70 * clamp01(speed01) + 22 * clamp01(throttle01);
}

/** Wind: the filter's centre (Hz) and loudness for an airspeed fraction. */
export function windLook(speed01: number): { freq: number; gain: number } {
  const s = clamp01(speed01);
  return { freq: 380 + 900 * s, gain: 0.015 + 0.11 * s * s };
}

interface Bed {
  ctx: AudioContext;
  hum: GainNode;
  humOsc: OscillatorNode;
  subOsc: OscillatorNode;
  wind: GainNode;
  windFilter: BiquadFilterNode;
  windSource: AudioBufferSourceNode;
  nodes: AudioNode[];
}

function buildBed(engine: VoiceEngine): Bed | null {
  try {
    const { ctx, bus } = engine;
    const hum = ctx.createGain();
    hum.gain.value = 0;
    // A sawtooth with the top rounded off, and a sine an octave down:
    // a small engine heard from behind, not a buzz.
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = "lowpass";
    humFilter.frequency.value = 520;
    humFilter.Q.value = 0.7;
    const humOsc = ctx.createOscillator();
    humOsc.type = "sawtooth";
    humOsc.frequency.value = humPitch(0, 0);
    const subOsc = ctx.createOscillator();
    subOsc.type = "sine";
    subOsc.frequency.value = humPitch(0, 0) / 2;
    humOsc.connect(humFilter);
    subOsc.connect(humFilter);
    humFilter.connect(hum).connect(bus);
    humOsc.start();
    subOsc.start();
    const wind = ctx.createGain();
    wind.gain.value = 0;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.Q.value = 0.6;
    windFilter.frequency.value = 380;
    const windSource = loopingNoise(ctx, engine.white);
    windSource.connect(windFilter).connect(wind).connect(bus);
    return {
      ctx,
      hum,
      humOsc,
      subOsc,
      wind,
      windFilter,
      windSource,
      nodes: [hum, humFilter, humOsc, subOsc, wind, windFilter, windSource],
    };
  } catch {
    return null;
  }
}

function closeBed(bed: Bed) {
  try {
    bed.humOsc.stop();
    bed.subOsc.stop();
    bed.windSource.stop();
  } catch {
    // Already stopped (a closed context).
  }
  for (const n of bed.nodes) {
    try {
      n.disconnect();
    } catch {
      // Already gone.
    }
  }
}

export function createSounds(audio: ResilientAudio): WingworksSounds {
  let enabled = true;
  let bed: Bed | null = null;

  const voice = (): VoiceEngine | null => (enabled ? audio.engine() : null);

  /** The booster roar still playing (it is held for the whole burn). */
  let roar: { voices: VoiceHandle[]; ctx: AudioContext; end: number } | null =
    null;

  function dropBed() {
    if (bed) closeBed(bed);
    bed = null;
  }

  /** Cuts the booster's roar short (a crash, leaving, sound off). */
  function stopRoar() {
    if (!roar) return;
    const r = roar;
    roar = null;
    if (r.ctx.currentTime >= r.end) return;
    for (const v of r.voices) cutVoice(v, r.ctx.currentTime);
  }

  return {
    setEnabled(on) {
      enabled = on;
      if (!on) {
        dropBed();
        stopRoar();
      }
    },

    attach() {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      // A soft, solid click: a low knock and a short dull tick.
      tone(e, {
        type: "sine",
        start: t,
        duration: 0.14,
        freq: 210,
        freqEnd: 95,
        gain: 0.3,
        attack: 0.004,
      });
      noise(e, {
        buffer: e.brown,
        start: t,
        duration: 0.06,
        filter: "bandpass",
        freq: 1100,
        q: 1.2,
        gain: 0.16,
        attack: 0.002,
      });
    },

    remove() {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      // A round pop, rising a little then gone.
      tone(e, {
        type: "sine",
        start: t,
        duration: 0.1,
        freq: 280,
        freqEnd: 520,
        gain: 0.2,
        attack: 0.003,
      });
    },

    tear(speed) {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      const k = Math.min(1, Math.max(0.35, speed / 30));
      // Splintering: chopped noise through a falling band, and a low thud.
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 0.32,
        filter: "bandpass",
        freq: 2200,
        freqEnd: 500,
        q: 0.9,
        gain: 0.26 * k,
        attack: 0.003,
        chop: 0.018,
      });
      tone(e, {
        type: "sine",
        start: t,
        duration: 0.22,
        freq: 140,
        freqEnd: 70,
        gain: 0.22 * k,
        attack: 0.004,
      });
    },

    crash() {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      noise(e, {
        buffer: e.brown,
        start: t,
        duration: 0.7,
        filter: "lowpass",
        freq: 1400,
        freqEnd: 180,
        gain: 0.42,
        attack: 0.004,
      });
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 0.45,
        filter: "bandpass",
        freq: 1800,
        freqEnd: 400,
        q: 0.8,
        gain: 0.2,
        attack: 0.003,
        chop: 0.02,
      });
      tone(e, {
        type: "sine",
        start: t,
        duration: 0.4,
        freq: 120,
        freqEnd: 55,
        gain: 0.3,
        attack: 0.004,
      });
    },

    splash() {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      // A broad wash of water falling back, with a bubbling tail.
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 1.3,
        filter: "lowpass",
        freq: 3400,
        freqEnd: 500,
        gain: 0.3,
        attack: 0.03,
      });
      noise(e, {
        buffer: e.brown,
        start: t,
        duration: 0.5,
        filter: "lowpass",
        freq: 500,
        gain: 0.3,
        attack: 0.01,
      });
      noise(e, {
        buffer: e.white,
        start: t + 0.25,
        duration: 1.1,
        filter: "bandpass",
        freq: 900,
        freqEnd: 1500,
        q: 4,
        gain: 0.07,
        attack: 0.1,
        chop: 0.06,
      });
    },

    touch(sink) {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      const k = Math.min(1, Math.max(0.3, sink / 3));
      tone(e, {
        type: "sine",
        start: t,
        duration: 0.16,
        freq: 130,
        freqEnd: 70,
        gain: 0.22 * k,
        attack: 0.004,
      });
      noise(e, {
        buffer: e.brown,
        start: t,
        duration: 0.12,
        filter: "lowpass",
        freq: 700,
        gain: 0.14 * k,
        attack: 0.003,
      });
    },

    boost(seconds) {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      const d = Math.min(Math.max(seconds, 0.5), 8);
      // A rushing roar (a band of noise, not a buzz) held for the whole
      // burn (chopped finely, so it crackles instead of fading at once),
      // a lighter crackle on top, and a soft whump as it lights.
      // Kept, so a crash or leaving the flight cuts it.
      stopRoar();
      roar = {
        ctx: e.ctx,
        end: t + d + 0.05,
        voices: [
          noise(e, {
            buffer: e.brown,
            start: t,
            duration: d,
            filter: "lowpass",
            freq: 1300,
            freqEnd: 900,
            gain: 0.3,
            attack: 0.06,
            chop: 0.02,
          }),
          noise(e, {
            buffer: e.white,
            start: t,
            duration: d,
            filter: "bandpass",
            freq: 1600,
            q: 0.7,
            gain: 0.09,
            attack: 0.08,
            chop: 0.035,
          }),
        ],
      };
      tone(e, {
        type: "sine",
        start: t,
        duration: 0.35,
        freq: 190,
        freqEnd: 150,
        gain: 0.22,
        attack: 0.01,
      });
    },

    chime() {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      // A fifth up, soft sines with a long tail; nothing below 400 Hz.
      for (const [at, freq] of [
        [0, 660],
        [0.11, 990],
      ] as const) {
        tone(e, {
          type: "sine",
          start: t + at,
          duration: 0.7,
          freq,
          gain: 0.16,
          attack: 0.008,
        });
      }
    },

    star(n: number) {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      // C6, E6, G6: a little climb across the three stars, with a soft
      // octave sparkle on top.
      const freq = [1047, 1319, 1568][Math.max(0, Math.min(2, n - 1))];
      tone(e, {
        type: "sine",
        start: t,
        duration: 0.55,
        freq,
        gain: 0.15,
        attack: 0.006,
      });
      tone(e, {
        type: "sine",
        start: t + 0.04,
        duration: 0.35,
        freq: freq * 2,
        gain: 0.04,
        attack: 0.006,
      });
    },

    chute() {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      // The pack's pop, then cloth snapping and fluttering as it fills.
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 0.09,
        filter: "bandpass",
        freq: 1100,
        q: 1.1,
        gain: 0.3,
        attack: 0.002,
      });
      tone(e, {
        type: "sine",
        start: t,
        duration: 0.12,
        freq: 320,
        freqEnd: 170,
        gain: 0.2,
        attack: 0.003,
      });
      noise(e, {
        buffer: e.white,
        start: t + 0.12,
        duration: 1.5,
        filter: "bandpass",
        freq: 700,
        freqEnd: 420,
        q: 1.6,
        gain: 0.16,
        attack: 0.05,
        chop: 0.05,
      });
      noise(e, {
        buffer: e.brown,
        start: t + 1.25,
        duration: 0.25,
        filter: "lowpass",
        freq: 600,
        gain: 0.22,
        attack: 0.01,
      });
    },

    balloon(on) {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      // Gas hissing in (rising) or out (falling).
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 1.8,
        filter: "bandpass",
        freq: on ? 2400 : 4200,
        freqEnd: on ? 4200 : 1800,
        q: 1.4,
        gain: 0.1,
        attack: 0.12,
      });
    },

    splashSoft() {
      const e = voice();
      if (!e) return;
      const t = e.ctx.currentTime;
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 0.75,
        filter: "lowpass",
        freq: 2600,
        freqEnd: 600,
        gain: 0.16,
        attack: 0.02,
      });
      noise(e, {
        buffer: e.brown,
        start: t,
        duration: 0.3,
        filter: "lowpass",
        freq: 450,
        gain: 0.16,
        attack: 0.01,
      });
    },

    fly(speed01, throttle01) {
      const e = voice();
      if (!e) {
        // Locked, paused, or turned off: nothing is held.
        if (bed && !enabled) dropBed();
        return;
      }
      // A rebuilt context (iOS) leaves the old bed behind: start again.
      if (bed && bed.ctx !== e.ctx) dropBed();
      if (!bed) bed = buildBed(e);
      if (!bed) return;
      const t = e.ctx.currentTime;
      const hz = humPitch(speed01, throttle01);
      bed.humOsc.frequency.setTargetAtTime(hz, t, 0.12);
      bed.subOsc.frequency.setTargetAtTime(hz / 2, t, 0.12);
      bed.hum.gain.setTargetAtTime(0.035 + 0.05 * clamp01(throttle01), t, 0.15);
      const w = windLook(speed01);
      bed.windFilter.frequency.setTargetAtTime(w.freq, t, 0.2);
      bed.wind.gain.setTargetAtTime(w.gain, t, 0.2);
    },

    hush() {
      stopRoar();
      if (!bed) return;
      const e = audio.engine();
      if (e && e.ctx === bed.ctx) {
        // Fade, then free it.
        const b = bed;
        const t = e.ctx.currentTime;
        b.hum.gain.setTargetAtTime(0, t, 0.08);
        b.wind.gain.setTargetAtTime(0, t, 0.08);
        bed = null;
        setTimeout(() => closeBed(b), 600);
      } else {
        dropBed();
      }
    },
  };
}
