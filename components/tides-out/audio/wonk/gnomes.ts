import { about, another, fall, type Kit } from "../kit";
import type { WonkVoice } from "./types";

/** Six small deep people with a rhythm. */
const VOICES = [1, 1.26, 0.84];

/** All together, nearly. */
const shout = (
  k: Kit,
  long: number,
  pitch: readonly number[],
  shape: readonly (readonly [number, number])[],
  gain: number
) =>
  VOICES.forEach((v, i) =>
    k.mouth(
      0.022 * i * Math.random(),
      long * about(1, 0.08),
      pitch.map((p) => p * v * about(1, 0.02)),
      shape.map(([a, b]) => [a * 1.25, b * 1.25] as const),
      gain / 1.6,
      0.05
    )
  );
/** Twelve little boots. */
const patter = (k: Kit, gain: number) => {
  for (let i = 0; i < 6; i += 1)
    k.bend(
      i * 0.055 + 0.015 * Math.random(),
      0.035,
      (x) => about(300, 0.2) * (1 - 0.4 * x),
      gain,
      "triangle",
      fall
    );
};

export const gnomes: WonkVoice = {
  gaps: { ouch: 0.5, hup: 0.15 },
  sounds: {
    // Hup, hup, hup, HEY.
    hup: (k, n) => {
      const isLast = n > 0.7;
      if (isLast)
        shout(
          k,
          0.24,
          [235, 300, 250],
          [
            [480, 1700],
            [520, 1900],
            [400, 1900],
          ],
          0.3
        );
      else
        shout(
          k,
          0.13,
          [205, 240, 190],
          [
            [520, 950],
            [600, 1050],
            [400, 900],
          ],
          0.26
        );
      patter(k, 0.1);
    },
    puff: (k) =>
      another("gnome-puff", [
        () => {
          k.crowd(0, 0.3, 900, 1500, 0.16);
          k.crowd(0.36, 0.4, 1300, 600, 0.18);
        },
        () =>
          k.mouth(
            0,
            0.5,
            [190, 170, 140],
            [
              [420, 800],
              [500, 900],
              [350, 700],
            ],
            0.2,
            0.1
          ),
        () => {
          // Somebody's back.
          for (let i = 0; i < 4; i += 1)
            k.note(i * 0.05, 0.035, 620 + 120 * i, 520, 0.12, "triangle");
          k.mouth(
            0.2,
            0.35,
            [230, 270, 200],
            [
              [350, 800],
              [600, 1100],
              [380, 800],
            ],
            0.2,
            0.06
          );
        },
      ])(),
    // Hnnnng...
    wind: (k) =>
      shout(
        k,
        0.2,
        [140, 170, 210],
        [
          [300, 700],
          [340, 800],
        ],
        0.26
      ),
    // ...HEEEAVE!
    toss: (k) => {
      shout(
        k,
        0.42,
        [240, 330, 300],
        [
          [380, 1900],
          [360, 2100],
          [420, 1800],
        ],
        0.36
      );
      k.crowd(0, 0.7, 400, 2300, 0.32);
      k.bend(
        0.05,
        1.3,
        (x) => 300 + 900 * Math.sin(Math.PI * (0.08 + 0.6 * x)),
        0.13,
        "sine",
        (x) => Math.min(1, x * 9) * (1 - x)
      );
    },
    // Left a bit! Right a bit!
    aah: (k) => {
      [0, 0.24, 0.5, 0.72, 0.98].forEach((at, i) => {
        const f = [330, 270, 360, 290, 400][i] * about(1, 0.05);
        k.mouth(
          at,
          0.2,
          [f, f * 1.15, f * 0.9],
          [
            [600, 1300],
            [750, 1400],
            [500, 1200],
          ],
          0.17,
          0.05
        );
      });
      patter(k, 0.12);
      k.bend(1, 0.8, (x) => 1100 - 720 * x, 0.1, "sine");
    },
    whee: (k) =>
      shout(
        k,
        0.8,
        [300, 430, 470, 380],
        [
          [330, 2100],
          [330, 2300],
          [340, 2000],
        ],
        0.26
      ),
    catch: (k, n) => {
      k.low(0, 0.2, 440, 0.3 + 0.35 * n);
      shout(
        k,
        0.2,
        [230, 175, 140],
        [
          [480, 900],
          [560, 950],
          [330, 700],
        ],
        0.3
      );
      k.bend(
        0.02,
        0.3,
        (x) => 210 * (1 + 0.3 * Math.sin(x * 26) * (1 - x)),
        0.16,
        "triangle"
      );
    },
    // Not there!
    splat: (k) => {
      k.wet(0, 0.16, 1500, 400, 0.4);
      k.low(0, 0.22, 420, 0.6);
      k.mouth(
        0.03,
        0.16,
        [420, 300],
        [
          [700, 1500],
          [400, 1000],
        ],
        0.3,
        0.05
      );
      // And up he pops.
      k.bend(
        1,
        0.5,
        (x) => 330 * (1 + 0.8 * x) * (1 + 0.3 * (1 - x) * Math.sin(x * 40)),
        0.22,
        "triangle",
        (x) => Math.min(1, x * 30) * (1 - x)
      );
    },
    ouch: (k) =>
      shout(
        k,
        0.3,
        [330, 260, 190],
        [
          [700, 1200],
          [450, 900],
          [330, 700],
        ],
        0.3
      ),
  },
};
