import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { CannonSound } from "@/lib/shipwreck/cannons/store";

/**
 * "Fire the cannons!" (the Queen Anne's Revenge): one of her guns, the ball
 * coming down in the sea, a barrel bursting. An iPad's speakers play little
 * below 150 Hz, so the boom's weight is between 150 and 600 Hz, with a
 * sharp crack in front and a long roll behind; the deep tone under it is
 * for headphones. Guns come a third of a second apart, so each is short and
 * the rolls add up. Same peaks as every cue (`VOICE_PEAK_MAX`).
 */
export function playGun(
  e: VoiceEngine,
  sound: CannonSound,
  level: number
): void {
  const t = e.ctx.currentTime + 0.01;
  const l = Math.min(1, Math.max(0, level));
  // No two guns quite alike.
  const p = 0.9 + 0.22 * Math.random();
  if (sound === "boom") {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.09,
      filter: "bandpass",
      freq: 1500 * p,
      freqEnd: 500,
      q: 0.6,
      gain: 0.1 * l,
      attack: 0.002,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 0.75,
      filter: "lowpass",
      freq: 900 * p,
      freqEnd: 170,
      gain: 0.1 * l,
      attack: 0.004,
    });
    tone(e, {
      type: "triangle",
      start: t,
      duration: 0.5,
      freq: 250 * p,
      freqEnd: 120,
      gain: 0.1 * l,
      attack: 0.004,
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.8,
      freq: 92 * p,
      freqEnd: 44,
      gain: 0.09 * l,
      attack: 0.006,
    });
    noise(e, {
      buffer: e.brown,
      start: t + 0.18,
      duration: 2.2,
      filter: "bandpass",
      freq: 300 * p,
      freqEnd: 150,
      q: 0.5,
      gain: 0.05 * l,
      attack: 0.2,
    });
    return;
  }
  if (sound === "squawk") {
    // "Raaawk! Rak!": a hoarse voice breaking downward, with breath in it.
    for (const [dt, len, f, g] of [
      [0, 0.34, 1150, 0.07],
      [0.42, 0.13, 1350, 0.055],
      [0.6, 0.16, 1250, 0.05],
    ] as const) {
      tone(e, {
        type: "sawtooth",
        start: t + dt,
        duration: len,
        freq: f * p,
        freqEnd: f * 0.62 * p,
        gain: g * 0.55 * l,
        attack: 0.02,
      });
      tone(e, {
        type: "square",
        start: t + dt,
        duration: len,
        freq: f * 1.06 * p,
        freqEnd: f * 0.7 * p,
        gain: g * 0.3 * l,
        attack: 0.02,
      });
      noise(e, {
        buffer: e.white,
        start: t + dt,
        duration: len,
        filter: "bandpass",
        freq: 2700 * p,
        freqEnd: 1700,
        q: 2.2,
        gain: g * l,
        attack: 0.015,
      });
    }
    return;
  }
  // The ball in the sea: a slap and the water falling back.
  noise(e, {
    buffer: e.white,
    start: t,
    duration: 0.45,
    filter: "bandpass",
    freq: 900 * p,
    freqEnd: 2400,
    q: 0.7,
    gain: 0.045 * l,
    attack: 0.02,
  });
  if (sound !== "burst") return;
  // Staves flying: a woody crack, and three clatters after it.
  for (const [dt, f, g] of [
    [0, 520, 0.09],
    [0.07, 760, 0.06],
    [0.16, 640, 0.045],
    [0.29, 880, 0.03],
  ] as const) {
    tone(e, {
      type: "triangle",
      start: t + dt,
      duration: 0.07,
      freq: f * p,
      freqEnd: f * 0.6,
      gain: g * l,
      attack: 0.002,
    });
    noise(e, {
      buffer: e.white,
      start: t + dt,
      duration: 0.06,
      filter: "bandpass",
      freq: f * 2.6,
      q: 1.4,
      gain: g * 0.7 * l,
      attack: 0.002,
    });
  }
}
