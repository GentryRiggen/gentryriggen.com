import { Color, ExtrudeGeometry, Shape, type BufferGeometry } from "three";
import {
  ball,
  beam,
  bend,
  crease,
  crisp,
  drum,
  hoop,
  lathe,
  limb,
  mossy,
  noise,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "@/components/tides-out/engine/models/kit";
import {
  bar,
  BRASS,
  CHROME,
  DARK_TIMBER,
  finish,
  pieces,
  sheet,
  slab,
  TIMBER,
  worn,
} from "./kit";

/** What a finger drops in the river. Seen close, so these are the fine ones. */

const PI = Math.PI;

/** A flat shape (x, z) made solid from y0 to y1. */
export function plate(
  outline: readonly (readonly [number, number])[],
  y0: number,
  y1: number,
  angle = 0.6
): BufferGeometry {
  const shape = new Shape();
  outline.forEach(([x, z], i) =>
    i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)
  );
  const g = new ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  g.deleteAttribute("uv");
  g.rotateX(-PI / 2).translate(0, y0, 0);
  return crease(g, angle);
}

export function duck(): BufferGeometry {
  const s = new Sculpt();
  const rubber: Tint = (c, x, y, z, _nx, ny) => {
    c.set(0xf7bf1c).lerp(new Color(0xe08a10), 0.75 * smooth(0.35, -0.7, ny));
    c.lerp(new Color(0xffd95a), 0.55 * smooth(0.4, 1, ny));
  };
  // The body: a full chest, a flat foot, and a tail that turns up.
  s.add(
    bend(ball(22, 14), (v) => {
      const [x, y, z] = [v.x, v.y, v.z];
      const tail = smooth(-0.15, -1, z);
      const chest = smooth(-0.2, 0.9, z);
      v.x = x * 1.14 * (1 - 0.5 * tail);
      v.y =
        (y < 0 ? y * 0.72 : y * (0.76 + 0.1 * chest)) * (1 - 0.45 * tail) +
        0.8 * tail ** 2.2;
      v.y = Math.max(-0.62, v.y);
      v.z = z * 1.42 - 0.06;
    }),
    rubber,
    [0, 0.62, -0.05]
  );
  // The head, set forward on a short neck.
  s.add(
    lathe(
      [
        [0.86, -0.3],
        [0.66, 0.02],
        [0.58, 0.3],
      ],
      18,
      1
    ),
    rubber,
    [0, 1.24, 0.42]
  );
  s.add(
    bend(ball(18, 12), (v) => {
      // Cheeks.
      const k = smooth(0.4, -0.3, v.y) * smooth(-0.2, 0.7, v.z);
      v.x *= 1 + 0.1 * k;
      v.z *= 1 + 0.03 * k;
    }),
    rubber,
    [0, 1.86, 0.52],
    [0.74, 0.7, 0.74]
  );
  // A quiff at the back of the head.
  s.add(
    limb(
      [
        [0, 2.45, 0.35],
        [0, 2.62, 0.2],
        [0, 2.66, 0.02],
      ],
      [0.12, 0.02],
      4,
      6
    ),
    rubber
  );
  // The bill: two lips, with a dark line between.
  const beak = (up: number) =>
    bend(ball(14, 8), (v) => {
      const f = smooth(-0.2, 1, v.z);
      v.x *= 0.36 + 0.06 * f;
      v.y = v.y * 0.1 + up * (0.1 + 0.12 * f * f) * (1 - 0.5 * v.x * v.x);
      v.z = v.z * 0.44;
    });
  const orange: Tint = (c, _x, y, _z, _nx, ny) =>
    c.set(0xe8571a).lerp(new Color(0xff8a2e), smooth(0, 1, ny));
  s.add(beak(1), orange, [0, 1.71, 1.28]);
  s.add(beak(-0.5), (c) => c.set(0xc4420f), [0, 1.7, 1.22], [0.9, 1, 0.9]);
  // Eyes: black, a pale ring, a light in each.
  for (const x of [-1, 1]) {
    const at: At = [x * 0.42, 2.05, 1.06];
    s.add(ball(9, 7), 0xfff2cf, at, [0.155, 0.19, 0.1], [0, x * 0.62, 0]);
    s.add(
      ball(9, 7),
      0x15110f,
      [at[0] + x * 0.025, at[1], at[2] + 0.045],
      [0.115, 0.148, 0.09],
      [0, x * 0.62, 0]
    );
    s.add(
      ball(5, 4),
      0xffffff,
      [at[0] + x * 0.04, at[1] + 0.065, at[2] + 0.125],
      0.04
    );
    // Wings: folded, each with three feather ends.
    for (let i = 0; i < 3; i += 1)
      s.add(
        ball(8, 5),
        rubber,
        [x * (1.0 - i * 0.05), 0.66 + i * 0.17, -0.16 - i * 0.12],
        [0.22, 0.22, 0.66 - i * 0.08],
        [0.28, x * 0.16, 0]
      );
  }
  return finish(s, { cell: 0.22, grain: 0.05, shade: [0.72, 0.5, 0.34] });
}

const WHITE = worn(0xf6f1e6, 0xcbb99a, -0.2, 0.25, 0.35);

export function bathtub(): BufferGeometry {
  const s = new Sculpt();
  const sway = (g: BufferGeometry) =>
    bend(g, (v) => {
      // Longer than wide, and high at the sloping end.
      const u = v.x;
      v.x *= 1.62;
      v.z *= 0.94;
      if (u < 0) v.y += 0.34 * u * u * smooth(0.5, 1.4, v.y);
    });
  const paint: Tint = (c, x, y, z) =>
    worn(0x1f5d66, 0x123a42, 0.3, 0.9, 0.7)(c, x, y, z, 0, 0, 0);
  s.add(
    sway(
      lathe(
        [
          [0, 0.42],
          [0.5, 0.44],
          [0.76, 0.6],
          [0.89, 0.92],
          [0.96, 1.36],
        ],
        26,
        1
      )
    ),
    paint
  );
  s.add(
    sway(
      lathe(
        [
          [0.94, 1.32],
          [1.05, 1.34],
          [1.09, 1.41],
          [1.05, 1.48],
          [0.94, 1.47],
          [0.88, 1.3],
          [0.84, 1.1],
        ],
        26,
        0.9
      )
    ),
    WHITE
  );
  // Water in it, and foam.
  s.add(sway(drum(0.86, 0.87, 0.06, 26)), 0x7fc0c4, [0, 1.17, 0]);
  for (let i = 0; i < 15; i += 1) {
    const a = i * 2.4;
    const r = 0.16 + 0.17 * Math.sqrt(i);
    s.add(
      ball(6, 4),
      0xfffaf0,
      [-0.35 + Math.cos(a) * r * 1.25, 1.24, Math.sin(a) * r * 0.85],
      0.26 - 0.009 * i
    );
  }
  // Claw feet, brass.
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      s.add(
        limb(
          [
            [x * 0.8, 0.62, z * 0.52],
            [x * 1.06, 0.6, z * 0.7],
            [x * 1.02, 0.4, z * 0.68],
            [x * 1.1, 0.28, z * 0.72],
          ],
          (u) => 0.17 - 0.09 * u,
          7,
          6
        ),
        BRASS
      );
      s.add(ball(8, 6), BRASS, [x * 1.12, 0.27, z * 0.73], 0.13);
      for (const k of [-1, 0, 1])
        s.add(
          ball(5, 3),
          BRASS,
          [x * 1.2, 0.27, z * 0.76 + k * 0.09],
          [0.08, 0.07, 0.04]
        );
    }
  // Taps at the upright end.
  s.add(
    limb(
      [
        [1.72, 0.2, 0],
        [1.72, 1.6, 0],
        [1.6, 1.82, 0],
        [1.36, 1.78, 0],
        [1.3, 1.62, 0],
      ],
      0.065,
      12,
      6
    ),
    BRASS
  );
  for (const z of [-0.26, 0.26]) {
    bar(s, [1.72, 1.5, 0], [1.72, 1.5, z], 0.08, 0.08, BRASS);
    s.add(drum(0.05, 0.05, 0.16, 6), BRASS, [1.72, 1.58, z]);
    for (const k of [0, PI / 2])
      s.add(slab(0.26, 0.05, 0.05), 0xf6f1e6, [1.72, 1.68, z], 1, [0, k, 0]);
  }
  // A towel over the side.
  s.add(
    sheet(
      (u, v) => {
        const t = v * 1.5 - 0.35;
        const y = t < 0 ? 1.5 + t * 0.6 : 1.52 - t * 0.85;
        const z = t < 0 ? 0.86 + t * 0.2 : 1.02 + 0.04 * Math.sin(u * 14) * t;
        return [(u - 0.5) * 0.62 - 0.75, y, z];
      },
      8,
      7,
      { thick: 0.04, angle: 1.2 }
    ),
    (c, _x, y) => c.set(Math.abs(y - 0.82) < 0.09 ? 0xf6f1e6 : 0xd1503a)
  );
  return finish(s, {
    cell: 0.2,
    grain: 0.06,
    shade: [0.5, 0.44, 0.42],
    drop: 0.15,
  });
}

interface HullLook {
  long: number;
  wide: number;
  deep: number;
  /** How far the ends rise. */
  sheer: number;
  /** Boards on each side; 0 smooth. */
  strakes: number;
  /** 1 pointed at both ends; less keeps the back (−x) square. */
  stern: number;
}
/** Half its width and the height of its edge at u, −1 the back, 1 the front. */
function lines({ wide, deep, sheer, stern }: HullLook, u: number) {
  const pinch = u > 0 ? 1 - u ** 2.6 : 1 - stern * Math.abs(u) ** 3;
  return {
    half: Math.max(0.015, (wide / 2) * pinch),
    top: deep + sheer * u * u * (u > 0 ? 1 : 0.6),
    low: deep * 0.32 * Math.abs(u) ** 5,
  };
}
/** How far up its side a place is, 0 the keel to 1 the rim, and how far along. */
function onHull(look: HullLook, x: number, y: number): [number, number] {
  let u = Math.max(-1, Math.min(1, (x * 2) / look.long));
  // The bow rakes forward; undo that.
  if (u > 0) u = Math.min(1, u / (1 + 0.12 * u ** 4));
  const { top, low } = lines(look, u);
  const k = Math.max(0, Math.min(1, (y - low) / (top - low)));
  return [k ** (1 / 1.7), u];
}
/** The post its boards meet at: −x or +x. */
function stem(s: Sculpt, look: HullLook, end: -1 | 1, paint: Tint): void {
  const { top, low } = lines(look, end);
  const rake = end > 0 ? 0.06 * look.long : 0;
  const x = (end * look.long) / 2;
  s.add(
    limb(
      [
        [x - end * 0.12, low - 0.03, 0],
        [x + rake * 0.55, low + (top - low) * 0.4, 0],
        [x + rake, top + 0.09, 0],
      ],
      0.065,
      5,
      6
    ),
    paint
  );
}
function hull(look: HullLook, nu = 16, nv = 12): BufferGeometry {
  const { long, strakes } = look;
  return sheet(
    (uu, vv) => {
      const u = uu * 2 - 1;
      const { half, top, low } = lines(look, u);
      const v = 1 - 2 * vv;
      const a = Math.abs(v);
      // Round below, nearly upright above.
      const w = Math.sin(Math.min(1, a * 1.02) * (PI / 2)) ** 0.62;
      const step = strakes
        ? 0.045 * (1 - ((a * strakes) % 1)) * Math.min(1, half * 3)
        : 0;
      return [
        (u * long) / 2 + (u > 0 ? 0.06 * long * a * u ** 4 : 0),
        low + (top - low) * a ** 1.7,
        Math.sign(v) * (half * w + step * Math.min(1, a * 3)),
      ];
    },
    nu,
    nv,
    { thick: 0.05, angle: 0.5 }
  );
}

export function rowboat(): BufferGeometry {
  const s = new Sculpt();
  const look: HullLook = {
    long: 3.9,
    wide: 1.6,
    deep: 0.72,
    sheer: 0.34,
    strakes: 4,
    stern: 0.32,
  };
  s.add(hull(look, 16, 14), (c, x, y, z, nx, ny, nz) => {
    const isIn = z * nz < 0 || (ny > 0.35 && Math.abs(z) < 0.72);
    if (isIn) TIMBER(c, x * 0.4, y * 3, z * 3, nx, ny, nz);
    else {
      const [up] = onHull(look, x, y);
      c.set(up > 0.8 ? 0xf3e8cf : up < 0.42 ? 0x9a3424 : 0x2c6b86);
      c.multiplyScalar(0.86 + 0.26 * noise(x * 2, y * 9, z * 2));
    }
  });
  // The rim, the flat back, the ribs and the benches.
  for (const z of [-1, 1])
    s.add(
      limb(
        [-1, -0.6, -0.2, 0.2, 0.6, 0.85, 0.99].map((u): At => {
          const { half, top } = lines(look, u);
          return [
            (u * look.long) / 2 + (u > 0 ? 0.06 * look.long * u ** 4 : 0),
            top + 0.01,
            z * (half + 0.01),
          ];
        }),
        0.055,
        12,
        5
      ),
      TIMBER
    );
  const back = lines(look, -1);
  s.add(
    crease(
      sheet(
        (u, v) => [
          -look.long / 2 + 0.02,
          back.low + (back.top - back.low) * v,
          (u - 0.5) * 2 * back.half * Math.min(1, v + 0.12) ** 0.45,
        ],
        6,
        4,
        { thick: 0.07 }
      ),
      0.4
    ),
    TIMBER
  );
  for (const x of [-1.15, -0.45, 0.25, 0.95]) {
    const { half, top } = lines(look, (x * 2) / look.long);
    s.add(
      limb(
        [
          [x, top - 0.08, -half + 0.05],
          [x, 0.16, -half * 0.62],
          [x, 0.09, 0],
          [x, 0.16, half * 0.62],
          [x, top - 0.08, half - 0.05],
        ],
        0.045,
        8,
        4
      ),
      DARK_TIMBER
    );
  }
  for (const x of [-1.35, -0.1, 1.05]) {
    const { half } = lines(look, (x * 2) / look.long);
    s.add(slab(0.36, 0.07, half * 2 - 0.06), pieces(0xb98a52, 0x9a6f3e), [
      x,
      0.52,
      0,
    ]);
  }
  stem(s, look, 1, TIMBER);
  // Oars, shipped across the benches.
  for (const z of [-1, 1]) {
    bar(s, [-1.5, 0.66, z * 0.3], [0.6, 0.72, z * 0.3], 0.075, 0.075, 0xd6ab6a);
    s.add(
      beam(0.75, 0.05, 0.22, { taper: (u) => 0.7 + 0.4 * u }),
      0xd8503a,
      [0.86, 0.73, z * 0.3],
      1,
      [0, 0, 0.03]
    );
    s.add(hoop(0.09, 0.025, 8, 4), BRASS, [-0.2, 0.86, z * 0.8], 1, [
      0,
      PI / 2,
      0,
    ]);
  }
  s.add(
    hoop(0.2, 0.05, 12, 4),
    0xd9bd84,
    [1.45, 0.52, 0],
    [1, 1, 1],
    [PI / 2, 0, 0]
  );
  s.add(
    hoop(0.13, 0.05, 10, 4),
    0xc9aa70,
    [1.45, 0.59, 0],
    [1, 1, 1],
    [PI / 2, 0, 0]
  );
  return finish(s, { cell: 0.18 });
}

export function canoe(): BufferGeometry {
  const s = new Sculpt();
  const look: HullLook = {
    long: 4.6,
    wide: 1.15,
    deep: 0.62,
    sheer: 0.5,
    strakes: 0,
    stern: 1,
  };
  s.add(hull(look, 20, 12), (c, x, y, z, nx, ny, nz) => {
    const isIn = z * nz < 0 || (ny > 0.3 && Math.abs(z) < 0.5);
    if (isIn) {
      c.set(0xb4824a).multiplyScalar(0.8 + 0.3 * Number(Math.sin(x * 14) > 0));
      return;
    }
    // Red paint with a cream line, darker where it sits in the water.
    const [up] = onHull(look, x, y);
    c.set(
      up > 0.9
        ? 0xc4381f
        : up > 0.74
          ? 0xf3e6c6
          : up > 0.3
            ? 0xb8321e
            : 0x6d2018
    );
    c.multiplyScalar(0.88 + 0.22 * noise(x * 1.4, y * 5, z));
  });
  stem(s, look, 1, TIMBER);
  stem(s, look, -1, TIMBER);
  for (const z of [-1, 1])
    s.add(
      limb(
        [-0.99, -0.8, -0.4, 0, 0.4, 0.8, 0.99].map((u): At => {
          const { half, top } = lines(look, u);
          return [
            (u * look.long) / 2 + (u > 0 ? 0.06 * look.long * u ** 4 : 0),
            top,
            z * half,
          ];
        }),
        0.045,
        14,
        5
      ),
      TIMBER
    );
  for (const x of [-1.2, 0, 1.2]) {
    const { half, top } = lines(look, (x * 2) / look.long);
    s.add(slab(0.13, 0.06, half * 2), TIMBER, [x, top - 0.08, 0]);
  }
  for (const z of [-0.14, 0.16]) {
    bar(s, [-1.3, 0.62, z], [0.8, 0.68, z * 1.4], 0.055, 0.055, 0xc79554);
    s.add(
      beam(0.6, 0.04, 0.24, {
        seg: 3,
        taper: (u) => 0.55 + 0.5 * Math.sin(u * PI),
      }),
      0xb0713a,
      [1.05, 0.69, z * 1.45],
      1,
      [0, 0, 0.03]
    );
  }
  s.add(
    bend(ball(9, 6), (v) => (v.y = Math.max(v.y, -0.5))),
    0x7a2f28,
    [-1.75, 0.45, 0],
    [0.32, 0.26, 0.2]
  );
  return finish(s, { cell: 0.17 });
}

export function piano(): BufferGeometry {
  const s = new Sculpt();
  const lacquer: Tint = (c, x, y, z, nx, ny) => {
    c.set(0x14110f).lerp(new Color(0x6d5a4c), 0.5 * smooth(0.6, 1, ny));
    c.lerp(new Color(0x3b332f), 0.45 * smooth(0.2, 0.9, nx));
  };
  // From above: straight on the left, the long curve on the right.
  const side: [number, number][] = [];
  for (let i = 0; i <= 12; i += 1) {
    const u = i / 12;
    const x = 1.5 - 1.42 * smooth(0.12, 0.95, u) * 0.92;
    side.push([x, 0.72 - 2.15 * u + 0.1 * Math.sin(u * PI)]);
  }
  const tail: [number, number][] = [
    [0.02, -1.58],
    [-0.5, -1.72],
    [-1.05, -1.68],
    [-1.4, -1.42],
    [-1.5, -1.05],
  ];
  const outline: [number, number][] = [
    [-1.5, 0.72],
    [1.5, 0.72],
    ...side.slice(1),
    ...tail,
  ];
  const shrink = (k: number, dz = 0) =>
    outline.map(([x, z]): [number, number] => [
      x * k,
      (z + 0.45) * k - 0.45 + dz,
    ]);
  s.add(plate(outline, 0.95, 1.42), lacquer);
  // Inside: the gold frame and its strings.
  s.add(plate(shrink(0.93, -0.02), 1.4, 1.435), pieces(0xd19a35, 0xb67d22));
  for (let i = 0; i < 12; i += 1) {
    const x = -1.2 + i * 0.2;
    bar(
      s,
      [x, 1.45, 0.5],
      [x - 0.12 - i * 0.012, 1.45, -1.35 + 0.0092 * i * i * 1.35],
      0.012,
      0.022,
      0xf2dfae
    );
  }
  for (const x of [-0.75, -0.05, 0.6])
    bar(
      s,
      [x, 1.47, 0.5],
      [x - 0.2, 1.47, -1.2 + Math.max(0, x) * 0.7],
      0.05,
      0.08,
      0xb67d22
    );
  // A rim round it, so that the inside sits down in it.
  const loop = [...outline, outline[0]];
  for (let i = 1; i < loop.length - 1; i += 1) {
    const [a, b] = [loop[i], loop[i + 1]];
    bar(s, [a[0], 1.46, a[1]], [b[0], 1.46, b[1]], 0.13, 0.06, lacquer);
  }
  // The lid, propped open on its stick.
  s.within([-1.5, 1.52, 0], [0, 0, 0.72], () => {
    s.add(
      plate(
        shrink(1.02)
          .filter(([, z]) => z < 0.5)
          .map(([x, z]): [number, number] => [x + 1.5, z]),
        0,
        0.06
      ),
      lacquer
    );
  });
  bar(s, [1.02, 1.45, -0.05], [0.62, 3.05, -0.05], 0.05, 0.05, lacquer);
  // Keys: white, with the black ones in twos and threes.
  s.add(slab(3.0, 0.16, 0.56), lacquer, [0, 1.02, 0.98]);
  for (const x of [-1, 1])
    s.add(slab(0.2, 0.36, 0.56), lacquer, [x * 1.4, 1.2, 0.98]);
  s.add(slab(2.6, 0.3, 0.08), lacquer, [0, 1.32, 0.72]);
  s.add(slab(2.6, 0.02, 0.03), 0xa82a22, [0, 1.17, 0.75]);
  const n = 22;
  for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.5) / n - 0.5) * 2.58;
    s.add(slab(2.58 / n - 0.014, 0.07, 0.44), i % 5 ? 0xf7efdc : 0xefe3c8, [
      x,
      1.13,
      0.99,
    ]);
    if (![2, 6].includes(i % 7) && i < n - 1)
      s.add(slab(0.062, 0.07, 0.26), 0x100e0d, [x + 2.58 / n / 2, 1.185, 0.9]);
  }
  // The music.
  s.within([0, 1.46, 0.42], [-0.3, 0, 0], () => {
    s.add(slab(1.3, 0.52, 0.05), lacquer, [0, 0.28, 0]);
    for (const x of [-0.24, 0.24]) {
      s.add(slab(0.44, 0.5, 0.02), 0xf4ead0, [x, 0.33, 0.045], 1, [
        0,
        x * 0.2,
        0,
      ]);
      for (let k = 0; k < 4; k += 1)
        s.add(slab(0.34, 0.02, 0.01), 0x4a4440, [x, 0.18 + k * 0.1, 0.062], 1, [
          0,
          x * 0.2,
          0,
        ]);
    }
  });
  // Turned legs on brass wheels, and the pedals.
  for (const [x, z] of [
    [-1.22, 0.62],
    [1.22, 0.62],
    [-0.62, -1.28],
  ]) {
    s.add(
      lathe(
        [
          [0.07, 0.14],
          [0.1, 0.2],
          [0.08, 0.32],
          [0.15, 0.66],
          [0.12, 0.74],
          [0.19, 0.8],
          [0.19, 0.97],
        ],
        9,
        0.6
      ),
      lacquer,
      [x, 0, z]
    );
    s.add(drum(0.09, 0.09, 0.07, 9), BRASS, [x, 0.09, z], 1, [PI / 2, 0, 0]);
  }
  for (const x of [-0.13, 0.13])
    s.add(slab(0.06, 0.8, 0.06), lacquer, [x, 0.6, 0.35]);
  s.add(slab(0.44, 0.13, 0.18), lacquer, [0, 0.2, 0.35]);
  for (const x of [-0.13, 0, 0.13])
    s.add(slab(0.07, 0.03, 0.24), BRASS, [x, 0.17, 0.53]);
  return finish(s, { cell: 0.2, grain: 0.05, shade: [0.45, 0.4, 0.4] });
}

export function beachball(): BufferGeometry {
  const s = new Sculpt();
  const paint = [0xd93a2b, 0xf7efdc, 0xf2b632, 0x2476a8, 0xf7efdc, 0x3a9a6a];
  s.add(
    crisp(ball(24, 14)),
    (c, x, y, z) => {
      const a = (Math.atan2(z, x) / (PI * 2) + 1) % 1;
      c.set(
        Math.abs(y) > 1.34 ? 0xf7efdc : paint[Math.floor(a * 6 + 1e-4) % 6]
      );
      c.multiplyScalar(0.82 + 0.24 * smooth(-1.4, 0.8, y));
    },
    [0, 1.4, 0],
    1.4,
    [0.42, 0.3, 0.32]
  );
  // The valve.
  s.within([0, 1.4, 0], [0.42, 0.3, 0.32], () => {
    s.add(drum(0.11, 0.08, 0.06, 8), 0xf7efdc, [0, 1.41, 0]);
  });
  return finish(s, { cell: 0.3, grain: 0.03, shade: [0.6, 0.55, 0.55] });
}

export function barrel(): BufferGeometry {
  const s = new Sculpt();
  const h = 2.2;
  const r = (y: number) =>
    0.8 + 0.26 * Math.sin((Math.min(h, Math.max(0, y)) / h) * PI);
  const staves = sheet(
    (u, v) => {
      const a = -u * PI * 2;
      const y = v * h;
      const k = r(y) - 0.02 * Math.abs(Math.sin(u * 16 * PI));
      return [Math.cos(a) * k, y, Math.sin(a) * k];
    },
    16,
    6,
    { thick: 0, isLoop: true, angle: 0.3 }
  );
  s.add(crisp(staves), (c, x, y, z) => {
    const i = Math.round((Math.atan2(z, x) / PI) * 8 + 0.5);
    c.set(0xa56a35).lerp(new Color(0x7d4a22), noise(i * 1.7, 2, 3));
    c.multiplyScalar(0.88 + 0.16 * noise(i, y * 2, 1));
  });
  for (const y of [h - 0.08, 0.08])
    s.add(drum(0.74, 0.74, 0.04, 14), pieces(0xb07a42, 0x8f5d2e), [0, y, 0]);
  s.add(drum(0.09, 0.07, 0.1, 7), 0x4a2e18, [0.3, h - 0.02, 0.1]);
  for (const y of [0.14, 0.62, h - 0.62, h - 0.14])
    s.add(
      lathe(
        [
          [r(y - 0.08), -0.08],
          [r(y - 0.08) + 0.045, -0.08],
          [r(y + 0.08) + 0.045, 0.08],
          [r(y + 0.08), 0.08],
        ],
        16,
        0.5
      ),
      (c, x, yy, z) =>
        c
          .set(0x4b4a4c)
          .lerp(
            new Color(0x7c4424),
            smooth(0.45, 0.7, noise(x * 3, yy, z * 3))
          ),
      [0, y, 0]
    );
  return finish(s, { cell: 0.22 });
}

export function log(): BufferGeometry {
  const s = new Sculpt();
  const r = 0.5;
  const bark: Tint = mossy(
    (c, x, y, z) =>
      c.set(0x5d4430).lerp(new Color(0x8f7050), noise(x * 1.2, y * 7, z * 7)),
    0x6f8a35,
    0.42,
    0.8
  );
  s.add(
    bend(drum(r * 1.05, r * 0.94, 3.5, 16, 6), (v) => {
      const a = Math.atan2(v.z, v.x);
      const k = 1 + 0.06 * Math.sin(a * 7 + v.y) + 0.05 * Math.sin(v.y * 2.3);
      v.x *= k;
      v.z *= k;
    }),
    (c, x, y, z, nx, ny, nz) => {
      if (Math.abs(nx) < 0.8) return bark(c, y, x, z, nx, ny, nz);
      return c.set(0xd8b076);
    },
    [0, r + 0.04, 0],
    1,
    [0, 0, PI / 2]
  );
  // Rings on both sawn ends.
  for (const x of [-1, 1])
    [0.43, 0.36, 0.27, 0.16, 0.07].forEach((q, i) =>
      s.add(
        drum(q, q, 0.012, 14),
        i % 2 ? 0xdcb77e : 0xb07f49,
        [x * (1.752 + i * 0.005), r + 0.04, 0],
        1,
        [0, 0, PI / 2]
      )
    );
  // A stub of a branch, with two leaves left on it, and toadstools.
  s.add(
    limb(
      [
        [0.6, 0.85, 0.1],
        [0.82, 1.15, 0.22],
        [1.05, 1.32, 0.26],
      ],
      [0.15, 0.09],
      4,
      6
    ),
    bark
  );
  s.add(
    ball(6, 3),
    0x7c9a3a,
    [1.16, 1.42, 0.3],
    [0.2, 0.03, 0.11],
    [0, 0.4, 0.5]
  );
  for (const [x, z, k] of [
    [-0.75, 0.2, 1],
    [-0.98, 0.06, 0.72],
    [-0.62, -0.02, 0.6],
  ]) {
    s.add(drum(0.05 * k, 0.04 * k, 0.2 * k, 6), 0xf0e2c4, [
      x,
      1.06 + 0.06 * k,
      z,
    ]);
    s.add(
      bend(ball(9, 6), (v) => (v.y = Math.max(0, v.y))),
      0xc8442c,
      [x, 1.13 + 0.1 * k, z],
      [0.16 * k, 0.13 * k, 0.16 * k]
    );
  }
  return finish(s, { cell: 0.18 });
}

export function toilet(): BufferGeometry {
  const s = new Sculpt();
  const china: Tint = (c, _x, _y, _z, _nx, ny) =>
    c.set(0xf8f5ee).lerp(new Color(0xc4ccd2), 0.6 * smooth(0.2, -0.9, ny));
  const oval = (g: BufferGeometry) =>
    bend(g, (v) => {
      v.z *= v.z > 0 ? 1.32 : 1.02;
    });
  // The foot, the neck and the bowl in one turned piece, pulled forward.
  s.add(
    bend(
      lathe(
        [
          [0.0, 0],
          [0.66, 0],
          [0.68, 0.1],
          [0.52, 0.22],
          [0.42, 0.5],
          [0.5, 0.78],
          [0.78, 1.05],
          [0.9, 1.28],
          [0.92, 1.42],
          [0.86, 1.45],
          [0.68, 1.42],
          [0.6, 1.2],
          [0.3, 1.02],
          [0, 1.0],
        ],
        24,
        0.75
      ),
      (v) => {
        v.z *= v.z > 0 ? 1.0 + 0.32 * smooth(0.4, 1.2, v.y) : 1.05;
        v.z += 0.26 * smooth(0.3, 1.2, v.y);
      }
    ),
    china
  );
  s.add(drum(0.52, 0.52, 0.02, 14), 0x8fc4d0, [0, 1.16, 0.32]);
  // The seat, in good wood, and the lid leaning back.
  const wood = pieces(0x8a4f28, 0x74401f);
  s.add(
    oval(hoop(0.76, 0.1, 24, 6).rotateX(PI / 2)),
    wood,
    [0, 1.51, 0.28],
    [1.05, 0.62, 1.02]
  );
  s.within([0, 1.55, -0.52], [-1.5, 0, 0], () =>
    s.add(oval(drum(0.8, 0.78, 0.07, 22)), wood, [0, 0, 0.62], [0.95, 1, 0.78])
  );
  for (const x of [-0.26, 0.26])
    s.add(drum(0.05, 0.05, 0.2, 6), CHROME, [x, 1.54, -0.5], 1, [0, 0, PI / 2]);
  // The tank, its lid and its lever.
  s.add(slab(0.7, 0.9, 0.34), china, [0, 0.95, -0.72]);
  s.add(beam(1.72, 1.12, 0.56, { worn: 0.2 }), china, [0, 2.0, -0.96]);
  s.add(beam(1.86, 0.17, 0.68, { worn: 0.3 }), china, [0, 2.63, -0.96]);
  s.add(ball(8, 5), CHROME, [0, 2.75, -0.96], [0.13, 0.06, 0.13]);
  bar(s, [-0.6, 2.36, -0.64], [-0.3, 2.3, -0.6], 0.07, 0.05, CHROME);
  s.add(ball(7, 5), CHROME, [-0.62, 2.36, -0.66], 0.08);
  // A roll of paper has come along.
  s.add(
    drum(0.2, 0.2, 0.34, 14),
    0xf6f0e2,
    [0.98, 2.92 - 0.02, -0.96].map((v, i) => (i === 0 ? 0.5 : v)) as At,
    1,
    [0, 0, PI / 2]
  );
  for (const x of [0.32, 0.68])
    s.add(drum(0.075, 0.075, 0.015, 8), 0x9a7448, [x, 2.9, -0.96], 1, [
      0,
      0,
      PI / 2,
    ]);
  return finish(s, { cell: 0.22, grain: 0.03, shade: [0.5, 0.52, 0.56] });
}

export function gnome(): BufferGeometry {
  const s = new Sculpt();
  const coat = worn(0x2f5f8f, 0x1d3a56, 0.2, 0.9, 0.6);
  // Boots, on a green mound.
  s.add(ball(12, 6), pieces(0x5f8038, 0x7a963e), [0, 0, 0], [0.92, 0.16, 0.86]);
  for (const x of [-1, 1]) {
    s.add(
      ball(9, 6),
      0x3a2a20,
      [x * 0.24, 0.24, 0.2],
      [0.21, 0.15, 0.32],
      [0, x * 0.25, 0]
    );
    s.add(drum(0.18, 0.21, 0.26, 9), 0x6d4a2f, [x * 0.23, 0.4, 0.02]);
  }
  // The coat: broad below, gathered by a belt.
  s.add(
    lathe(
      [
        [0.42, 0.42],
        [0.64, 0.46],
        [0.62, 0.75],
        [0.54, 0.96],
        [0.5, 1.2],
        [0.36, 1.42],
        [0.2, 1.5],
      ],
      18,
      0.9
    ),
    coat
  );
  s.add(
    hoop(0.575, 0.06, 20, 5),
    0x3a2418,
    [0, 0.87, 0],
    [1, 1, 1.2],
    [PI / 2, 0, 0]
  );
  s.add(slab(0.24, 0.2, 0.07), BRASS, [0, 0.87, 0.6]);
  s.add(slab(0.12, 0.09, 0.08), 0x3a2418, [0, 0.87, 0.61]);
  // Head, nose, cheeks, eyes and brows.
  const skin = 0xe2a27a;
  s.add(ball(14, 10), skin, [0, 1.62, 0.02], [0.36, 0.33, 0.34]);
  s.add(ball(8, 6), 0xd8805e, [0, 1.62, 0.41], [0.12, 0.11, 0.12]);
  for (const x of [-1, 1]) {
    s.add(ball(7, 5), 0xd98566, [x * 0.19, 1.57, 0.27], [0.1, 0.08, 0.08]);
    s.add(ball(6, 5), 0x17120f, [x * 0.13, 1.725, 0.315], [0.042, 0.05, 0.035]);
    s.add(
      ball(6, 4),
      0xf3ecdc,
      [x * 0.14, 1.81, 0.315],
      [0.1, 0.035, 0.05],
      [0, 0, x * -0.25]
    );
    s.add(ball(7, 5), skin, [x * 0.36, 1.64, 0.0], [0.06, 0.1, 0.08]);
    // Moustache.
    s.add(
      limb(
        [
          [x * 0.03, 1.53, 0.42],
          [x * 0.2, 1.49, 0.41],
          [x * 0.33, 1.56, 0.32],
        ],
        [0.085, 0.02],
        5,
        6
      ),
      0xf6f0e2
    );
  }
  // The beard, in locks.
  s.add(
    bend(ball(18, 12), (v) => {
      const a = Math.atan2(v.x, v.z);
      const k = 1 + 0.09 * Math.cos(a * 11) * smooth(0.6, -0.3, v.y);
      v.x *= k * (v.y < 0 ? 1 - 0.55 * v.y * v.y : 1);
      v.z *= k;
    }),
    worn(0xf3ecdd, 0xb9a98a, -0.7, -0.2, 0.5),
    [0, 1.28, 0.24],
    [0.36, 0.46, 0.28]
  );
  // The hat: tall, felt, its tip fallen over.
  s.add(
    limb(
      [
        [0, 1.74, -0.02],
        [0, 2.05, -0.04],
        [0.03, 2.4, -0.08],
        [0.2, 2.68, -0.12],
        [0.42, 2.66, -0.1],
      ],
      (u) => 0.42 * (1 - u) ** 0.85 + 0.03,
      12,
      14
    ),
    worn(0xc7331f, 0x7e1d14, 1.7, 2.1, 0.6)
  );
  s.add(hoop(0.41, 0.07, 18, 6), 0xa62817, [0, 1.8, -0.01], 1, [
    PI / 2 - 0.05,
    0,
    0,
  ]);
  // One hand on his belly, a lantern in the other.
  for (const x of [-1, 1]) {
    const hand: At = x < 0 ? [-0.3, 1.06, 0.55] : [0.82, 1.18, 0.38];
    s.add(
      limb(
        [[x * 0.4, 1.32, 0.02], [x * 0.68, 1.1, 0.18], hand],
        [0.16, 0.13],
        6,
        8
      ),
      coat
    );
    s.add(
      hoop(0.12, 0.04, 9, 4),
      0xf3ecdd,
      hand,
      1,
      x < 0 ? [0, 1.1, 0] : [0, 0.6, 0]
    );
    s.add(
      ball(8, 6),
      0x7a5232,
      [hand[0] + (x < 0 ? 0.1 : 0.05), hand[1], hand[2] + 0.09],
      0.13
    );
  }
  s.within([0.9, 0.62, 0.5], [0, 0, 0], () => {
    s.add(hoop(0.12, 0.02, 10, 4), 0x2c2a28, [0, 0.48, 0]);
    s.add(cone4(0.2, 0.14), 0x2c2a28, [0, 0.36, 0]);
    s.add(drum(0.13, 0.13, 0.3, 6), 0xffce62, [0, 0.15, 0]);
    for (let i = 0; i < 4; i += 1)
      s.add(slab(0.03, 0.32, 0.03), 0x2c2a28, [
        Math.cos((i * PI) / 2 + 0.78) * 0.15,
        0.15,
        Math.sin((i * PI) / 2 + 0.78) * 0.15,
      ]);
    s.add(drum(0.18, 0.18, 0.05, 8), 0x2c2a28, [0, -0.02, 0]);
  });
  return finish(s, { cell: 0.16, grain: 0.12, shade: [0.46, 0.38, 0.38] });
}
const cone4 = (r: number, h: number) => drum(r, 0.03, h, 8);
