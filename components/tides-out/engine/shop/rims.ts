import type { BufferGeometry } from "three";
import type { RimId, TyreId } from "@/lib/tides-out/custom";
import { drum, lathe, type At, type Sculpt } from "../models/kit";
import { PAINT, part, solid } from "../parts/finish";

/**
 * Real wheels: any rim in any tyre. As the toy wheels (parts/wheels.ts), the
 * axle is along z, the tyre's radius 1 and it is 1 wide; only the +z side is
 * ever seen from near, so that is where the work goes.
 */
const TAU = Math.PI * 2;
const RUBBER = 0x1b1d1f;
const { rim: RIM, chrome: CHROME } = PAINT;

type Line = readonly (readonly [r: number, z: number])[];
const turned = (line: Line, n: number, angle = 0.5) =>
  lathe(line, n, angle).rotateX(Math.PI / 2);
const round = (s: Sculpt, n: number, build: (i: number) => void, from = 0) => {
  for (let i = 0; i < n; i += 1)
    s.within([0, 0, 0], [0, 0, from + (i / n) * TAU], () => build(i));
};
const bolt = (r = 0.05, h = 0.06) =>
  drum(r, r * 0.85, h, 6).rotateX(Math.PI / 2);

interface Spoke {
  /** Radius, half as wide, and how far out its face is, at each end. */
  from: readonly [r: number, half: number, z: number];
  to: readonly [r: number, half: number, z: number];
  deep?: number;
  /** How much narrower the face is than the root. */
  bevel?: number;
  /** Sideways, at the far end. */
  skew?: number;
}
/** One spoke along +x: a flat face, two bevels, two sides. */
function spoke({ from, to, deep = 0.16, bevel = 0.6, skew = 0 }: Spoke) {
  const end = ([r, half, z]: Spoke["from"], y: number): At[] => [
    [r, y - half, z - deep],
    [r, y - half, z - 0.045],
    [r, y - half * bevel, z],
    [r, y + half * bevel, z],
    [r, y + half, z - 0.045],
    [r, y + half, z - deep],
  ];
  const at = [...end(from, 0), ...end(to, skew)];
  return solid(
    at,
    [0, 1, 2, 3, 4].map((i) => [i, i + 6, i + 7, i + 1])
  );
}
/** The barrel behind and the lip in front. `dish` is how deep it is set. */
function barrel(s: Sculpt, lip: number, dish = 0.2, paint: number = RIM): void {
  s.add(
    turned(
      [
        [1, 0.4],
        [0.99, 0.47],
        [0.955, 0.485],
        [0.955 - lip, 0.46],
        [0.93 - lip, 0.46 - dish],
        [0.86, -0.3],
      ],
      30
    ),
    paint
  );
  // The dark behind, and the brake that shows through.
  s.add(
    turned(
      [
        [0.9, -0.3],
        [0, -0.3],
      ],
      24
    ),
    0x101214
  );
  s.add(
    turned(
      [
        [0.66, -0.22],
        [0.66, -0.06],
        [0.36, -0.06],
        [0.34, -0.02],
        [0, -0.02],
      ],
      24
    ),
    0x3b4046
  );
}
const hub = (
  s: Sculpt,
  r: number,
  z: number,
  nuts = 5,
  paint: number = RIM
) => {
  s.add(
    turned(
      [
        [r, z - 0.2],
        [r, z - 0.03],
        [r * 0.9, z],
        [r * 0.45, z],
        [r * 0.4, z + 0.05],
        [0, z + 0.06],
      ],
      16
    ),
    paint
  );
  round(
    s,
    nuts,
    () => s.add(bolt(0.036, 0.05), CHROME, [r * 0.68, 0, z + 0.01]),
    0.3
  );
};

/** Each drawn as big as 1; the tyre says how much of it there is. */
const RIMS: Record<Exclude<RimId, "none">, (s: Sculpt) => void> = {
  five(s) {
    barrel(s, 0.05);
    round(s, 5, () =>
      s.add(
        spoke({ from: [0.14, 0.17, 0.4], to: [0.92, 0.115, 0.43], deep: 0.24 }),
        RIM
      )
    );
    hub(s, 0.25, 0.42);
  },
  split(s) {
    barrel(s, 0.05);
    round(s, 5, () => {
      for (const y of [1, -1])
        s.add(
          spoke({
            from: [0.16, 0.075, 0.38],
            to: [0.93, 0.055, 0.43],
            skew: y * 0.2,
            deep: 0.2,
          }),
          RIM
        );
    });
    hub(s, 0.24, 0.41);
  },
  multi(s) {
    barrel(s, 0.03);
    round(s, 10, () =>
      s.add(spoke({ from: [0.16, 0.055, 0.36], to: [0.95, 0.042, 0.44] }), RIM)
    );
    hub(s, 0.2, 0.39);
  },
  mesh(s) {
    // Two-piece: a polished lip, and a net of crossing spokes in it.
    barrel(s, 0.12, 0.16, CHROME);
    round(s, 10, () => {
      for (const y of [1, -1])
        s.add(
          spoke({
            from: [0.2, 0.032, 0.36 + (y > 0 ? 0.012 : 0)],
            to: [0.84, 0.03, 0.34],
            skew: y * 0.27,
            deep: 0.12,
          }),
          RIM
        );
    });
    round(s, 10, () => s.add(bolt(0.024, 0.03), CHROME, [0.83, 0, 0.37]));
    hub(s, 0.24, 0.38, 4);
  },
  dish(s) {
    // As deep as a soup plate.
    barrel(s, 0.05, 0.58, CHROME);
    round(s, 5, () =>
      s.add(
        spoke({ from: [0.12, 0.15, 0], to: [0.87, 0.13, -0.08], deep: 0.14 }),
        RIM
      )
    );
    hub(s, 0.24, 0.03);
  },
  turbine(s) {
    barrel(s, 0.05);
    round(s, 16, () =>
      s.add(
        spoke({
          from: [0.24, 0.05, 0.42],
          to: [0.92, 0.085, 0.36],
          skew: 0.22,
          bevel: 0.2,
        }),
        RIM
      )
    );
    s.add(
      turned(
        [
          [0.3, 0.3],
          [0.28, 0.42],
          [0.12, 0.49],
          [0, 0.5],
        ],
        18
      ),
      CHROME
    );
  },
  blade(s) {
    barrel(s, 0.03);
    round(s, 7, () => {
      s.add(
        spoke({
          from: [0.12, 0.09, 0.36],
          to: [0.94, 0.11, 0.45],
          skew: 0.3,
          bevel: 0.35,
          deep: 0.2,
        }),
        RIM
      );
    });
    hub(s, 0.2, 0.4);
  },
  star(s) {
    barrel(s, 0.1, 0.2, CHROME);
    round(s, 6, () =>
      s.add(
        spoke({
          from: [0.05, 0.26, 0.42],
          to: [0.87, 0.045, 0.38],
          bevel: 0.12,
          deep: 0.2,
        }),
        RIM
      )
    );
    hub(s, 0.17, 0.44, 6, CHROME);
  },
  steel(s) {
    // Honest: a pressed disc with a ring of holes, and a chrome cap.
    barrel(s, 0.05, 0.28);
    s.add(
      turned(
        [
          [0.9, 0.14],
          [0.76, 0.2],
          [0.62, 0.32],
          [0.44, 0.34],
          [0.36, 0.24],
          [0, 0.24],
        ],
        24,
        0.8
      ),
      RIM
    );
    round(s, 8, () =>
      s.add(
        turned(
          [
            [0.095, 0],
            [0, 0.002],
          ],
          10
        ),
        0x0b0c0d,
        [0.7, 0, 0.268],
        1,
        [0, 0.7, 0]
      )
    );
    s.add(
      turned(
        [
          [0.24, 0.22],
          [0.23, 0.32],
          [0.14, 0.4],
          [0, 0.42],
        ],
        16
      ),
      CHROME
    );
    round(s, 5, () => s.add(bolt(0.035, 0.06), CHROME, [0.31, 0, 0.27]));
  },
  beadlock(s) {
    // A ring bolted on outside, so that the tyre stays put on a rock.
    barrel(s, 0.05, 0.24);
    s.add(
      turned(
        [
          [1.02, 0.44],
          [1.02, 0.5],
          [0.8, 0.5],
          [0.8, 0.36],
        ],
        24
      ),
      RIM
    );
    round(s, 10, () => s.add(bolt(0.036, 0.05), CHROME, [0.91, 0, 0.51]));
    round(s, 8, () =>
      s.add(
        spoke({
          from: [0.16, 0.1, 0.2],
          to: [0.84, 0.1, 0.3],
          deep: 0.2,
          bevel: 0.75,
        }),
        0x24272a
      )
    );
    hub(s, 0.3, 0.26, 4, 0x24272a);
  },
  wire(s) {
    // Knock-offs: thin wires laced across, one spinner in the middle.
    barrel(s, 0.05, 0.3, CHROME);
    round(s, 18, (i) => {
      const y = i % 2 ? 0.2 : -0.2;
      s.add(
        spoke({
          from: [0.12, 0.016, i % 2 ? 0.36 : 0.24],
          to: [0.9, 0.016, i % 2 ? 0.08 : 0.2],
          skew: y,
          deep: 0.035,
        }),
        CHROME
      );
    });
    s.add(
      turned(
        [
          [0.17, 0.1],
          [0.15, 0.36],
          [0.1, 0.43],
          [0, 0.45],
        ],
        14
      ),
      RIM
    );
    round(s, 3, () =>
      s.add(
        spoke({
          from: [0.03, 0.05, 0.47],
          to: [0.27, 0.02, 0.45],
          deep: 0.08,
        }),
        CHROME
      )
    );
  },
  solid(s) {
    // For going very fast in a straight line.
    barrel(s, 0.03);
    s.add(
      turned(
        [
          [0.92, 0.4],
          [0.86, 0.455],
          [0.5, 0.475],
          [0.2, 0.44],
          [0, 0.44],
        ],
        28,
        0.4
      ),
      RIM
    );
    round(s, 5, () =>
      s.add(
        spoke({
          from: [0.56, 0.02, 0.485],
          to: [0.84, 0.05, 0.472],
          deep: 0.02,
          bevel: 1,
        }),
        0x0d0e10
      )
    );
    s.add(bolt(0.09, 0.06), CHROME, [0, 0, 0.46]);
  },
};

/** How much of the wheel is rim. */
const ROOM: Readonly<Record<TyreId, number>> = {
  road: 0.7,
  low: 0.82,
  slick: 0.68,
  offroad: 0.6,
  whitewall: 0.62,
  redline: 0.7,
};

function rubber(s: Sculpt, id: TyreId): void {
  const r = ROOM[id];
  const wall = 1 - r;
  const isMud = id === "offroad";
  const top = isMud ? 0.91 : 1;
  const side = (z: number): Line => [
    [r - 0.03, 0.38 * z],
    [r + wall * 0.12, 0.47 * z],
    [r + wall * 0.42, 0.5 * z],
    [top - wall * 0.24, 0.48 * z],
    [top - 0.012, 0.4 * z],
  ];
  const tread: Line =
    id === "slick" || isMud
      ? [
          [top, -0.3],
          [top, 0.3],
        ]
      : [-0.24, 0, 0.24].flatMap((z): Line => [
          [1, z - 0.045],
          [0.965, z - 0.03],
          [0.965, z + 0.03],
          [1, z + 0.045],
        ]);
  s.add(
    turned(
      [
        ...side(-1).filter((_, i) => i % 2 === 0),
        ...tread,
        ...side(1).slice().reverse(),
      ],
      28
    ),
    RUBBER
  );
  const band = (from: number, to: number, paint: number) =>
    s.add(
      turned(
        [
          [r + wall * to, 0.503],
          [r + wall * ((from + to) / 2), 0.514],
          [r + wall * from, 0.497],
        ],
        32
      ),
      paint
    );
  if (id === "whitewall") band(0.2, 0.62, 0xf4f1e8);
  if (id === "redline") band(0.42, 0.56, 0xe0231c);
  if (id === "slick")
    // Lettering, as far as anyone can read it at that speed.
    round(s, 2, () => {
      for (let i = -3; i <= 3; i += 1)
        s.within([0, 0, 0], [0, 0, i * 0.115], () =>
          s.add(
            spoke({
              from: [r + wall * 0.32, 0.03 + 0.008 * (i & 1), 0.512],
              to: [r + wall * 0.72, 0.036, 0.508],
              deep: 0.02,
              bevel: 1,
            }),
            0xffcf2e
          )
        );
    });
  if (!isMud) return;
  // Blocks, one side then the other, with a shoulder on each.
  round(s, 14, (i) => {
    for (const z of [1, -1]) {
      const a = (z > 0 ? 0 : Math.PI / 14) + (i % 2 ? 0.03 : 0);
      const at = (rad: number, half: number, zz: number): At[] =>
        [-1, 1].map((q) => {
          const b = a + (q * half) / rad;
          return [Math.cos(b) * rad, Math.sin(b) * rad, zz * z];
        });
      const c = [
        ...at(1, 0.13, i % 2 ? 0.02 : 0.1),
        ...at(1, 0.11, 0.42),
        ...at(0.86, 0.13, 0.505),
        ...at(0.88, 0.16, i % 2 ? 0 : 0.07),
      ];
      const f = [
        [0, 1, 3, 2],
        [2, 3, 5, 4],
        [6, 7, 1, 0],
        [6, 0, 2, 4],
        [1, 7, 5, 3],
      ];
      s.add(solid(c, z > 0 ? f.map((q) => q.slice().reverse()) : f), 0x2b2e31);
    }
  });
}

export function buildRim(
  rim: Exclude<RimId, "none">,
  tyre: TyreId
): { body: BufferGeometry } {
  return {
    body: part(
      (s) => {
        rubber(s, tyre);
        s.within([0, 0, 0], [0, 0, 0], () => RIMS[rim](s), [
          ROOM[tyre],
          ROOM[tyre],
          1,
        ]);
      },
      {
        isTurning: true,
        isShop: true,
        cell: 0.07,
        grain: 0.03,
        shade: [0.45, 0.42, 0.42],
      }
    ),
  };
}
