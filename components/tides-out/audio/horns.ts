import type { HornId } from "@/lib/tides-out/cars";
import {
  about,
  along,
  another,
  type Effect,
  fall,
  type Key,
  type Kit,
} from "./kit";

/** A car's horn is two notes a third apart, through a tin trumpet. */
function parp(k: Kit, at: number, seconds: number, freq: number, droop = 0) {
  for (const f of [freq, freq * 1.26])
    k.mouth(
      at,
      seconds,
      droop ? [f, f, f * (1 - droop / 3), f * (1 - droop)] : [f, f],
      [
        [820, 2100],
        [980, 2300],
      ],
      0.44,
      0.004
    );
}

/** One quack: down through the nose. */
const quack = (k: Kit, at: number, seconds: number, freq: number) =>
  k.mouth(
    at,
    seconds,
    [250, 285, 205].map((f) => f * freq),
    [
      [700, 1700],
      [950, 2100],
      [600, 1500],
    ],
    0.85,
    0.07
  );

/** Five steam whistles on one pipe, blown up to pitch and let go. */
function whistle(k: Kit, at: number, seconds: number, up: number) {
  for (const [f, gain] of [
    [311, 0.1],
    [370, 0.105],
    [466, 0.105],
    [554, 0.085],
    [740, 0.045],
  ])
    k.bend(
      at,
      seconds,
      (x) => f * up * (1 - 0.09 * Math.exp(-14 * x) - 0.07 * x ** 7),
      gain,
      "sawtooth"
    );
  k.wet(at, seconds, 1500, 1300, 0.17);
}

/** Pew: from very high to nothing much, at once. */
function zap(k: Kit, at: number, seconds: number, top: number, gain = 0.16) {
  const pitch = (x: number) => 190 + top * Math.exp(-5.5 * x);
  k.bend(at, seconds, pitch, gain, "sawtooth", fall);
  k.bend(at, seconds, (x) => pitch(x) * 1.51, gain * 0.6, "square", fall);
}

/** Steps up from the key's own note, in semitones; null is a rest. */
const JINGLES: readonly (readonly (readonly [number, number, number])[])[] = [
  // Struts up, trips on the wrong note, and pretends it meant to.
  [
    [0, 0.11, 7],
    [0.13, 0.11, 7],
    [0.26, 0.2, 12],
    [0.52, 0.11, 9],
    [0.65, 0.11, 6],
    [0.78, 0.34, 7],
  ],
  // The answer, on the way back down.
  [
    [0, 0.2, 12],
    [0.26, 0.11, 14],
    [0.39, 0.11, 12],
    [0.52, 0.2, 7],
    [0.78, 0.11, 2],
    [0.91, 0.32, 0],
  ],
  // Both at once and in a hurry.
  [
    [0, 0.08, 0],
    [0.1, 0.08, 7],
    [0.2, 0.08, 2],
    [0.3, 0.08, 9],
    [0.4, 0.08, 7],
    [0.5, 0.08, 14],
    [0.68, 0.36, 12],
  ],
];

function jingle(k: Kit, key: Key) {
  const root = 440 * 2 ** ((60 + (((key.tonic % 12) + 12) % 12) - 69) / 12);
  for (const [at, seconds, step] of another("jingle", JINGLES)) {
    const f = root * 2 ** (step / 12);
    k.bend(at, seconds, (x) => f * (0.97 + 0.03 * x), 0.1, "square");
    k.bend(at, seconds, (x) => f * 1.5 * (0.97 + 0.03 * x), 0.05, "square");
    k.bend(at, seconds, () => f / 2, 0.09, "triangle");
  }
}

const growl: [number, number][] = [
  [320, 900],
  [620, 1250],
  [880, 1700],
  [700, 1300],
  [380, 950],
];

/** The ten horns, each recognised at once and never quite the same twice. */
export const HORNS: Record<HornId, Effect> = {
  // Beep beep. (One of them needs a new battery.)
  beep: (k) => {
    const f = about(415, 0.03);
    another("beep", [
      () => {
        parp(k, 0, 0.13, f);
        parp(k, 0.2, 0.24, f);
      },
      () => {
        parp(k, 0, 0.09, f);
        parp(k, 0.14, 0.09, f);
        parp(k, 0.3, 0.26, f);
      },
      () => {
        parp(k, 0, 0.13, f);
        parp(k, 0.2, 0.56, f, 0.22);
      },
    ])();
  },
  // Ah-OO-gah, as on a very old car.
  ahooga: (k) => {
    const up = about(1, 0.05);
    const rattle = about(170, 0.2);
    const seconds = about(0.95, 0.1);
    const pitch = (x: number) =>
      up *
      along([190, 210, 455, 470, 440, 230, 180], x) *
      (1 + 0.025 * Math.sin(x * rattle));
    k.bend(0, seconds, pitch, 0.2, "sawtooth");
    k.bend(0, seconds, (x) => pitch(x) * 1.5, 0.08, "square");
    another("ahooga", [
      () => {},
      () => {},
      // Its rubber bulb, filling up again.
      () =>
        k.bend(
          seconds + 0.05,
          0.16,
          (x) => 620 + 420 * x,
          0.1,
          "triangle",
          fall
        ),
    ])();
  },
  // A duck who has right of way.
  quack: (k) => {
    const f = about(1, 0.09);
    another("quack", [
      () =>
        [0, 0.19, 0.36, 0.56].forEach((at, i) =>
          quack(k, at, i === 3 ? 0.3 : 0.15, f)
        ),
      // Laughing at you.
      () =>
        [0, 0.24, 0.4, 0.55, 0.69].forEach((at, i) =>
          quack(k, at, i ? 0.13 : 0.21, f * (1.16 - 0.07 * i))
        ),
      // A small one at the back joins in.
      () => {
        quack(k, 0, 0.17, f);
        quack(k, 0.21, 0.28, f);
        quack(k, 0.62, 0.12, f * 1.75);
      },
    ])();
  },
  moo: (k) => {
    const f = about(1, 0.07);
    const moo = (at: number, seconds: number, pitch: readonly number[]) =>
      k.mouth(
        at,
        seconds,
        pitch.map((p) => p * f),
        [
          [280, 700],
          [420, 850],
          [640, 1100],
          [520, 950],
          [300, 720],
        ],
        0.78,
        0.02
      );
    another("moo", [
      () => moo(0, 1.25, [128, 170, 196, 190, 176, 130]),
      // Really?
      () => moo(0, 1.1, [140, 162, 158, 170, 214, 272]),
      () => {
        moo(0, 0.42, [150, 186, 160]);
        moo(0.5, 0.95, [138, 188, 204, 184, 128]);
      },
    ])();
  },
  // Woo-wooo, and off she puffs.
  train: (k) => {
    const up = about(1, 0.035);
    const blows = another("train", [
      [
        [0, 0.26],
        [0.34, 0.9],
      ],
      [
        [0, 0.55],
        [0.63, 0.18],
        [0.86, 0.62],
      ],
      [
        [0, 0.18],
        [0.24, 0.18],
        [0.48, 0.85],
      ],
    ]);
    for (const [at, seconds] of blows) whistle(k, at, seconds, up);
    const [at, seconds] = blows[blows.length - 1];
    for (let i = 0; i < 4; i += 1)
      k.wet(at + seconds + i * 0.15, 0.12, i % 2 ? 620 : 860, 420, 0.3);
  },
  tune: (k, _n, key) => jingle(k, key),
  siren: (k) => {
    const up = about(1, 0.04);
    another("siren", [
      // Nee-naw, nee-naw.
      () =>
        [0, 1, 2, 3].forEach((i) =>
          k.bend(
            i * 0.29,
            0.28,
            () => up * (i % 2 ? 587 : 784),
            0.15,
            "sawtooth"
          )
        ),
      // Wooo-ooo-ooo.
      () =>
        k.bend(
          0,
          1.35,
          (x) => up * (900 - 380 * Math.cos(x * Math.PI * 4)),
          0.17,
          "sawtooth"
        ),
      // Whoop, whoop, whoop.
      () =>
        [0, 1, 2, 3].forEach((i) =>
          k.bend(
            i * 0.27,
            0.24,
            (x) => up * (480 + 820 * x * x),
            0.17,
            "sawtooth"
          )
        ),
    ])();
  },
  // Pew pew.
  laser: (k) => {
    const top = about(2100, 0.12);
    another("laser", [
      () => {
        zap(k, 0, 0.3, top);
        zap(k, 0.2, 0.34, top * 0.92);
      },
      () =>
        [0, 0.11, 0.22, 0.33].forEach((at, i) =>
          zap(k, at, 0.22, top * (0.75 + 0.14 * i))
        ),
      // Charging... and there it goes.
      () => {
        k.bend(
          0,
          0.42,
          (x) => 240 + 900 * x * x + 60 * Math.sin(x * 90),
          0.1,
          "sawtooth",
          (x) => x * Math.min(1, (1 - x) * 12)
        );
        zap(k, 0.42, 0.55, top * 1.15, 0.19);
      },
    ])();
  },
  // Sixty million years old and still in a mood.
  roar: (k) => {
    const f = about(1, 0.08);
    const roar = (at: number, seconds: number) => {
      const pitch = [120, 205, 238, 190, 150, 96].map((p) => p * f);
      k.mouth(at, seconds, pitch, growl, 0.62, 0.2);
      k.mouth(
        at + 0.02,
        seconds,
        pitch.map((p) => p * 1.47),
        growl,
        0.4,
        0.26
      );
      k.wet(at, seconds, 480, 900, 0.3, 0.035, 1.4);
      k.low(at, seconds, 420, 0.2);
    };
    another("roar", [
      () => roar(0, 1.35),
      () => {
        roar(0, 0.36);
        roar(0.42, 1.1);
      },
      // It is only a small one, really.
      () => {
        roar(0, 0.95);
        k.bend(
          1.08,
          0.2,
          (x) => 700 + 520 * Math.sin(Math.PI * x),
          0.16,
          "triangle"
        );
      },
    ])();
  },
  // Somebody had beans.
  fart: (k) => {
    const f = about(1, 0.12);
    const shape: [number, number][] = [
      [240, 640],
      [330, 900],
      [220, 560],
      [420, 1200],
    ];
    const rasp = (
      at: number,
      seconds: number,
      pitch: readonly number[],
      gain = 0.88,
      rough = 0.2
    ) =>
      k.mouth(
        at,
        seconds,
        pitch.map((p) => p * f),
        shape,
        gain,
        rough
      );
    another("fart", [
      () => {
        rasp(0, 0.85, [120, 96, 132, 88, 104, 74, 150]);
        k.bend(0.86, 0.12, (x) => 420 + 700 * x, 0.06, "triangle");
      },
      // Three, and he thought that was the end of it.
      () => {
        rasp(0, 0.16, [150, 128]);
        rasp(0.24, 0.13, [168, 140]);
        rasp(0.62, 0.7, [110, 126, 92, 104, 70]);
      },
      // A long squeezed one that nearly gets away.
      () => {
        rasp(0, 1.15, [210, 268, 232, 300, 246, 150, 96, 82], 0.46, 0.13);
        k.wet(1.12, 0.22, 900, 500, 0.14);
      },
      () => {
        rasp(0, 0.24, [138, 92]);
        k.wet(0.24, 0.3, 1400, 600, 0.16);
      },
    ])();
  },
};
