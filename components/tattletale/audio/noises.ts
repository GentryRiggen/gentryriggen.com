import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { UseId } from "@/lib/tattletale/types";

/** Every small sound in the house, made on the spot: wood, cloth, water, wool. */

export type Recipe = (e: VoiceEngine, t: number) => void;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const knock = (
  e: VoiceEngine,
  t: number,
  freq: number,
  gain: number,
  duration = 0.06
) => {
  tone(e, {
    type: "triangle",
    start: t,
    duration,
    freq,
    freqEnd: freq * 0.68,
    gain,
    attack: 0.002,
  });
  noise(e, {
    buffer: e.white,
    start: t,
    duration: 0.02,
    filter: "bandpass",
    freq: freq * 5,
    gain: gain * 0.35,
    attack: 0.001,
  });
};
const click = (e: VoiceEngine, t: number, freq: number, gain: number) =>
  noise(e, {
    buffer: e.white,
    start: t,
    duration: 0.018,
    filter: "bandpass",
    freq,
    q: 2,
    gain,
    attack: 0.001,
  });
const swish = (
  e: VoiceEngine,
  t: number,
  duration: number,
  from: number,
  to: number,
  gain: number
) =>
  noise(e, {
    buffer: e.white,
    start: t,
    duration,
    filter: "bandpass",
    freq: from,
    freqEnd: to,
    q: 0.9,
    gain,
    attack: duration * 0.35,
  });
/** Wood that sticks and slips. */
const creak = (
  e: VoiceEngine,
  t: number,
  pitch: number,
  long: number,
  gain: number
) => {
  let at = t;
  let gap = 0.03;
  while (at < t + long) {
    const k = (at - t) / long;
    tone(e, {
      type: "sawtooth",
      start: at,
      duration: 0.03,
      freq: pitch * (1 + k * 0.6),
      gain: gain * Math.sin(Math.PI * Math.min(1, k * 1.2 + 0.1)),
      attack: 0.002,
      filter: { type: "bandpass", freq: pitch * 5.2, q: 5 },
    });
    at += gap * rnd(0.85, 1.15);
    gap = 0.03 - 0.019 * Math.sin(Math.PI * k);
  }
};
const drip = (e: VoiceEngine, t: number, n: number, gain: number) => {
  for (let i = 0; i < n; i += 1) {
    const f = rnd(480, 1150);
    tone(e, {
      type: "sine",
      start: t + i * 0.085 + rnd(0, 0.05),
      duration: 0.06,
      freq: f,
      freqEnd: f * 1.5,
      gain: gain * rnd(0.5, 1),
      attack: 0.004,
    });
  }
};
export const bell = (
  e: VoiceEngine,
  t: number,
  freq: number,
  gain: number,
  long = 2.2
) => {
  [1, 2, 2.76, 4.1, 5.43].forEach((k, i) =>
    tone(e, {
      type: "sine",
      start: t,
      duration: long / (1 + i * 0.7),
      freq: freq * k,
      gain: gain / (1 + i * 1.5),
      attack: 0.003,
    })
  );
};
/** Held in, or not: a small high laugh. */
const hee = (
  e: VoiceEngine,
  t: number,
  freq: number,
  gain: number,
  isShut: boolean
) => {
  const filter = {
    type: "bandpass" as const,
    freq: isShut ? 620 : 1750,
    q: isShut ? 2.5 : 1.3,
  };
  tone(e, {
    type: "sawtooth",
    start: t,
    duration: 0.085,
    freq: freq * 0.86,
    freqEnd: freq * 1.12,
    gain,
    attack: 0.012,
    filter,
  });
  tone(e, {
    type: "triangle",
    start: t,
    duration: 0.085,
    freq: freq * 0.86,
    freqEnd: freq * 1.12,
    gain: gain * 0.7,
    attack: 0.012,
  });
  if (!isShut)
    noise(e, {
      buffer: e.white,
      start: t - 0.03,
      duration: 0.05,
      filter: "bandpass",
      freq: 2600,
      gain: gain * 0.35,
      attack: 0.01,
    });
};
const bow = (
  e: VoiceEngine,
  t: number,
  freq: number,
  long: number,
  gain: number
) => {
  for (const d of [-5, 4])
    tone(e, {
      type: "sawtooth",
      start: t,
      duration: long,
      freq,
      detune: d,
      gain,
      attack: 0.09,
      filter: { type: "lowpass", freq: 900, freqEnd: 600, q: 1.5 },
    });
};

const USES: Record<UseId, Recipe> = {
  roll: (e, t) => {
    swish(e, t + 0.3, 1.3, 240, 420, 0.3);
    [0.4, 0.8, 1.3].forEach((d) => knock(e, t + d, 190, 0.16));
  },
  coil: (e, t) =>
    [0.3, 0.7, 1.1, 1.5].forEach((d) => swish(e, t + d, 0.24, 700, 1500, 0.16)),
  try: (e, t) => {
    swish(e, t + 0.3, 0.3, 500, 1400, 0.18);
    knock(e, t + 0.75, 240, 0.16);
  },
  feed: (e, t) => [0.5, 0.64, 0.95].forEach((d) => knock(e, t + d, 620, 0.24)),
  peer: (e, t) => {
    for (let i = 0; i < 9; i += 1) click(e, t + 0.4 + i * 0.13, 1500, 0.22);
  },
  squeeze: (e, t) =>
    [392, 329.6, 349.2, 293.7, 329.6, 261.6].forEach((f, i) => {
      for (const d of [0, 3])
        tone(e, {
          type: "sawtooth",
          start: t + 0.5 + i * 0.28,
          duration: 0.26,
          freq: f + d,
          gain: 0.07,
          attack: 0.05,
          filter: { type: "lowpass", freq: 1500, q: 0.7 },
        });
    }),
  sit: (e, t) => {
    creak(e, t + 0.35, 170, 0.5, 0.12);
    noise(e, {
      buffer: e.brown,
      start: t + 0.3,
      duration: 0.25,
      filter: "lowpass",
      freq: 320,
      gain: 0.5,
    });
  },
  switch: (e, t) => [0.3, 0.62, 1].forEach((d) => click(e, t + d, 2600, 0.5)),
  pour: (e, t) => drip(e, t + 0.5, 14, 0.09),
  water: (e, t) => drip(e, t + 0.4, 18, 0.06),
  drop: (e, t) => knock(e, t + 0.6, 260, 0.35),
  hug: (e, t) => swish(e, t + 0.3, 0.5, 500, 260, 0.2),
  bin: (e, t) =>
    noise(e, {
      buffer: e.white,
      start: t + 0.3,
      duration: 0.5,
      filter: "bandpass",
      freq: 2900,
      gain: 0.16,
      chop: 0.03,
    }),
  wind: (e, t) => {
    for (let i = 0; i < 14; i += 1)
      click(e, t + 0.3 + i * 0.07 + Math.floor(i / 5) * 0.16, 1900, 0.32);
  },
  read: (e, t) =>
    [0.3, 1.2].forEach((d) => swish(e, t + d, 0.18, 1800, 4200, 0.16)),
  squeak: (e, t) => NOISES.squeak(e, t + 0.5),
  plump: (e, t) =>
    [0.3, 0.6, 0.9].forEach((d) =>
      noise(e, {
        buffer: e.brown,
        start: t + d,
        duration: 0.14,
        filter: "lowpass",
        freq: 420,
        gain: 0.7,
      })
    ),
  dust: (e, t) =>
    [0, 1, 2, 3, 4, 5].forEach((i) =>
      swish(e, t + 0.25 + i * 0.16, 0.13, 3200, 5200, 0.1)
    ),
  shake: (e, t) =>
    noise(e, {
      buffer: e.white,
      start: t + 0.3,
      duration: 0.8,
      filter: "bandpass",
      freq: 1500,
      gain: 0.16,
      chop: 0.06,
    }),
  knock: (e, t) =>
    [0.35, 0.55, 0.75].forEach((d) => knock(e, t + d, 190, 0.45, 0.12)),
  play: (e, t) =>
    [
      [0.3, 98],
      [0.8, 123],
      [1.25, 110],
      [1.7, 147],
    ].forEach(([d, f]) => bow(e, t + d, f, 0.5, 0.11)),
  hang: (e, t) => knock(e, t + 0.5, 340, 0.2),
  spin: (e, t) => {
    let at = t + 0.3;
    for (let i = 0; i < 16; i += 1) {
      click(e, at, 1500, 0.2 * (1 - i / 18));
      at += 0.03 + i * 0.011;
    }
  },
  dress: (e, t) => swish(e, t + 0.3, 0.5, 900, 2400, 0.16),
  rock: (e, t) =>
    [0.3, 0.9, 1.5].forEach((d, i) =>
      creak(e, t + d, i % 2 ? 200 : 165, 0.35, 0.1)
    ),
  sweep: (e, t) =>
    [0.3, 0.75, 1.2, 1.65].forEach((d) =>
      swish(e, t + d, 0.28, 1500, 3000, 0.15)
    ),
};

const ONES = {
  slipper: (e, t) => {
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 0.1,
      filter: "lowpass",
      freq: 210,
      gain: 0.7,
      attack: 0.008,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.05,
      duration: 0.12,
      filter: "bandpass",
      freq: 900,
      freqEnd: 520,
      // Most of a slipper is too low for a tablet: this part isn't.
      gain: 0.62,
      attack: 0.03,
    });
    knock(e, t, 260, 0.32, 0.08);
  },
  tiptoe: (e, t) =>
    void noise(e, {
      buffer: e.brown,
      start: t,
      duration: 0.05,
      filter: "lowpass",
      freq: 420,
      gain: 0.14,
    }),
  run: (e, t) => {
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 0.07,
      filter: "lowpass",
      freq: 300,
      gain: 0.7,
    });
    knock(e, t, 150 + Math.random() * 25, 0.14);
  },
  shuffle: (e, t) => knock(e, t, 250 + Math.random() * 60, 0.16),
  carry: (e, t) =>
    void noise(e, {
      buffer: e.brown,
      start: t,
      duration: 0.16,
      filter: "bandpass",
      freq: 260,
      gain: 0.5,
      attack: 0.04,
      chop: 0.02,
    }),
  lift: (e, t) => {
    knock(e, t, 240, 0.12);
    knock(e, t + 0.09, 330, 0.1);
  },
  put: (e, t) => {
    knock(e, t, 130, 0.3);
    knock(e, t + 0.05, 205, 0.12);
  },
  open: (e, t) => {
    click(e, t, 2100, 0.3);
    creak(e, t + 0.03, 260, 0.3, 0.05);
  },
  bang: (e, t) => {
    click(e, t, 2100, 0.5);
    creak(e, t + 0.03, 210, 0.45, 0.13);
    knock(e, t + 0.44, 120, 0.4, 0.14);
  },
  shut: (e, t) => {
    creak(e, t, 290, 0.16, 0.04);
    click(e, t + 0.18, 1700, 0.35);
  },
  creak: (e, t) => creak(e, t, 150, 0.6, 0.45),
  // The whole boat, as it leans.
  heel: (e, t) => {
    creak(e, t, 84, 1, 0.3);
    creak(e, t + 0.25, 118, 0.7, 0.16);
    swish(e, t, 1.6, 180, 420, 0.22);
  },
  scrape: (e, t) => {
    swish(e, t, 0.9, 420, 200, 0.3);
    knock(e, t + 0.95, 150, 0.22);
  },
  splat: (e, t) => {
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.16,
      filter: "lowpass",
      freq: 1300,
      freqEnd: 250,
      gain: 0.32,
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.1,
      freq: 260,
      freqEnd: 90,
      gain: 0.2,
    });
  },
  fold: (e, t) => {
    swish(e, t, 0.17, 700, 3800, 0.34);
    tone(e, {
      type: "sine",
      start: t + 0.13,
      duration: 0.11,
      freq: 290,
      freqEnd: 760,
      gain: 0.26,
    });
    knock(e, t + 0.27, 330, 0.22);
  },
  unfold: (e, t) => {
    swish(e, t, 0.15, 3200, 700, 0.3);
    tone(e, {
      type: "sine",
      start: t + 0.08,
      duration: 0.12,
      freq: 640,
      freqEnd: 260,
      gain: 0.22,
    });
  },
  cloth: (e, t) =>
    void noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.32,
      filter: "bandpass",
      freq: 1500,
      gain: 0.22,
      attack: 0.05,
      chop: 0.03,
    }),
  slide: (e, t) => {
    swish(e, t, 1.1, 500, 1500, 0.3);
    tone(e, {
      type: "sine",
      start: t,
      duration: 1.05,
      freq: 1250,
      freqEnd: 340,
      gain: 0.09,
      attack: 0.05,
    });
    knock(e, t + 1.1, 170, 0.35, 0.1);
  },
  squeak: (e, t) => {
    tone(e, {
      type: "triangle",
      start: t,
      duration: 0.1,
      freq: 820,
      freqEnd: 1750,
      gain: 0.3,
    });
    tone(e, {
      type: "triangle",
      start: t + 0.12,
      duration: 0.13,
      freq: 1750,
      freqEnd: 900,
      gain: 0.24,
    });
  },
  hm: (e, t) => {
    PLUCK(e, t, 293.7, 0.2);
    PLUCK(e, t + 0.13, 415.3, 0.2);
  },
  poke: (e, t) => [0, 0.17].forEach((d) => knock(e, t + d, 420, 0.3)),
  gasp: (e, t) => {
    [293.7, 349.2, 415.3, 493.9].forEach((f, i) =>
      PLUCK(e, t + i * 0.035, f, 0.24)
    );
    tone(e, {
      type: "sine",
      start: t + 0.1,
      duration: 0.3,
      freq: 170,
      freqEnd: 520,
      gain: 0.2,
    });
  },
  giggle: (e, t) =>
    [760, 820, 740, 700, 640].forEach((f, i) =>
      hee(e, t + i * 0.125, f, 0.2, false)
    ),
  titter: (e, t) =>
    [0, 0.11].forEach((d, i) => hee(e, t + d, 560 - i * 40, 0.13, true)),
  breath: (e, t) => swish(e, t, 0.28, 900, 2100, 0.16),
  phew: (e, t) => swish(e, t, 0.4, 1700, 600, 0.13),
  chime: (e, t) =>
    [0, 0.75].forEach((d, i) => bell(e, t + d, i ? 440 : 523.25, 0.16)),
  kettle: (e, t) => {
    for (const f of [1900, 2420])
      tone(e, {
        type: "sine",
        start: t,
        duration: 1.7,
        freq: f * 0.72,
        freqEnd: f,
        gain: 0.07,
        attack: 0.3,
      });
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 1.7,
      filter: "highpass",
      freq: 3200,
      gain: 0.06,
      attack: 0.3,
    });
  },
  home: (e, t) =>
    [392, 493.9, 587.3, 784].forEach((f, i) =>
      bell(e, t + i * 0.09, f, 0.12, 1.5)
    ),
  caught: (e, t) =>
    [349.2, 311.1, 293.7, 146.8].forEach((f, i) =>
      PLUCK(e, t + i * 0.16 + (i === 3 ? 0.1 : 0), f, 0.3)
    ),
  wag: (e, t) => {
    for (let i = 0; i < 5; i += 1)
      noise(e, {
        buffer: e.brown,
        start: t + i * 0.13,
        duration: 0.07,
        filter: "lowpass",
        freq: 380,
        gain: 0.4,
      });
    tone(e, {
      type: "sawtooth",
      start: t + 0.1,
      duration: 0.08,
      freq: 420,
      freqEnd: 760,
      gain: 0.12,
      filter: { type: "bandpass", freq: 1300, q: 1.4 },
    });
  },
  rewind: (e, t) => {
    for (let i = 0; i < 26; i += 1)
      click(e, t + i * 0.032, 1100 + Math.sin((i / 26) * Math.PI) * 1900, 0.2);
    swish(e, t, 0.84, 500, 1900, 0.1);
  },
  clack: (e, t) => knock(e, t, 300, 0.24),
  stamp: (e, t) => {
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 0.09,
      filter: "lowpass",
      freq: 300,
      gain: 0.9,
    });
    bell(e, t + 0.03, 587.3, 0.08, 1.1);
  },
  tap: (e, t) => PLUCK(e, t, 440, 0.16),
  tick: (e, t) => {
    click(e, t, 1900, 0.5);
    knock(e, t, 880, 0.12, 0.05);
  },
  tock: (e, t) => {
    click(e, t, 1350, 0.5);
    knock(e, t, 660, 0.13, 0.06);
  },
} satisfies Record<string, Recipe>;

/** A string, plucked. */
function PLUCK(
  e: VoiceEngine,
  t: number,
  freq: number,
  gain: number,
  long = 0.5
): void {
  tone(e, {
    type: "triangle",
    start: t,
    duration: long,
    freq,
    gain,
    attack: 0.003,
    filter: { type: "lowpass", freq: freq * 7, freqEnd: freq * 1.5, q: 1 },
  });
  tone(e, {
    type: "sawtooth",
    start: t,
    duration: long * 0.35,
    freq,
    gain: gain * 0.3,
    attack: 0.002,
    filter: { type: "lowpass", freq: freq * 6, freqEnd: freq * 1.2, q: 1 },
  });
}
export const pluck = PLUCK;

export type NoiseId = keyof typeof ONES | `use-${UseId}`;
export const NOISES: Readonly<Record<keyof typeof ONES, Recipe>> = ONES;
/** One of those, or one that a place brings with it. */
export type Noise = NoiseId | Recipe;
export const recipeOf = (id: Noise): Recipe =>
  typeof id === "function"
    ? id
    : id.startsWith("use-")
      ? USES[id.slice(4) as UseId]
      : NOISES[id as keyof typeof ONES];
