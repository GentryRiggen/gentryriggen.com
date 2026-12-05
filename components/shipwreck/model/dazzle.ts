import { OLYMPIC_DAZZLE_COLOURS } from "@/lib/shipwreck/ships/olympic";

/**
 * A dazzle scheme in the style of 1918 British merchant dazzle (the
 * Admiralty's Dazzle Section under Norman Wilkinson): big hard-edged
 * shapes in black, white, greys and a blue-grey, slanted across the hull
 * and houses so the eye cannot read her course. The Carpathia's own
 * pattern is not documented (README, "The Carpathia"): this one is ours.
 * Like the real schemes, her two sides differ.
 *
 * Pure data, no three.js or canvas: `textures.ts` draws it into one
 * texture. Shapes are in metres: `s` along the hull from its after end,
 * `z` up from the keel. Deterministic. The Olympic's 1918 scheme is below
 * (`olympicDazzleShapes`), in her own four colours.
 */

/** The palette (sRGB). */
export const DAZZLE_COLORS = {
  black: 0x1d1f22,
  white: 0xe6e7e3,
  pale: 0xb9bec2,
  grey: 0x7f868d,
  blueGrey: 0x4f6475,
  dark: 0x3b4148,
} as const;

export type DazzleColor = keyof typeof DAZZLE_COLORS;

export interface DazzleShape {
  color: DazzleColor;
  /** A polygon, (s, z) in metres. */
  pts: [number, number][];
}

/** The pattern's ground: the first shape covers all of it in this. */
export const DAZZLE_GROUND: DazzleColor = "grey";

/**
 * One fan of bands: `n` parallelogram bands side by side, each crossing
 * the full height and slanted by `lean` (metres of run per metre of rise;
 * + leans forward going up), starting at `s0` on the keel, `widths` in
 * metres, colours in turn.
 */
interface Fan {
  s0: number;
  lean: number;
  /** The lean grows this much a band (the bands spread like a fan). */
  spread: number;
  widths: number[];
  colors: DazzleColor[];
}

/**
 * A wedge: a triangle from a base on the keel line (or the top) to a
 * point, cutting across the fans.
 */
interface Wedge {
  base: [number, number];
  /** The base along z = 0 (bottom) or z = height (top). */
  at: "bottom" | "top";
  tip: [number, number];
  color: DazzleColor;
}

interface Scheme {
  fans: Fan[];
  wedges: Wedge[];
}

/**
 * Port: three fans of bands leaning alternately, end to end along her
 * length so little ground shows, each cutting across the last; a black
 * wedge rising to the bow, white and blue-grey ones dropping from the top
 * amidships and at the stern, two more over the houses. Bold bands 5–13 m wide: the schemes' scale, a few shapes
 * to the length of a hold.
 */
const PORT: Scheme = {
  fans: [
    {
      s0: -34,
      lean: 1.15,
      spread: 0.06,
      widths: [10, 6, 12, 5, 9, 8, 11],
      colors: ["black", "white", "blueGrey", "white", "dark", "pale", "black"],
    },
    {
      s0: 44,
      lean: -1.05,
      spread: -0.05,
      widths: [8, 12, 5, 10, 7, 11, 6],
      colors: ["white", "black", "grey", "white", "blueGrey", "black", "pale"],
    },
    {
      s0: 92,
      lean: 0.95,
      spread: 0.07,
      widths: [6, 11, 8, 5, 13, 7, 10, 9],
      colors: [
        "black",
        "white",
        "grey",
        "black",
        "white",
        "blueGrey",
        "black",
        "white",
      ],
    },
  ],
  wedges: [
    { base: [128, 152], at: "bottom", tip: [178, 24], color: "black" },
    { base: [66, 92], at: "top", tip: [50, 6], color: "white" },
    { base: [4, 24], at: "top", tip: [-6, 8], color: "blueGrey" },
    // Two more from the top, so the houses carry the scheme too.
    { base: [100, 122], at: "top", tip: [114, 13], color: "black" },
    { base: [30, 50], at: "top", tip: [20, 14], color: "white" },
  ],
};

/** Starboard: a different scheme (the real ones never matched). */
const STARBOARD: Scheme = {
  fans: [
    {
      s0: -12,
      lean: -0.95,
      spread: -0.06,
      widths: [7, 10, 5, 12, 6, 9, 8],
      colors: ["blueGrey", "white", "black", "grey", "white", "black", "pale"],
    },
    {
      s0: 52,
      lean: 1.15,
      spread: 0.05,
      widths: [10, 4, 8, 6, 11, 7, 9],
      colors: ["black", "white", "dark", "pale", "black", "white", "blueGrey"],
    },
    {
      s0: 112,
      lean: -1.05,
      spread: -0.06,
      widths: [8, 5, 11, 6, 9, 7, 10, 12],
      colors: [
        "white",
        "blueGrey",
        "black",
        "white",
        "grey",
        "black",
        "white",
        "dark",
      ],
    },
  ],
  wedges: [
    { base: [142, 174], at: "top", tip: [120, 4], color: "white" },
    { base: [38, 64], at: "bottom", tip: [84, 25], color: "black" },
    { base: [-6, 14], at: "bottom", tip: [20, 24], color: "dark" },
    // Two more from the top, so the houses carry the scheme too.
    { base: [14, 42], at: "top", tip: [34, 13], color: "black" },
    { base: [96, 118], at: "top", tip: [84, 14], color: "blueGrey" },
  ],
};

/**
 * The shapes of one side, in drawing order (the ground first), over a
 * hull `length` m long and `height` m tall.
 */
export function dazzleShapes(
  side: "port" | "starboard",
  length: number,
  height: number
): DazzleShape[] {
  const scheme = side === "port" ? PORT : STARBOARD;
  // Schemes are drawn for a 170 m hull and 28 m of height: scale along.
  const k = length / 170;
  const kz = height / 28;
  const out: DazzleShape[] = [
    {
      color: DAZZLE_GROUND,
      pts: [
        [-1, -1],
        [length + 1, -1],
        [length + 1, height + 1],
        [-1, height + 1],
      ],
    },
  ];
  for (const fan of scheme.fans) {
    let s = fan.s0;
    fan.widths.forEach((w, i) => {
      const lean = fan.lean + fan.spread * i;
      const run = lean * 28;
      out.push({
        color: fan.colors[i % fan.colors.length],
        pts: [
          [s * k, -1],
          [(s + w) * k, -1],
          [(s + w + run) * k, (28 + 1) * kz],
          [(s + run) * k, (28 + 1) * kz],
        ],
      });
      s += w;
    });
  }
  for (const w of scheme.wedges) {
    const z = w.at === "bottom" ? -1 : (28 + 1) * kz;
    out.push({
      color: w.color,
      pts: [
        [w.base[0] * k, z],
        [w.base[1] * k, z],
        [w.tip[0] * k, w.tip[1] * kz],
      ],
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// The Olympic's dazzle, 1917–1919.

/**
 * Her four colours ([WP-O]: brown, dark blue, light blue and white), the
 * shades picked by eye in her data (`OLYMPIC_DAZZLE_COLOURS`).
 */
export const OLYMPIC_DAZZLE_PALETTE = OLYMPIC_DAZZLE_COLOURS;

export type OlympicDazzleColor = keyof typeof OLYMPIC_DAZZLE_PALETTE;

export interface OlympicDazzleShape {
  color: OlympicDazzleColor;
  /** A polygon, (s, z) in metres. */
  pts: [number, number][];
}

/** Her pattern's ground: the first shape covers all of it in this. */
export const OLYMPIC_DAZZLE_GROUND: OlympicDazzleColor = "lightBlue";

/** Her shapes are drawn for her 269.1 m hull and 33 m of height. */
const OL_LENGTH = 269.1;
const OL_HEIGHT = 33;

type Pt = [number, number];

/** A band across the height: its foot from s0 to s1, leaning `lean`. */
function slab(s0: number, s1: number, lean: number, z0 = -1, z1 = 34): Pt[] {
  const run = lean * (z1 - z0);
  return [
    [s0, z0],
    [s1, z0],
    [s1 + run, z1],
    [s0 + run, z1],
  ];
}

/** A ring's sector about (cs, cz), radii r0..r1, angles a0..a1 (degrees). */
function arc(
  cs: number,
  cz: number,
  r0: number,
  r1: number,
  a0: number,
  a1: number
): Pt[] {
  const n = 24;
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  for (let i = 0; i <= n; i += 1) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    outer.push([cs + r1 * Math.cos(a), cz + r1 * Math.sin(a)]);
    inner.push([cs + r0 * Math.cos(a), cz + r0 * Math.sin(a)]);
  }
  return [...outer, ...inner.reverse()];
}

/**
 * A chevron pointing aft (">"seen from starboard, "<" from port): its
 * point at (s, z), its arms reaching `reach` m forward to the top and the
 * bottom of the pattern, `w` m wide along the hull.
 */
function chevron(s: number, z: number, w: number, reach: number): Pt[] {
  return [
    [s, z],
    [s + reach, 34],
    [s + reach + w, 34],
    [s + w, z],
    [s + reach + w, -1],
    [s + reach, -1],
  ];
}

/**
 * A sweeping band `w` m tall along a quadratic curve from `a` through the
 * pull of `c` to `b`.
 */
function sweep(a: Pt, c: Pt, b: Pt, w: number): Pt[] {
  const n = 20;
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const u = 1 - t;
    const s = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0];
    const z = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1];
    top.push([s, z + w / 2]);
    bottom.push([s, z - w / 2]);
  }
  return [...top, ...bottom.reverse()];
}

/**
 * Her port side, as Arthur Lismer painted her at Halifax ("Olympic with
 * Returned Soldiers", 1919) and her port-bow photograph ("RMS Olympic in
 * WWI dazzle paint"): nested chevrons on the bow, broad arcs of dark and
 * light blue sweeping aft from it over the hull and houses, a fan of
 * leaning bands aft, brown among them. Her stern quarter is not in our
 * sources: ours. Metres: s from the stern (her bow at 269), z up from the
 * keel (waterline about 10.5, sheer about 20, the boat deck 28).
 */
const OLYMPIC_PORT: OlympicDazzleShape[] = [
  // The fan aft: bands leaning forward going up.
  ...(
    [
      [6, 13, "darkBlue"],
      [13, 18, "white"],
      [18, 26, "brown"],
      [26, 31, "white"],
      [31, 40, "darkBlue"],
      [40, 45, "white"],
      [45, 53, "darkBlue"],
      [53, 60, "lightBlue"],
      [60, 66, "brown"],
      [66, 72, "white"],
      [72, 81, "darkBlue"],
    ] as const
  ).map(([s0, s1, color]) => ({
    color,
    pts: slab(s0, s1, 0.9 + (s0 - 6) * 0.004),
  })),
  // Across the middle, two big wedges from the top over the houses.
  {
    color: "darkBlue",
    pts: [
      [96, 34],
      [138, 34],
      [118, 9],
    ],
  },
  {
    color: "white",
    pts: [
      [104, 34],
      [118, 34],
      [113, 19],
    ],
  },
  { color: "brown", pts: slab(86, 93, -1.1) },
  // The arcs: rings about a point under her forefoot, sweeping aft.
  ...(
    [
      [52, 60, "darkBlue"],
      [46, 52, "lightBlue"],
      [39, 46, "darkBlue"],
      [33, 39, "white"],
      [26, 33, "darkBlue"],
      [20, 26, "lightBlue"],
      [13, 20, "darkBlue"],
    ] as const
  ).map(([r0, r1, color]) => ({
    color,
    pts: arc(222, -6, r0, r1, 70, 185),
  })),
  // The chevrons on the bow, dark and white in turn.
  ...(
    [
      [236, "darkBlue"],
      [240.5, "white"],
      [245, "darkBlue"],
      [249.5, "white"],
      [254, "darkBlue"],
      [258.5, "white"],
      [263, "darkBlue"],
    ] as const
  ).map(([s, color]) => ({ color, pts: chevron(s, 15, 4.5, 11) })),
];

/**
 * Her starboard side, from her two starboard broadsides ("HMT Olympic",
 * "Olympic WWI", Wikimedia Commons): bands leaning aft on her bow under a
 * dark forecastle, a long white sweep from the forecastle down to the
 * waterline amidships, a great dark shape amidships with a white bite out
 * of it, and a dark sweep rising from her stern, on the light ground; a
 * dark band under the boat deck aft. The browns are ours (the photographs
 * show greys).
 */
const OLYMPIC_STARBOARD: OlympicDazzleShape[] = [
  // Aft: a dark sweep from the stern's waterline up to the sheer, a brown
  // band under it, and the dark band along the houses.
  { color: "brown", pts: sweep([-2, 4], [40, 2], [80, 16], 6) },
  { color: "darkBlue", pts: sweep([-2, 12], [45, 8], [96, 22], 8) },
  {
    color: "darkBlue",
    pts: [
      [60, 22],
      [178, 19],
      [170, 25.5],
      [70, 26],
    ],
  },
  // Amidships: the great dark shape, its white bite and a brown wedge.
  {
    color: "darkBlue",
    pts: [
      [92, -1],
      [160, -1],
      [172, 12],
      [150, 22],
      [104, 21],
      [88, 14],
    ],
  },
  { color: "white", pts: arc(114, 2, 0, 15, 0, 180) },
  { color: "lightBlue", pts: slab(130, 135, 0.6, -1, 17) },
  { color: "lightBlue", pts: slab(142, 146, 0.6, -1, 17) },
  {
    color: "brown",
    pts: [
      [132, 34],
      [156, 34],
      [146, 24],
    ],
  },
  // Forward: the dark forecastle and houses, the white sweep down aft.
  {
    color: "darkBlue",
    pts: [
      [182, 34],
      [270, 34],
      [270, -1],
      [214, -1],
      [196, 14],
    ],
  },
  { color: "white", pts: sweep([236, 27], [196, 22], [160, 0], 4.5) },
  { color: "white", pts: sweep([200, 32], [186, 26], [174, 14], 3) },
  // The bow's bands leaning aft, white and light blue on the dark.
  ...(
    [
      [222, 226, "white"],
      [231, 235, "lightBlue"],
      [240, 244.5, "white"],
      [249.5, 254, "lightBlue"],
      [259, 263.5, "white"],
    ] as const
  ).map(([s0, s1, color]) => ({ color, pts: slab(s0, s1, -0.75, -1, 18) })),
  {
    color: "brown",
    pts: [
      [244, 34],
      [270, 34],
      [270, 26],
    ],
  },
];

/**
 * The Olympic's shapes for one side, in drawing order (the ground first),
 * over a hull `length` m long and `height` m tall (her 1918 dazzle).
 * Like the real schemes, her two sides differ.
 */
export function olympicDazzleShapes(
  side: "port" | "starboard",
  length: number,
  height: number
): OlympicDazzleShape[] {
  const k = length / OL_LENGTH;
  const kz = height / OL_HEIGHT;
  const shapes = side === "port" ? OLYMPIC_PORT : OLYMPIC_STARBOARD;
  return [
    {
      color: OLYMPIC_DAZZLE_GROUND,
      pts: [
        [-1, -1],
        [length + 1, -1],
        [length + 1, height + 1],
        [-1, height + 1],
      ],
    },
    ...shapes.map((s) => ({
      color: s.color,
      pts: s.pts.map(([ps, pz]): Pt => [ps * k, pz * kz]),
    })),
  ];
}

/** The dazzle patterns: the Carpathia's (default) and the Olympic's. */
export type DazzleSchemeId = "carpathia" | "olympic";

/** A scheme's shapes for one side with their colours (sRGB), for drawing. */
export function schemeShapes(
  scheme: DazzleSchemeId,
  side: "port" | "starboard",
  length: number,
  height: number
): { rgb: number; pts: [number, number][] }[] {
  return scheme === "olympic"
    ? olympicDazzleShapes(side, length, height).map((s) => ({
        rgb: OLYMPIC_DAZZLE_PALETTE[s.color],
        pts: s.pts,
      }))
    : dazzleShapes(side, length, height).map((s) => ({
        rgb: DAZZLE_COLORS[s.color],
        pts: s.pts,
      }));
}
