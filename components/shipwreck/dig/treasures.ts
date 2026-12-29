import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import { hash } from "../scene/arabia/noise";

/**
 * What the diggers find, made in code after the real things in the museum's
 * pictures (no maker's drawing copied). Metres at about their real size,
 * drawn half as big again so a child sees them; y up, lying as they would
 * on a table. `glass`: its own see-through part.
 */
export interface Treasure {
  solid: BufferGeometry;
  glass?: BufferGeometry;
  glassColor?: number;
}

const box = (x: number, y: number, z: number) => new BoxGeometry(x, y, z);
const lathe = (pts: readonly (readonly [number, number])[], round = 28) =>
  new LatheGeometry(
    pts.map(([r, y]) => new Vector2(r, y)),
    round
  );
const ball = (r: number, w = 14, h = 10) => new SphereGeometry(r, w, h);

/**
 * A boot or a shoe: rings of its outline from the sole up (each: height,
 * heel x, toe x, half width), skinned.
 */
function footwear(
  rings: readonly (readonly [number, number, number, number])[],
  round = 20
): BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  for (const [y, heel, toe, w] of rings)
    for (let j = 0; j < round; j += 1) {
      const a = (j / round) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const mid = (heel + toe) / 2;
      // Narrower at the heel, round at the toe.
      const wide = w * (0.86 + 0.14 * c) * Math.sign(s) * Math.abs(s) ** 0.8;
      pos.push(
        mid + ((toe - heel) / 2) * Math.sign(c) * Math.abs(c) ** 0.85,
        y,
        wide
      );
    }
  for (let i = 0; i < rings.length - 1; i += 1)
    for (let j = 0; j < round; j += 1) {
      const n = (j + 1) % round;
      const a = i * round + j;
      const b = i * round + n;
      idx.push(a, a + round, b, b, a + round, b + round);
    }
  // The sole closed, and the inside a little way down.
  const last = (rings.length - 1) * round;
  const base = pos.length / 3;
  pos.push((rings[0][1] + rings[0][2]) / 2, rings[0][0], 0);
  const top = rings[rings.length - 1];
  pos.push((top[1] + top[2]) / 2, top[0] - 0.05, 0);
  for (let j = 0; j < round; j += 1) {
    const n = (j + 1) % round;
    idx.push(base, j, n);
    idx.push(base + 1, last + n, last + j);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const SHOE_RINGS = [
  [0, -0.13, 0.17, 0.05],
  [0.02, -0.135, 0.178, 0.056],
  [0.045, -0.135, 0.17, 0.055],
  [0.07, -0.13, 0.13, 0.05],
  [0.09, -0.128, 0.05, 0.044],
  [0.105, -0.125, -0.005, 0.04],
] as const;

function shoe(): Treasure {
  const p = new Painter();
  p.add(footwear(SHOE_RINGS), 0x3b302b);
  p.add(
    footwear([
      [-0.012, -0.14, 0.182, 0.06],
      [0.012, -0.142, 0.185, 0.061],
    ]),
    0x1c1715
  );
  // The maker's oval, stamped on its toe.
  p.add(ball(0.03, 12, 8), 0x6b574a, [0.1, 0.075, 0], [1, 0.25, 0.7]);
  return { solid: p.geometry() };
}

function boots(): Treasure {
  const p = new Painter();
  for (const [z, x, turn] of [
    [-0.075, 0, 0.05],
    [0.075, 0.035, -0.1],
  ] as const) {
    p.add(
      footwear([
        [0.02, -0.12, 0.17, 0.046],
        [0.045, -0.125, 0.172, 0.05],
        [0.075, -0.123, 0.14, 0.048],
        [0.1, -0.12, 0.06, 0.044],
        [0.13, -0.118, 0.0, 0.043],
        [0.2, -0.125, 0.005, 0.047],
        [0.29, -0.135, 0.02, 0.055],
        [0.34, -0.138, 0.026, 0.057],
      ]),
      0x6e3f20,
      [x, 0, z],
      [1, 1, 1],
      [0, turn, 0]
    );
    p.add(
      footwear([
        [0.006, -0.0, 0.178, 0.052],
        [0.024, -0.0, 0.18, 0.052],
      ]),
      0x2a1a10,
      [x, 0, z],
      [1, 1, 1],
      [0, turn, 0]
    );
    p.add(box(0.068, 0.062, 0.07), 0x2a1a10, [x - 0.08, 0.024, z]);
    // A gold band at the top, and a loop to pull it on by.
    p.add(
      footwear([
        [0.318, -0.14, 0.028, 0.0595],
        [0.334, -0.141, 0.029, 0.06],
      ]),
      0xcaa04a,
      [x, 0, z],
      [1, 1, 1],
      [0, turn, 0]
    );
    p.add(
      new TorusGeometry(0.02, 0.005, 6, 12),
      0xa9783c,
      [x - 0.055, 0.345, z],
      [1, 1.4, 1]
    );
  }
  return { solid: p.geometry() };
}

function china(): Treasure {
  const p = new Painter();
  p.add(
    lathe(
      [
        [0, 0.006],
        [0.075, 0.006],
        [0.092, 0.012],
        [0.108, 0.026],
        [0.158, 0.036],
        [0.162, 0.034],
        [0.16, 0.029],
        [0.108, 0.017],
        [0.09, 0.0],
        [0, 0],
      ],
      36
    ),
    0xf6f3ea
  );
  // A raised rim of wheat, as the ironstone of the 1850s often had.
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * Math.PI * 2;
    p.add(
      ball(0.009, 6, 5),
      0xe4e1da,
      [0.137 * Math.cos(a), 0.034, 0.137 * Math.sin(a)],
      [1, 0.45, 1.7],
      [0, -a + 0.6, 0]
    );
  }
  return { solid: p.geometry() };
}

const JAR: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.052, 0],
  [0.06, 0.01],
  [0.061, 0.15],
  [0.05, 0.18],
  [0.03, 0.2],
  [0.03, 0.225],
  [0.036, 0.23],
  [0.036, 0.242],
];

function pickles(): Treasure {
  const p = new Painter();
  // Little green cucumbers, packed in tight.
  for (let layer = 0; layer < 3; layer += 1)
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + layer * 0.5;
      const r = i === 6 ? 0 : 0.032;
      const lean = 0.3 * (hash(i, layer) - 0.5);
      p.add(
        ball(0.014, 10, 8),
        [0x6d9a2a, 0x82ad35, 0x5a8624][(i + layer) % 3],
        [r * Math.cos(a), 0.034 + layer * 0.047, r * Math.sin(a)],
        [1, 2.0, 1],
        [lean, a, lean]
      );
    }
  p.add(new CylinderGeometry(0.029, 0.027, 0.03, 16), 0xa87c4a, [0, 0.243, 0]);
  // Its paper label.
  p.add(
    new CylinderGeometry(0.0622, 0.0622, 0.062, 20, 1, true, -0.8, 1.6),
    0xeee0bd,
    [0, 0.082, 0]
  );
  for (const [y, w] of [
    [0.098, 1.0],
    [0.082, 1.2],
    [0.068, 0.8],
  ] as const)
    p.add(
      new CylinderGeometry(0.0628, 0.0628, 0.006, 16, 1, true, -w / 2, w),
      0x5b3a22,
      [0, y, 0]
    );
  return { solid: p.geometry(), glass: lathe(JAR), glassColor: 0xbfe0c4 };
}

function buttons(): Treasure {
  const p = new Painter();
  const colours = [
    0xc3302b, 0x2f62b5, 0xf3efe3, 0xd2a33c, 0x2b2a2e, 0x3f8c56, 0x8c5aa8,
  ];
  for (let i = 0; i < 26; i += 1) {
    const r = 0.018 + 0.011 * hash(i, 3);
    const a = i * 2.4;
    const d = 0.021 * Math.sqrt(i);
    const y = 0.006 + 0.032 * Math.max(0, 1 - d / 0.085);
    const at: [number, number, number] = [
      d * Math.cos(a),
      y + 0.004 * (i % 3),
      d * Math.sin(a),
    ];
    const tilt: [number, number, number] = [
      0.7 * (hash(i, 5) - 0.5),
      0,
      0.7 * (hash(i, 6) - 0.5),
    ];
    const c = colours[i % colours.length];
    p.add(new CylinderGeometry(r, r * 0.92, 0.007, 16), c, at, [1, 1, 1], tilt);
    p.add(
      new TorusGeometry(r * 0.86, 0.0024, 5, 16).rotateX(Math.PI / 2),
      c,
      [at[0], at[1] + 0.0042, at[2]],
      [1, 1, 1],
      tilt
    );
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      p.add(
        new CylinderGeometry(0.0022, 0.0022, 0.0084, 6),
        0x17130f,
        [at[0] + dx * r * 0.24, at[1] + 0.0004, at[2] + dz * r * 0.24],
        [1, 1, 1],
        tilt
      );
  }
  return { solid: p.geometry() };
}

function beads(): Treasure {
  const p = new Painter();
  const colours = [
    0x1e63c8, 0xf2f0e6, 0xd8372c, 0x23a08a, 0xf0b52a, 0x7a3fa0, 0x67b8e8,
  ];
  // Three strings, looped over each other.
  [
    [0.13, 0.085, 0, 46],
    [0.1, 0.11, 0.7, 42],
    [0.075, 0.055, 1.5, 26],
  ].forEach(([rx, rz, turn, n], s) => {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const x = rx * Math.cos(a);
      const z = rz * Math.sin(a) + 0.014 * Math.sin(a * 3 + s);
      const big = i % 5 === 0;
      p.add(
        ball(big ? 0.0115 : 0.0078, 9, 7),
        colours[((big ? i / 5 + s : s * 2 + (i % 2)) % colours.length) | 0],
        [
          x * Math.cos(turn) - z * Math.sin(turn),
          0.011 + 0.009 * s,
          x * Math.sin(turn) + z * Math.cos(turn),
        ]
      );
    }
  });
  return { solid: p.geometry() };
}

function doorknob(): Treasure {
  const p = new Painter();
  // White porcelain on a brass neck, its plate and the square bar.
  p.add(
    lathe([
      [0, 0.128],
      [0.022, 0.127],
      [0.036, 0.117],
      [0.041, 0.101],
      [0.036, 0.086],
      [0.02, 0.076],
      [0.014, 0.07],
    ]),
    0xf4efe4
  );
  p.add(
    lathe([
      [0.014, 0.078],
      [0.018, 0.066],
      [0.016, 0.04],
      [0.022, 0.026],
      [0.05, 0.02],
      [0.053, 0.012],
      [0.053, 0.0],
      [0, 0],
    ]),
    0xb98a35
  );
  p.add(box(0.014, 0.09, 0.014), 0x4c4741, [0, -0.04, 0]);
  for (const s of [-1, 1])
    p.add(ball(0.0055, 8, 6), 0x8a6424, [0.037 * s, 0.019, 0], [1, 0.6, 1]);
  return { solid: p.geometry() };
}

function knife(): Treasure {
  const p = new Painter();
  p.add(box(0.17, 0.018, 0.03), 0x7a4a26, [0, 0.014, 0]);
  p.add(box(0.172, 0.006, 0.033), 0xb9a878, [0, 0.014, 0]);
  for (const s of [-1, 1]) {
    p.add(
      new CylinderGeometry(0.0165, 0.0165, 0.021, 14),
      0xc9b069,
      [0.085 * s, 0.014, 0],
      [0.8, 1, 1]
    );
    p.add(ball(0.004, 8, 6), 0xe9d79a, [0.05 * s, 0.0235, 0]);
  }
  // Its blade, half open.
  const at = [0.082, 0.014, -0.006] as const;
  p.add(
    box(0.13, 0.0035, 0.022),
    0xb9c0c4,
    [at[0] - 0.045, at[1], at[2] - 0.052],
    [1, 1, 1],
    [0, -0.85, 0]
  );
  p.add(
    new CylinderGeometry(0.011, 0.011, 0.0036, 3),
    0xb9c0c4,
    [at[0] - 0.0925, at[1], at[2] - 0.106],
    [1, 1, 1.7],
    [0, 0.72, 0]
  );
  return { solid: p.geometry() };
}

function perfume(): Treasure {
  const p = new Painter();
  // Golden perfume inside, a glass stopper, a paper label.
  p.add(box(0.064, 0.074, 0.03), 0xd99a2b, [0, 0.043, 0]);
  p.add(ball(0.019, 8, 6), 0xdfe9ee, [0, 0.147, 0], [1, 1.05, 1]);
  p.add(new CylinderGeometry(0.009, 0.008, 0.024, 10), 0xc6d6dc, [0, 0.13, 0]);
  p.add(box(0.044, 0.032, 0.001), 0xf3e6c6, [0, 0.05, 0.0225]);
  p.add(box(0.03, 0.004, 0.0014), 0x9b4460, [0, 0.056, 0.0227]);
  p.add(box(0.022, 0.003, 0.0014), 0x5b3a22, [0, 0.047, 0.0227]);
  const g = new Painter();
  g.add(box(0.076, 0.094, 0.042), 0xffffff, [0, 0.047, 0]);
  g.add(
    new CylinderGeometry(0.013, 0.03, 0.02, 14),
    0xffffff,
    [0, 0.103, 0],
    [1.2, 1, 0.7]
  );
  g.add(
    new CylinderGeometry(0.0145, 0.0125, 0.018, 14),
    0xffffff,
    [0, 0.121, 0]
  );
  return { solid: p.geometry(), glass: g.geometry(), glassColor: 0xdcebf0 };
}

function hat(): Treasure {
  const g = lathe(
    [
      [0, 0.128],
      [0.05, 0.13],
      [0.082, 0.118],
      [0.093, 0.09],
      [0.098, 0.02],
      [0.108, 0.008],
      [0.17, 0.004],
      [0.176, 0.0],
      [0.17, -0.004],
      [0.096, -0.002],
      [0.088, 0.02],
      [0, 0.1],
    ],
    36
  );
  // Squashed: a crease in the crown, the brim gone wavy.
  const at = g.getAttribute("position");
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i);
    const y = at.getY(i);
    const z = at.getZ(i);
    const a = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    const out = Math.max(0, (r - 0.1) / 0.076);
    const crease = y > 0.08 ? 0.05 * Math.exp(-((z / 0.03) ** 2)) : 0;
    at.setXYZ(
      i,
      x * 1.08,
      y - crease + 0.02 * out * (Math.sin(a * 2 + 0.6) + 0.4 * Math.sin(a * 5)),
      z * 0.95
    );
  }
  g.computeVertexNormals();
  const p = new Painter();
  p.add(g, 0x57483a);
  p.add(
    new CylinderGeometry(0.0985, 0.1, 0.024, 32, 1, true),
    0x241c17,
    [0, 0.026, 0],
    [1.08, 1, 0.95]
  );
  return { solid: p.geometry() };
}

function axe(): Treasure {
  // The head's outline from the side, thick at the eye, thin at the edge.
  const line: readonly (readonly [number, number, number])[] = [
    [-0.075, -0.034, 0.03],
    [0.0, -0.032, 0.03],
    [0.06, -0.05, 0.014],
    [0.115, -0.085, 0.002],
    [0.128, 0, 0.002],
    [0.115, 0.082, 0.002],
    [0.06, 0.044, 0.014],
    [0.0, 0.034, 0.03],
    [-0.075, 0.036, 0.03],
  ];
  const pos: number[] = [];
  const n = line.length;
  const at = (i: number, s: number) => {
    const [x, z, w] = line[i % n];
    return [x, 0.03 + s * w, z];
  };
  for (let i = 1; i < n - 1; i += 1) {
    pos.push(...at(0, 1), ...at(i + 1, 1), ...at(i, 1));
    pos.push(...at(0, -1), ...at(i, -1), ...at(i + 1, -1));
  }
  for (let i = 0; i < n; i += 1) {
    pos.push(...at(i, 1), ...at(i + 1, 1), ...at(i, -1));
    pos.push(...at(i + 1, 1), ...at(i + 1, -1), ...at(i, -1));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  const p = new Painter();
  p.add(g, 0x7d8084);
  // The bright edge, and the eye for the handle.
  p.add(
    new CylinderGeometry(0.003, 0.003, 0.166, 6),
    0xd7dcdf,
    [0.121, 0.03, 0],
    [2, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  p.add(
    new CylinderGeometry(0.017, 0.017, 0.064, 14),
    0x1b1715,
    [-0.035, 0.03, 0],
    [1.5, 1, 0.85]
  );
  return { solid: p.geometry() };
}

function doll(): Treasure {
  const p = new Painter();
  // China head, hands and feet; painted black hair; a red cloth dress.
  p.add(
    lathe([
      [0.0, 0.17],
      [0.022, 0.168],
      [0.032, 0.14],
      [0.05, 0.1],
      [0.082, 0.045],
      [0.086, 0.036],
      [0, 0.04],
    ]),
    0xb23a48
  );
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * Math.PI * 2;
    p.add(ball(0.0075, 6, 5), 0xf3e9da, [
      0.084 * Math.cos(a),
      0.038,
      0.084 * Math.sin(a),
    ]);
  }
  p.add(new CylinderGeometry(0.011, 0.014, 0.03, 12), 0xfaf1e8, [0, 0.178, 0]);
  p.add(ball(0.034, 18, 14), 0xfaf1e8, [0, 0.216, 0], [0.94, 1.06, 0.94]);
  p.add(ball(0.0365, 16, 12), 0x211a18, [0, 0.225, -0.007], [1, 0.95, 0.92]);
  for (const s of [-1, 1]) {
    p.add(
      ball(0.0125, 10, 8),
      0x211a18,
      [0.031 * s, 0.207, 0.002],
      [0.8, 1.3, 1]
    );
    p.add(ball(0.0042, 8, 6), 0x2b4d7a, [0.0115 * s, 0.219, 0.0305]);
    p.add(
      ball(0.006, 8, 6),
      0xeda59b,
      [0.0185 * s, 0.207, 0.0262],
      [1, 0.8, 0.35]
    );
    // Arms, held out a little.
    p.add(
      new CylinderGeometry(0.0085, 0.013, 0.075, 8),
      0xb23a48,
      [0.05 * s, 0.137, 0.006],
      [1, 1, 1],
      [0, 0, s * 0.8]
    );
    p.add(ball(0.0095, 8, 6), 0xfaf1e8, [0.08 * s, 0.108, 0.006]);
    p.add(new CylinderGeometry(0.009, 0.01, 0.045, 8), 0xfaf1e8, [
      0.026 * s,
      0.022,
      0.0,
    ]);
    p.add(
      ball(0.013, 8, 6),
      0x211a18,
      [0.026 * s, 0.003, 0.008],
      [0.85, 0.7, 1.5]
    );
  }
  p.add(ball(0.0045, 8, 6), 0xc2473f, [0, 0.199, 0.0312], [1.3, 0.6, 0.5]);
  p.add(
    new TorusGeometry(0.031, 0.0045, 6, 20).rotateX(Math.PI / 2),
    0xf0d9a0,
    [0, 0.142, 0]
  );
  return { solid: p.geometry() };
}

function log(): Treasure {
  const p = new Painter();
  p.add(
    new CylinderGeometry(0.055, 0.062, 0.36, 11, 5),
    0x6a4a2c,
    [0, 0.06, 0],
    [1, 1, 1],
    [0, 0, Math.PI / 2]
  );
  p.add(
    new CylinderGeometry(0.064, 0.05, 0.14, 11),
    0x17120f,
    [0.16, 0.06, 0],
    [1, 1, 1],
    [0, 0, Math.PI / 2]
  );
  p.add(ball(0.05, 10, 8), 0x0f0c0a, [0.22, 0.06, 0], [0.6, 1, 1]);
  p.add(
    new CylinderGeometry(0.054, 0.054, 0.006, 12),
    0xc59a62,
    [-0.182, 0.06, 0],
    [1, 1, 1],
    [0, 0, Math.PI / 2]
  );
  return { solid: p.geometry() };
}

function nails(): Treasure {
  const p = new Painter();
  for (let i = 0; i < 26; i += 1) {
    const a = hash(i, 11) * Math.PI;
    const at: [number, number, number] = [
      0.09 * (hash(i, 12) - 0.5),
      0.01 + 0.045 * hash(i, 13),
      0.09 * (hash(i, 14) - 0.5),
    ];
    const lift = 0.5 * (hash(i, 15) - 0.5);
    p.add(
      box(0.12, 0.006, 0.006),
      i % 3 ? 0x7a4128 : 0x5a3a2a,
      at,
      [1, 1, 1],
      [0, a, lift]
    );
    p.add(
      box(0.006, 0.013, 0.015),
      0x8a4c2c,
      [
        at[0] + 0.06 * Math.cos(a) * Math.cos(lift),
        at[1] + 0.06 * Math.sin(lift),
        at[2] - 0.06 * Math.sin(a) * Math.cos(lift),
      ],
      [1, 1, 1],
      [0, a, lift]
    );
  }
  return { solid: p.geometry() };
}

function beam(): Treasure {
  const p = new Painter();
  p.add(box(0.42, 0.045, 0.12), 0x6d4d2e, [0, 0.03, 0]);
  p.add(box(0.4, 0.004, 0.035), 0x57391f, [0, 0.053, 0.02]);
  for (const x of [-0.16, 0.15])
    p.add(ball(0.009, 8, 6), 0x2d2723, [x, 0.054, -0.03]);
  for (let i = 0; i < 6; i += 1)
    p.add(
      new CylinderGeometry(0.001, 0.012, 0.09, 4),
      0x8c6a42,
      [0.24, 0.03, -0.05 + i * 0.02],
      [1, 1 + 0.6 * hash(i, 2), 1],
      [0, 0, -Math.PI / 2]
    );
  return { solid: p.geometry() };
}

function lump(): Treasure {
  const g = ball(0.12, 16, 12);
  const at = g.getAttribute("position");
  for (let i = 0; i < at.count; i += 1) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const k =
      0.86 +
      0.18 * Math.sin(x * 31 + 1) * Math.cos(z * 27) +
      0.1 * Math.sin(y * 44);
    at.setXYZ(i, x * k * 1.2, y * k * 0.7 + 0.06, z * k);
  }
  g.computeVertexNormals();
  return { solid: new Painter().add(g, 0x4a3522).geometry() };
}

/** A paper-thin curl of straw, for the barrel and the crate. */
export function straw(n: number, half: number): BufferGeometry {
  const p = new Painter();
  for (let i = 0; i < n; i += 1) {
    const a = hash(i, 31) * Math.PI * 2;
    const d = half * Math.sqrt(hash(i, 32));
    const y = 0.04 * hash(i, 33);
    const turn = hash(i, 34) * Math.PI;
    const l = 0.07 + 0.08 * hash(i, 35);
    p.add(
      new TubeGeometry(
        new CatmullRomCurve3([
          new Vector3(-l, 0, 0),
          new Vector3(0, 0.03 * hash(i, 36), 0.02),
          new Vector3(l, 0, 0),
        ]),
        3,
        0.0045,
        3
      ),
      i % 3 ? 0xd9b45e : 0xb98e3c,
      [d * Math.cos(a), y, d * Math.sin(a)],
      [1, 1, 1],
      [0, turn, 0]
    );
  }
  return p.geometry();
}

const MAKE: Record<string, () => Treasure> = {
  shoe,
  boots,
  china,
  pickles,
  buttons,
  beads,
  doorknob,
  knife,
  perfume,
  hat,
  axe,
  doll,
  log,
  nails,
  beam,
  lump,
};
export const TREASURE_IDS = Object.keys(MAKE);
export const treasure = (id: string): Treasure => MAKE[id]();
/** Drawn this much bigger than life in the mud. */
export const BIGGER: Record<string, number> = {
  shoe: 1.7,
  boots: 1.5,
  china: 1.7,
  pickles: 1.9,
  buttons: 2.2,
  beads: 1.9,
  doorknob: 2.6,
  knife: 2.6,
  perfume: 2.7,
  hat: 1.5,
  axe: 1.9,
  doll: 1.9,
  log: 1.4,
  nails: 1.8,
  beam: 1.3,
  lump: 1.3,
};
