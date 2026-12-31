import { HUE } from "@/lib/tides-out/lands/arcade/bits";
import { HUES } from "@/lib/tides-out/lands/arcade/place";
import { POLE } from "@/lib/tides-out/lands/arcade/platform";
import {
  ball as round,
  crisp,
  drum,
  hoop,
  lathe,
  CHROME,
  type At,
} from "../../models/kit";
import { fun, soft, wedge } from "../../toys/bits";
import type { LandModel } from "../types";
import { blocks } from "./voxel";

/** What stands about in here: cabinets, sticks, buttons, pipes. */
const INK = 0x0d1024;
const PANEL = 0x232a5c;
const RED = 0xff3048;
const WHITE = 0xf4f8ff;

/** A cabinet's side, seen from its right: the front is at +x. */
const PROFILE: readonly (readonly [number, number])[] = [
  [-11, 0],
  [9, 0],
  [9, 14],
  [13, 17],
  [13, 19],
  [6, 22],
  [3.6, 39],
  [9.4, 41.4],
  [9.4, 50],
  [-11, 50],
];
/** The glass: its foot, its top, and half how wide. */
export const GLASS = {
  foot: [5.5, 22.6],
  top: [3.45, 38.2],
  half: 9.6,
} as const;

const cabinet = (hue: number, isOn = true, k = 1) =>
  fun((s, glow) => {
    const side = isOn ? hue : 0x3a3f5c;
    const all = (build: () => void) =>
      s.within(
        [0, 0, 0],
        [0, 0, 0],
        () => glow.within([0, 0, 0], [0, 0, 0], build, k),
        k
      );
    all(() => {
      const inside = PROFILE.map(
        ([x, y]) => [x - (y > 0 && y < 50 ? 0.9 : 0.5), y * 0.992] as const
      );
      s.add(wedge(inside, 20, 0.1), INK);
      for (const z of [-11, 11]) {
        s.add(wedge(PROFILE, 2.4, 0.5), side, [0, 0, z]);
        // A stripe down each side, that glows if the thing is on.
        s.add(
          wedge(
            [
              [-9, 4],
              [-3, 4],
              [3, 20],
              [0.4, 47],
              [-4, 47],
              [-2, 21],
            ],
            0.3,
            0.05
          ),
          isOn ? WHITE : 0x565c7c,
          [0, 0, z * 1.115]
        );
      }
      // The shelf with the stick on it.
      s.add(soft(7, 0.8, 19.6, 0.3), PANEL, [9.3, 20.1, 0], 1, [0, 0, -0.4]);
      s.add(drum(0.35, 0.35, 3.4, 8), CHROME, [9.6, 21.8, -4.6]);
      s.add(round(14, 10), RED, [9.7, 23.8, -4.6], 1.25);
      const paint = [HUE.yellow, HUE.cyan, HUE.pink, HUE.green];
      paint.forEach((c, i) => {
        const at: At = [
          10.6 - 2.7 * (i % 2),
          19.9 + 1.15 * (i % 2),
          1.6 + 2.8 * Math.floor(i / 2) + (i % 2),
        ];
        (isOn ? glow : s).add(
          crisp(drum(0.95, 1.1, 0.9, 14)),
          isOn ? c : 0x4a4f6c,
          at,
          1,
          [0, 0, -0.4]
        );
      });
      // Two slots for coins, or for cars.
      for (const z of [-3.2, 3.2]) {
        s.add(soft(0.6, 6.4, 4.6, 0.25), 0x2b315f, [8.3, 7, z]);
        (isOn ? glow : s).add(
          soft(0.4, 2.6, 0.7, 0.1),
          isOn ? 0xff5a3a : 0x1a1c30,
          [8.8, 7.6, z]
        );
      }
      // The board over the top.
      if (isOn) {
        glow.add(soft(0.5, 6.4, 19, 0.2), hue, [8.7, 45.7, 0]);
        for (const y of [42.2, 49.2])
          glow.add(soft(0.6, 0.6, 19.4, 0.2), WHITE, [8.8, y, 0]);
      } else s.add(soft(0.5, 6.4, 19, 0.2), 0x2a2e48, [8.7, 45.7, 0]);
      s.add(soft(0.8, 17.6, 21, 0.2), 0x05060d, [4, 30.4, 0], 1, [0, 0, 0.13]);
    });
  });

const stickbase = fun((s, glow) => {
  s.add(soft(27, 3, 27, 1), PANEL, [0, 1.5, 0]);
  s.add(soft(22, 1.6, 22, 0.6), INK, [0, 3.4, 0]);
  s.add(crisp(drum(7.4, 9, 1.6, 26)), CHROME, [0, 4.8, 0]);
  for (const x of [-11.6, 11.6])
    for (const z of [-11.6, 11.6])
      s.add(crisp(drum(0.9, 1, 0.7, 10)), CHROME, [x, 3.2, z]);
  for (const k of [-1, 1]) {
    glow.add(soft(26, 0.5, 0.6, 0.15), HUE.pink, [0, 2.9, k * 13.1]);
    glow.add(soft(0.6, 0.5, 26, 0.15), HUE.pink, [k * 13.1, 2.9, 0]);
  }
});
/** It turns about its foot. */
const joystick = fun(
  (s) => {
    s.add(
      lathe(
        [
          [6.4, 3.4],
          [5.4, 5.6],
          [3, 7.4],
          [2, 9.4],
          [1.5, 10],
        ],
        24
      ),
      0x151938
    );
    for (const [r, y] of [
      [5.7, 5.2],
      [3.6, 7.1],
    ])
      s.add(hoop(r, 0.3, 24, 6).rotateX(Math.PI / 2), 0x3a4290, [0, y, 0]);
    s.add(drum(1.5, 1.5, 22, 14), CHROME, [0, 20, 0]);
    s.add(round(32, 24), RED, [0, 34, 0], 7);
    // Where the light catches it.
    s.add(round(12, 8), 0xffb0b8, [-3.4, 38.4, 3], [1.9, 1.3, 1.9]);
  },
  { grain: 0.03 },
  true
);

const bouncer = (hue: number) =>
  fun((s, glow) => {
    s.add(crisp(drum(8.8, 9.6, 1.4, 34)), 0x1b2050, [0, 0.7, 0]);
    glow.add(hoop(8.7, 0.28, 36, 6).rotateX(Math.PI / 2), hue, [0, 1.5, 0]);
    s.add(
      lathe(
        [
          [7.7, 1],
          [7.7, 2.5],
          [7.1, 3.3],
          [5.4, 3.6],
          [0, 3.3],
        ],
        34
      ),
      hue
    );
    s.add(hoop(5.9, 0.16, 30, 5).rotateX(Math.PI / 2), WHITE, [0, 3.55, 0]);
  });
const bigbutton = fun((s, glow) => {
  s.add(crisp(drum(13, 14, 2.4, 40)), 0x1b2050, [0, 1.2, 0]);
  glow.add(
    hoop(12.7, 0.5, 44, 7).rotateX(Math.PI / 2),
    HUE.yellow,
    [0, 2.5, 0]
  );
  s.add(
    lathe(
      [
        [11.4, 2],
        [11.4, 5],
        [10.8, 5.8],
        [9.6, 6],
        [0, 6],
      ],
      44
    ),
    RED
  );
  // Go: an arrow, as on every machine there ever was.
  s.add(
    wedge(
      [
        [-3, -4.6],
        [5, 0],
        [-3, 4.6],
      ],
      0.3,
      0.05
    ).rotateX(-Math.PI / 2),
    WHITE,
    [0, 6.1, 0]
  );
});

const coin = blocks((b) => {
  for (let y = 0; y <= 6; y += 1)
    for (let z = -3; z <= 3; z += 1) {
      const far = Math.hypot(y - 3, z);
      if (far > 3.5) continue;
      b.box([0, y, z], [0, y, z], far > 2.4 ? 0xffc62e : 0xffb61a, far <= 2.4);
    }
  b.box([0, 2, 0], [0, 4, 0], 0xfff0b0, true);
}, 0.86);

const cloud = (seed: number) =>
  blocks((b) => {
    const lumps = [
      [0, 6, 2],
      [-5 + seed, 4, 1.4],
      [5, 4 + (seed % 2), 1.5],
      [seed * 2 - 2, 3.4, 3],
    ];
    b.fill([10, 4, 4], (x, y, z) =>
      lumps.some(
        ([a, r, up]) =>
          Math.hypot(x - a, (y - 0.4) * (4 / up), z * 1.5) < r + 0.3
      )
        ? y > 1
          ? 0xe6dcff
          : y > 0
            ? 0xb9a6f0
            : 0x8b78d8
        : null
    );
  }, 2.4);
const tree = (leaf: number, low: number) =>
  blocks((b) => {
    b.box([-1, 0, -1], [0, 4, 0], 0x6a4030);
    b.box([-3, 5, -3], [2, 8, 2], leaf).box([-2, 9, -2], [1, 10, 1], leaf);
    b.box([-3, 5, -3], [2, 5, 2], low);
    b.box([-4, 6, -1], [-4, 7, 0], leaf).box([3, 6, -1], [3, 7, 0], leaf);
    b.box([-2, 7, 3], [-1, 8, 3], 0xff4f9e, true);
    b.box([3, 7, -1], [3, 7, -1], HUE.yellow, true);
    b.box([0, 10, 1], [0, 10, 1], 0xff4f9e, true);
  }, 1.5);

/** Straight up out of the floor, and nothing in it. */
const pipe = (high: number) =>
  fun((s, glow) => {
    s.add(crisp(drum(4.4, 4.4, high, 8)), 0xe0672a, [0, high / 2, 0]);
    s.add(crisp(drum(5.5, 5.5, 3, 8)), 0xff8a3a, [0, high - 1.5, 0]);
    s.add(crisp(drum(4.2, 4.2, 0.12, 8)), 0x05060c, [0, high + 0.02, 0]);
    glow.add(hoop(5.6, 0.16, 8, 4).rotateX(Math.PI / 2), 0xffd9a0, [
      0,
      high - 3,
      0,
    ]);
    s.add(soft(0.4, high - 4, 0.9, 0.1), 0xffc08a, [-4.1, (high - 3) / 2, -1]);
  });
/** Bump it from underneath. */
const bump = (hue: number, mark: "coin" | "shout" | null) =>
  fun((s, glow) => {
    s.add(soft(6.3, 6.3, 6.3, 0.5), hue, [0, 3.2, 0]);
    const dot = mark ? 0xfff2c0 : 0x3a2c24;
    for (const y of [1, 5.4])
      for (const z of [-2.2, 2.2])
        s.add(soft(6.5, 0.6, 0.6, 0.1), dot, [0, y, z]);
    if (mark === "shout") {
      glow.add(soft(6.6, 2.5, 0.95, 0.1), 0xffffff, [0, 3.9, 0]);
      glow.add(soft(6.6, 0.95, 0.95, 0.1), 0xffffff, [0, 1.7, 0]);
    } else if (mark)
      glow.add(
        hoop(1.25, 0.3, 8, 4).rotateY(Math.PI / 2),
        0xffffff,
        [-3.2, 3.2, 0]
      );
  });

/** Room for one, standing. It has a face, but only just. */
const train = fun((s, glow) => {
  // Along z, because that is the way it goes.
  s.add(soft(12, 1.6, 26, 0.4), 0x2f6bff, [0, 1.6, 0]);
  s.add(soft(12.4, 0.5, 26.4, 0.15), 0xffcf2e, [0, 2.15, 0]);
  s.add(soft(10, 1.4, 24, 0.3), INK, [0, 0.4, 0]);
  for (const z of [-10, -5, 0, 5, 10])
    s.add(crisp(drum(1.5, 1.5, 1, 12)).rotateZ(Math.PI / 2), RED, [
      -5.6,
      -0.4,
      z,
    ]);
  for (const z of [-11.5, 11.5])
    glow.add(round(10, 8), 0xfff2b0, [-6, 1.3, z], 0.7);
});
const pad = fun((s, glow) => {
  s.add(soft(10, 0.8, 10, 0.2), 0x1b2050, [0, 0.4, 0]);
  for (const y of [0.9, 1.5, 2.1])
    s.add(hoop(2.9, 0.28, 16, 6).rotateX(Math.PI / 2), CHROME, [0, y, 0]);
  s.add(soft(10, 0.8, 10, 0.3), HUE.green, [0, 2.6, 0]);
  glow.add(soft(0.4, 0.5, 9.4, 0.1), WHITE, [-5, 2.6, 0]);
});

const pole = fun(
  (s, glow) => {
    const n = 13;
    for (let i = 0; i < n; i += 1)
      s.add(
        crisp(drum(0.95, 0.95, POLE.long / n, 10)),
        i % 2 ? 0xff3d6a : WHITE,
        [0, ((i + 0.5) * POLE.long) / n, 0]
      );
    s.add(soft(7, 2.6, 7, 0.5), PANEL, [0, 1.3, 0]);
    glow.add(round(14, 10), HUE.yellow, [0, POLE.long + 1, 0], 2);
  },
  { grain: 0.03 },
  true
);

/** Platform nine, and a car. */
const NINE = ["###", "#.#", "###", "..#", "###"];
const CAR = [".###.", "#####", ".#.#."];
const platformsign = blocks((b) => {
  b.box([0, 0, 0], [0, 8, 0], 0x8b93c8);
  b.box([0, 9, -7], [0, 17, 7], 0x1c2560);
  b.box([0, 9, -7], [0, 9, 7], HUE.cyan, true);
  b.box([0, 17, -7], [0, 17, 7], HUE.cyan, true);
  // Seen from both sides, but read from +x.
  NINE.forEach((row, i) =>
    [...row].forEach((c, k) => {
      if (c === "#") b.box([1, 15 - i, 5 - k], [1, 15 - i, 5 - k], WHITE, true);
    })
  );
  CAR.forEach((row, i) =>
    [...row].forEach((c, k) => {
      if (c === "#")
        b.box([1, 14 - i, -1 - k], [1, 14 - i, -1 - k], HUE.yellow, true);
    })
  );
}, 0.78);

const brick = (hue: number, top: number) =>
  fun((s, glow) => {
    s.add(soft(6.7, 5, 11.9, 0.6), hue, [0, 2.5, 0]);
    s.add(soft(4.9, 0.3, 10, 0.1), top, [0, 5, 0]);
    glow.add(soft(0.3, 0.45, 10.4, 0.1), top, [-3.3, 4.6, 0]);
  });

export const PROPS: Readonly<Record<string, () => LandModel>> = {
  ...Object.fromEntries(HUES.map((h, i) => [`cabinet${i}`, cabinet(h)])),
  deadcabinet: cabinet(0x565c7c, false, 0.72),
  livecabinet: cabinet(0xff4fd8, true, 0.72),
  stickbase,
  joystick,
  bouncer0: bouncer(0xff3048),
  bouncer1: bouncer(HUE.yellow),
  bouncer2: bouncer(0x2f8cff),
  bigbutton,
  coin,
  cloud0: cloud(0),
  cloud1: cloud(1),
  cloud2: cloud(2),
  blocktree0: tree(0x18b894, 0x0f7a72),
  blocktree1: tree(0x6a5cf0, 0x40349e),
  pipe9: pipe(9),
  pipe11: pipe(11),
  pipe8: pipe(8),
  bump: bump(0xff5a7a, "shout"),
  bumpcoin: bump(0xffb02e, "coin"),
  bumped: bump(0x7a6a72, null),
  train,
  pad,
  pole,
  platformsign,
  brick0: brick(0xff3d6a, 0xffb0c4),
  brick1: brick(0xff8424, 0xffd2a0),
  brick2: brick(0xf2c41e, 0xfff2b0),
  brick3: brick(0x2fd07a, 0xbaffd8),
  brick4: brick(0x3f8cff, 0xc0dcff),
};
