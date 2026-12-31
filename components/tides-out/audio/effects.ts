import type { VoiceEngine } from "@/components/game-audio/primitives";
import { HORN_IDS } from "@/lib/tides-out/cars";
import { HAPPEN, HAPPEN_GAP } from "./happen";
import { HORNS } from "./horns";
import {
  type Effect,
  fall,
  hold,
  type Key,
  type Kit,
  kitOf,
  rungOf,
  squeaks,
} from "./kit";
import { GOAT, GOAT_GAP } from "./goat";
import { KITCHEN, KITCHEN_GAP, KITCHEN_LEVEL } from "./kitchen";
import type { SoundId } from "./types";
import { WORLD, WORLD_GAP, WORLD_LEVEL } from "./world";
import { YARD_GAP, YARD_LEVEL, YARD_SOUNDS } from "./yard";

/** A hubcap spinning flat: faster and faster, then nothing. */
function hubcap(k: Kit, at: number, gain: number) {
  let t = at;
  let gap = 0.17;
  for (let i = 0; i < 16; i += 1) {
    k.ring(t, 0.12, 980 + 90 * (i % 2) + 12 * i, gain * (1 - i / 18));
    t += gap;
    gap *= 0.86;
  }
}

const EFFECTS: Record<SoundId, Effect> = {
  ...WORLD,
  ...HAPPEN,
  ...YARD_SOUNDS,
  ...KITCHEN,
  ...GOAT,
  // The chain rattles tight, and something far below doesn't want to.
  heave: (k, n) => {
    for (let i = 0; i < 7; i += 1)
      k.ring(i * 0.05, 0.09, 1500 + 420 * (i % 3), 0.035);
    k.low(0.08, 1, 320, 0.4);
    k.mouth(
      0.1,
      0.85,
      [105 + 16 * n, 122 + 18 * n, 150 + 24 * n, 100 + 14 * n],
      [
        [300, 800],
        [480, 1000],
        [330, 760],
      ],
      0.5,
      0.06
    );
    for (let i = 0; i < 5; i += 1)
      k.note(0.4 + i * 0.12, 0.1, 180 + 60 * i, 360 + 90 * i, 0.09);
  },
  // The biggest cork in the world.
  pop: (k) => {
    k.wet(0, 0.05, 1800, 2600, 0.5);
    k.bend(0, 0.17, (x) => 120 + 900 * x ** 1.6, 0.42, "sine", fall);
    k.bend(0.015, 0.12, (x) => 380 + 1500 * x, 0.18, "triangle", fall);
    k.low(0.03, 1.9, 420, 0.5);
    k.wet(0.14, 1.9, 380, 1500, 0.3);
    k.bend(
      0.2,
      0.9,
      (x) => 260 + 520 * x + 60 * Math.sin(x * 50),
      0.06,
      "triangle"
    );
    for (let i = 0; i < 12; i += 1)
      k.note(0.3 + i * 0.1, 0.1, 160 + 42 * i, 350 + 75 * i, 0.075);
  },
  gulp: (k) => {
    [0, 0.21, 0.44].forEach((at, i) =>
      k.bend(
        at,
        0.2,
        (x) => (270 - i * 40) * (1 - 0.62 * Math.sin(Math.PI * x * 0.75)),
        0.24,
        "sine",
        fall
      )
    );
    k.bend(0.68, 0.13, (x) => 150 + 700 * x, 0.24, "sine", fall);
  },
  // And pardon me.
  burp: (k) => {
    k.wet(0, 0.5, 420, 1500, 0.1, 0.05, 2.4);
    k.mouth(
      0.45,
      1.25,
      [88, 112, 126, 118, 131, 104, 92, 70],
      [
        [300, 700],
        [560, 980],
        [700, 1150],
        [620, 1250],
        [480, 900],
        [320, 720],
      ],
      1.25,
      0.14
    );
    k.low(0.45, 0.9, 340, 0.16);
    k.bend(1.95, 0.1, (x) => 620 + 520 * x, 0.1, "triangle", fall);
  },
  splash: (k) => {
    k.wet(0, 0.42, 900, 2600, 0.24);
    k.low(0, 0.25, 420, 0.22);
    k.note(0.05, 0.12, 300, 620, 0.09);
    k.note(0.13, 0.1, 420, 860, 0.06);
  },
  bigsplash: (k) => {
    k.low(0, 1.7, 520, 0.5);
    k.wet(0, 1.9, 620, 2700, 0.6);
    k.wet(0, 0.12, 1500, 900, 0.4);
    k.bend(0, 0.32, (x) => 210 - 150 * x, 0.3, "sine", fall);
    for (let i = 0; i < 9; i += 1)
      k.wet(
        0.6 + i * 0.12 + 0.05 * Math.random(),
        0.09,
        1600 + 900 * Math.random(),
        900,
        0.09
      );
  },
  pearl: (k, n, key) => {
    const f = rungOf(key, n);
    k.ring(0, 0.34, f, 0.15);
    k.note(0.045, 0.3, f * 2, f * 2, 0.06);
    if (n >= 10) k.wet(0.03, 0.2, 6000, 9000, 0.04);
  },
  gold: (k, _n, key) => {
    k.ring(0, 0.12, rungOf(key, 5), 0.17);
    k.ring(0.08, 0.6, rungOf(key, 8), 0.19);
    [10, 12, 13].forEach((step, i) =>
      k.note(0.16 + i * 0.06, 0.3, rungOf(key, step), rungOf(key, step), 0.05)
    );
  },
  // Rusty hinges, a clunk, and it glitters.
  chest: (k, _n, key) => {
    k.mouth(0, 0.5, [70, 110, 95, 160, 210], [[700, 1700]], 0.5, 0.14);
    k.low(0.48, 0.3, 420, 0.5);
    k.note(0.48, 0.12, 240, 120, 0.2, "triangle");
    for (let i = 0; i < 9; i += 1)
      k.ring(0.6 + i * 0.065, 0.4, rungOf(key, 3 + i), 0.09);
  },
  // Boi-oi-oing.
  jump: (k) => {
    k.bend(
      0,
      0.62,
      (x) =>
        (190 + 330 * Math.sqrt(x)) *
        (1 + 0.3 * (1 - x) * Math.sin(2 * Math.PI * 7.5 * x)),
      0.24,
      "triangle",
      (x) => Math.min(1, x * 30) * (1 - x)
    );
    k.wet(0, 0.4, 500, 1900, 0.09);
  },
  land: (k) => {
    k.low(0, 0.3, 480, 0.55);
    k.bend(0, 0.13, (x) => 250 - 150 * x, 0.26, "triangle", fall);
    k.wet(0.01, 0.22, 1100, 500, 0.16);
    squeaks(k, 0.09, 2, 0.085);
  },
  // Everything she owns comes down one after another.
  bigland: (k) => {
    k.low(0, 0.6, 520, 0.75);
    k.bend(0, 0.2, (x) => 290 - 210 * x, 0.36, "triangle", fall);
    k.wet(0, 0.4, 1500, 420, 0.28);
    [0.06, 0.13, 0.17, 0.27, 0.33].forEach((at, i) =>
      k.ring(at, 0.16, [640, 1130, 820, 1460, 560][i], 0.085)
    );
    squeaks(k, 0.2, 4, 0.1);
    hubcap(k, 0.5, 0.055);
  },
  // Rubber on rock. Donk.
  bump: (k) => {
    k.bend(0, 0.16, (x) => 330 - 170 * x, 0.32, "triangle", fall);
    k.low(0, 0.16, 520, 0.4);
    k.wet(0, 0.05, 1500, 800, 0.14);
  },
  // Wheeeoo, once round, higher each time.
  flip: (k, n) => {
    const up = 1.12 ** Math.min(n, 6);
    k.bend(
      0,
      0.5,
      (x) => up * (520 + 620 * Math.sin(Math.PI * x)),
      0.13,
      "sine"
    );
    k.bend(
      0,
      0.5,
      (x) => up * 2 * (520 + 620 * Math.sin(Math.PI * x)),
      0.02,
      "sine"
    );
    k.wet(0, 0.22, 500, 1700, 0.12);
    k.wet(0.24, 0.24, 1700, 500, 0.12);
  },
  trick: (k, n, key) => {
    [0, 2, 4].forEach((up, i) => {
      const f = rungOf(key, n + up, 64);
      k.note(i * 0.055, 0.32 - i * 0.04, f, f, 0.095, "sawtooth");
      k.note(i * 0.055, 0.4, f * 2, f * 2, 0.07, "triangle");
    });
  },
  combo: (k, n, key) => {
    for (let i = 0; i < 7; i += 1)
      k.ring(i * 0.055, 0.4, rungOf(key, n + i, 64), 0.11);
    k.wet(0.1, 0.7, 3000, 7000, 0.09);
    k.crowd(0.2, 1, 700, 1250, 0.2);
  },
  // Wah-waaah, and something falls off.
  botch: (k) => {
    const wah: [number, number][] = [
      [380, 900],
      [750, 1500],
      [400, 900],
    ];
    k.mouth(0, 0.26, [294, 292, 285], wah, 0.7, 0.01);
    k.mouth(0.3, 0.75, [262, 262, 250, 205], wah, 0.8, 0.01);
    [0.75, 0.84, 0.98].forEach((at, i) =>
      k.ring(at, 0.15, 1100 - 240 * i, 0.07)
    );
  },
  turbo: (k) => {
    k.wet(0, 0.9, 380, 3000, 0.34);
    k.low(0, 0.8, 600, 0.45);
    k.bend(0, 0.7, (x) => 240 + 900 * x ** 1.4, 0.1, "sawtooth");
    k.wet(0, 0.7, 900, 1500, 0.14, 0.03);
  },
  // Putt. Putt... pfff.
  empty: (k) => {
    [0, 0.17].forEach((at) => {
      k.note(at, 0.09, 190, 110, 0.26, "triangle");
      k.wet(at, 0.07, 900, 500, 0.18);
    });
    k.wet(0.4, 0.55, 2400, 500, 0.16);
    k.bend(0.42, 0.4, (x) => 520 - 330 * x, 0.05, "triangle");
  },
  honk: (k, n, key) =>
    HORNS[HORN_IDS[Math.abs(Math.floor(n)) % HORN_IDS.length]](k, n, key),
  ping: (k) =>
    [0.2, 0.05, 0.02].forEach((gain, i) =>
      k.bend(i * 0.34, 0.9, () => 1180, gain, "sine", fall)
    ),
  // The answer: near is soon, high and doubled; far is late, low and faint.
  echo: (k, near) => {
    const x = Math.min(1, Math.max(0, near));
    const f = 560 + 900 * x;
    const late = 0.75 * (1 - x);
    for (let i = 0; i < 1 + Math.round(3 * x); i += 1)
      k.bend(
        late + i * 0.11,
        0.22,
        (p) => f * (1 + 0.12 * p),
        0.11 + 0.09 * x,
        "sine",
        fall
      );
  },
  dig: (k) =>
    [0, 0.19, 0.37].forEach((at, i) => {
      k.wet(at, 0.15, 700 + 180 * i, 1500, 0.28, 0.02);
      k.low(at, 0.12, 460, 0.32);
      k.bend(at + 0.09, 0.08, (x) => 240 + 260 * x, 0.09, "sine", fall);
    }),
  found: (k, _n, key) => {
    [
      [0, 2],
      [0.12, 2],
      [0.2, 3],
      [0.32, 5],
    ].forEach(([at, step], i) => {
      const f = rungOf(key, step, 64);
      const seconds = i === 3 ? 0.6 : 0.13;
      k.note(at, seconds, f, f, 0.12, "sawtooth");
      k.note(at, seconds, f * 1.5, f * 1.5, 0.06, "triangle");
    });
    for (let i = 0; i < 6; i += 1)
      k.ring(0.42 + i * 0.06, 0.35, rungOf(key, 5 + i), 0.07);
  },
  // Flap, flap, and in.
  fish: (k) => {
    [0, 0.09, 0.17, 0.24].forEach((at, i) => {
      k.wet(at, 0.06, 1300 - 150 * i, 700, 0.26);
      k.note(at, 0.05, 300 + 40 * i, 190, 0.1, "triangle");
    });
    k.bend(0.33, 0.16, (x) => 280 + 620 * x * x, 0.2, "sine", fall);
  },
  // A tankful, one after another.
  tip: (k) => {
    k.wet(0, 1.1, 700, 1900, 0.2, 0.05);
    for (let i = 0; i < 7; i += 1)
      k.bend(
        0.08 + i * 0.13,
        0.14,
        (x) => (230 + 36 * i) * (1 + 1.3 * x * x),
        0.17,
        "sine",
        fall
      );
    k.low(0.1, 0.9, 420, 0.25);
  },
  gate: (k, n, key) => {
    k.ring(0, 0.16, rungOf(key, n, 64), 0.15);
    k.ring(0.08, 0.42, rungOf(key, n + 3, 64), 0.17);
    k.wet(0, 0.25, 900, 2600, 0.09);
  },
  wronggate: (k) =>
    [0, 0.19].forEach((at) =>
      k.mouth(at, 0.15, [196 - at * 200, 170 - at * 200], [[420, 900]], 0.75)
    ),
  count: (k) => {
    k.bend(0, 0.2, () => 523, 0.15, "square", hold);
    k.note(0, 0.05, 1700, 1500, 0.12, "triangle");
  },
  go: (k) => {
    for (const f of [784, 988, 1175])
      k.bend(0, 0.55, () => f, 0.085, "square", hold);
    k.wet(0, 0.7, 500, 3200, 0.2);
    k.bend(0, 0.6, (x) => 90 + 170 * x, 0.13, "sawtooth");
  },
  // Heh heh heh heh.
  thief: (k) =>
    [0, 0.13, 0.26, 0.39, 0.56].forEach((at, i) =>
      k.mouth(
        at,
        i === 4 ? 0.26 : 0.1,
        [330 - 14 * i, 270 - 14 * i],
        [
          [520, 1800],
          [700, 1500],
        ],
        0.85,
        0.04
      )
    ),
  // Bonk, and a yelp.
  caught: (k) => {
    k.bend(0, 0.15, (x) => 420 - 230 * x, 0.32, "triangle", fall);
    k.low(0, 0.2, 520, 0.4);
    k.mouth(
      0.1,
      0.36,
      [420, 820, 640, 380],
      [
        [700, 1700],
        [950, 2300],
        [600, 1500],
      ],
      0.75,
      0.03
    );
    [0.5, 0.58, 0.66].forEach((at, i) => k.ring(at, 0.2, 1200 + 260 * i, 0.07));
  },
  // From the shore: the tide is on its way.
  horn: (k) => {
    [0, 0.95].forEach((at, i) => {
      for (const [f, gain] of [
        [147, 0.1],
        [220, 0.09],
        [294, 0.07],
        [440, 0.04],
      ])
        k.bend(
          at,
          i ? 1.3 : 0.8,
          (x) => f * (0.97 + 0.03 * Math.min(1, x * 6)),
          gain,
          "sawtooth"
        );
    });
    k.low(0, 2, 300, 0.12);
  },
  wave: (k) => {
    k.crowd(0, 3.2, 260, 1100, 0.75);
    k.bend(
      0,
      3,
      (x) => 62 + 60 * x,
      0.14,
      "triangle",
      (x) => x * (1 - x ** 8)
    );
    k.wet(1.9, 1.5, 900, 3200, 0.3, 0.06);
  },
  // Pfffff-weep: a rubber ring, just in time.
  float: (k) => {
    k.crowd(0, 0.62, 1500, 3600, 0.3);
    k.bend(
      0.1,
      0.62,
      (x) => 320 + 620 * x + 50 * Math.sin(x * 60),
      0.11,
      "triangle"
    );
    [0.8, 1.02, 1.3].forEach((at, i) =>
      k.bend(
        at,
        0.16,
        (x) => (330 - 40 * i) * (1 + 0.8 * x * x),
        0.18 - 0.04 * i,
        "sine",
        fall
      )
    );
    squeaks(k, 1.45, 2, 0.06);
  },
  geyser: (k) => {
    k.low(0, 1.7, 460, 0.55);
    k.wet(0.12, 1.5, 500, 4200, 0.38);
    k.bend(0.1, 1.1, (x) => 260 + 1500 * x ** 1.5, 0.07);
    for (let i = 0; i < 5; i += 1)
      k.note(i * 0.05, 0.08, 150 + 50 * i, 330 + 80 * i, 0.12);
  },
  // Lake ice sings when it cracks: peeoww.
  ice: (k) => {
    k.wet(0, 0.05, 4200, 2600, 0.36);
    [0, 0.09, 0.2].forEach((at, i) =>
      k.bend(
        at,
        0.42,
        (x) => 260 + (3600 - 700 * i) * Math.exp(-7 * x),
        0.15 - 0.03 * i,
        "sine",
        fall
      )
    );
    k.low(0, 0.3, 600, 0.3);
  },
  tick: (k, n) => {
    const f = Math.floor(n) % 2 ? 980 : 1240;
    k.note(0, 0.055, f, f * 0.94, 0.22, "triangle");
    k.wet(0, 0.02, 3200, 2400, 0.12);
  },
  // Yaaay, over whatever the band is doing.
  win: (k) => {
    k.wet(0, 0.06, 1500, 2600, 0.45);
    k.crowd(0.05, 1.9, 750, 1300, 0.42);
    k.crowd(0.15, 1.7, 1900, 2700, 0.2);
    for (let i = 0; i < 22; i += 1)
      k.wet(
        0.4 + i * 0.075 + 0.05 * Math.random(),
        0.03,
        1300 + 900 * Math.random(),
        1100,
        0.2 * (1 - i / 26)
      );
  },
  // Awww. (Kindly.)
  nearly: (k) => {
    [0, 1, 2].forEach((i) =>
      k.mouth(
        0.04 * i,
        0.95,
        [225 + 38 * i, 262 + 44 * i, 236 + 40 * i, 186 + 32 * i],
        [
          [520, 900],
          [760, 1150],
          [600, 950],
        ],
        0.4,
        0.02
      )
    );
    k.crowd(0, 0.9, 900, 620, 0.16);
  },
  star: (k, n, key) => {
    const step = 2 * Math.max(0, n - 1);
    [0, 2, 5].forEach((up, i) =>
      k.ring(i * 0.07, 0.75 - i * 0.1, rungOf(key, step + up), 0.17 - i * 0.03)
    );
    k.wet(0, 0.5, 4500, 8500, 0.07);
  },
  // A ratchet, and cha-ching.
  buy: (k) => {
    for (let i = 0; i < 6; i += 1)
      k.wet(i * 0.045, 0.02, 2600 + 200 * i, 1900, 0.3);
    k.low(0.3, 0.12, 520, 0.4);
    k.ring(0.34, 0.12, 1320, 0.12);
    k.ring(0.42, 0.75, 1760, 0.16);
    k.ring(0.42, 0.75, 2217, 0.09);
  },
  nope: (k) =>
    [0, 0.17].forEach((at, i) =>
      k.mouth(
        at,
        0.13,
        i ? [165, 150] : [210, 200],
        [
          [350, 850],
          [480, 1050],
        ],
        0.65,
        0.02
      )
    ),
  tap: (k) => {
    k.note(0, 0.05, 620, 430, 0.17, "triangle");
    k.wet(0, 0.015, 2600, 1800, 0.1);
  },
  // Off the gas: bang, bang-bang, pop.
  backfire: (k) =>
    [0, 0.13, 0.2, 0.36, 0.41].forEach((at, i) => {
      const loud = [0.55, 0.4, 0.5, 0.28, 0.2][i];
      k.wet(at, 0.07, 1700 - 160 * i, 420, loud);
      k.low(at, 0.1, 520, loud);
      k.note(at, 0.06, 260, 120, loud * 0.4, "triangle");
    }),
  // Up on the rams, a creak, and pssh.
  hydraulics: (k) => {
    k.bend(0, 0.28, (x) => 170 + 330 * x, 0.12, "sawtooth");
    k.wet(0, 0.28, 900, 2600, 0.12);
    k.wet(0.3, 0.4, 5200, 2200, 0.26);
    k.bend(0.32, 0.2, (x) => 420 - 210 * x, 0.12, "triangle", fall);
  },
  // Brrrap, brrrap: wheel nuts.
  wrench: (k) =>
    [0, 0.2].forEach((from) => {
      for (let i = 0; i < 7; i += 1) {
        k.wet(from + i * 0.021, 0.014, 3400, 2100, 0.3);
        k.note(from + i * 0.021, 0.014, 410, 330, 0.12, "square");
      }
    }),
  open: (k) => {
    k.wet(0, 0.16, 700, 2600, 0.11);
    k.bend(0.03, 0.14, (x) => 330 + 400 * x, 0.15, "triangle", fall);
  },
};

export const SOUND_IDS = Object.keys(EFFECTS) as SoundId[];

/** A sound never piles up on itself: at least this long between two, s. */
export const GAP: Partial<Record<SoundId, number>> = {
  ...WORLD_GAP,
  ...HAPPEN_GAP,
  ...YARD_GAP,
  ...KITCHEN_GAP,
  ...GOAT_GAP,
  land: 0.12,
  bump: 0.12,
  bigland: 0.5,
  splash: 0.09,
  fish: 0.08,
  honk: 0.25,
  wave: 2,
  horn: 1.5,
};
export const GAP_S = 0.04;

/**
 * How loud each one is, set by measuring them (`render.mjs`) as a phone
 * plays them: big moments over the band, small ones among it.
 */
const LEVEL: Partial<Record<SoundId, number>> = {
  ...WORLD_LEVEL,
  ...YARD_LEVEL,
  ...KITCHEN_LEVEL,
  heave: 1.45,
  pop: 1.8,
  gulp: 2.2,
  burp: 1.15,
  splash: 4,
  bigsplash: 2.1,
  pearl: 2.8,
  gold: 2,
  chest: 2,
  jump: 1.2,
  land: 2.2,
  bigland: 1.9,
  bump: 1.9,
  flip: 0.8,
  trick: 2.8,
  combo: 2.6,
  turbo: 2.2,
  empty: 2.6,
  honk: 1.1,
  ping: 0.85,
  echo: 0.85,
  dig: 3,
  found: 2.9,
  fish: 2.2,
  tip: 1.7,
  gate: 2.8,
  wronggate: 0.9,
  caught: 0.85,
  horn: 1.7,
  wave: 1.4,
  float: 1.2,
  geyser: 2.2,
  ice: 1.3,
  tick: 3,
  win: 1.5,
  nearly: 0.88,
  star: 1.9,
  buy: 1.8,
  tap: 3,
  open: 2.4,
  backfire: 1.8,
  hydraulics: 2.2,
  wrench: 2.2,
};

export function playEffect(e: VoiceEngine, id: SoundId, n: number, key: Key) {
  EFFECTS[id](kitOf(e, LEVEL[id] ?? (id in HAPPEN ? 1.4 : 1)), n, key);
}
