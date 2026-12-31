import { Color, Vector3, type BufferGeometry } from "three";
import {
  ARENA,
  CITY_FOOTPRINTS,
  PIERS,
  type CITY_MARKS,
} from "@/lib/tides-out/far/city";
import {
  ball,
  beam,
  bend,
  block,
  crease,
  crisp,
  dice,
  drum,
  fbm,
  GOLD,
  heap,
  hoop,
  lathe,
  limb,
  mossy,
  noise,
  patchy,
  pave,
  rise,
  rock,
  Sculpt,
  sheet,
  smooth,
  type At,
  type Model,
  type Slope,
  type Tint,
} from "../kit";
import { bank } from "./bones";

/** The Sunken City: white and rose marble, sea-green bronze, a little gold. */

const SANDS = 0xb3a07c;
const MOSS = 0x6d7f46;
const WHITE = patchy(0xcbc4b3, 0xefeadb, 3, 0.4);
const PINK = patchy(0xbd867a, 0xdcaea0, 3, 0.4);
const MARBLE = mossy(WHITE, MOSS, 0.34, 4);
const ROSE = mossy(PINK, MOSS, 0.26, 4);
const CARVED = mossy(patchy(0xc9c3b2, 0xf3eee1, 5, 0.4), MOSS, 0.16, 5);
const STONES = [MARBLE, MARBLE, ROSE, MARBLE, ROSE, MARBLE, MARBLE];
const [GREEN, PALE_GREEN, BROWN] = [0x2f7d6c, 0x7cc0a6, 0x6d4a26].map(
  (x) => new Color(x)
);
/** Bronze that has been in the sea: green, brown where it is rubbed. */
const BRONZE: Tint = (c, x, y, z, _nx, ny) => {
  c.lerpColors(
    GREEN,
    PALE_GREEN,
    smooth(0.34, 0.68, fbm(x / 1.6, y / 3, z / 1.6) + 0.08 * ny)
  );
  c.lerp(BROWN, 0.75 * smooth(0.62, 0.78, fbm(x / 2 + 20, y / 2, z / 2)));
};

const keys =
  (list: readonly (readonly [number, number])[]) =>
  (t: number): number => {
    let i = 0;
    while (i < list.length - 2 && t > list[i + 1][0]) i += 1;
    const [[a, p], [b, q]] = [list[i], list[i + 1]];
    return p + (q - p) * smooth(a, b, t);
  };

// ----------------------------------------------------------------- pieces

interface Bay {
  /** The way through: half its width, how high its sides go straight up, and
   *  the round of it over that. */
  half: number;
  spring: number;
  round: number;
  /** Outside: half its width, its height, and half its length. */
  out: number;
  high: number;
  deep: number;
  /** Pieces round the arch, up each side, and across each face. */
  n?: number;
  jamb?: number;
  sub?: number;
  /** What has gone from the top of it, at z. */
  gone?: (z: number) => number;
}
/** A squared block of wall with a round arch through it along x. */
function archway({
  half,
  spring,
  round,
  out,
  high,
  deep,
  n = 8,
  jamb = 1,
  sub = 1,
  gone = () => 0,
}: Bay): BufferGeometry {
  const line: { i: [number, number]; o: [number, number] }[] = [];
  const side = (z: number, j: number) => {
    const y = -1.2 + ((spring + 1.2) * j) / jamb;
    line.push({ i: [z * half, y], o: [z * out, y] });
  };
  for (let j = 0; j < jamb; j += 1) side(1, j);
  for (let j = 0; j <= n; j += 1) {
    const a = (Math.PI * j) / n;
    const z =
      j === 0
        ? out
        : j === n
          ? -out
          : out * Math.cos((Math.PI * (j - 1)) / (n - 2));
    line.push({
      i: [half * Math.cos(a), spring + round * Math.sin(a)],
      o: [z, j === 0 || j === n ? spring : high - gone(z)],
    });
  }
  for (let j = jamb - 1; j >= 0; j -= 1) side(-1, j);
  const nu = 4 * sub;
  const nv = line.length - 1;
  return sheet(
    (u, v) => {
      const w = 4 - (Math.round((((u % 1) + 1) % 1) * nu) % nu) / sub;
      const { i, o } = line[Math.max(0, Math.min(nv, Math.round(v * nv)))];
      let x = deep;
      let k = 0;
      if (w <= 1) x = deep * (2 * w - 1);
      else if (w < 2) k = w - 1;
      else if (w <= 3) [x, k] = [deep * (5 - 2 * w), 1];
      else [x, k] = [-deep, 4 - w];
      return [x, i[1] + (o[1] - i[1]) * k, i[0] + (o[0] - i[0]) * k];
    },
    nu,
    nv,
    { thick: 0, isLoop: true, angle: 0.5 }
  );
}

/** The wedge stones round an arch's face at x, one rose, one white. */
function wedges(s: Sculpt, b: Bay, x: number, n: number, high = 1.7): void {
  for (let i = 0; i < n; i += 1) {
    const a = (Math.PI * (i + 0.5)) / n;
    const isKey = i === (n - 1) / 2;
    const r = high / 2 + 0.05;
    const long = (Math.PI * (b.round + r)) / n - 0.12;
    s.add(
      beam(long, isKey ? high * 1.5 : high, 0.9, { worn: 0.12 }),
      i % 2 ? MARBLE : ROSE,
      [
        x,
        b.spring + (b.round + r + (isKey ? high * 0.25 : 0)) * Math.sin(a),
        (b.half + r) * Math.cos(a),
      ],
      1,
      [Math.PI / 2 - a, Math.PI / 2, 0]
    );
  }
}

/** A fluted column from 0 up to `high`, with a leafy head on it if whole. */
function column(
  s: Sculpt,
  at: At,
  r: number,
  high: number,
  paint: Tint = MARBLE,
  isWhole = true
): void {
  s.within(at, [0, at[0] + at[2], 0], () => {
    const top = isWhole ? high - 1.9 * r : high;
    s.add(
      lathe(
        [
          [r * 1.45, -0.4],
          [r * 1.45, r * 0.25],
          [r, r * 0.55],
        ],
        10
      ),
      paint
    );
    const rows = Math.max(1, Math.round(top / (r * 5)));
    for (let i = 0; i < rows; i += 1) {
      const h = (top - r * 0.5) / rows;
      s.add(
        fluted(r * (1 - (0.12 * i) / rows), h - 0.08),
        i === 1 && paint !== ROSE ? ROSE : paint,
        [0, r * 0.5 + h * (i + 0.5), 0],
        1,
        [0, i * 0.4, 0]
      );
    }
    if (!isWhole) {
      s.add(
        rock(Math.round(at[0] + 40), 1, 8),
        paint,
        [0, top, 0],
        [r * 0.9, r * 0.5, r * 0.9]
      );
      return;
    }
    s.add(
      lathe(
        [
          [r * 0.86, top - 0.1],
          [r * 1.02, top + r * 0.4],
          [r * 1.5, top + r * 1.5],
        ],
        10
      ),
      BRONZE
    );
    s.add(block(r * 3.1, r * 0.42, r * 3.1), paint, [0, top + r * 1.68, 0], 1, [
      0,
      -at[0] - at[2],
      0,
    ]);
  });
}
const fluted = (r: number, h: number) =>
  crease(
    bend(drum(r, r, h, 16, 1, true), (v) => {
      const i = Math.round((Math.atan2(v.z, v.x) / Math.PI) * 8);
      if (i % 2) {
        v.x *= 0.87;
        v.z *= 0.87;
      }
    }),
    0.5
  );

/** Worn paving up a ramp or along a deck, `n` rows of `m` stones. */
function flags(s: Sculpt, r: Slope, n: number, m: number, seed = 1): void {
  const roll = dice(seed);
  pave(s, r, n, (_i, _k, long) => {
    const wide = (r.wide + 0.6) / m;
    for (let j = 0; j < m; j += 1)
      s.add(
        beam(long - 0.18, 1.1, wide - 0.18, { worn: 0.16 }),
        STONES[Math.floor(roll() * 7)],
        [0, -0.55 + 0.16 * (roll() - 0.4), (j - (m - 1) / 2) * wide],
        1,
        [0.016 * (roll() - 0.5), 0, 0.02 * (roll() - 0.5)]
      );
  });
}

/** The sides of a slope, in courses of cut stone, some of them gone. */
function courses(
  s: Sculpt,
  r: Slope,
  half: number,
  n: number,
  tall: number,
  seed = 1
): void {
  const roll = dice(seed);
  s.within([r.x, 0, r.z], [0, -r.yaw, 0], () => {
    for (let j = 0; j * tall < r.high; j += 1)
      for (let i = 0; i < n; i += 1) {
        const k = (i + (j % 2 ? 0.5 : 0)) / n;
        const y = j * tall;
        if (
          r.high * rise(Math.max(0, k - 0.5 / n)) < y + tall + 0.5 ||
          k > 0.99
        )
          continue;
        for (const z of [-1, 1]) {
          if (roll() < 0.14) continue;
          s.add(
            beam(r.long / n - 0.2, tall - 0.18, 1.2, { worn: 0.16 }),
            STONES[Math.floor(roll() * 7)],
            [(k - 0.5) * r.long, y + tall / 2, z * (half - 0.2 + 0.5 * roll())]
          );
        }
      }
  });
}

/** Stones that have come down. */
function fallen(
  s: Sculpt,
  list: readonly (readonly [x: number, z: number, r: number])[],
  seed = 1
): void {
  const roll = dice(seed);
  list.forEach(([x, z, r], i) =>
    s.add(
      beam(r * 2, r * 1.2, r * 1.4, { worn: 0.14 }),
      STONES[(i + seed) % 7],
      [x, r * 0.35, z],
      1,
      [0.5 * (roll() - 0.5), roll() * 6, 0.6 * (roll() - 0.5)]
    )
  );
}

/** Something solid round the y axis: [height, x of its middle, half its depth,
 *  half its width], and what stands out of it at (y, angle from the front). */
function figure(
  rows: readonly (readonly [number, number, number, number])[],
  nu: number,
  nv: number,
  bump: (y: number, a: number) => number = () => 0,
  power = 0.85
): BufferGeometry {
  const [cx, rx, rz] = [1, 2, 3].map((k) =>
    keys(rows.map((r) => [r[0], r[k]]))
  );
  const [y0, y1] = [rows[0][0], rows[rows.length - 1][0]];
  return sheet(
    (u, v) => {
      const t = Math.min(1, Math.max(0, v));
      const y = y0 + (y1 - y0) * t;
      const a = u * Math.PI * 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const b = bump(y, Math.atan2(d, c));
      return [
        cx(y) + (rx(y) + b) * Math.sign(c) * Math.abs(c) ** power,
        y,
        -(rz(y) + b) * Math.sign(d) * Math.abs(d) ** power,
      ];
    },
    nu,
    nv,
    { thick: 0, isLoop: true, angle: 1 }
  );
}

// --------------------------------------------------------- the sea king

/** His head, about 14 high, his neck at 0, 0, 0. */
function kingsHead(s: Sculpt, glow: Sculpt): void {
  const face = CARVED;
  s.add(
    crease(
      bend(ball(20, 15), (v) => {
        const [x, y, z] = [v.x, v.y, v.z];
        const front = smooth(0.1, 0.75, x);
        const hollow = Math.exp(
          -(((Math.abs(z) - 0.36) / 0.2) ** 2) - ((y - 0.06) / 0.14) ** 2
        );
        const cheek = Math.exp(
          -(((Math.abs(z) - 0.46) / 0.2) ** 2) - ((y + 0.22) / 0.16) ** 2
        );
        v.x =
          x * (1 - 0.2 * front * hollow + 0.07 * front * cheek) +
          0.07 * front * Math.exp(-(((y - 0.26) / 0.09) ** 2));
        v.z = z * (0.84 - 0.14 * smooth(0, -1, y));
      }),
      1
    ),
    face,
    [0, 6.4, 0],
    [4.9, 6.4, 5]
  );
  // A long straight nose, brows and lips.
  s.add(
    crease(
      bend(block(1.7, 4.4, 1.5, 0.2), (v) => {
        if (v.y > 0) {
          v.z *= 0.62;
          v.x -= 0.85;
        }
      }),
      0.5
    ),
    face,
    [5, 6.4, 0]
  );
  for (const z of [-1, 1]) {
    s.add(
      limb(
        [
          [4.8, 8.3, z * 0.5],
          [4.75, 8.9, z * 1.7],
          [3.3, 8.4, z * 3.1],
        ],
        (u) => 0.62 - 0.25 * u,
        6,
        6
      ),
      face
    );
    glow.add(ball(9, 6), 0x9ff5da, [3.7, 6.85, z * 1.62], [0.75, 0.44, 0.9]);
    s.add(
      limb(
        [
          [4.9, 4.3, z * 0.1],
          [4.7, 4, z * 1.4],
          [3.9, 2.4, z * 2.7],
          [3.5, 0.4, z * 3.3],
          [3.9, -1.6, z * 3.2],
        ],
        (u) => 0.75 - 0.5 * u,
        6,
        5
      ),
      face
    );
    s.add(ball(8, 6), face, [-0.2, 6.6, z * 4.1], [1, 1.5, 0.6]);
    // Hair, down over his shoulders.
    for (let i = 0; i < 4; i += 1) {
      const a = 1.75 + i * 0.42;
      const [x, w] = [Math.cos(a) * 4.7, Math.sin(a) * 4.5 * z];
      s.add(
        limb(
          [
            [x * 0.9, 9.6, w * 0.9],
            [x * 1.12, 6, w * 1.15],
            [x * 1.02, 2.6, w * 1.12],
            [x * 1.3, -0.6, w * 1.35],
          ],
          (u) => 1.15 - 0.6 * u,
          5,
          5
        ),
        face
      );
    }
  }
  // His beard, in waves, down on to his chest.
  for (let i = 0; i < 11; i += 1) {
    const k = (i - 5) / 5;
    const long = 1 - 0.62 * k * k;
    const wave = i % 2 ? 0.5 : -0.4;
    s.add(
      limb(
        [
          [3.9 - 1.7 * k * k, 3.4, k * 2.8],
          [4.9 - 1.6 * k * k, 1.6, k * 3.4 + wave],
          [4.4 - k * k, 1.6 - 4 * long, k * 3 - wave],
          [5 - k * k, 1.6 - 7 * long, k * 2.2 + wave],
        ],
        (u) => 0.95 - 0.62 * u,
        6,
        5
      ),
      face
    );
  }
  // The crown: a band of bronze, coral points, a pearl on each.
  s.add(
    lathe(
      [
        [4.6, -0.7],
        [5, 0],
        [4.6, 0.8],
      ],
      18
    ),
    GOLD,
    [-0.1, 10.1, 0],
    [1, 1, 1],
    [0, 0, 0.06]
  );
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const tall = i % 2 ? 2.6 : i === 0 ? 5 : 4;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    s.stand(
      crease(drum(0.85, 0.12, tall, 4), 0.3).translate(0, tall / 2, 0),
      i % 2 ? GOLD : BRONZE,
      [c * 4.7 - 0.1, 10.5, d * 4.7],
      new Vector3(c * 0.22, 1, d * 0.22).normalize(),
      1,
      -a + Math.PI / 4
    );
  }
}

/** His hand, closed round something along y at 0, 0, 0: its wrist at −x. */
function fist(s: Sculpt, side: number): void {
  s.add(ball(10, 7), CARVED, [-1.7, 0, 0], [1.9, 2.4, 1.7]);
  for (let i = 0; i < 4; i += 1)
    s.add(
      limb(
        [
          [-1.6, 1.7 - 1.15 * i, side * 1.4],
          [0.6, 1.8 - 1.15 * i, side * 1.75],
          [1.6, 1.8 - 1.15 * i, 0],
          [0.5, 1.8 - 1.15 * i, -side * 1.5],
        ],
        0.62,
        5,
        5
      ),
      CARVED
    );
}

/** Between his feet: on the sand at −z, or off his shield at +z. */
function colossus(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  for (const z of [-1, 1]) {
    // What he stands on.
    s.add(beam(25, 5.4, 13, { worn: 0.08, seg: 4 }), ROSE, [0.5, 1.5, z * 25]);
    s.add(beam(27, 1.8, 15, { worn: 0.3, seg: 4 }), MARBLE, [0.5, 0.2, z * 25]);
    s.add(beam(25.8, 1.1, 13.8, { worn: 0.3, seg: 4 }), MARBLE, [
      0.5,
      4.7,
      z * 25,
    ]);
    s.add(beam(17, 1.6, 0.5, { worn: 0.3 }), GOLD, [0.5, 2.6, z * 18.45]);
    // Foot, in a sandal.
    s.within([0, 5.2, z * 24.6], [0, -z * 0.18, 0], () => {
      s.add(
        limb(
          [
            [-4, 1.7, 0],
            [-1, 2.7, 0],
            [3, 2, 0],
            [6.6, 1.1, 0],
          ],
          (u) => 2.3 + 0.5 * Math.sin(u * 5) - 0.9 * u,
          6,
          8
        ),
        CARVED
      );
      for (let i = 0; i < 5; i += 1)
        s.add(
          ball(6, 4),
          CARVED,
          [7.4 - 0.32 * i, 0.95, z * (i * 1.02 - 1.9) * -1],
          [1.25, 0.95 - 0.07 * i, 0.62]
        );
      s.add(beam(13.6, 0.7, 6, { worn: 0.3 }), BRONZE, [1.6, 0.25, 0]);
      for (const x of [0.6, 3.6])
        s.add(
          hoop(2.65 - 0.13 * x, 0.34, 8, 4, Math.PI),
          BRONZE,
          [x, 0.5, 0],
          [1, 1.02 - 0.06 * x, 1.05],
          [0, Math.PI / 2, 0]
        );
    });
    const [ankle, knee, hip]: At[] = [
      [-1, 9.4, z * 24.4],
      [1.6, 27, z * 18],
      [0, 47, z * 5.5],
    ];
    s.add(
      limb(
        [
          [-1.6, 6, z * 24.8],
          ankle,
          [-0.6, 18, z * 21.6],
          knee,
          [1.4, 36.5, z * 13],
          hip,
        ],
        keys([
          [0, 2.8],
          [0.12, 2.6],
          [0.3, 4],
          [0.5, 3.7],
          [0.76, 5.4],
          [1, 5],
        ]),
        12,
        9
      ),
      CARVED
    );
    // Greaves, with a knob at the knee.
    s.add(
      limb(
        [
          [-0.7, 10.2, z * 24.2],
          [0.1, 18, z * 21.5],
          [1.9, 25.6, z * 18.5],
        ],
        keys([
          [0, 3.1],
          [0.45, 4.5],
          [1, 4.4],
        ]),
        5,
        10
      ),
      BRONZE
    );
    s.add(ball(10, 6), BRONZE, [4.6, 26.6, z * 18.2], [1.6, 2.5, 2.4]);
    for (const [y, x, w, r] of [
      [10.4, -0.7, 24.1, 3.3],
      [25.2, 1.8, 18.6, 4.55],
    ])
      s.stand(
        hoop(r, 0.42, 12, 4).rotateX(Math.PI / 2),
        GOLD,
        [x, y, z * w],
        new Vector3(0.14, 1, -z * 0.36).normalize()
      );
  }
  // Tunic, belt, and strips of bronze over it.
  s.add(
    figure(
      [
        [35, 0.4, 9.8, 17.6],
        [42, 0.2, 9, 15],
        [46.5, 0.1, 7.8, 11.4],
        [50.6, 0, 6.7, 8.6],
      ],
      36,
      5,
      (y, a) => (0.8 * (51 - y) * Math.sin(a * 9)) / 12
    ),
    ROSE
  );
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    s.strut(
      [c * 7.6, 50, d * 9.8],
      [c * 10.6, 39.4, d * 16.8],
      1,
      2.1,
      BRONZE,
      { worn: 0.3 }
    );
    s.add(ball(6, 4), GOLD, [c * 11, 39.2, d * 17.3], [0.8, 1, 0.9]);
  }
  s.add(
    figure(
      [
        [49, 0, 7.4, 9.2],
        [50.4, 0, 7.8, 9.6],
        [51.8, 0, 7, 8.8],
      ],
      18,
      2
    ),
    BRONZE
  );
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 6 - 0.5) * 2.3;
    s.stand(
      drum(0.34, 0.75, 2.6, 5).translate(0, 1.2, 0),
      GOLD,
      [7.9, 49.4, 0],
      new Vector3(0.1, Math.cos(a), Math.sin(a)).normalize()
    );
  }
  // His body: chest, ribs, belly.
  s.add(
    figure(
      [
        [50, 0, 6, 7.8],
        [54, 0.3, 6.4, 8.6],
        [62, 0.8, 7.4, 11.4],
        [67, 0.3, 6.6, 12.4],
        [70.4, 0, 4.6, 8.4],
        [72.4, 0.2, 3.5, 4],
        [76, 0.8, 3.3, 3.6],
      ],
      26,
      20,
      (y, a) => {
        const f = Math.abs(a);
        const chest =
          1.5 *
          Math.exp(-(((f - 0.52) / 0.36) ** 2)) *
          smooth(59.4, 61.4, y) *
          smooth(68, 63.4, y);
        const belly =
          f < 0.75
            ? 0.42 *
              Math.max(0, Math.sin((y - 51.4) * 1.12)) *
              Math.abs(Math.sin(a * 5)) *
              smooth(60, 58.6, y)
            : 0;
        const line = -0.5 * Math.exp(-((a / 0.09) ** 2)) * smooth(69, 66, y);
        const back = -0.8 * Math.exp(-(((Math.PI - f) / 0.2) ** 2));
        return chest + belly + (y < 70 ? line + back : 0);
      },
      0.9
    ),
    CARVED
  );
  // A strap across his chest with a shell on it.
  s.add(
    limb(
      [
        [4.6, 68.6, 7.6],
        [9.3, 63.4, 3.4],
        [8.6, 57.6, -3.6],
        [5.2, 52.6, -7.4],
      ],
      0.75,
      9,
      4
    ),
    BRONZE
  );
  s.add(ball(12, 8), GOLD, [9.4, 62.2, 2.4], [1.1, 2, 2]);
  // The arm that holds the trident, and what is left of the other.
  s.add(ball(11, 8), CARVED, [0, 66.6, 12.6], [4.6, 4.8, 4.4]);
  s.add(ball(11, 8), CARVED, [0, 66.6, -12.6], [4.6, 4.8, 4.4]);
  s.add(
    limb(
      [
        [0, 66.4, 12.8],
        [1.4, 60.4, 17.4],
        [2.6, 55, 21.4],
        [5.2, 57.6, 25.4],
        [7.6, 61, 28.6],
      ],
      keys([
        [0, 3.7],
        [0.25, 3.7],
        [0.5, 2.8],
        [0.68, 3],
        [1, 1.9],
      ]),
      12,
      9
    ),
    CARVED
  );
  s.stand(
    hoop(2.75, 0.55, 12, 4).rotateX(Math.PI / 2),
    GOLD,
    [6.2, 59.2, 26.8],
    new Vector3(0.45, 0.62, 0.62).normalize()
  );
  s.within([9.4, 62.4, 30.4], [0, -0.75, 0], () => fist(s, 1));
  s.add(
    limb(
      [
        [0, 66.4, -12.8],
        [2.4, 60.6, -17.2],
        [6.4, 56.6, -19.4],
      ],
      [3.8, 3],
      5,
      9
    ),
    CARVED
  );
  s.add(rock(4, 2, 9), WHITE, [6.8, 56.2, -19.6], [2, 2.7, 2.7], [0, 0.5, 0.4]);
  // The cloak, off both shoulders, blown back.
  s.add(
    sheet(
      (u, v) => {
        const w = 1 - 2 * u;
        const fold = Math.sin(u * 23 + 1.2 * Math.sin(v * 3)) * (0.3 + 1.1 * v);
        const torn = 5 * noise(u * 9, 2, 7) * smooth(0.7, 1, v);
        return [
          -6.6 - 7.4 * Math.max(0, v) ** 0.8 - fold + 5.4 * w * w * (1 - v),
          70.5 - 1.6 * w * w - (50 - torn) * v,
          w * (12.4 + 6.6 * v) + 2.4 * Math.sin(v * 3),
        ];
      },
      24,
      8,
      { thick: -0.8, angle: 1 }
    ),
    ROSE
  );
  for (const z of [-1, 1])
    s.add(ball(12, 8), GOLD, [4.4, 69, z * 9.6], [1.3, 1.9, 1.9]);

  both(s, glow, [0.8, 73.4, 0], [0, 0, 0], () => kingsHead(s, glow));

  // The trident, green with the sea, gold at its points.
  s.within([9.4, 5, 30.4], [0, -Math.PI / 2, 0], () => {
    s.add(drum(0.95, 0.85, 79, 7, 4).translate(0, 39.5, 0), BRONZE);
    for (const y of [2, 47, 64, 78])
      s.add(
        lathe(
          [
            [0.9, -0.9],
            [1.5, 0],
            [0.9, 0.9],
          ],
          8
        ),
        GOLD,
        [0, y, 0]
      );
    s.add(
      limb(
        [
          [-5.6, 92, 0],
          [-6, 85, 0],
          [-3.6, 80.6, 0],
          [0, 79.4, 0],
          [3.6, 80.6, 0],
          [6, 85, 0],
          [5.6, 92, 0],
        ],
        0.85,
        16,
        6
      ),
      BRONZE
    );
    s.add(drum(0.95, 0.8, 16, 8).translate(0, 87, 0), BRONZE);
    for (const [x, y] of [
      [-5.6, 91],
      [0, 94],
      [5.6, 91],
    ])
      s.add(
        crease(
          lathe(
            [
              [0.7, 0],
              [2.1, -0.6],
              [1.2, 2.6],
              [0, 6.4],
            ],
            4
          ),
          0.3
        ),
        GOLD,
        [x, y, 0],
        [1, 1, 0.55]
      );
  });

  // His shield, fallen on its back: up it, and between his knees.
  const [r] = CITY_FOOTPRINTS.colossus.ramps;
  s.within([r.x, 0, r.z], [0, -r.yaw, 0], () => {
    const [A, B] = [13.6, 7.7];
    const oval = (a: number, k: number): [number, number] => {
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const f = k / (Math.abs(c) ** 4 + Math.abs(d) ** 4) ** 0.25;
      return [c * f * A, d * f * B];
    };
    const top = (x: number) => {
      const k = x / r.long + 0.5;
      const e = Math.min(1, Math.max(0, k));
      return r.high * (rise(e) + 1.2 * (k - e));
    };
    const skin = (a: number, k: number, up = 0): At => {
      const [x, z] = oval(a, k);
      return [x, top(x) + up, z];
    };
    s.add(
      sheet((u, v) => skin(u * Math.PI * 2, 0.02 + 0.98 * v), 28, 5, {
        thick: 0.9,
        isLoop: true,
        angle: 0.8,
      }),
      BRONZE
    );
    // Its rim, a wave round it, and a star in the middle.
    for (const [k, thick, paint] of [
      [0.985, 0.55, GOLD],
      [0.78, 0.26, GOLD],
    ] as const)
      s.add(
        limb(
          Array.from({ length: 32 }, (_, i) =>
            skin(
              (i / 32) * Math.PI * 2,
              k + (k < 0.9 && i % 2 ? -0.09 : 0),
              k < 0.9 ? 0.05 : -0.1
            )
          ),
          thick,
          32,
          4,
          true
        ),
        paint
      );
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      s.strut(
        [Math.cos(a), top(Math.cos(a)) + 0.04, Math.sin(a)],
        [Math.cos(a) * 4.6, top(Math.cos(a) * 4.6) - 0.05, Math.sin(a) * 4.6],
        0.5,
        1.1,
        GOLD,
        { taper: (u) => 1 - 0.8 * u, worn: 0.3 }
      );
    }
    s.add(ball(12, 6), GOLD, [0, top(0) - 0.05, 0], [1.6, 0.5, 1.6]);
    // Propped on what came down with it.
    s.add(
      beam(5, 6, 9, { worn: 0.12 }),
      ROSE,
      [9, 2.2, 0.6],
      1,
      [0, 0.2, 0.06]
    );
    s.add(
      beam(4, 3.6, 5, { worn: 0.14 }),
      MARBLE,
      [3.6, 0.8, -2],
      1,
      [0.1, -0.4, 0.1]
    );
  });
  // And his hand, open on the sand.
  s.within([33, 0, 27], [0, 0.5, 0], () => {
    s.add(
      limb(
        [
          [9.6, 0.2, 2.6],
          [5, 1.6, 1],
          [1.4, 2.4, 0.2],
        ],
        [3, 2.1],
        4,
        9
      ),
      CARVED
    );
    s.add(ball(12, 8), CARVED, [-1.4, 2.5, 0], [3.3, 1.8, 3]);
    for (let i = 0; i < 5; i += 1) {
      const isThumb = i === 4;
      const z = isThumb ? 3 : 2 - i * 1.4;
      s.add(
        limb(
          isThumb
            ? [
                [0, 2.6, 2.4],
                [-1.4, 3.4, 4.6],
                [-2.8, 5, 5],
              ]
            : [
                [-3.6, 2.6, z],
                [-5.8 + 0.3 * i, 3.6, z * 1.2],
                [-6.6 + 0.4 * i, 5.8, z * 1.2],
                [-5.4 + 0.4 * i, 7.2 - 0.3 * i, z * 1.15],
              ],
          [0.95, 0.6],
          5,
          6
        ),
        CARVED
      );
    }
  });
  fallen(
    s,
    [
      [18, -28, 2.6],
      [13, -34, 1.7],
      [-18, 31, 2.4],
      [-22, 27, 1.6],
      [-19, -30, 1.8],
    ],
    3
  );
  s.weed(8, 4, 50, 8, 0, WEED, (p) => p.y > 70 || Math.abs(p.z) < 9);
  s.weed(
    6,
    6,
    4.4,
    4,
    0,
    WEED,
    (p) => p.y > 6 || p.x > 14 || Math.abs(p.z) < 21
  );
  s.sand(SANDS, [
    [-10, 25, 8, 9, 1.6],
    [10, -26, 9, 9, 1.4],
    [35, 28, 9, 6, 1.4],
    [-20, 29, 6, 5, 1.1],
    [17, -30, 7, 6, 1.2],
  ]);
  return {
    body: s.done({ cell: 1.1, shade: [0.26, 0.28, 0.3], damp: 1.6 }),
    glow: glow.bare(),
  };
}
const WEED = [0x4f7a3c, 0x6b8a3a, 0x3f6e4c, 0x86903e];

const both = (s: Sculpt, glow: Sculpt, at: At, turn: At, build: () => void) =>
  s.within(at, turn, () => glow.within(at, turn, build));

// ------------------------------------------------------------- the gate

/** A sea horse rearing, about 11 high, looking along +x, its foot at 0. */
function seahorse(s: Sculpt, paint: Tint): void {
  s.add(
    limb(
      [
        [-1.4, 0.7, 0],
        [0.6, 0.5, 0],
        [0.4, 2, 0],
        [-1.6, 3, 0],
        [-1.2, 5.6, 0],
        [0.4, 7.4, 0],
        [0.2, 9.6, 0],
        [1.2, 10.8, 0],
      ],
      keys([
        [0, 0.35],
        [0.3, 0.9],
        [0.55, 1.75],
        [0.7, 1.5],
        [0.88, 0.95],
        [1, 1],
      ]),
      15,
      7
    ),
    paint
  );
  s.add(
    limb(
      [
        [0.9, 10.9, 0],
        [2.4, 10.4, 0],
        [4, 9.5, 0],
      ],
      [1.1, 0.5],
      3,
      6
    ),
    paint
  );
  // Mane, ears and a fin on its back.
  for (let i = 0; i < 7; i += 1) {
    const y = 11.8 - i * 1.15;
    s.stand(
      crease(drum(0.55, 0.05, 2 - 0.1 * i, 4), 0.3),
      GOLD,
      [[0.5, -0.7, -0.9, -0.6, -1.4, -2.4, -3][i], y, 0],
      new Vector3(-1, 1.1 - i * 0.24, 0).normalize()
    );
  }
  for (const z of [-1, 1]) {
    s.add(
      limb(
        [
          [1.2, 7.4, z],
          [4, 8, z * 1.5],
          [4.8, 6, z * 1.6],
        ],
        [0.7, 0.35],
        4,
        5
      ),
      paint
    );
    s.add(ball(5, 4), GOLD, [1.9, 11.1, z * 0.75], 0.3);
  }
}

/** Under it along x; up the causeway and through the gallery along −z. */
function citygate(): Model {
  const s = new Sculpt();
  const [up, deck] = CITY_FOOTPRINTS.citygate.ramps;
  const TOP = deck.base!;
  const bay: Bay = {
    half: 10.7,
    spring: 4.8,
    round: 9.8,
    out: 19,
    high: TOP - 0.9,
    deep: 9.6,
    n: 14,
    jamb: 3,
    sub: 2,
  };
  s.add(archway(bay), MARBLE);
  for (const x of [-9.7, 9.7]) {
    wedges(s, bay, x, 11, 1.7);
    const f = Math.sign(x);
    // A shell over the keystone.
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 8 - 0.5) * 2.5;
      s.stand(
        drum(0.3, 0.62, 2.7, 5).translate(0, 1.5, 0),
        GOLD,
        [x + f * 0.7, 14.2, 0],
        new Vector3(f * 0.12, Math.cos(a), Math.sin(a)).normalize()
      );
    }
    for (const z of [-1, 1]) {
      column(s, [x + f * 1.5, 0.8, z * 13.4], 1.35, TOP - 2.8, MARBLE);
      column(s, [x + f * 1.5, 0.8, z * 17.6], 1.35, TOP - 2.8, MARBLE);
      s.add(block(4.6, 1.8, 9), ROSE, [x + f * 1.4, 0, z * 15.5]);
      s.add(block(4.4, 1.5, 8.8), ROSE, [x + f * 1.3, TOP - 1.35, z * 15.5]);
      // A round picture on each side of the arch, in bronze.
      s.add(hoop(1, 0.3, 10, 4), BRONZE, [x + f * 0.1, 13.4, z * 9.8], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
    }
    s.add(
      beam(38.6, 1.1, 1.6, { seg: 6, worn: 0.25 }),
      MARBLE,
      [x * 0.98, TOP - 0.75, 0],
      1,
      [0, Math.PI / 2, 0]
    );
  }
  flags(s, deck, 8, 3, 4);
  // The gallery: columns in fours, and what they carry.
  for (const x of [-9.4, 9.4])
    for (const z of [-18, -13, 13, 18])
      column(s, [x, TOP - 0.2, z], 1.25, 14, ROSE);
  const E = TOP + 14.4;
  for (const x of [-9.2, 9.2]) {
    const f = Math.sign(x);
    s.add(beam(42, 2.2, 3.4, { seg: 8, worn: 0.1 }), MARBLE, [x, E, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    s.add(beam(41, 1.6, 2.6, { seg: 6, worn: 0.1 }), ROSE, [x, E + 1.9, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    // Waves in gold along it.
    for (let i = 0; i < 8; i += 1)
      s.add(
        hoop(0.95, 0.24, 6, 3, 4.4),
        GOLD,
        [x + f * 1.4, E + 1.8, (i - 3.5) * 4.8],
        1,
        [0, (f * Math.PI) / 2, 0]
      );
    s.add(
      beam(44, 1.1, 4.8, { seg: 6, worn: 0.25 }),
      MARBLE,
      [x + f * 0.5, E + 3.2, 0],
      1,
      [0, Math.PI / 2, 0]
    );
  }
  // The ceiling over the road, painted in squares.
  s.add(
    crisp(
      sheet((u, v) => [(u - 0.5) * 14.6, E + 3.4, (v - 0.5) * 40], 3, 7, {
        thick: 0,
      })
    ),
    (c, x, _y, z) =>
      c
        .copy(
          (Math.floor(x / 4.87 + 1.5) + Math.floor(z / 5.72 + 3.5)) % 2
            ? CREAM
            : PALE_GREEN
        )
        .multiplyScalar(2.2)
  );
  // Its roof, and a gable each way with the sea king's sun in it.
  s.add(
    crease(
      bend(beam(41, 9.6, 18.6, { seg: 8, worn: 0.02 }), (v) => {
        const k = 1 - Math.abs(v.x) / 20.5;
        v.y = v.y > 0 ? -4.8 + 0.4 + 9.6 * k : -4.8;
      }),
      0.3
    ),
    MARBLE,
    [0, E + 8.4, 0],
    1,
    [0, Math.PI / 2, 0]
  );
  for (const x of [-10.6, 10.6])
    for (const z of [-1, 1]) {
      s.strut([x, E + 3.9, z * 22.4], [x, E + 14.4, z * 0.1], 1.2, 3.2, ROSE, {
        worn: 0.22,
        seg: 3,
      });
    }
  for (const f of [-1, 1])
    s.within([f * 9.6, E + 7.6, 0], [0, 0, (-f * Math.PI) / 2], () => {
      s.add(
        lathe(
          [
            [2.7, -0.3],
            [2.6, 0.5],
            [2, 0.9],
            [0, 1.1],
          ],
          16
        ),
        GOLD
      );
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        const long = i % 2 ? 1.3 : 2.2;
        s.add(
          drum(0.42, 0.05, long, 4),
          i % 2 ? BRONZE : GOLD,
          [Math.cos(a) * (2.7 + long / 2), 0.2, Math.sin(a) * (2.7 + long / 2)],
          1,
          [0, -a, -Math.PI / 2]
        );
      }
    });
  // One of the four has gone from its stone.
  s.within([8, E + 4, -17.4], [0, 0.1, 0], () => {
    s.add(block(5, 2.4, 4), ROSE, [0, 0.6, 0]);
    s.add(rock(6, 1, 8), BRONZE, [0.4, 2, 0], [1.5, 1, 1.1]);
  });
  // Sea horses on its corners, and a trident on its peak.
  for (const [x, z] of [
    [8, 17.4],
    [-8, 17.4],
    [-8, -17.4],
  ])
    s.within([x, E + 4, z], [0, x > 0 ? 0 : Math.PI, 0], () => {
      s.add(block(5, 2.4, 4), ROSE, [0, 0.6, 0]);
      s.within([0, 1.7, 0], [0, 0, 0], () => seahorse(s, BRONZE), 1);
    });
  s.within([0, E + 13.6, 0], [0, 0, 0], () => {
    s.add(block(4.4, 2.4, 4.4), ROSE, [0, 0.4, 0]);
    s.add(drum(0.5, 0.45, 11, 7).translate(0, 5.5, 0), BRONZE);
    s.add(
      limb(
        [
          [0, 13, -3],
          [0, 9.6, -3],
          [0, 7.8, 0],
          [0, 9.6, 3],
          [0, 13, 3],
        ],
        0.45,
        14,
        6
      ),
      BRONZE
    );
    for (const [z, y] of [
      [-3, 12.6],
      [0, 11],
      [3, 12.6],
    ])
      s.add(
        crease(drum(1, 0.05, 3.4, 4), 0.3).translate(0, 1.4, 0),
        GOLD,
        [0, y, z],
        [0.6, 1, 1]
      );
  });
  // The causeway: a slope between two low walls.
  s.within([up.x, 0, up.z], [0, -up.yaw, 0], () =>
    s.add(
      bank(up, {
        under: 0.7,
        half: 8.2,
        flare: 0.05,
        rough: 0.35,
        lean: 0,
        seed: 3,
        nu: 16,
        nv: 10,
      }),
      MARBLE
    )
  );
  courses(s, up, 8.4, 8, 2.6, 3);
  flags(s, up, 10, 3, 6);
  pave(s, up, 7, (i, _k, long) => {
    for (const z of [-1, 1]) {
      if (z > 0 && i === 3) continue;
      s.add(block(long * 0.98, 0.7, 1.5), ROSE, [0, 2.3, z * 8]);
      for (const x of [-0.24, 0.24])
        s.add(
          lathe(
            [
              [0.45, 0],
              [0.6, 0.8],
              [0.4, 2],
            ],
            6
          ),
          MARBLE,
          [x * long, 0, z * 8]
        );
    }
  });
  // Something in bronze to show where it starts.
  for (const x of [-1, 1])
    s.within([x * 9.6, 0, 55], [0, -Math.PI / 2, 0], () => {
      s.add(block(4.2, 4.4, 4.2), ROSE, [0, 1.6, 0]);
      s.add(block(4.8, 0.8, 4.8), MARBLE, [0, 4, 0]);
      s.within([0, 4.3, 0], [0, Math.PI, 0], () => seahorse(s, BRONZE), 0.72);
    });
  fallen(
    s,
    [
      [16, -25, 2.8],
      [11, -29, 1.8],
      [21, -21, 1.6],
    ],
    2
  );
  s.weed(
    4,
    3,
    15,
    5,
    0,
    WEED,
    (p) => Math.abs(p.x) < 9.6 || p.y > 38 || Math.abs(p.z) < 11
  );
  s.sand(SANDS, [
    [11, 16, 5, 6, 1.3],
    [-11, -16, 5, 6, 1.3],
    [11, -17, 5, 6, 1.1],
    [15, -26, 8, 5, 1.2],
    [11, 34, 5, 10, 1.1],
    [-11, 40, 4, 9, 0.9],
  ]);
  return { body: s.done({ cell: 1, shade: [0.26, 0.28, 0.3], damp: 1.4 }) };
}

// ------------------------------------------------------------ the arena

const TAU = Math.PI * 2;
/** In at +x, −x and −z; up the fallen seats at +z and out over the wall. */
function arena(): Model {
  const s = new Sculpt();
  const [slope] = CITY_FOOTPRINTS.arena.ramps;
  const roll = dice(5);
  // The ground of it, laid in rings: rose, white and sea green.
  const TILES = [0xe8e0cc, 0x4f9c8b, 0xc98f82, 0xe8e0cc, 0x2f6f74].map(
    (x) => new Color(x)
  );
  s.add(
    crisp(
      sheet(
        (u, v) => {
          const r = 0.5 + 15 * v;
          return [
            Math.cos(u * TAU) * r,
            v > 0.95 ? -0.3 : 0.16,
            Math.sin(u * TAU) * r,
          ];
        },
        40,
        9,
        { thick: 0, isLoop: true }
      )
    ),
    (c, x, _y, z) => {
      const r = Math.hypot(x, z);
      const ray = Math.floor((Math.atan2(z, x) / TAU + 1) * 40);
      const ring = Math.floor((r - 0.5) / 1.667);
      c.copy(
        TILES[
          ring === 0
            ? 4
            : ring < 5
              ? ray % 5 < 5 - ring
                ? 1
                : 0
              : ring === 6
                ? ray % 2
                  ? 2
                  : 4
                : ring === 5
                  ? 0
                  : 2
        ]
      ).multiplyScalar(0.8 + 0.3 * noise(ray * 1.7, ring * 1.3, 2));
    }
  );
  // Four blocks of seats between the ways in, worn down here and there.
  const GAPS = [ARENA.gap, 9.6, ARENA.gap, ARENA.gap];
  const line: [number, number][] = [
    [31, -1],
    [31, 3.8],
    [32, 3.8],
    [32, 2.8],
  ];
  for (let i = 0; i < 5; i += 1)
    line.push(
      [34.4 + 2.35 * i - 0.1, 2.8 + 2.2 * i],
      [34.4 + 2.35 * i, 5 + 2.2 * i]
    );
  line.push([46, 13.8]);
  /** How much is left at angle `a`: tall behind −x, low by the slope. */
  const left = (a: number) => {
    const by = Math.abs(((a / TAU + 1.75) % 1) - 0.5) * 2;
    return smooth(1.02, 0.55, by);
  };
  const seat = (a: number, i: number): number => {
    const [r, y] = line[i];
    if (i < 4) return y;
    // A stone or two gone from a step, here and there.
    const worn = noise(Math.floor(a * 7) * 3.7, i >> 1, 4) > 0.86 ? 0.8 : 1;
    return y * worn * (0.6 + 0.4 * left(a)) + 0.02 * r;
  };
  for (let q = 0; q < 4; q += 1) {
    const edge = (r: number, isEnd: boolean) =>
      (q * Math.PI) / 2 +
      (isEnd
        ? Math.PI / 2 - Math.asin(GAPS[(q + 1) % 4] / r)
        : Math.asin(GAPS[q] / r));
    s.add(
      sheet(
        (u, v) => {
          const i = Math.max(
            0,
            Math.min(line.length - 1, Math.round(v * (line.length - 1)))
          );
          const r = line[i][0];
          const [a0, a1] = [edge(r, false), edge(r, true)];
          const a = a0 + (a1 - a0) * Math.min(1, Math.max(0, u));
          return [Math.cos(a) * r, seat(a, i), Math.sin(a) * r];
        },
        12,
        line.length - 1,
        { thick: 0, angle: 0.4 }
      ),
      (c, x, y, z, nx, ny, nz) =>
        (y < 4 ? ROSE : MARBLE)(c, x, y, z, nx, ny, nz)
    );
    // Its two ends, walled up.
    for (const isEnd of [false, true])
      s.add(
        sheet(
          (u, v) => {
            const i = Math.round(
              Math.min(1, Math.max(0, u)) * (line.length - 2)
            );
            const r = line[i + 1][0];
            const a = edge(r, isEnd);
            const y = seat(a, i + 1) + 0.25;
            return [Math.cos(a) * r, -1 + (y + 1) * v, Math.sin(a) * r];
          },
          line.length - 2,
          2,
          { thick: isEnd ? 0.9 : -0.9 }
        ),
        MARBLE
      );
    // The outside: arches over arches, as much of them as there is.
    const [a0, a1] = [edge(47, false), edge(47, true)];
    const n = Math.round(((a1 - a0) * 47) / 7.9);
    const step = (a1 - a0) / n;
    const out = Math.sin(step / 2) * 47;
    for (let i = 0; i < n; i += 1) {
      const a = a0 + (i + 0.5) * step;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const tall = left(a) * 3.3 - 0.35 * roll();
      const floors = Math.max(1, Math.min(3, Math.round(tall)));
      let y = 0;
      for (let f = 0; f < floors; f += 1) {
        const high = [11.6, 9.4, 8.2][f];
        const isTop = f === floors - 1;
        const broken = isTop && f < 2 ? 2.6 : isTop ? 0.8 : 0;
        s.within([c * 46.6, y, d * 46.6], [0, -a, 0], () => {
          const bay: Bay = {
            half: 2.35,
            spring: high * 0.48,
            round: 2.35,
            out: out + 0.05,
            high,
            deep: 1.3,
            n: 8,
            gone: (z) =>
              broken * noise(z * 0.4 + i * 3, f, q) * (i % 3 ? 1.2 : 0.4),
          };
          s.add(archway(bay), (i + f) % 4 === 1 ? ROSE : MARBLE);
          if (!isTop || f === 2)
            s.add(
              beam(out * 2 + 0.5, 0.9, 1.4, { worn: 0.25 }),
              ROSE,
              [1.1, high - 0.3, 0],
              1,
              [0, Math.PI / 2, 0]
            );
          // Half columns between them.
          s.add(drum(0.72, 0.62, high - 1, 6, 1, true), MARBLE, [
            1.2,
            (high - 1) / 2,
            out,
          ]);
        });
        y += high;
      }
    }
  }
  // Two bronze guards at the front way in.
  for (const z of [-1, 1]) {
    s.add(block(4.4, 6, 4.4), ROSE, [46.8, 2.6, z * 13.2]);
    s.add(block(5, 0.9, 5), MARBLE, [46.8, 5.9, z * 13.2]);
    s.within([46.8, 6.2, z * 13.2], [0, 0, 0], () => seahorse(s, BRONZE), 1.25);
  }
  // The seats that came down, a slope of them out over the wall.
  s.within([slope.x, 0, slope.z], [0, -slope.yaw, 0], () =>
    s.add(
      bank(slope, {
        under: 0.5,
        half: 8.2,
        flare: 0.04,
        rough: 0.4,
        lean: 0.6,
        seed: 8,
        nu: 14,
        nv: 10,
      }),
      MARBLE
    )
  );
  courses(s, slope, 8.4, 7, 2.7, 5);
  // The end of it, where it broke off.
  for (let j = 0; j < 4; j += 1)
    for (let i = 0; i < 3; i += 1)
      if (i + j !== 3)
        s.add(
          beam(5.4, 2.8, 1.3, { worn: 0.15 }),
          STONES[(i * 3 + j * 2) % 7],
          [(i - 1 + (j % 2 ? 0.16 : -0.1)) * 5.6, 1.4 + 3 * j, 47.2]
        );
  flags(s, slope, 9, 3, 9);
  fallen(
    s,
    [
      [-19, 17, 2],
      [18, -18.6, 1.6],
      [21, 17, 2.4],
      [-22, -16, 1.6],
      [5, 47.4, 1.6],
      [-3, 47.8, 1.4],
    ],
    4
  );
  s.weed(
    7,
    8,
    9,
    5,
    0,
    WEED,
    (p) => Math.abs(p.x) < 9 || Math.hypot(p.x, p.z) < 44
  );
  s.sand(SANDS, [
    [22, 18, 6, 5, 1.3],
    [-20, 18, 6, 5, 1.2],
    [-20, -19, 6, 6, 1.2],
    [20, -20, 5, 5, 1],
  ]);
  return { body: s.done({ cell: 1, shade: [0.26, 0.28, 0.3], damp: 1.2 }) };
}

// --------------------------------------------------------- the aqueduct

/** Under its arches along z; up its broken end and along the top of it. */
function aqueduct(): Model {
  const s = new Sculpt();
  const [up, deck] = CITY_FOOTPRINTS.aqueduct.ramps;
  const TOP = deck.base!;
  for (let i = 0; i < 3; i += 1) {
    const mid = (PIERS[i] + PIERS[i + 1]) / 2;
    const wide = (PIERS[i] - PIERS[i + 1]) / 2;
    const bay: Bay = {
      half: wide - 1.7,
      spring: 8.6,
      round: wide - 1.7,
      out: wide,
      high: TOP - 0.9,
      deep: 8.5,
      n: 14,
      jamb: 4,
      sub: 3,
    };
    s.within([mid, 0, 0], [0, Math.PI / 2, 0], () => {
      s.add(archway(bay), MARBLE);
      for (const x of [-8.6, 8.6]) wedges(s, bay, x, 13, 1.6);
    });
  }
  // Each pier: a foot, a ledge where its arch springs, a buttress outside.
  for (const [i, x] of PIERS.entries())
    for (const z of [-1, 1]) {
      const isEnd = i === 0 || i === 3;
      s.add(block(3.3, 2.4, 3), ROSE, [x, 0.4, z * 9]);
      s.add(block(3.3, 0.9, 2.6), ROSE, [x, 8.6, z * 9]);
      s.add(
        beam(isEnd ? 19 : 20.6, 2.8, 1.7, { seg: 5, worn: 0.14 }),
        MARBLE,
        [x, 10, z * 9.1],
        1,
        [0, 0, Math.PI / 2]
      );
      s.add(hoop(0.9, 0.28, 12, 5), GOLD, [x, 16.4, z * 10], 1);
      s.add(ball(8, 5), BRONZE, [x, 16.4, z * 9.9], [0.8, 0.8, 0.4]);
    }
  // The far side of the last pier, where the next arch began.
  for (const z of [-5.6, 0, 5.4])
    s.add(
      beam(3.4 + 0.3 * z, 3, 5.2, { worn: 0.14 }),
      ROSE,
      [PIERS[3] - 1.2, 17.6 - 0.2 * z, z],
      1,
      [0, 0.06 * z, 0.2]
    );
  for (const z of [-1, 1])
    s.add(beam(63, 1.3, 2.4, { seg: 12, worn: 0.25 }), ROSE, [
      -25,
      TOP - 1.1,
      z * 8.6,
    ]);
  flags(s, deck, 14, 3, 12);
  // The gallery along the top, broken off at both ends and here and there.
  const LEFT: Record<string, readonly number[]> = {
    "-1": [0.5, 1, 1, 1, 0.9, 1, 1, 0.4, 0, 0.6, 0.2],
    "1": [0, 0.7, 1, 1, 1, 1, 0.5, 0.9, 1, 0.5, 0],
  };
  for (const z of [-1, 1])
    LEFT[String(z)].forEach((k, i) => {
      if (!k) return;
      const x = 3.4 - i * 5.6;
      s.within([x, TOP - 0.7, z * 8.4], [0, Math.PI / 2, 0], () => {
        if (k > 0.8) {
          s.add(
            archway({
              half: 1.95,
              spring: 5.4,
              round: 1.95,
              out: 2.82,
              high: 9.4,
              deep: 0.85,
              n: 8,
              jamb: 2,
              gone: (w) => (k < 1 ? 1.6 * noise(w + i, 1, z) : 0),
            }),
            i % 3 === 1 ? ROSE : MARBLE
          );
          s.add(beam(5.5, 0.8, 2.5, { worn: 0.25 }), ROSE, [0, 9.5, 0], 1, [
            0,
            Math.PI / 2,
            0,
          ]);
        } else
          for (const w of [-1, 1])
            s.add(
              beam(8 * k * (w > 0 ? 1 : 0.55), 1.6, 0.9, { worn: 0.2 }),
              MARBLE,
              [0, 4 * k * (w > 0 ? 1 : 0.55), w * 2.35],
              1,
              [0, Math.PI / 2, Math.PI / 2]
            );
      });
    });
  // The end that fell: a slope of stones, a bit of column at its foot.
  s.within([up.x, 0, up.z], [0, -up.yaw, 0], () =>
    s.add(
      bank(up, {
        under: 0.6,
        half: 7.9,
        flare: 0.03,
        rough: 0.4,
        lean: 0,
        seed: 14,
        nu: 18,
        nv: 12,
      }),
      MARBLE
    )
  );
  courses(s, up, 8.3, 9, 2.8, 11);
  flags(s, up, 13, 3, 15);
  fallen(
    s,
    [
      [26, 12.6, 2.8],
      [19, -13.6, 2.6],
      [33, -11.4, 2.2],
      [39, 10.6, 1.8],
      [46, -10, 1.5],
      [13, 14, 2],
      [14, -15.6, 1.5],
    ],
    6
  );
  s.weed(
    18,
    5,
    15,
    7,
    0,
    WEED,
    (p) => Math.abs(p.z) < 8.2 || (p.y < 21 && Math.abs(p.z) < 8.4) || p.x > 9
  );
  s.sand(SANDS, [
    [22, 12, 11, 5, 1.6],
    [26, -12, 12, 5, 1.6],
    [6, 10, 4, 4, 1.1],
    [-56, -9, 5, 4, 1.2],
    [-35, 10.6, 4, 3, 1],
  ]);
  return { body: s.done({ cell: 1, shade: [0.26, 0.28, 0.3], damp: 1.4 }) };
}

/** What stands there. */
export const CITY_MODELS: Readonly<
  Record<(typeof CITY_MARKS)[number], () => Model>
> = { colossus, citygate, arena, aqueduct };

// ----------------------------------------------------------------- props

const [CLAY, CREAM, SEA] = [0xa84f32, 0xeadcc0, 0x24666e].map(
  (x) => new Color(x)
);
/** A painted pot: bands, a row of waves, and points round its foot. */
function urn(): Model {
  const s = new Sculpt();
  const line: [number, number][] = [
    [0.52, 0],
    [0.56, 0.12],
    [0.34, 0.26],
    [0.42, 0.42],
    [0.78, 0.86],
    [0.98, 1.3],
    [1.03, 1.62],
    [0.94, 1.92],
    [0.66, 2.2],
    [0.4, 2.36],
    [0.34, 2.72],
    [0.42, 2.96],
    [0.62, 3.06],
    [0.6, 3.14],
    [0.4, 3.08],
    [0.28, 2.6],
    [0, 2.5],
  ];
  s.add(crisp(lathe(line, 24, 1.2)), (c, x, y, z) => {
    const i = Math.floor(((Math.atan2(z, x) / TAU + 1) % 1) * 24 + 0.001);
    c.copy(CLAY);
    if (y > 1.32 && y < 1.6) c.copy(i % 4 < 2 ? SEA : CREAM);
    else if (y > 1.6 && y < 1.92) c.copy(i % 4 < 2 ? CREAM : SEA);
    else if (y > 0.44 && y < 0.86) c.copy(i % 2 ? CREAM : CLAY);
    else if (y > 2.36 && y < 2.72) c.copy(CREAM);
    else if (y > 2.98) c.copy(SEA);
    if (y > 2.4 && Math.hypot(x, z) < 0.3) c.set(0x1c120e);
  });
  for (const z of [-1, 1])
    s.add(
      limb(
        [
          [0, 2.74, z * 0.34],
          [0, 2.96, z * 0.78],
          [0, 2.6, z * 1.08],
          [0, 2.05, z * 0.84],
        ],
        0.085,
        9,
        6
      ),
      0x24666e
    );
  s.add(heap(1.2, 1.1, 0.22, 2, 10), SANDS);
  return { body: s.done({ cell: 0.18, shade: [0.34, 0.3, 0.3] }) };
}

/** A drum of a column that rolled away, and a chip off it. */
function columnbit(): Model {
  const s = new Sculpt();
  s.within([0, 1.02, 0], [0.08, 0.5, 0], () => {
    s.add(
      crease(
        bend(drum(1.12, 1.08, 2.3, 28, 3, true), (v) => {
          const i = Math.round((Math.atan2(v.z, v.x) / Math.PI) * 14);
          if (i % 2) {
            v.x *= 0.89;
            v.z *= 0.89;
          }
          // Worn at both ends, broken at one.
          if (Math.abs(v.y) > 1.1) {
            v.x *= 0.96;
            v.z *= 0.96;
          }
          if (v.y > 1.1) v.y -= 0.3 * noise(v.x * 1.6 + 3, 1, v.z * 1.6);
        }),
        0.5
      ),
      mossy(WHITE, MOSS, 0.4, 1.3),
      [0, 0, 0],
      1,
      [0, 0, Math.PI / 2]
    );
    for (const x of [-1, 1])
      s.add(
        lathe(
          [
            [1, -0.1],
            [0.9, 0.04],
            [0.26, 0.04],
            [0.22, -0.18],
            [0, -0.18],
          ],
          14
        ),
        WHITE,
        [x * (x > 0 ? 1.12 : 1), 0, 0],
        1,
        [0, 0, (-x * Math.PI) / 2]
      );
  });
  s.add(rock(5, 1, 8), WHITE, [1.2, 0.16, 1.15], [0.42, 0.3, 0.36]);
  s.add(rock(8, 1, 8), PINK, [-1.1, 0.1, 1.2], [0.28, 0.2, 0.24]);
  s.add(heap(1.7, 1.4, 0.34, 6, 12), SANDS, [0, 0, 0.1]);
  return { body: s.done({ cell: 0.24, shade: [0.28, 0.29, 0.3] }) };
}

/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const CITY_PROPS: Readonly<Record<"urn" | "columnbit", () => Model>> = {
  urn,
  columnbit,
};
