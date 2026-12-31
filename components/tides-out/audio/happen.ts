import type { HappeningId } from "@/lib/tides-out/happen";
import { about, another, type Effect, fall, squeaks } from "./kit";

/** What is heard when something just happens (lib/tides-out/happen.ts). */
export type HappenSoundId =
  | "giggle"
  | "clang"
  | "eek"
  | "rumble"
  | "ah"
  | "choo"
  | "pardon"
  | "quack"
  | "moo"
  | "thunder"
  | "drip"
  | "toot"
  | "hiss"
  | "hey"
  | "hop"
  | "creak"
  | "gallop"
  | "flump"
  | "snore"
  | "whistle"
  | "kick"
  | "yahoo"
  | "waddle";

export const HAPPEN: Record<HappenSoundId, Effect> = {
  // Hee hee hee, and off he goes.
  giggle: (k) => {
    const up = about(1, 0.12);
    for (let i = 0; i < 4; i += 1)
      k.mouth(
        i * 0.105,
        0.09,
        [up * (640 - 34 * i), up * (520 - 30 * i)],
        [[700, 2300]],
        0.55
      );
  },
  clang: (k) => {
    k.ring(0, 0.5, 620, 0.2);
    k.ring(0.02, 0.35, 930, 0.12);
    k.low(0, 0.16, 500, 0.4);
  },
  eek: (k) => {
    for (let i = 0; i < 5; i += 1) {
      const high = about(980, 0.25);
      k.mouth(
        i * 0.05,
        0.32,
        [high * 0.8, high * 1.25, high],
        [[900, 2700]],
        0.28
      );
    }
  },
  rumble: (k) => {
    k.low(0, 1.3, 260, 0.75);
    k.bend(0, 1.2, (x) => 130 + 60 * x + 12 * Math.sin(x * 60), 0.14);
  },
  // Aah... higher every time.
  ah: (k, n) => {
    const f = 120 * 1.32 ** n;
    k.mouth(
      0,
      0.55,
      [f * 0.85, f * 1.15, f * 1.3],
      [
        [420, 1000],
        [750, 1250],
        [850, 1400],
      ],
      1,
      0.05
    );
    k.wet(0.05, 0.5, 500, 1700, 0.12);
  },
  choo: (k) => {
    k.mouth(
      0,
      0.5,
      [420, 300, 150, 90],
      [
        [500, 2600],
        [400, 1200],
        [300, 800],
      ],
      1.2,
      0.12
    );
    k.wet(0, 0.12, 5200, 3000, 0.5);
    k.wet(0.08, 1.1, 2600, 500, 0.5);
    k.low(0.05, 0.9, 480, 0.8);
  },
  // Oh! Pardon me.
  pardon: (k) => {
    k.mouth(0, 0.2, [330, 420, 300], [[420, 900]], 0.5);
    k.mouth(0.3, 0.16, [290, 310], [[700, 1200]], 0.45);
    k.mouth(0.47, 0.13, [270, 250], [[500, 1600]], 0.4);
    k.mouth(0.64, 0.36, [250, 330, 230], [[350, 2100]], 0.45);
  },
  quack: (k) => {
    another("bigquack", [
      () => k.mouth(0, 0.26, [250, 290, 205], [[850, 1750]], 0.9, 0.09),
      () => k.mouth(0, 0.34, [215, 250, 170], [[750, 1600]], 0.95, 0.1),
      () => {
        k.mouth(0, 0.13, [270, 250], [[850, 1800]], 0.8, 0.09);
        k.mouth(0.16, 0.2, [285, 210], [[850, 1700]], 0.85, 0.09);
      },
    ])();
    squeaks(k, 0.05, 1, 0.08);
  },
  moo: (k) => {
    const f = about(150, 0.08);
    k.mouth(
      0,
      1.15,
      [f * 0.9, f * 1.18, f * 1.12, f * 0.8],
      [
        [270, 700],
        [480, 850],
        [520, 900],
        [330, 750],
      ],
      1.1,
      0.04
    );
  },
  thunder: (k) => {
    k.wet(0, 0.1, 3200, 1200, 0.4);
    k.low(0.03, 0.8, 520, 0.8);
    k.low(0.35, 0.7, 330, 0.5);
  },
  drip: (k) => {
    k.crowd(0, 0.62, 3400, 4200, 0.09);
    k.bend(
      about(0.2, 0.6),
      0.07,
      (x) => about(900, 0.2) * (1 + x),
      0.07,
      "sine",
      fall
    );
  },
  toot: (k) => {
    for (const at of [0, 0.2])
      for (const f of [392, 494])
        k.bend(at, at ? 0.3 : 0.13, () => f, 0.13, "sawtooth");
  },
  // The doors, and a sigh.
  hiss: (k) => {
    k.wet(0, 0.55, 5200, 2400, 0.3);
    k.wet(0.6, 0.16, 1400, 700, 0.2);
    k.ring(0.78, 0.5, 1046, 0.12);
  },
  hey: (k) => {
    k.mouth(
      0,
      0.32,
      [420, 620, 480],
      [
        [500, 1900],
        [420, 2300],
      ],
      0.75
    );
    k.mouth(
      0.4,
      0.4,
      [460, 680, 470],
      [
        [500, 1900],
        [420, 2300],
      ],
      0.8
    );
  },
  hop: (k) =>
    k.bend(0, 0.13, (x) => about(420, 0.15) * (1 + 0.9 * x), 0.16, "triangle"),
  creak: (k) => {
    k.mouth(0, 0.45, [70, 130, 95, 180], [[700, 1700]], 0.55, 0.16);
    squeaks(k, 0.4, 4, 0.1);
  },
  gallop: (k) => {
    [0, 0.12, 0.24].forEach((at, i) => {
      k.low(at, 0.09, 420 + 60 * i, 0.4);
      k.bend(at, 0.07, (x) => 260 - 90 * x, 0.12, "triangle", fall);
    });
    squeaks(k, 0.1, 1, 0.05);
  },
  flump: (k) => {
    k.low(0, 0.3, 380, 0.6);
    k.wet(0, 0.3, 800, 300, 0.3);
    squeaks(k, 0.05, 4, 0.12);
  },
  snore: (k) => {
    k.mouth(
      0.1,
      1.1,
      [80, 95, 110, 86],
      [
        [300, 900],
        [500, 1300],
      ],
      0.8,
      0.16
    );
    k.bend(1.4, 0.9, (x) => 720 - 260 * x, 0.08);
  },
  whistle: (k) =>
    k.bend(
      0,
      0.5,
      (x) => 2100 * (1 + 0.05 * Math.sin(x * 120)) * (x > 0.85 ? 0.9 : 1),
      0.13
    ),
  kick: (k) => {
    k.bend(0, 0.12, (x) => 300 - 130 * x, 0.32, "triangle", fall);
    k.wet(0, 0.04, 1400, 900, 0.14);
  },
  yahoo: (k) => {
    k.mouth(0, 0.22, [430, 520], [[800, 1300]], 0.7);
    k.mouth(
      0.22,
      0.6,
      [560, 980, 900, 620],
      [
        [450, 900],
        [380, 850],
      ],
      0.8
    );
  },
  waddle: (k) => {
    for (const at of [0, 0.22, 0.44, 0.66])
      k.wet(at, 0.06, about(700, 0.2), 420, 0.22, undefined, 2);
    k.mouth(0.3, 0.09, [520, 480], [[900, 1900]], 0.3, 0.08);
  },
};

export const HAPPEN_GAP: Partial<Record<HappenSoundId, number>> = {
  quack: 0.15,
  hop: 0.1,
  whistle: 0.3,
  yahoo: 0.8,
};

/** What each `what` sounds like, and how high. */
const HEARD: Readonly<Record<string, HappenSoundId | "bonk" | "boing">> = {
  steal: "giggle",
  giggle: "giggle",
  caught: "eek",
  back: "clang",
  eek: "eek",
  boot: "bonk",
  rumble: "rumble",
  ah1: "ah",
  ah2: "ah",
  ah3: "ah",
  choo: "choo",
  pardon: "pardon",
  quack: "quack",
  bounce: "boing",
  moo: "moo",
  sit: "flump",
  bye: "moo",
  puff: "hop",
  thunder: "thunder",
  drip: "drip",
  toot: "toot",
  hiss: "hiss",
  hop: "hop",
  hey: "hey",
  creak: "creak",
  gallop: "gallop",
  flump: "flump",
  sleep: "snore",
  whistle: "whistle",
  kick: "kick",
  nope: "kick",
  yahoo: "yahoo",
  wave: "yahoo",
  waddle: "waddle",
};
export const heardAs = (_id: HappeningId, what: string) => HEARD[what];
export const highOf = (what: string) =>
  what.startsWith("ah") ? Number(what[2]) : what === "bounce" ? 2 : 0.6;
