import { Color, type BufferGeometry } from "three";
import {
  AIRPORT_FOOTPRINTS,
  type AIRPORT_MARKS,
} from "@/lib/tides-out/far/airport";
import {
  ball,
  beam,
  bend,
  block,
  crisp,
  dice,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  noise,
  patchy,
  pave,
  rise,
  rope,
  ROPE,
  Sculpt,
  sheet,
  smooth,
  type At,
  type Model,
  type Slope,
  type Tint,
} from "../kit";

const MIX = new Color();
const SAND = 0xb9976a;
/** Paint that has been under the sea: grimy low down, a little green on top. */
const worn = (hex: number, low = 0x9c8a6c): Tint => {
  const [a, b, g] = [new Color(hex), new Color(low), new Color(0x7f8f58)];
  return (c, x, y, z, _nx, ny) => {
    const n = noise(x * 0.35, y * 0.5, z * 0.35);
    c.copy(a).lerp(b, 0.42 * smooth(0.45, 0.85, n));
    c.lerp(g, 0.4 * smooth(0.4, 0.9, ny) * smooth(0.55, 0.8, n));
  };
};
const WHITE = worn(0xf1ead9);
const CORAL = worn(0xe2532c, 0xa84a2c);
const TEAL = worn(0x1c8f93, 0x2f6f6c);
const MUSTARD = worn(0xf0ac28, 0xb98a3a);
const STEEL = metal(0x97a1a6, 0.3);
const TYRE = 0x24272a;
const GLASS = 0x1c3440;
const PLANK = patchy(0x8d7150, 0xa98a62, 2.2, 0.3);
const CONCRETE = patchy(0xb9b1a0, 0x9d978a, 4, 0.35);
const LAMP = 0xffd68a;

/** From one corner to the other. */
export function box(
  s: Sculpt,
  paint: number | Tint,
  [x0, x1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  worn = 0.08
): void {
  s.add(block(x1 - x0, y1 - y0, z1 - z0, worn), paint, [
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    (z0 + z1) / 2,
  ]);
}

/** A flat star of five, one point up, both sides the same: 1 in reach. */
const star5 = () => {
  const g = bend(drum(1, 1, 0.12, 10), (v) => {
    const i = Math.round(Math.atan2(v.x, v.z) / (Math.PI / 5));
    const k = i % 2 ? 0.44 : 1;
    v.set(v.x * k, v.z * k, -v.y);
  });
  g.deleteAttribute("normal");
  return g;
};
/** A round flat thing facing ±z, `out` thick: windows and lamps. */
const pane = (
  s: Sculpt,
  paint: number | Tint,
  at: At,
  [w, h, out]: At,
  tip = 0
) => s.add(ball(8, 2), paint, at, [w, out, h], [Math.PI / 2 + tip, 0, 0]);
/** A plain board, four corners and no more. */
const board = (long: number, wide: number, thick = 0.12) =>
  sheet((u, v) => [(u - 0.5) * long, 0, (0.5 - v) * wide], 1, 1, { thick });

interface Rib {
  /** How far out along it. */
  z: number;
  /** Its front edge, its back edge, its top and its thickness. */
  front: number;
  back: number;
  y: number;
  thick: number;
}
/** A wing out along +z through `ribs`, flat on top. */
function wing(ribs: readonly Rib[], nv: number): BufferGeometry {
  const RING: readonly (readonly [number, number])[] = [
    [0, -0.45],
    [0.05, -0.12],
    [0.2, 0],
    [0.6, 0],
    [0.92, -0.06],
    [1, -0.3],
    [0.94, -0.42],
    [0.5, -0.95],
    [0.16, -1],
    [0.03, -0.8],
  ];
  const n = RING.length;
  const [first, last] = [ribs[0].z, ribs[ribs.length - 1].z];
  const at = (z: number): Rib => {
    const i = Math.max(
      1,
      ribs.findIndex((r, k) => k > 0 && r.z >= z)
    );
    const [a, b] = [ribs[i - 1], ribs[i]];
    const u = (z - a.z) / (b.z - a.z);
    const mid = (p: number, q: number) => p + (q - p) * u;
    return {
      z,
      front: mid(a.front, b.front),
      back: mid(a.back, b.back),
      y: mid(a.y, b.y),
      thick: mid(a.thick, b.thick),
    };
  };
  return sheet(
    (u, v) => {
      const i = Math.round((((u % 1) + 1) % 1) * n) % n;
      // The first row and the last close its ends.
      const j = Math.round(v * (nv + 2));
      const w = Math.max(0, Math.min(1, (j - 1) / nv));
      const r = at(first + (last - first) * w);
      const end = j <= 0 || j > nv + 1 ? 0.05 : 1;
      const [c, up] = RING[i];
      return [
        r.front + (r.back - r.front) * (0.5 + (c - 0.5) * end),
        r.y + r.thick * (-0.5 + (up + 0.5) * end),
        r.z,
      ];
    },
    n,
    nv + 2,
    { thick: 0, isLoop: true, angle: 0.5 }
  );
}

/** Wheels side by side on a leg, their foot on the sand. */
function wheels(
  s: Sculpt,
  at: At,
  r: number,
  top: number,
  apart = 1.7,
  wide = 1.1
): void {
  s.within(at, [0, 0, 0], () => {
    for (const z of [-apart, apart]) {
      s.add(drum(r, r, wide, 14), TYRE, [0, r - 0.2, z], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.add(
        drum(r * 0.55, r * 0.55, wide + 0.16, 8),
        STEEL,
        [0, r - 0.2, z],
        1,
        [Math.PI / 2, 0, 0]
      );
    }
    s.add(drum(0.3, 0.3, apart * 2, 8), STEEL, [0, r - 0.2, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    s.add(drum(0.42, 0.42, top - r, 10), STEEL, [0, (top + r) / 2, 0]);
  });
}

/** A ramp of ribbed plates with painted arrows up it and a kerb each side. */
function plates(
  s: Sculpt,
  r: Slope,
  n: number,
  paint: number | Tint,
  arrow: number | Tint,
  thick = 0.5
): void {
  pave(s, r, n, (i, _k, long) => {
    s.add(block(long + 0.1, thick, r.wide, 0.1), paint, [0, -thick / 2, 0]);
    if (i % 2 === 0)
      for (const z of [-1, 1])
        s.add(board(Math.min(long, 2.6), 0.8), arrow, [0, 0.1, z * 1.2], 1, [
          0,
          z * 0.85,
          0,
        ]);
  });
  s.within([r.x, r.base ?? 0, r.z], [0, -r.yaw, 0], () => {
    for (const z of [-1, 1])
      s.add(
        beam(r.long, 0.6, 0.5, {
          seg: 6,
          curve: (u) => [r.high * rise(u) + 0.1, (z * r.wide) / 2],
        }),
        STEEL
      );
  });
}

/** A suitcase standing on its long edge, about 3 long. */
function luggage(
  s: Sculpt,
  paint: number | Tint,
  trim: number | Tint,
  isFine = false
): void {
  s.add(block(3, 2, 1, 0.3), paint, [0, 1, 0]);
  s.add(block(3.06, 0.14, 1.06), trim, [0, 1, 0]);
  for (const x of [-0.95, 0.95]) {
    s.add(block(0.26, 2.08, 1.1), trim, [x, 1, 0]);
    s.add(block(0.3, 0.32, 0.12), STEEL, [x, 1.55, 0.58]);
  }
  s.add(
    limb(
      [
        [-0.45, 2, 0],
        [-0.36, 2.34, 0],
        [0.36, 2.34, 0],
        [0.45, 2, 0],
      ],
      0.1,
      7,
      5
    ),
    trim
  );
  if (!isFine) return;
  for (const x of [-1.42, 1.42])
    for (const y of [0.14, 1.86])
      for (const z of [-0.44, 0.44]) s.add(ball(7, 5), STEEL, [x, y, z], 0.17);
  // Where it has been: a fish, a sun and a palm.
  s.add(drum(0.4, 0.4, 0.05, 12), 0xf4e3b4, [0.1, 0.62, 0.51], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  s.add(ball(8, 5), 0xe4603a, [0.05, 0.62, 0.53], [0.24, 0.13, 0.04]);
  s.add(
    drum(0, 0.13, 0.16, 4),
    0xe4603a,
    [0.3, 0.62, 0.54],
    [1, 1, 0.3],
    [0, 0, 1.57]
  );
  s.add(block(0.62, 0.42, 0.05), 0x2f8fa8, [-0.3, 1.46, 0.51], 1, [0, 0, 0.2]);
  s.add(ball(8, 5), 0xffd24a, [-0.34, 1.44, 0.54], [0.14, 0.14, 0.03]);
  s.add(star5(), 0xf6f0dc, [0.45, 1.3, 0.52], 0.22);
}

// --------------------------------------------------------------- the jet

const JET = { r: 10.5, y: 14, front: 35, back: -35, tail: -59 } as const;
/** The hull's middle and how far round it is, at x. */
const hullAt = (x: number): [y: number, r: number] => {
  const u = Math.max(0, (-24 - x) / 35);
  const r = JET.r - 8.4 * u ** 1.35;
  return [JET.y + (JET.r - r) * 0.86, r];
};
/** A place on the hull: `a` round from +z over the top. */
const onHull = (x: number, a: number, out = 0): At => {
  const [y, r] = hullAt(x);
  return [x, y + (r + out) * Math.sin(a), (r + out) * Math.cos(a)];
};
/** Painted out, padded in. */
const skin: Tint = (c, x, y, z, nx, ny, nz) => {
  const [mid, r] = hullAt(x);
  if (Math.hypot(y - mid, z) < r - 0.3) c.set(y > 19 ? 0xcfc9b8 : 0x8fa39c);
  else BELLY(c, x, y, z, nx, ny, nz);
};
const BELLY: Tint = (c, x, y, z, nx, ny, nz) => {
  WHITE(c, x, y, z, nx, ny, nz);
  if (y < 11.4) c.lerp(MIX.set(0x8a9499), 0.75);
};

/** A band of paint along her side, from angle `a` to `b`. */
function band(
  s: Sculpt,
  paint: Tint,
  side: number,
  x0: number,
  x1: number,
  a: (x: number) => number,
  b: (x: number) => number,
  n = 18
): void {
  s.add(
    sheet(
      (u, v) => {
        const x = x0 + (x1 - x0) * (side > 0 ? 1 - u : u);
        const out = 0.1 + 0.2 * smooth(-18, -32, x);
        const p = onHull(x, a(x) + (b(x) - a(x)) * v, out);
        return [p[0], p[1], p[2] * side];
      },
      n,
      1,
      { thick: 0 }
    ),
    paint
  );
}

function engine(s: Sculpt, at: At, size: number, paint: Tint): void {
  s.within(
    at,
    [0, 0, -Math.PI / 2],
    () => {
      s.add(
        lathe(
          [
            [0.5, -1.9],
            [0.72, -1.2],
            [0.96, -0.3],
            [1.04, 0.7],
            [1, 1.15],
            [0.9, 1.28],
            [0.8, 1.15],
            [0.78, 0.6],
            [0, 0.55],
          ],
          16
        ),
        (c, x, y, z, nx, ny, nz) =>
          y / size > 0.95
            ? STEEL(c, x, y, z, nx, ny, nz)
            : paint(c, x, y, z, nx, ny, nz)
      );
      s.add(
        lathe(
          [
            [0.56, -2],
            [0.42, -1.6],
            [0, -1.6],
          ],
          10
        ),
        0x2a2c2e
      );
      for (let i = 0; i < 12; i += 1)
        s.within([0, 0.68, 0], [0, (i / 12) * Math.PI * 2, 0], () =>
          s.add(board(0.6, 0.26, 0.04), 0x5d6870, [0.44, 0, 0], 1, [0.6, 0, 0])
        );
      s.add(ball(10, 6), CORAL, [0, 0.66, 0], [0.22, 0.34, 0.22]);
    },
    size
  );
}

/** The shape of her nose, `u` of the way from the hinge to the tip. */
const noseAt = (to: number, a: number, out = 0): At => {
  const u = Math.max(0, to);
  const r = JET.r * Math.sqrt(Math.max(0, 1 - u ** 2.1)) + out;
  return [
    u * 21,
    JET.y - 3.4 * u ** 1.7 + r * Math.sin(a) * (1 - 0.1 * u),
    r * Math.cos(a),
  ];
};

function jumbojet(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const both = (build: (to: Sculpt) => void) => [s, glow].forEach(build);
  const [nose, floor, tail, flap] = AIRPORT_FOOTPRINTS.jumbojet.ramps;
  const DECK = floor.base!;

  // Open right through, from the nose to under the tail.
  s.add(
    sheet(
      (u, v) => onHull(JET.front + (JET.back - JET.front) * v, u * Math.PI * 2),
      26,
      11,
      { thick: 0.5, isLoop: true, angle: 0.7 }
    ),
    skin
  );
  // The tail goes on over the ramp, flat underneath.
  s.add(
    sheet(
      (u, v) => {
        if (v < 0.05) return [JET.back + 0.02, 21.5, 0];
        const w = Math.min(1, (v - 0.1) / 0.85);
        const x = JET.back + (JET.tail - JET.back) * Math.max(0, w);
        if (v > 0.97) return [JET.tail - 0.8, hullAt(x)[0] + 0.3, 0];
        const p = onHull(x, u * Math.PI * 2);
        return [p[0], Math.max(p[1], DECK + 11.6), p[2]];
      },
      26,
      10,
      { thick: 0, isLoop: true, angle: 0.6 }
    ),
    WHITE
  );
  s.add(hoop(JET.r - 0.1, 0.5, 36, 6), STEEL, [JET.front, JET.y, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  // Doors under the tail, swung out.
  for (const z of [-1, 1])
    s.add(
      sheet(
        (u, v) => {
          const w = z > 0 ? 1 - u : u;
          const p = onHull(JET.back, -0.72 + 1.22 * v);
          return [
            JET.back - 12.5 * w * (0.82 + 0.18 * v),
            p[1] + 2.4 * w * (1 - v),
            z * (p[2] + 3.6 * w * (1 - 0.7 * v)),
          ];
        },
        5,
        6,
        { thick: 0.4 }
      ),
      WHITE
    );
  // Two bands along her, sweeping up to the tail.
  for (const side of [-1, 1]) {
    const lift = (x: number) => 0.75 * smooth(-8, -52, x);
    band(
      s,
      CORAL,
      side,
      JET.front - 0.2,
      -57,
      (x) => -0.2 + lift(x),
      (x) => 0.04 + lift(x) * 1.15,
      24
    );
    band(
      s,
      MUSTARD,
      side,
      JET.front - 0.2,
      -57,
      (x) => -0.31 + lift(x),
      (x) => -0.22 + lift(x),
      24
    );
    band(
      s,
      TEAL,
      side,
      JET.front - 0.2,
      -57,
      (x) => -0.46 + lift(x) * 0.95,
      (x) => -0.33 + lift(x),
      24
    );
  }
  // Windows, the same ones inside and out.
  for (const side of [-1, 1])
    for (let i = 0; i < 19; i += 1) {
      const x = 31.5 - i * 3.4;
      const p = onHull(x, 0.2, -0.25);
      p[2] *= side;
      const isDark = i % 5 === 2;
      pane(s, STEEL, p, [1.05, 1.3, 0.5]);
      pane(isDark ? s : glow, isDark ? GLASS : LAMP, p, [0.78, 1, 0.68]);
    }

  // Inside: a floor of plates, ribs, lamps, and bags strapped up out of the way.
  for (let i = 0; i < 10; i += 1)
    box(
      s,
      i % 2 ? 0x77827f : 0x808b87,
      [28 - i * 7, 34.9 - i * 7],
      [DECK - 0.7, DECK],
      [-7.4, 7.4],
      0.1
    );
  for (let i = 0; i < 6; i += 1) {
    const x = 28 - i * 11.4;
    s.add(
      limb(
        Array.from({ length: 11 }, (_, k): At => {
          const a = -0.5 + (k / 10) * (Math.PI + 1);
          return onHull(x, a, -0.75);
        }),
        0.34,
        15,
        4
      ),
      TEAL
    );
    glow.add(block(6.4, 0.3, 1.5), 0xfff0c4, [x - 5.7, 23.1, 0]);
    glow.add(block(1, 0.12, 0.4), 0xffb23c, [x - 5, DECK + 0.02, 6.6]);
    glow.add(block(1, 0.12, 0.4), 0xffb23c, [x - 5, DECK + 0.02, -6.6]);
  }

  // The nose, swung right up.
  both((to) =>
    to.within([JET.front, 24.3, 0], [0, 0, 1.34], () =>
      to.within([0, -24.3, 0], [0, 0, 0], () => {
        if (to === glow) {
          for (const z of [-1, 1])
            to.add(
              ball(10, 6),
              0xfff2c8,
              noseAt(0.5, 0.05 + (z < 0 ? Math.PI - 0.1 : 0), -0.1),
              [1.3, 0.9, 0.9]
            );
          return;
        }
        s.add(
          sheet(
            (u, v) =>
              noseAt(0.998 * Math.max(0, 1 - v) ** 0.72, u * Math.PI * 2),
            22,
            8,
            { thick: 0.5, isLoop: true, angle: 0.8 }
          ),
          (c, x, y, z, nx, ny, nz) => {
            const u = Math.max(0, Math.min(1, x / 21));
            const edge = JET.r * Math.sqrt(Math.max(0, 1 - u ** 2.1));
            const mid = JET.y - 3.4 * u ** 1.7;
            const far = Math.hypot((y - mid) / (1 - 0.1 * u), z);
            if (far < edge - 0.34 && u < 0.93) c.set(0x7e928c);
            else BELLY(c, x, y + 1.2, z, nx, ny, nz);
          }
        );
        for (const side of [-1, 1])
          for (const [paint, a, b] of [
            [CORAL, -0.2, 0.04],
            [MUSTARD, -0.31, -0.22],
            [TEAL, -0.46, -0.33],
          ] as const)
            s.add(
              sheet(
                (u, v) => {
                  const p = noseAt(
                    0.9 * (side > 0 ? u : 1 - u),
                    a + (b - a) * v,
                    0.1
                  );
                  return [p[0], p[1], p[2] * side];
                },
                9,
                1,
                { thick: 0 }
              ),
              paint
            );
        s.add(hoop(JET.r - 0.3, 0.42, 30, 5), STEEL, [0.1, JET.y, 0], 1, [
          0,
          Math.PI / 2,
          0,
        ]);
      })
    )
  );
  for (const z of [-1, 1])
    s.strut([34, 20, z * 8.4], [43.5, 25.4, z * 8.2], 0.5, 0.5, STEEL);

  // Upstairs, where the pilots sat.
  const hump = (u: number, a: number, out = 0): At => {
    // From the front at 0 to where it runs out at 1.
    const w = 2 * Math.max(0, u) ** 0.62 - 1;
    const k = Math.sqrt(Math.max(0, 1 - w * w));
    return [
      34.4 - 37 * u,
      21 + (8.6 * k + out) * Math.sin(a),
      (7 * k + out) * Math.cos(a),
    ];
  };
  s.add(
    sheet((u, v) => hump(0.004 + 0.99 * v, u * Math.PI), 14, 11, {
      thick: 0,
      angle: 0.8,
    }),
    WHITE
  );
  for (let i = 0; i < 6; i += 1) {
    const a = 0.62 + i * 0.32;
    glow.add(
      sheet((u, v) => hump(0.036 + 0.05 * v, a + 0.02 + u * 0.27, 0.12), 2, 2, {
        thick: 0,
      }),
      (c, _x, y) => c.set(0x2a5f6c).lerp(MIX.set(0xffdf9a), smooth(25, 29, y))
    );
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i += 1) {
      const p = hump(0.2 + i * 0.09, 0.5, 0);
      pane(s, GLASS, [p[0], p[1], p[2] * side], [0.8, 1, 0.45], side * -0.4);
    }

  // Wings, flat enough to drive on.
  const front = (z: number) => 22 - 0.62 * (z - 9);
  const back = (z: number) =>
    -12.4 - 0.02 * (z - 9) - 0.24 * Math.max(0, z - 38);
  const ribs = [6, 30, 47, 55].map((z, i): Rib => ({
    z,
    front: front(z) - (i === 3 ? 3.4 : 0),
    back: back(z),
    y: 13 + (i === 3 ? 0.4 : 0),
    thick: [2.1, 1.6, 1.2, 0.8][i],
  }));
  for (const side of [1, -1])
    s.within(
      [0, 0, 0],
      [0, 0, 0],
      () => {
        s.add(wing(ribs, 8), WHITE);
        // Turned up at the tip.
        s.within([-9.5, 13, 55], [-1.25, 0, 0], () =>
          s.add(
            wing(
              [
                { z: -0.4, front: 1.6, back: -10, y: 0.4, thick: 0.8 },
                { z: 7, front: -6, back: -11.4, y: 0.2, thick: 0.4 },
              ],
              2
            ),
            CORAL
          )
        );
        for (const [z, size] of [
          [17, 3.05],
          [43, 2.8],
        ]) {
          const x = front(z) + 0.4;
          engine(s, [x, 6, z], size, z < 20 ? CORAL : CORAL);
          s.within([x - 1.4, 10.4, z], [0, 0, -0.16], () =>
            s.add(block(8, 4.4, 0.8, 0.2), WHITE)
          );
        }
        // Lines on the wing, and a lamp at its end.
        for (const z of [14, 20.4])
          s.add(board(26, 0.24, 0.1), 0xa9a493, [front(z) - 15, 13.08, z]);
      },
      [1, 1, side]
    );
  for (const side of [1, -1])
    glow.add(
      ball(8, 6),
      side > 0 ? 0x54e08c : 0xff5a3c,
      [-9, 13.9, side * 55.4],
      0.7
    );
  // The road over the +z wing: arrows on it, and the flap let down behind.
  plates(s, flap, 11, worn(0xdcd5c4), CORAL, 0.6);
  for (const x of [-10, -5, 0])
    for (const z of [-1, 1])
      s.add(board(2.6, 0.8), CORAL, [x, 13.1, 30 + z * 1.2], 1, [
        0,
        z * 0.85,
        0,
      ]);
  for (const z of [24.4, 35.6]) {
    s.add(board(13, 0.4), CORAL, [-5, 13.1, z]);
    for (const [x, y] of [
      [-19, 9.2],
      [-26, 5.2],
      [-33, 2.4],
    ])
      s.strut([x, -0.4, z], [x, y, z], 0.6, 0.6, STEEL);
  }
  for (const z of [26, 34])
    s.strut([-13, 11.6, z], [-22, 6.6, z], 0.7, 0.7, STEEL);

  // Her tail in bands, with a gold star on it.
  const fin = (z: number): Rib => ({
    z,
    front: z < 26 ? -33 - 1.2 * (z - 21) : -39 - 0.57 * (z - 26),
    back: -57.4 - 0.08 * (z - 26),
    y: 0.8 - 0.4 * ((z - 21) / 26),
    thick: 1.6 - 0.8 * ((z - 21) / 26),
  });
  s.within([0, 0, 0], [-Math.PI / 2, 0, 0], () => {
    for (const [from, to, paint] of [
      [21, 26, CORAL],
      [26, 28, MUSTARD],
      [28, 43.6, TEAL],
      [43.6, 47, CORAL],
    ] as const)
      s.add(wing([fin(from), fin(to)], 2), paint);
  });
  for (const z of [-1, 1])
    s.add(star5(), 0xffc93c, [-51.6, 35.4, z * 0.75], [4, 4, 3], [0, 0, 0.2]);
  for (const side of [1, -1])
    s.within(
      [0, 0, 0],
      [0, 0, 0],
      () =>
        s.add(
          wing(
            [
              { z: 1, front: -41, back: -56, y: 23.6, thick: 1.4 },
              { z: 21, front: -50.5, back: -56.5, y: 25.4, thick: 0.6 },
            ],
            2
          ),
          WHITE
        ),
      [1, 1, side]
    );

  plates(s, nose, 9, 0x75807d, MUSTARD);
  plates(s, tail, 9, 0x75807d, MUSTARD);
  wheels(s, [26, 0, 0], 2, 5);
  for (const x of [-3, -8.4])
    for (const z of [-5.4, 5.4]) wheels(s, [x, 0, z], 2.1, 6.4, 1.5);

  // Bags nobody ever came back for, tidy by the ramp.
  for (const [x, z, a, p, up] of [
    [40, 11, 0.3, 0, 0],
    [43, 12.6, -0.2, 1, 0],
    [41.4, 14.6, 0.9, 2, 0],
    [39, -11.6, -0.5, 1, 0],
    [-41, 15.4, 0.4, 2, 0],
  ])
    s.within([x, up, z], [0, a, 0], () =>
      luggage(s, [CORAL, TEAL, MUSTARD][p], 0x4a3626)
    );
  s.sand(SAND, [
    [26, 0, 5, 4, 0.9],
    [-6, 0, 7, 9, 1],
    [59, 0, 2.6, 9, 0.35],
    [-59, 0, 2.6, 9, 0.35],
    [-46, 30, 2.6, 8, 0.35],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.32, 0.31, 0.36], grain: 0.2 }),
    glow: glow.bare(),
  };
}

// ------------------------------------------------------------- the tower

const GLOW_GLASS: Tint = (c, x, y, z) =>
  c
    .set(0x1d5a66)
    .lerp(
      MIX.set(0xffd98c),
      0.85 * smooth(3.2, -2.6, y) * (0.6 + 0.4 * noise(x, y, z))
    );

/** A trolley of bags, along x, about 6 long. */
function trolley(s: Sculpt, seed: number): void {
  const roll = dice(seed);
  s.add(block(5.6, 0.5, 3.2), MUSTARD, [0, 1.5, 0]);
  for (const x of [-1.8, 1.8])
    s.add(drum(0.75, 0.75, 3.4, 10), TYRE, [x, 0.7, 0], 1, [Math.PI / 2, 0, 0]);
  s.add(block(1.6, 0.2, 0.2), STEEL, [3.4, 1.5, 0]);
  for (let i = 0; i < 3; i += 1)
    s.within(
      [-1.6 + i * 1.6, 1.75, 0.3 * (roll() - 0.5)],
      [0, 1.4 + 0.4 * roll(), 0],
      () => luggage(s, [CORAL, TEAL, 0x7a4a2c][(i + seed) % 3], 0x3e2c20),
      0.95 + 0.25 * roll()
    );
}

function controltower(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const [up, roof] = AIRPORT_FOOTPRINTS.controltower.ramps;
  // It stands on four legs, with the road between them.
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      s.add(
        limb(
          [
            [x * 12, -1, z * 12.6],
            [x * 11.7, 7, z * 12.4],
            [x * 9.4, 14.5, z * 10],
            [x * 4.6, 20.5, z * 4.6],
            [x * 1.4, 22.5, z * 1.4],
          ],
          [2.3, 1.9],
          13,
          8
        ),
        WHITE
      );
      s.add(drum(3.1, 2.7, 1.6, 10), CORAL, [x * 12, 0.5, z * 12.6]);
    }
  // Bands of old paint up it.
  const line = (y: number) =>
    4.7 + 1.5 * smooth(26, 18, y) + 2.6 * smooth(34, 41, y);
  for (let i = 0; i < 6; i += 1) {
    const [a, b] = [18 + i * 3.9, 18 + (i + 1) * 3.9];
    s.add(
      lathe(
        [
          ...(i ? [] : [[0, a] as const]),
          [line(a), a],
          [line((a + b) / 2), (a + b) / 2],
          [line(b), b],
        ],
        16
      ),
      i % 2 ? WHITE : CORAL
    );
  }
  for (let i = 0; i < 5; i += 1) {
    const [y, a] = [21.5 + i * 3.6, 0.35 + (i % 2) * 0.5];
    const r = line(y);
    s.within([0, y, 0], [0, a, 0], () => {
      s.add(block(0.5, 2, 1.7), STEEL, [r - 0.05, 0, 0]);
      glow.within([0, y, 0], [0, a, 0], () =>
        glow.add(block(0.3, 1.5, 1.2), LAMP, [r + 0.1, 0, 0])
      );
    });
  }
  // The balcony, the glass room and its roof.
  s.add(
    lathe(
      [
        [7, 40.4],
        [12.2, 41.4],
        [12.6, 42.4],
        [8, 42.4],
      ],
      16,
      0.3
    ),
    CONCRETE
  );
  s.add(hoop(12.2, 0.18, 24, 4), CORAL, [0, 44.8, 0], 1, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    s.strut(
      [Math.cos(a) * 12.2, 42, Math.sin(a) * 12.2],
      [Math.cos(a) * 12.2, 44.8, Math.sin(a) * 12.2],
      0.22,
      0.22,
      CORAL,
      { worn: 0.3 }
    );
  }
  glow.add(
    crisp(
      lathe(
        [
          [8.8, -2.6],
          [9.8, 0],
          [10.8, 3.2],
        ],
        8,
        0.3
      )
    ),
    GLOW_GLASS,
    [0, 45, 0]
  );
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    s.strut(
      [Math.sin(a) * 8.9, 42.4, Math.cos(a) * 8.9],
      [Math.sin(a) * 11, 48.4, Math.cos(a) * 11],
      0.55,
      0.55,
      WHITE
    );
  }
  s.add(
    lathe(
      [
        [0, 48],
        [11.8, 48],
        [12.6, 48.6],
        [12.2, 49.6],
        [5, 51],
        [0, 51.2],
      ],
      16,
      0.35
    ),
    CORAL
  );
  // The dish, listening to the sky.
  s.add(drum(2.4, 1.6, 2, 12), WHITE, [0, 52, 0]);
  s.within([0, 55.4, 0], [0, 0.5, 0.72], () => {
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const r = 0.3 + 6.6 * v;
          return [0.085 * r * r - 1, r * Math.sin(a), r * Math.cos(a)];
        },
        18,
        4,
        { thick: 0.35, isLoop: true, angle: 0.7 }
      ),
      WHITE
    );
    s.add(ball(8, 6), CORAL, [4.2, 0, 0], 0.6);
    for (let i = 0; i < 3; i += 1) {
      const a = i * 2.1 + 0.5;
      s.strut(
        [2, 5.6 * Math.sin(a), 5.6 * Math.cos(a)],
        [4.2, 0, 0],
        0.2,
        0.2,
        STEEL
      );
    }
    s.add(drum(0.7, 0.7, 3, 8), STEEL, [-1.8, 0, 0], 1, [0, 0, Math.PI / 2]);
  });
  s.add(drum(0.28, 0.12, 9, 6), STEEL, [-6.4, 54.5, 4]);
  glow.add(ball(9, 7), 0xff4a2e, [-6.4, 59.3, 4], 0.75);

  // The waiting room, its roof the road.
  const [x0, x1] = [roof.x - roof.long / 2, roof.x + roof.long / 2];
  const [z0, z1] = [roof.z - roof.wide / 2 - 0.4, roof.z + roof.wide / 2 + 0.4];
  const H = roof.base!;
  box(
    s,
    WHITE,
    [x0 + 0.6, x1 - 0.6],
    [-1, H - 0.8],
    [z0 + 0.5, z1 - 0.5],
    0.03
  );
  box(s, CONCRETE, [x0, x1], [H - 1, H], [z0, z1], 0.2);
  box(
    s,
    CORAL,
    [x0 + 0.4, x1 - 0.4],
    [H - 2.1, H - 1.3],
    [z0 + 0.3, z1 - 0.3],
    0.1
  );
  for (const z of [z0 + 0.1, z1 - 0.1])
    s.add(block(roof.long, 0.6, 0.5), CORAL, [roof.x, H + 0.1, z]);
  for (let i = 0; i < 5; i += 1)
    for (const side of [0, 1]) {
      const x = x0 + 3 + i * 4;
      const z = side ? z1 - 0.4 : z0 + 0.4;
      const isDoor = side === 1 && i === 2;
      s.add(block(3.5, isDoor ? 6.4 : 4.4, 0.3), STEEL, [
        x,
        isDoor ? 3 : 4.6,
        z,
      ]);
      glow.add(block(3, isDoor ? 6 : 3.9, 0.3), GLOW_GLASS, [
        x,
        isDoor ? 3 : 4.6,
        z + (side ? 0.12 : -0.12),
      ]);
      s.add(block(0.2, isDoor ? 6 : 3.9, 0.4), STEEL, [
        x,
        isDoor ? 3 : 4.6,
        z + (side ? 0.12 : -0.12),
      ]);
    }
  for (const z of [22, 26, 30]) {
    s.add(block(0.3, 4.4, 3.5), STEEL, [x1 - 0.4, 4.6, z]);
    glow.add(block(0.3, 3.9, 3), GLOW_GLASS, [x1 - 0.28, 4.6, z]);
  }
  for (let i = 0; i < 4; i += 1)
    for (const z of [-1, 1])
      s.add(
        board(2.6, 0.8),
        CORAL,
        [x0 + 3 + i * 5, H + 0.1, roof.z + z * 1.2],
        1,
        [0, z * 0.85, 0]
      );
  plates(s, up, 10, 0x8a8f88, CORAL);
  for (const [x, y] of [
    [-10, 7],
    [-16, 4],
    [-22, 1.8],
  ])
    for (const z of [20, 32]) s.strut([x, -0.4, z], [x, y, z], 0.7, 0.7, STEEL);
  // The clock stopped when the sea came in.
  s.add(drum(2, 2, 0.5, 18), STEEL, [x1 + 0.1, H + 2.6, 20.6], 1, [
    0,
    0,
    Math.PI / 2,
  ]);
  s.add(drum(1.7, 1.7, 0.1, 18), 0xf6efd8, [x1 + 0.4, H + 2.6, 20.6], 1, [
    0,
    0,
    Math.PI / 2,
  ]);
  s.add(block(0.1, 1.2, 0.2), TYRE, [x1 + 0.5, H + 3.1, 20.6]);
  s.add(block(0.1, 0.2, 1), TYRE, [x1 + 0.5, H + 2.6, 21]);
  s.add(block(0.4, 1.2, 0.5), STEEL, [x1 + 0.1, H + 0.3, 20.6]);
  // Trolleys, still waiting for the next one in.
  for (let i = 0; i < 3; i += 1)
    s.within([-24 + i * 7, 0, -25], [0, 0, 0], () => trolley(s, i + 1));
  s.sand(SAND, [
    [12, 13, 5, 4, 1.1],
    [-12, -13, 5, 5, 1.3],
    [up.x - up.long / 2, up.z, 2.6, 9, 0.35],
    [x1, 32, 4, 6, 1.4],
    [-17, -25, 12, 3.4, 0.5],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.3, 0.29, 0.34], grain: 0.2 }),
    glow: glow.bare(),
  };
}

// ------------------------------------------------------------ the hangar

/** A little old aeroplane, about 11 long and 13 across, looking along +x. */
function littlePlane(s: Sculpt, paint: Tint, trim: Tint): void {
  s.add(
    limb(
      [
        [5, 0, 0],
        [1, 0.1, 0],
        [-6, 0.5, 0],
      ],
      (u) => 1.1 - 0.75 * u ** 1.6,
      8,
      9
    ),
    paint
  );
  s.add(drum(1.15, 0.8, 0.9, 10), trim, [5.2, 0, 0], 1, [0, 0, -Math.PI / 2]);
  for (const a of [0.4, 0.4 + Math.PI])
    s.add(
      block(0.14, 2, 0.4, 0.4),
      PLANK,
      [5.9, 1 * Math.cos(a), 1 * Math.sin(a)],
      1,
      [a, 0, 0]
    );
  s.add(ball(7, 5), CORAL, [5.9, 0, 0], 0.32);
  for (const z of [-1, 1])
    s.within(
      [0, 0, 0],
      [0, 0, 0],
      () => {
        s.add(
          wing(
            [
              { z: 0.6, front: 3, back: -0.2, y: 0.9, thick: 0.5 },
              { z: 6.4, front: 2.6, back: 0.2, y: 1.1, thick: 0.3 },
            ],
            2
          ),
          paint
        );
        s.add(
          wing(
            [
              { z: 0.2, front: -4.6, back: -6.2, y: 0.7, thick: 0.22 },
              { z: 2.4, front: -5.1, back: -6.2, y: 0.7, thick: 0.16 },
            ],
            2
          ),
          trim
        );
      },
      [1, 1, z]
    );
  s.within([0, 0, 0], [-Math.PI / 2, 0, 0], () =>
    s.add(
      wing(
        [
          { z: 0.6, front: -4.6, back: -6.3, y: 0.1, thick: 0.2 },
          { z: 2.7, front: -5.5, back: -6.5, y: 0.1, thick: 0.16 },
        ],
        2
      ),
      trim
    )
  );
  s.add(ball(7, 5), GLASS, [1.4, 1, 0], [0.9, 0.7, 0.7]);
}

/** Round over the roof, at angle a: the hangar is a little squarer than a
 *  circle. */
const vault = (a: number, r: number): [y: number, z: number] => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [
    Math.max(0, s) ** 0.82 * r - (s < 0.01 ? 1 : 0),
    Math.sign(c) * Math.abs(c) ** 0.82 * r,
  ];
};

function hangar(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const [up, top, down] = AIRPORT_FOOTPRINTS.hangar.ramps;
  const H = top.base!;
  // Ribbed iron, one sheet lapped over the next.
  s.add(
    crisp(
      sheet(
        (u, v) => {
          const j = v * 26;
          const [y, z] = vault(
            Math.max(0, Math.min(1, u)) * Math.PI,
            17 + 0.3 * Math.abs((((j % 2) + 2) % 2) - 1)
          );
          return [25 - 50 * v, y, z];
        },
        22,
        26,
        { thick: 0.7, angle: 0.4 }
      )
    ),
    (c, x, y) => {
      // Every sheet has faded its own way.
      const k = Math.floor((x + 25) / 7.7);
      c.set(k % 2 ? 0x1c8f93 : 0xf1ead9).multiplyScalar(
        0.84 + 0.22 * noise(Math.floor(x / 1.93) * 1.7, Math.floor(y / 5.2), 3)
      );
      c.lerp(MIX.set(0x8a7450), 0.45 * smooth(5, 0, y));
    }
  );
  // A frame round each end, with lamps on it.
  for (const x of [-25, 25]) {
    s.add(
      limb(
        Array.from({ length: 17 }, (_, i): At => {
          const [y, z] = vault((i / 16) * Math.PI, 17);
          return [x, y, z];
        }),
        0.85,
        26,
        6
      ),
      CORAL
    );
    for (let i = 1; i < 10; i += 1) {
      const [y, z] = vault((i / 10) * Math.PI, 17);
      glow.add(ball(7, 5), LAMP, [x * 1.045, y, z], 0.5);
    }
  }
  // Inside: ribs, lamps, and somebody's first aeroplane.
  for (const x of [-15, -5, 5, 15]) {
    s.add(
      limb(
        Array.from({ length: 11 }, (_, i): At => {
          const [y, z] = vault((i / 10) * Math.PI, 16);
          return [x, y, z];
        }),
        0.35,
        16,
        4
      ),
      CORAL
    );
    glow.add(drum(1.3, 0.6, 0.6, 8), 0xffedc0, [x, 14.4, x % 10 ? -7 : 7]);
  }
  s.within([1, 12.9, 0], [0.1, 0.35, 0.06], () =>
    littlePlane(s, MUSTARD, CORAL)
  );
  for (const [x, z] of [
    [2.4, 3.4],
    [0.4, -3.4],
  ])
    s.strut([x, 13.8, z], [x, 16, z], 0.1, 0.1, ROPE);
  // Along the walls: tyres, drums, a bench, a spare propeller.
  for (const [x, n] of [
    [-19, 3],
    [-15.4, 2],
  ])
    for (let i = 0; i < n; i += 1)
      s.add(hoop(1.15, 0.55, 12, 6), TYRE, [x, 0.6 + i * 1.05, 12.4], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
  for (const [x, z, p] of [
    [14, -13, 0],
    [16.8, -12.4, 1],
    [15.4, -14, 2],
  ])
    s.add(
      lathe(
        [
          [0, 0],
          [1.2, 0],
          [1.2, 1],
          [1.3, 1.1],
          [1.2, 1.2],
          [1.2, 2.2],
          [1.3, 2.3],
          [1.2, 2.4],
          [1.2, 3.2],
          [0, 3.2],
        ],
        10
      ),
      [TEAL, CORAL, MUSTARD][p],
      [x, 0, z]
    );
  box(s, PLANK, [-14, -4], [2.4, 2.9], [-15, -12.2], 0.2);
  for (const x of [-13.4, -4.6])
    box(s, PLANK, [x - 0.3, x + 0.3], [0, 2.4], [-14.8, -12.4]);
  box(s, CORAL, [-12.6, -9.8], [2.9, 4.4], [-14.4, -13]);
  s.add(ball(8, 6), STEEL, [-7, 3.4, -13.6], [0.9, 0.6, 0.6]);
  for (const a of [0.3, 0.3 + Math.PI * (2 / 3), 0.3 + Math.PI * (4 / 3)])
    s.add(
      block(3.4, 0.9, 0.24, 0.4),
      PLANK,
      [8 + 1.7 * Math.cos(a), 5 + 1.7 * Math.sin(a), 14.2],
      1,
      [0, 0, a]
    );
  s.add(ball(8, 6), STEEL, [8, 5, 14], 0.7);

  // The big doors, slid open, half a gold star on each.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      const z = side * (19 + i * 4.6);
      s.add(block(0.8, 14.5, 4.5, 0.2), i % 2 ? WHITE : TEAL, [
        28 + (i % 2) * 0.5,
        7,
        z,
      ]);
      s.add(block(0.5, 0.5, 4.1), STEEL, [28.6, 11.6, z]);
      s.add(block(0.5, 0.5, 4.1), STEEL, [28.6, 2.2, z]);
    }
    s.add(
      star5(),
      0xffc93c,
      [29.2, 7, side * 23.6],
      [2.4, 2.4, 3],
      [0, Math.PI / 2, 0]
    );
    s.add(block(0.9, 0.7, 16), STEEL, [28.2, 14.8, side * 23.4]);
    for (const z of [17, 31])
      s.strut([28.2, 0, side * z], [28.2, 15, side * z], 0.6, 0.6, STEEL);
  }
  // Wings over the door.
  s.within([26.4, 21.4, 0], [0, Math.PI / 2, 0], () => {
    s.add(drum(2.7, 2.7, 0.7, 18), TEAL, [0, 0, 0], 1, [Math.PI / 2, 0, 0]);
    s.add(star5(), 0xffc93c, [0, 0, 0.42], [2.3, 2.3, 3]);
    for (const x of [-1, 1])
      for (let i = 0; i < 3; i += 1)
        s.add(
          block(6 - i * 1.4, 0.9, 0.5, 0.4),
          i % 2 ? CORAL : MUSTARD,
          [x * (5.4 - i * 0.6), 0.9 - i * 1.05, 0],
          1,
          [0, 0, x * 0.16]
        );
  });
  for (const z of [-3, 3])
    s.strut([25.6, 16, z], [26.2, 20.4, z * 0.7], 0.5, 0.5, STEEL);

  // The way over the top.
  for (const r of [up, down]) {
    plates(s, r, 13, 0x8a8f88, CORAL, 0.6);
    const way = Math.sign(r.z);
    for (const [z, h] of [
      [21.5, 12.6],
      [28, 8.6],
      [34.5, 5],
      [41, 2.2],
    ]) {
      for (const x of [-6.2, 6.2])
        s.strut([x, -0.5, way * z], [x, h, way * z], 0.75, 0.75, STEEL);
      if (h > 4)
        s.strut([-6.2, 0.4, way * z], [6.2, h - 0.6, way * z], 0.5, 0.5, STEEL);
      s.strut([-6.4, h, way * z], [6.4, h, way * z], 0.6, 0.6, STEEL);
    }
  }
  box(s, 0x8a8f88, [-7, 7], [H - 0.7, H], [-9, 9], 0.1);
  for (const x of [-7, 7]) s.add(block(0.5, 0.6, 18), STEEL, [x, H + 0.1, 0]);
  for (const x of [-6, 6])
    for (const z of [-7.6, 0, 7.6])
      s.strut([x, 16.3, z], [x, H - 0.4, z], 0.6, 0.6, STEEL);
  // Which way the wind blows, when there is any.
  s.strut([-23, 15, 5], [-23, 27, 5], 0.4, 0.4, STEEL);
  for (let i = 0; i < 5; i += 1)
    s.add(
      drum(1.35 - i * 0.17, 1.35 - (i + 1) * 0.17, 1.7, 9, 1, true),
      i % 2 ? WHITE : CORAL,
      [-24 - i * 1.6, 26.2 - 0.1 * i * i, 5 + i * 0.5],
      1,
      [0.3, 0, Math.PI / 2 + 0.1 * i]
    );
  s.sand(SAND, [
    [-24, 17, 7, 5, 2],
    [20, -19, 9, 4, 1.7],
    [-14, -18, 9, 4, 1.4],
    [0, 51, 9, 2.4, 0.35],
    [0, -51, 9, 2.4, 0.35],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.3, 0.29, 0.34], grain: 0.2 }),
    glow: glow.bare(),
  };
}

// ------------------------------------------------------- the flying boat

/** Her hull: along x, half her width, her keel and her top. */
const HULL: readonly (readonly [number, number, number, number])[] = [
  [32.6, 0.3, 5.4, 6.8],
  [31.4, 1.9, 3.8, 8.6],
  [28, 3.7, 1.6, 10],
  [22, 5, 0.2, 11.3],
  [13, 5.5, -0.3, 11.7],
  [3, 5.4, -0.3, 11.4],
  [-4, 5, 0.1, 10.8],
  [-12, 4.1, 2, 9.8],
  [-20, 3.1, 4, 9.4],
  [-28, 2, 6.2, 9.9],
  [-35, 0.8, 8.2, 10.5],
];
/** Round her from +z over the top: how far out, and how far up. */
const ROUND: readonly (readonly [number, number])[] = [
  [1, 0.36],
  [0.99, 0.56],
  [0.9, 0.78],
  [0.55, 0.95],
  [0, 1],
  [-0.55, 0.95],
  [-0.9, 0.78],
  [-0.99, 0.56],
  [-1, 0.36],
  [-0.55, 0.14],
  [0, 0],
  [0.55, 0.14],
  [1, 0.36],
];
/** On her side at x, k of the way up. */
const boatAt = (x: number, k: number, side: number, out = 0): At => {
  const i = Math.max(
    1,
    HULL.findIndex((h, j) => j > 0 && h[0] <= x)
  );
  const [a, b] = [HULL[i - 1], HULL[i]];
  const u = (a[0] - x) / (a[0] - b[0]);
  const [, w, y0, y1] = a.map((p, j) => p + (b[j] - p) * u);
  const j = Math.max(
    1,
    ROUND.findIndex((r) => r[1] >= k)
  );
  const [p, q] = [ROUND[j - 1], ROUND[j]];
  const f = Math.max(0, Math.min(1, (k - p[1]) / (q[1] - p[1])));
  return [x, y0 + (y1 - y0) * k, side * ((p[0] + (q[0] - p[0]) * f) * w + out)];
};

function seaplane(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const [jetty] = AIRPORT_FOOTPRINTS.seaplane.ramps;
  const part = (from: number, to: number, paint: Tint) =>
    s.add(
      sheet(
        (u, v) => {
          const j = Math.max(
            0,
            Math.min(HULL.length - 1, Math.round(v * (HULL.length - 1)))
          );
          const [x, w, y0, y1] = HULL[j];
          const [z, k] =
            ROUND[Math.round(from + (to - from) * Math.max(0, Math.min(1, u)))];
          return [x, y0 + (y1 - y0) * k, z * w];
        },
        to - from,
        HULL.length - 1,
        { thick: 0, angle: 0.55 }
      ),
      paint
    );
  part(0, 8, WHITE);
  part(8, 12, TEAL);
  // A stripe from her nose to her tail, and round windows under it.
  for (const side of [-1, 1]) {
    for (const [k, l, paint] of [
      [0.38, 0.45, MUSTARD],
      [0.45, 0.54, CORAL],
    ] as const)
      s.add(
        sheet(
          (u, v) => {
            const x = 31.4 - 66 * (side > 0 ? v : v);
            const w = side > 0 ? u : 1 - u;
            return boatAt(x, k + (l - k) * w, side, 0.12);
          },
          1,
          22,
          { thick: 0 }
        ),
        paint
      );
    for (let i = 0; i < 7; i += 1) {
      const p = boatAt(15 - i * 4.4, 0.68, side, 0.02);
      pane(s, STEEL, p, [1.15, 1.15, 0.3], side * -0.3);
      pane(
        i === 4 ? s : glow,
        i === 4 ? GLASS : LAMP,
        p,
        [0.85, 0.85, 0.42],
        side * -0.3
      );
    }
  }
  // The pilots' windows.
  for (let i = 0; i < 6; i += 1) {
    const a = 0.42 + i * 0.4;
    const b = a + 0.32;
    const at = (t: number, v: number): At => [
      26.6 - 3.4 * v - 0.9 * Math.abs(Math.cos(t)) ** 2,
      10.4 + 2.5 * v * Math.sin(t) ** 0.4 - 1.5 * Math.abs(Math.cos(t)) ** 3,
      4.1 * Math.cos(t),
    ];
    glow.add(
      sheet((u, v) => at(a + (b - a) * u, v), 2, 1, { thick: 0 }),
      (c, _x, y) => c.set(0x2a6370).lerp(MIX.set(0xffe2a0), smooth(10, 13, y))
    );
  }
  s.add(
    sheet(
      (u, v) => {
        const t = u * Math.PI;
        const w = Math.max(0, Math.min(1, v));
        return [
          26.4 - 13 * w - 0.9 * Math.cos(t) ** 2,
          10 +
            (3 - 2.2 * w ** 2) *
              Math.sin(t) ** 0.7 *
              (0.8 + 0.2 * smooth(0, 0.2, w)),
          4 * Math.cos(t) * (1 - 0.2 * w),
        ];
      },
      12,
      6,
      { thick: 0, angle: 0.7 }
    ),
    WHITE
  );

  // One long wing, held up out of the spray, and four engines along it.
  const TOP = 20;
  s.add(
    lathe(
      [
        [1.15, 0],
        [0.9, 0.4],
        [1.1, 1],
      ],
      14
    ),
    WHITE,
    [2, 10.4, 0],
    [6.4, 8.4, 2.6]
  );
  for (const side of [1, -1])
    s.within(
      [0, 0, 0],
      [0, 0, 0],
      () => {
        const ribs = [0, 26, 40, 46].map((z, i): Rib => ({
          z,
          front: [8.6, 7.8, 6, 3][i],
          back: [-5.2, -4.4, -2.8, -1][i],
          y: TOP + [0, 0, 0.3, 0.4][i],
          thick: [2.2, 1.9, 1.3, 0.6][i],
        }));
        s.add(wing(ribs.slice(0, 3), 6), MUSTARD);
        s.add(wing(ribs.slice(2), 2), CORAL);
        for (const z of [11.5, 25]) {
          s.within([8, TOP - 0.9, z], [0, 0, -Math.PI / 2], () => {
            s.add(
              lathe(
                [
                  [0.4, -7],
                  [1.3, -4],
                  [1.8, -0.5],
                  [1.8, 1.6],
                  [1.45, 2.1],
                  [0.6, 2.2],
                  [0.5, 2.8],
                  [0, 2.9],
                ],
                14
              ),
              TEAL
            );
            s.add(hoop(1.72, 0.26, 16, 5), STEEL, [0, 1.7, 0], 1, [
              Math.PI / 2,
              0,
              0,
            ]);
            for (let i = 0; i < 3; i += 1) {
              const a = i * ((Math.PI * 2) / 3) + z;
              s.within([0, 2.65, 0], [0, a, 0], () => {
                s.add(
                  beam(4.6, 0.22, 1, {
                    seg: 3,
                    taper: (u) => 0.55 + 0.9 * u * (1.5 - u),
                    worn: 0.3,
                  }),
                  TYRE,
                  [2.3, 0, 0],
                  1,
                  [0.5, 0, 0]
                );
                s.add(
                  block(0.8, 0.26, 0.8, 0.3),
                  MUSTARD,
                  [4.3, 0, 0],
                  1,
                  [0.5, 0, 0]
                );
              });
            }
            s.add(ball(8, 6), CORAL, [0, 2.9, 0], [0.6, 0.9, 0.6]);
          });
        }
        // Struts, and a float near the tip.
        for (const x of [-1.6, 5]) {
          s.strut([x, 7.4, 4.6], [x, TOP - 1.6, 13], 0.55, 0.8, STEEL);
          s.strut(
            [x - 0.6, 4.4, 37],
            [x - 0.4, TOP - 1, 36.4],
            0.5,
            0.6,
            STEEL
          );
        }
        s.strut([-2, 5, 37], [4.4, TOP - 1.4, 36.6], 0.25, 0.25, STEEL);
        s.add(
          limb(
            [
              [9, 4.4, 37],
              [5.4, 3, 37],
              [-1, 2.7, 37],
              [-6.4, 4.2, 37],
            ],
            (u) => 2.1 * Math.sin(Math.PI * (0.006 + 0.988 * u)) ** 0.55,
            14,
            9
          ),
          CORAL
        );
        // Her tail, held up high.
        s.add(
          wing(
            [
              { z: 0, front: -27, back: -35.4, y: 16.4, thick: 0.9 },
              { z: 12, front: -30, back: -35, y: 17, thick: 0.4 },
            ],
            2
          ),
          MUSTARD
        );
        s.strut([-31, 9.6, 1], [-31.4, 16.2, 7], 0.3, 0.4, STEEL);
      },
      [1, 1, side]
    );
  for (const side of [1, -1])
    glow.add(
      ball(8, 6),
      side > 0 ? 0x54e08c : 0xff5a3c,
      [2, TOP + 0.2, side * 46],
      0.6
    );
  const fin = (z: number): Rib => ({
    z,
    front: -24.5 - 0.42 * (z - 9),
    back: -35.6 - 0.1 * (z - 9),
    y: 0.6,
    thick: 1.2 - 0.05 * (z - 9),
  });
  s.within([0, 0, 0], [-Math.PI / 2, 0, 0], () => {
    s.add(wing([fin(9), fin(19)], 2), WHITE);
    s.add(wing([fin(19), fin(21)], 2), MUSTARD);
    s.add(wing([fin(21), fin(25.5)], 2), CORAL);
  });

  // The old jetty: up it, and over her back.
  pave(s, jetty, 16, (i, _k, long) => {
    s.add(
      block(long * 0.92, 0.5, jetty.wide + 0.9 * noise(i * 1.7, 1, 1), 0.2),
      PLANK,
      [0, -0.25, 0.5 * (noise(i * 2.3, 5, 1) - 0.5)],
      1,
      [0, 0.03 * (noise(i, 3, 2) - 0.5), 0]
    );
  });
  s.within([jetty.x, 0, jetty.z], [0, -jetty.yaw, 0], () => {
    // Under the planks, so nobody looks down through the cracks.
    s.add(
      beam(jetty.long, 0.3, jetty.wide - 1, {
        seg: 10,
        curve: (u) => [jetty.high * rise(u) - 0.5, 0],
      }),
      0x3a271a
    );
    for (const z of [-5.4, 5.4]) {
      s.add(
        beam(jetty.long, 0.8, 0.7, {
          seg: 8,
          curve: (u) => [jetty.high * rise(u) - 0.8, z],
        }),
        PLANK
      );
      for (const u of [0.42, 0.62, 0.8, 0.96]) {
        const y = jetty.high * rise(u);
        const x = (u - 0.5) * jetty.long;
        s.add(drum(0.62, 0.55, y + 2.6, 8), PLANK, [x, y / 2 + 0.6, z * 1.27]);
        s.add(drum(0.7, 0.7, 0.5, 8), WHITE, [x, y + 1.9, z * 1.27]);
        if (u > 0.9) glow.add(ball(8, 6), LAMP, [x, y + 2.7, z * 1.27], 0.6);
      }
    }
    for (const u of [0.62, 0.8, 0.96]) {
      const y = jetty.high * rise(u) - 1.2;
      const x = (u - 0.5) * jetty.long;
      s.strut([x, 0.4, -6.6], [x, y, 6.6], 0.5, 0.5, PLANK);
      s.strut([x, 0.4, 6.6], [x, y, -6.6], 0.5, 0.5, PLANK);
    }
  });
  // She is still tied up. A gull's nest on the wing is not hers.
  s.add(drum(0.8, 0.7, 4, 8), PLANK, [38, 1.6, 9]);
  s.add(
    rope(
      [
        [31, 6.4, 1.4],
        [34, 3, 5],
        [37.6, 3, 8.6],
      ],
      0.2,
      12
    ),
    ROPE
  );
  s.add(hoop(0.95, 0.24, 10, 5), ROPE, [38, 2.9, 9], 1, [Math.PI / 2, 0, 0]);
  s.sand(SAND, [
    [14, 0, 15, 8, 1.6],
    [-2, 0, 8, 7, 1.3],
    [2, 37, 8, 4, 1.1],
    [2, -37, 8, 4, 1.1],
    [jetty.x, -40, 8, 2.4, 0.35],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.3, 0.29, 0.34], grain: 0.2 }),
    glow: glow.bare(),
  };
}

// ------------------------------------------------------------- the props

function suitcase(): Model {
  const s = new Sculpt();
  s.within([0, 0.05, 0], [0.1, 0.3, 0.05], () =>
    luggage(s, patchy(0xa3522c, 0xb96a38, 0.8, 0.3), 0x4a2f1e, true)
  );
  s.sand(SAND, [[0, 0, 1.9, 1.2, 0.3]]);
  return { body: s.done({ cell: 0.22, grain: 0.3 }) };
}

function runwaylight(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  s.add(
    lathe(
      [
        [1.05, -0.2],
        [1.05, 0.1],
        [0.85, 0.3],
        [0.4, 0.4],
        [0.34, 0.9],
        [0.62, 1.05],
        [0.62, 1.25],
        [0, 1.25],
      ],
      14
    ),
    MUSTARD
  );
  glow.add(
    ball(12, 9),
    (c, _x, y) => c.set(0xff9d2e).lerp(MIX.set(0xfff3cc), smooth(-0.2, 0.4, y)),
    [0, 1.55, 0],
    [0.5, 0.62, 0.5]
  );
  for (let i = 0; i < 4; i += 1)
    s.within([0, 1.2, 0], [0, (i * Math.PI) / 2 + 0.4, 0], () =>
      s.add(
        limb(
          [
            [0.58, 0, 0],
            [0.56, 0.6, 0],
            [0, 1.06, 0],
          ],
          0.06,
          6,
          5
        ),
        STEEL
      )
    );
  s.add(ball(8, 6), STEEL, [0, 2.26, 0], 0.14);
  for (let i = 0; i < 4; i += 1)
    s.add(
      ball(6, 4),
      STEEL,
      [0.9 * Math.cos(i * 1.57 + 0.8), 0.24, 0.9 * Math.sin(i * 1.57 + 0.8)],
      0.12
    );
  s.sand(SAND, [[0.2, 0.1, 1.6, 1.5, 0.18]]);
  return { body: s.done({ cell: 0.22, grain: 0.3 }), glow: glow.bare() };
}

/** What stands there. */
export const AIRPORT_MODELS: Readonly<
  Record<(typeof AIRPORT_MARKS)[number], () => Model>
> = { jumbojet, controltower, hangar, seaplane };
/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const AIRPORT_PROPS: Readonly<
  Record<"suitcase" | "runwaylight", () => Model>
> = { suitcase, runwaylight };
