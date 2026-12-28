import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { CannonSound, KrakenSound } from "@/lib/shipwreck/cannons/store";

function isKraken(sound: CannonSound): sound is KrakenSound {
  return sound.startsWith("kraken-");
}

/**
 * The kraken: a groan too low for any animal you know, water heaving, her
 * timbers creaking in its grip, a ball thudding into wet flesh, an arm
 * slapping down. Weight at 150 to 600 Hz for an iPad's speakers, as the
 * guns'; spooky, never a scream.
 */
function playKraken(e: VoiceEngine, sound: KrakenSound, level: number): void {
  const t = e.ctx.currentTime + 0.01;
  const l = Math.min(1, Math.max(0, level));
  const p = 0.92 + 0.16 * Math.random();
  switch (sound) {
    case "kraken-groan":
      // Two voices a hair apart, rising and sinking away.
      for (const [f, to, g] of [
        [108, 74, 0.075],
        [111.5, 75.5, 0.06],
        [217, 146, 0.04],
      ] as const)
        tone(e, {
          type: "sawtooth",
          start: t,
          duration: 2.6,
          freq: f * p,
          freqEnd: to * p,
          gain: g * 0.55 * l,
          attack: 0.55,
        });
      noise(e, {
        buffer: e.brown,
        start: t + 0.1,
        duration: 2.8,
        filter: "bandpass",
        freq: 330 * p,
        freqEnd: 170,
        q: 1.6,
        gain: 0.09 * l,
        attack: 0.7,
      });
      return;
    case "kraken-bubbles":
      for (let i = 0; i < 16; i += 1) {
        const at = t + i * 0.24 + Math.random() * 0.18;
        const f = 190 + 260 * Math.random();
        tone(e, {
          type: "sine",
          start: at,
          duration: 0.09 + 0.09 * Math.random(),
          freq: f,
          freqEnd: f * 1.9,
          gain: 0.045 * l,
          attack: 0.012,
        });
      }
      return;
    case "kraken-rise":
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 1.7,
        filter: "bandpass",
        freq: 480 * p,
        freqEnd: 1500,
        q: 0.6,
        gain: 0.05 * l,
        attack: 0.25,
      });
      noise(e, {
        buffer: e.brown,
        start: t,
        duration: 1.1,
        filter: "lowpass",
        freq: 620 * p,
        freqEnd: 200,
        gain: 0.08 * l,
        attack: 0.12,
      });
      return;
    case "kraken-creak":
      // Old oak under a strain: a ratchet of small dry knocks.
      for (let i = 0; i < 9; i += 1)
        tone(e, {
          type: "sawtooth",
          start: t + i * (0.075 + 0.012 * i),
          duration: 0.05,
          freq: (300 + 16 * i) * p,
          freqEnd: 210 * p,
          gain: 0.032 * l,
          attack: 0.004,
        });
      return;
    case "kraken-thud":
      tone(e, {
        type: "triangle",
        start: t,
        duration: 0.22,
        freq: 260 * p,
        freqEnd: 120,
        gain: 0.1 * l,
        attack: 0.003,
      });
      noise(e, {
        buffer: e.brown,
        start: t,
        duration: 0.3,
        filter: "lowpass",
        freq: 800 * p,
        freqEnd: 240,
        gain: 0.09 * l,
        attack: 0.004,
      });
      return;
    case "kraken-slap":
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 0.14,
        filter: "bandpass",
        freq: 900 * p,
        freqEnd: 420,
        q: 0.5,
        gain: 0.1 * l,
        attack: 0.002,
      });
      noise(e, {
        buffer: e.brown,
        start: t,
        duration: 0.7,
        filter: "lowpass",
        freq: 700 * p,
        freqEnd: 180,
        gain: 0.1 * l,
        attack: 0.004,
      });
      noise(e, {
        buffer: e.white,
        start: t + 0.12,
        duration: 1.9,
        filter: "bandpass",
        freq: 1300 * p,
        freqEnd: 2600,
        q: 0.5,
        gain: 0.045 * l,
        attack: 0.22,
      });
      return;
    case "kraken-whistle":
      // A steam whistle: three deep notes at once, and the steam in them.
      for (const [f, g] of [
        [196, 0.075],
        [247, 0.06],
        [294, 0.05],
      ] as const) {
        tone(e, {
          type: "triangle",
          start: t,
          duration: 1.6,
          freq: f * 0.97,
          freqEnd: f,
          gain: g * l,
          attack: 0.12,
        });
        tone(e, {
          type: "sawtooth",
          start: t,
          duration: 1.55,
          freq: f * 1.003,
          freqEnd: f,
          gain: g * 0.14 * l,
          attack: 0.16,
        });
      }
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 1.7,
        filter: "bandpass",
        freq: 1700,
        freqEnd: 1300,
        q: 0.7,
        gain: 0.02 * l,
        attack: 0.08,
      });
      return;
    case "kraken-rocket":
      // Whoosh: up and away (its bang is a gun's).
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 1.05,
        filter: "bandpass",
        freq: 700 * p,
        freqEnd: 2900,
        q: 0.9,
        gain: 0.06 * l,
        attack: 0.05,
      });
      return;
    case "kraken-hose":
      // Big water: a rush with a rumble under it, and it patters away.
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 3.1,
        filter: "bandpass",
        freq: 900 * p,
        freqEnd: 1500,
        q: 0.5,
        gain: 0.06 * l,
        attack: 0.3,
      });
      noise(e, {
        buffer: e.brown,
        start: t,
        duration: 2.9,
        filter: "lowpass",
        freq: 520 * p,
        freqEnd: 380,
        gain: 0.08 * l,
        attack: 0.35,
      });
      return;
  }
}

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
  if (isKraken(sound)) {
    playKraken(e, sound, level);
    return;
  }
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
