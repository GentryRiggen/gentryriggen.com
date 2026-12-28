import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { Cue } from "./cues";

/**
 * One synthesised voice per cue: filtered noise and low tones. Every voice
 * is short-lived, disconnects itself and peaks at no more than
 * `VOICE_PEAK_MAX`; cues play through a sub-bus at `CUE_BUS_LEVEL`, so even
 * the breakup, plunge, thud and rush over every bed stay under 0.3 at the
 * output (after the kit's 0.8 master). Nothing
 * here imitates a person.
 */
type Voice = (e: VoiceEngine, t: number, level: number) => void;

/** The loudest any one voice of a cue gets. */
export const VOICE_PEAK_MAX = 0.1;
/** The cues' sub-bus level (the beds play at full on the night bus). */
export const CUE_BUS_LEVEL = 0.45;

const VOICES: Record<Cue, Voice> = {
  scrape(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 6,
      filter: "bandpass",
      freq: 320,
      freqEnd: 170,
      q: 2,
      gain: 0.09 * l,
      attack: 0.4,
      chop: 0.05,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 6,
      filter: "lowpass",
      freq: 140,
      gain: 0.1 * l,
      attack: 0.3,
    });
    tone(e, {
      type: "sawtooth",
      start: t,
      duration: 5,
      freq: 62,
      freqEnd: 44,
      gain: 0.05 * l,
      attack: 0.5,
      filter: { type: "lowpass", freq: 200, q: 1 },
    });
  },
  rocket(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 1.4,
      filter: "bandpass",
      freq: 600,
      freqEnd: 3200,
      q: 1.5,
      gain: 0.08 * l,
      attack: 0.15,
    });
    noise(e, {
      buffer: e.white,
      start: t + 1.4,
      duration: 0.25,
      filter: "highpass",
      freq: 1800,
      gain: 0.09 * l,
    });
    tone(e, {
      type: "sine",
      start: t + 1.4,
      duration: 0.2,
      freq: 220,
      freqEnd: 60,
      gain: 0.08 * l,
    });
  },
  davit(e, t, l) {
    for (let k = 0; k < 3; k += 1) {
      tone(e, {
        type: "sawtooth",
        start: t + k * 0.35,
        duration: 0.45,
        freq: 85 + k * 9,
        freqEnd: 105 + k * 9,
        gain: 0.05 * l,
        attack: 0.08,
        filter: { type: "bandpass", freq: 420, q: 8 },
      });
    }
  },
  creak(e, t, l) {
    const dur = 0.9 + l * 0.8;
    tone(e, {
      type: "sawtooth",
      start: t,
      duration: dur,
      freq: 52 + l * 20,
      freqEnd: 70 + l * 40,
      gain: 0.03 + 0.07 * l,
      attack: 0.15,
      filter: { type: "bandpass", freq: 170 + l * 120, q: 10 },
    });
    if (l > 0.5)
      tone(e, {
        type: "sine",
        start: t,
        duration: dur,
        freq: 46,
        freqEnd: 38,
        gain: 0.07 * l,
        attack: 0.2,
      });
  },
  creakFar(e, t, l) {
    tone(e, {
      type: "sawtooth",
      start: t,
      duration: 1.6,
      freq: 48,
      freqEnd: 40,
      gain: 0.05 * l,
      attack: 0.4,
      filter: { type: "bandpass", freq: 110, q: 8 },
    });
  },
  rush(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 3,
      filter: "lowpass",
      freq: 500,
      freqEnd: 1800,
      gain: 0.1 * l,
      attack: 0.8,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 3,
      filter: "lowpass",
      freq: 220,
      gain: 0.1 * l,
      attack: 0.6,
    });
  },
  funnel(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 1.2,
      filter: "bandpass",
      freq: 1200,
      freqEnd: 400,
      q: 1,
      gain: 0.09 * l,
      chop: 0.03,
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: 1,
      freq: 80,
      freqEnd: 35,
      gain: 0.09 * l,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.7,
      duration: 1.5,
      filter: "highpass",
      freq: 1500,
      freqEnd: 4000,
      gain: 0.08 * l,
      attack: 0.05,
    });
  },
  powerDown(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.7,
      freq: 120,
      freqEnd: 38,
      gain: 0.08 * l,
    });
  },
  breakup(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 4,
      filter: "bandpass",
      freq: 420,
      freqEnd: 240,
      q: 3,
      gain: 0.09 * l,
      attack: 0.1,
      chop: 0.04,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 5,
      filter: "lowpass",
      freq: 150,
      gain: 0.09 * l,
    });
    for (const at of [0, 0.9, 2]) {
      tone(e, {
        type: "sine",
        start: t + at,
        duration: 1.5,
        freq: 62,
        freqEnd: 30,
        gain: 0.09 * l,
      });
    }
  },
  plunge(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 5,
      filter: "lowpass",
      freq: 800,
      freqEnd: 2500,
      gain: 0.1 * l,
      attack: 1.5,
    });
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 5,
      filter: "bandpass",
      freq: 500,
      freqEnd: 900,
      q: 4,
      gain: 0.06 * l,
      attack: 0.8,
      chop: 0.08,
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: 5,
      freq: 45,
      gain: 0.08 * l,
      attack: 1,
    });
  },
  // Heard from the water around her: a low, muffled thud, no crack.
  torpedo(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 1.1,
      freq: 58,
      freqEnd: 28,
      gain: 0.1 * l,
      attack: 0.03,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 1.6,
      filter: "lowpass",
      freq: 90,
      gain: 0.09 * l,
      attack: 0.02,
    });
  },
  // The second explosion: deeper and longer, then a settling rumble.
  boom(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 2.6,
      freq: 44,
      freqEnd: 22,
      gain: 0.1 * l,
      attack: 0.05,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 4.5,
      filter: "lowpass",
      freq: 100,
      freqEnd: 60,
      gain: 0.1 * l,
      attack: 0.06,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.1,
      duration: 3,
      filter: "lowpass",
      freq: 260,
      freqEnd: 120,
      gain: 0.05 * l,
      attack: 0.2,
      chop: 0.06,
    });
  },
  // The Britannic's mine: one deep, short thump, shorter than the
  // torpedo's, with a quick low rumble behind it.
  mine(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.8,
      freq: 52,
      freqEnd: 24,
      gain: 0.1 * l,
      attack: 0.02,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 1.1,
      filter: "lowpass",
      freq: 80,
      freqEnd: 50,
      gain: 0.09 * l,
      attack: 0.015,
    });
  },
  // Her whistle at 9:00: two long, low blasts of a steam whistle (a deep
  // horn, about 3.5 s each with a pause between), not a voice.
  whistle(e, t, l) {
    for (const k of [0, 5.5]) {
      for (const [f, g] of [
        [110, 0.05],
        [165, 0.03],
        [220, 0.015],
      ] as const)
        tone(e, {
          type: "sawtooth",
          start: t + k,
          duration: 3.5,
          freq: f,
          freqEnd: f * 0.98,
          gain: g * l,
          attack: 0.25,
          filter: { type: "lowpass", freq: 600, q: 0.8 },
        });
    }
  },
  // The Carpathia's torpedo: a hard double thud (two blows a heartbeat
  // apart) with a short low rumble under them.
  hardHit(e, t, l) {
    for (const k of [0, 0.35])
      tone(e, {
        type: "sine",
        start: t + k,
        duration: 0.7,
        freq: 62,
        freqEnd: 30,
        gain: 0.1 * l,
        attack: 0.012,
      });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 1.8,
      filter: "lowpass",
      freq: 95,
      freqEnd: 55,
      gain: 0.09 * l,
      attack: 0.015,
    });
  },
  // Her going down (bow first; stern first in a What-if): one long groan of the hull, air and water
  // rushing as the bow goes, then it fades to quiet.
  bowDown(e, t, l) {
    tone(e, {
      type: "sawtooth",
      start: t,
      duration: 9,
      freq: 48,
      freqEnd: 30,
      gain: 0.07 * l,
      attack: 1.5,
      filter: { type: "bandpass", freq: 150, q: 9 },
    });
    noise(e, {
      buffer: e.white,
      start: t + 1,
      duration: 8,
      filter: "lowpass",
      freq: 600,
      freqEnd: 2200,
      gain: 0.09 * l,
      attack: 2.5,
    });
    noise(e, {
      buffer: e.brown,
      start: t + 1,
      duration: 8,
      filter: "lowpass",
      freq: 200,
      freqEnd: 90,
      gain: 0.1 * l,
      attack: 2,
    });
  },
  // A gull, far off: a thin whistle that rises, falls and fades. A bird
  // on the wind, not a voice.
  gull(e, t, l) {
    for (const [k, f] of [
      [0, 1500],
      [0.45, 1750],
    ] as const) {
      tone(e, {
        type: "sine",
        start: t + k,
        duration: 0.5,
        freq: f,
        freqEnd: f * 0.75,
        gain: 0.012 * l,
        attack: 0.12,
        filter: { type: "bandpass", freq: 1700, q: 3 },
      });
    }
  },
  splash(e, t, l) {
    // Going in: a bright rush of water falling to a low churn, and a few
    // drips after.
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.7,
      filter: "bandpass",
      freq: 2400,
      freqEnd: 500,
      q: 0.8,
      gain: 0.09 * l,
      attack: 0.01,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 1.3,
      filter: "lowpass",
      freq: 420,
      freqEnd: 160,
      gain: 0.08 * l,
      attack: 0.04,
    });
    for (let k = 0; k < 3; k += 1) {
      tone(e, {
        type: "sine",
        start: t + 0.45 + k * 0.22,
        duration: 0.09,
        freq: 900 + k * 260,
        freqEnd: 1500 + k * 300,
        gain: 0.025 * l,
        attack: 0.005,
      });
    }
  },
  // Somebody going in: a round "plunk", deeper for a bigger splash, the
  // water thrown up, and its patter coming down again.
  plunk(e, t, l) {
    const size = Math.min(1.4, l);
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.22,
      freq: 560 - 190 * size,
      freqEnd: 210 - 60 * size,
      gain: 0.1 * l,
      attack: 0.004,
    });
    // The bubble closing over them.
    tone(e, {
      type: "sine",
      start: t + 0.13,
      duration: 0.12,
      freq: 330 - 90 * size,
      freqEnd: 760 - 200 * size,
      gain: 0.06 * l,
      attack: 0.01,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.02,
      duration: 0.35 + 0.25 * size,
      filter: "bandpass",
      freq: 2700,
      freqEnd: 800,
      q: 0.7,
      gain: 0.1 * l,
      attack: 0.012,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.45,
      duration: 0.4 + 0.2 * size,
      filter: "bandpass",
      freq: 3400,
      freqEnd: 1900,
      q: 1.2,
      gain: 0.03 * l,
      attack: 0.12,
    });
  },
  // A big storm swell passing under her: a slow low swell of sea.
  // The Vasa's salute: one gun across the harbour, a short hard bang and
  // its roll back off the shores.
  cannon(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.35,
      filter: "lowpass",
      freq: 1800,
      freqEnd: 300,
      gain: 0.09 * l,
      attack: 0.005,
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: 1.2,
      freq: 70,
      freqEnd: 34,
      gain: 0.1 * l,
      attack: 0.01,
    });
    noise(e, {
      buffer: e.brown,
      start: t + 0.25,
      duration: 3.5,
      filter: "lowpass",
      freq: 160,
      freqEnd: 70,
      gain: 0.06 * l,
      attack: 0.3,
    });
  },
  // A gust: the wind rising through her rigging and over the water, then
  // easing.
  gust(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 7,
      filter: "bandpass",
      freq: 420,
      freqEnd: 900,
      q: 0.9,
      gain: 0.05 * l,
      attack: 2.2,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.8,
      duration: 6,
      filter: "bandpass",
      freq: 1500,
      freqEnd: 2200,
      q: 4,
      gain: 0.015 * l,
      attack: 2,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 7,
      filter: "lowpass",
      freq: 220,
      gain: 0.05 * l,
      attack: 2.4,
    });
  },
  swell(e, t, l) {
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 5,
      filter: "lowpass",
      freq: 170,
      gain: 0.06 * l,
      attack: 1.4,
    });
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 4,
      filter: "bandpass",
      freq: 480,
      freqEnd: 260,
      q: 0.8,
      gain: 0.02 * l,
      attack: 1.5,
    });
  },
  // A hatch cover giving way: a dull steel knock, then water pouring in.
  hatch(e, t, l) {
    tone(e, {
      type: "triangle",
      start: t,
      duration: 0.5,
      freq: 210,
      freqEnd: 150,
      gain: 0.04 * l,
      filter: { type: "lowpass", freq: 500, q: 1 },
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.7,
      freq: 80,
      freqEnd: 42,
      gain: 0.07 * l,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.1,
      duration: 1.4,
      filter: "bandpass",
      freq: 420,
      freqEnd: 260,
      q: 0.9,
      gain: 0.05 * l,
      attack: 0.15,
    });
  },
  // A big sea of a wave group breaking over her.
  waveCrash(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 2.4,
      filter: "lowpass",
      freq: 1000,
      freqEnd: 260,
      gain: 0.08 * l,
      attack: 0.25,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 2.6,
      filter: "lowpass",
      freq: 150,
      gain: 0.1 * l,
      attack: 0.2,
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: 1,
      freq: 62,
      freqEnd: 34,
      gain: 0.07 * l,
    });
  },
  // A formation of propeller planes flying over: two detuned low engine
  // buzzes swelling in and falling in pitch as they pass (no guns).
  planes(e, t, l) {
    for (const [f0, f1, d] of [
      [118, 92, 0],
      [124, 97, 9],
    ] as const)
      tone(e, {
        type: "sawtooth",
        start: t,
        duration: 8,
        freq: f0,
        freqEnd: f1,
        detune: d,
        gain: 0.035 * l,
        attack: 3.2,
        filter: { type: "lowpass", freq: 700, freqEnd: 380, q: 1.2 },
      });
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 8,
      filter: "bandpass",
      freq: 260,
      freqEnd: 190,
      q: 2.5,
      gain: 0.03 * l,
      attack: 3,
      chop: 0.03,
    });
  },
  // A bomb falling: a whistle dropping in pitch, then a deep splash.
  bombFall(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 1.5,
      freq: 1500,
      freqEnd: 520,
      gain: 0.035 * l,
      attack: 0.6,
    });
    tone(e, {
      type: "sine",
      start: t + 1.5,
      duration: 1.1,
      freq: 64,
      freqEnd: 30,
      gain: 0.09 * l,
    });
    noise(e, {
      buffer: e.brown,
      start: t + 1.5,
      duration: 1.8,
      filter: "lowpass",
      freq: 260,
      freqEnd: 120,
      gain: 0.09 * l,
    });
    noise(e, {
      buffer: e.white,
      start: t + 1.55,
      duration: 2.2,
      filter: "lowpass",
      freq: 1800,
      freqEnd: 400,
      gain: 0.05 * l,
      attack: 0.1,
    });
  },
  thud(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.9,
      freq: 70,
      freqEnd: 30,
      gain: 0.1 * l,
    });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 1.2,
      filter: "lowpass",
      freq: 120,
      gain: 0.09 * l,
    });
  },
  // The $1 Yacht's till: a clunk of the keys, then two bright bells.
  chaChing(e, t, l) {
    for (const [k, g] of [
      [0, 0.06],
      [0.11, 0.05],
    ] as const)
      noise(e, {
        buffer: e.white,
        start: t + k,
        duration: 0.06,
        filter: "bandpass",
        freq: 1900,
        q: 2,
        gain: g * l,
        attack: 0.002,
      });
    for (const [k, freq, g] of [
      [0.2, 2093, 0.05],
      [0.2, 3136, 0.025],
      [0.34, 2637, 0.055],
      [0.34, 3951, 0.025],
    ] as const)
      tone(e, {
        type: "sine",
        start: t + k,
        duration: 1.1,
        freq,
        gain: g * l,
        attack: 0.004,
      });
  },
  // The yellow crane letting her down: a rusty, rising and falling squeak
  // over its motor.
  craneCreak(e, t, l) {
    for (const [k, from, to] of [
      [0, 420, 560],
      [0.75, 540, 390],
    ] as const)
      tone(e, {
        type: "sawtooth",
        start: t + k,
        duration: 0.8,
        freq: from,
        freqEnd: to,
        gain: 0.035 * l,
        attack: 0.12,
        filter: { type: "bandpass", freq: from * 2, q: 9 },
      });
    tone(e, {
      type: "sawtooth",
      start: t,
      duration: 1.8,
      freq: 64,
      freqEnd: 58,
      gain: 0.04 * l,
      attack: 0.3,
      filter: { type: "lowpass", freq: 260, q: 0.8 },
    });
  },
  // One drip into a puddle, its pitch by how loud it is (no two alike).
  drip(e, t, l) {
    const freq = 780 + 700 * ((l * 7.3) % 1);
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.09,
      freq,
      freqEnd: freq * 1.7,
      gain: 0.05 * l,
      attack: 0.003,
    });
    tone(e, {
      type: "sine",
      start: t + 0.13,
      duration: 0.07,
      freq: freq * 1.3,
      freqEnd: freq * 2,
      gain: 0.016 * l,
      attack: 0.003,
    });
  },
  // One soft glug: a bubble coming up through water.
  bubble(e, t, l) {
    const freq = 130 + 70 * ((l * 5.7) % 1);
    for (const [k, g] of [
      [0, 0.07],
      [0.24, 0.045],
    ] as const)
      tone(e, {
        type: "sine",
        start: t + k,
        duration: 0.22,
        freq: freq * (1 + k),
        freqEnd: freq * (2.3 + k),
        gain: g * l,
        attack: 0.02,
      });
  },
  // The last of her going under: one enormous GLUG.
  gulp(e, t, l) {
    for (const [k, from, to, d, g] of [
      [0, 210, 90, 0.35, 0.07],
      [0.42, 190, 80, 0.35, 0.075],
      [0.9, 260, 48, 0.9, 0.1],
    ] as const)
      tone(e, {
        type: "sine",
        start: t + k,
        duration: d,
        freq: from,
        freqEnd: to,
        gain: g * l,
        attack: 0.02,
      });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 2.2,
      filter: "lowpass",
      freq: 520,
      freqEnd: 120,
      gain: 0.07 * l,
      attack: 0.08,
    });
  },
  // The air left in her coming up all at once: a burp of bubbles.
  burp(e, t, l) {
    tone(e, {
      type: "sawtooth",
      start: t,
      duration: 0.75,
      freq: 74,
      freqEnd: 52,
      gain: 0.06 * l,
      attack: 0.03,
      filter: { type: "lowpass", freq: 420, freqEnd: 190, q: 4 },
    });
    for (let k = 0; k < 10; k += 1) {
      const u = (k * 0.618) % 1;
      tone(e, {
        type: "sine",
        start: t + 0.15 + k * 0.13 + u * 0.06,
        duration: 0.12,
        freq: 240 + 260 * u + k * 18,
        freqEnd: 520 + 520 * u + k * 30,
        gain: (0.05 - k * 0.0035) * l,
        attack: 0.01,
      });
    }
  },
  // All five safe: a little clapping and three party toots going up.
  cheer(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 2,
      filter: "bandpass",
      freq: 1900,
      q: 0.8,
      gain: 0.05 * l,
      attack: 0.25,
      chop: 0.034,
    });
    for (const [k, freq, d] of [
      [0.1, 523, 0.16],
      [0.32, 659, 0.16],
      [0.54, 784, 0.45],
    ] as const)
      tone(e, {
        type: "square",
        start: t + k,
        duration: d,
        freq,
        freqEnd: freq * 1.03,
        gain: 0.028 * l,
        attack: 0.015,
        filter: { type: "lowpass", freq: 2400, q: 0.7 },
      });
  },
  // The Carnival Triumph's toilets stopping: a slow, silly glug, four
  // falling bubbles over a gurgle.
  glug(e, t, l) {
    for (let k = 0; k < 4; k += 1)
      tone(e, {
        type: "sine",
        start: t + k * 0.55,
        duration: 0.32,
        freq: 340 - k * 40,
        freqEnd: 120 - k * 12,
        gain: 0.07 * l,
        attack: 0.02,
      });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 2.6,
      filter: "lowpass",
      freq: 260,
      freqEnd: 120,
      gain: 0.05 * l,
      attack: 0.1,
      chop: 0.09,
    });
  },
  // Her tow line parting: a sharp crack and a falling, wobbling twang.
  twang(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.12,
      filter: "highpass",
      freq: 1800,
      gain: 0.09 * l,
      attack: 0.002,
    });
    tone(e, {
      type: "sawtooth",
      start: t + 0.01,
      duration: 1.4,
      freq: 190,
      freqEnd: 70,
      gain: 0.06 * l,
      attack: 0.005,
      filter: { type: "lowpass", freq: 1400, freqEnd: 260, q: 6 },
    });
    tone(e, {
      type: "sine",
      start: t + 0.01,
      duration: 1.1,
      freq: 96,
      freqEnd: 48,
      detune: 30,
      gain: 0.06 * l,
      attack: 0.005,
    });
  },
  // A tug's horn: two short, bright blasts (higher than a liner's).
  tugHorn(e, t, l) {
    for (const k of [0, 1.5])
      for (const [f, g] of [
        [233, 0.05],
        [349, 0.03],
        [466, 0.012],
      ] as const)
        tone(e, {
          type: "sawtooth",
          start: t + k,
          duration: 1.1,
          freq: f,
          freqEnd: f * 0.99,
          gain: g * l,
          attack: 0.06,
          filter: { type: "lowpass", freq: 1100, q: 0.8 },
        });
  },
  // The Felicity Ace's car alarms, far off inside her steel decks. One
  // that goes wee-oo wee-oo, its pitch by how near it is (its level).
  alarmWee(e, t, l) {
    for (let k = 0; k < 6; k += 1)
      tone(e, {
        type: "square",
        start: t + k * 0.28,
        duration: 0.27,
        freq: (k % 2 === 0 ? 620 : 930) * (0.85 + 0.35 * l),
        freqEnd: (k % 2 === 0 ? 930 : 620) * (0.85 + 0.35 * l),
        gain: 0.022 * l,
        attack: 0.02,
        filter: { type: "bandpass", freq: 1200, q: 0.9 },
      });
  },
  // One that just honks: honk, honk, honk.
  alarmHonk(e, t, l) {
    for (let k = 0; k < 3; k += 1)
      for (const [f, g] of [
        [392, 0.026],
        [494, 0.022],
      ] as const)
        tone(e, {
          type: "sawtooth",
          start: t + k * 0.42,
          duration: 0.26,
          freq: f * (0.8 + 0.45 * l),
          gain: g * l,
          attack: 0.012,
          filter: { type: "lowpass", freq: 1500, q: 1.2 },
        });
  },
  // One that chirps very fast, and sags at the end: its battery is tired.
  alarmChirp(e, t, l) {
    for (let k = 0; k < 8; k += 1)
      tone(e, {
        type: "square",
        start: t + k * 0.12,
        duration: 0.07,
        freq: (1500 - k * 45) * (0.8 + 0.4 * l),
        freqEnd: (1500 - k * 90) * (0.8 + 0.4 * l),
        gain: 0.016 * l,
        attack: 0.005,
        filter: { type: "bandpass", freq: 1700, q: 1.2 },
      });
  },
  // A tyre going pop: a soft cork and a little puff of air after it.
  tyrePop(e, t, l) {
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.16,
      freq: 260,
      freqEnd: 70,
      gain: 0.08 * l,
      attack: 0.003,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.02,
      duration: 0.45,
      filter: "bandpass",
      freq: 2600,
      freqEnd: 900,
      q: 0.8,
      gain: 0.03 * l,
      attack: 0.01,
    });
  },
  // Home at the pier: clapping (chopped bright noise swelling and dying)
  // and two party toots. No voices.
  applause(e, t, l) {
    for (const [f, chop, g] of [
      [2200, 0.028, 0.07],
      [1100, 0.041, 0.05],
    ] as const)
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 4.5,
        filter: "bandpass",
        freq: f,
        q: 0.8,
        gain: g * l,
        attack: 0.7,
        chop,
      });
    for (const [k, f] of [
      [0.9, 523],
      [1.3, 659],
    ] as const)
      tone(e, {
        type: "square",
        start: t + k,
        duration: 0.35,
        freq: f,
        freqEnd: f * 1.04,
        gain: 0.025 * l,
        attack: 0.02,
        filter: { type: "lowpass", freq: 2400, q: 0.7 },
      });
  },
  // The Endurance's month in the ice. The floe's pistol-like crack [S]:
  // a sharp snap with a short ringing tail across the ice.
  crack(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.09,
      filter: "highpass",
      freq: 1400,
      gain: 0.07 * l,
    });
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.7,
      filter: "bandpass",
      freq: 900,
      freqEnd: 500,
      q: 6,
      gain: 0.03 * l,
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.25,
      freq: 120,
      freqEnd: 60,
      gain: 0.05 * l,
    });
  },
  // Her timbers groaning under the squeeze: a long, low, slow creak.
  timbers(e, t, l) {
    tone(e, {
      type: "sawtooth",
      start: t,
      duration: 2.2 + l,
      freq: 40 + l * 12,
      freqEnd: 58 + l * 22,
      gain: 0.03 + 0.05 * l,
      attack: 0.5,
      filter: { type: "bandpass", freq: 130 + l * 90, q: 9 },
    });
  },
  // A mast coming down: splintering wood, then the thump on the floe.
  mastCrash(e, t, l) {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.8,
      filter: "bandpass",
      freq: 1600,
      freqEnd: 700,
      q: 1.5,
      gain: 0.06 * l,
      chop: 0.04,
    });
    noise(e, {
      buffer: e.brown,
      start: t + 0.5,
      duration: 1.3,
      filter: "lowpass",
      freq: 180,
      gain: 0.09 * l,
    });
    tone(e, {
      type: "sine",
      start: t + 0.5,
      duration: 0.8,
      freq: 64,
      freqEnd: 34,
      gain: 0.08 * l,
    });
  },
  // An emperor penguin's call, far off and soft: a short trumpeting
  // warble, two notes rising.
  penguin(e, t, l) {
    for (const [k, f] of [
      [0, 520],
      [0.32, 610],
      [0.62, 560],
    ] as const)
      tone(e, {
        type: "triangle",
        start: t + k,
        duration: 0.28,
        freq: f,
        freqEnd: f * 1.12,
        gain: 0.014 * l,
        attack: 0.05,
        filter: { type: "bandpass", freq: 700, q: 2 },
      });
  },
  // A steel box crashing down on others: a clang of close, unmusical
  // partials over a bang and a scrape. Kept over 200 Hz for small speakers.
  boxClank(e, t, l) {
    const f = 270 + 130 * Math.random();
    for (const [k, g, d] of [
      [1, 0.05, 0.9],
      [1.47, 0.04, 0.7],
      [2.09, 0.03, 0.5],
      [3.56, 0.018, 0.3],
    ] as const)
      tone(e, {
        type: "triangle",
        start: t,
        duration: d,
        freq: f * k,
        freqEnd: f * k * 0.97,
        gain: g * l,
        attack: 0.003,
      });
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 0.35,
      filter: "lowpass",
      freq: 900,
      freqEnd: 260,
      gain: 0.09 * l,
      attack: 0.004,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.08,
      duration: 0.7,
      filter: "bandpass",
      freq: 1500,
      freqEnd: 700,
      q: 3,
      gain: 0.022 * l,
      attack: 0.05,
      chop: 0.03,
    });
  },
  // A million plastic bricks pouring out: bright chopped clatter in three
  // bands that swells and trickles away, with single bricks on top.
  toyRattle(e, t, l) {
    for (const [f, chop, g, q] of [
      [1900, 0.016, 0.07, 1.4],
      [3300, 0.023, 0.055, 2],
      [5200, 0.031, 0.03, 2.5],
    ] as const)
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 6,
        filter: "bandpass",
        freq: f,
        q,
        gain: g * l,
        attack: 0.35,
        chop,
      });
    for (let i = 0; i < 16; i += 1)
      tone(e, {
        type: "triangle",
        start: t + 0.2 + 5.4 * Math.random() ** 0.8,
        duration: 0.05,
        freq: 1300 + 1500 * Math.random(),
        gain: 0.03 * l,
        attack: 0.002,
      });
  },
  // A bath duck, squeezed: up with a squeak, and a smaller one let go.
  duckSqueak(e, t, l) {
    const f = 820 + 380 * Math.random();
    for (const [k, a, b, d, g] of [
      [0, 1, 1.65, 0.13, 0.045],
      [0.16, 1.45, 0.95, 0.11, 0.03],
    ] as const)
      tone(e, {
        type: "sawtooth",
        start: t + k,
        duration: d,
        freq: f * a,
        freqEnd: f * b,
        gain: g * l,
        attack: 0.015,
        filter: { type: "bandpass", freq: f * 1.9, q: 1.6 },
      });
  },
};

export function playCue(engine: VoiceEngine, cue: Cue, level: number) {
  VOICES[cue](engine, engine.ctx.currentTime + 0.02, level);
}
