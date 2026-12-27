import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  WINTERHAVEN_COLOURS,
  WINTERHAVEN_WINDOWS,
} from "@/lib/shipwreck/ships/winterhaven";
import {
  hash01,
  normalize,
  type BoxPart,
  type DetailLevel,
  type LightSpot,
  type NameBoard,
  type Panel,
  type Prism,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type Skin,
  type V3,
} from "./titanicRecipe";
import {
  FLY,
  FLY_FRONT,
  PLATFORM,
  PLATFORM_THICK,
  SALOON,
  SINK,
  TONGUE,
  WELL,
  WHEEL,
  flyLoops,
  winterhavenHull,
} from "./winterhavenShape";

/**
 * The $1 Yacht (her spec's R10), from her pictures (shipwreck-shots/
 * dollar-yacht/ref-00 to ref-05): a worn-out white fibreglass motor yacht.
 * One long row of big dark windows low in each side, a flat deck over them
 * with a solid edge moulding, the saloon forward behind a raked dark
 * windscreen, the flybridge on it with its solid sides, wheel, seat and
 * little bar, thin rails, and the notched platform out over her stern. No
 * logo and no people. Everything over her hull is in the paint list, so she
 * costs four draws: hull, paint, windows and name.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Every size is her data's or ours (`winterhavenShape.ts`).
 */

const { white: HULL_WHITE, glass: GLASS } = WINTERHAVEN_COLOURS;
/** Her upperworks' white: a fun paint's "funnel" colour takes its place. */
const UPPER = 0xe9e7df;
/** Her decks' non-slip paint, the same in every paint. */
const DECK_PAINT = 0xdad7cc;
/** Bare fibreglass out of the sun: the steps' sides, her lockers. */
const SHADE = 0xc3c4bf;
/** Her saloon's glass, darker than the painted band round her windows. */
const SCREEN_GLASS = 0x0a0e11;
const DARK = 0x060708;
const STEEL = 0x8e9498;
const BLACK = 0x1a1b1d;
/** Under the water: her white, gone chalky (no red bottom [PH]). */
const BOTTOM = 0xc4c2b6;
const STAIN = 0x7c7868;
const ROPE = 0xb9b29c;
const SIDES = [1, -1] as const;

/**
 * Nobody's lamp is on aboard: a pane with this seed is never lit
 * (`paneMaterial`), so her glass stays dark, as in the photos, and never
 * glows brown by day.
 */
const UNLIT_SEED = 0;

/** Her windows' size and step along the row (m): neighbours share a frame. */
const PANE = { width: 1.4, step: 1.29 } as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mirror = (p: V3, s: 1 | -1): V3 => [p[0], s * p[1], p[2]];
const steps = (from: number, to: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => lerp(from, to, i / n));

/** Smooth noise in [0, 1] (the same every build). */
function noise(x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const u = smooth(0, 1, x - x0);
  const v = smooth(0, 1, y - y0);
  const at = (i: number, j: number) => hash01(x0 + i + 512, y0 + j + 512);
  return lerp(lerp(at(0, 0), at(1, 0), u), lerp(at(0, 1), at(1, 1), u), v);
}

/** How dirty a deck is at (x, y): blotches, and a film all over. */
const deckGrime = (x: number, y: number) =>
  0.05 +
  0.5 * smooth(0.5, 0.95, noise(x * 1.3, y * 1.7)) +
  0.2 * smooth(0.45, 1, noise(x * 3.7 + 40, y * 3.3));

function cross(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function winterhavenRecipe(spec: ShipSpec): ShipRecipe {
  const hull = winterhavenHull(spec);
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const edge = (x: number): number => hull.topHalfBreadth(x);
  const stem = hull.xMax;
  const stern = hull.xMin;
  const deck = spec.depth;

  const skins: Skin[] = [];
  const panels: Panel[] = [];
  const prisms: Prism[] = [];
  const boxes: BoxPart[] = [];
  const slides: NonNullable<ShipRecipe["slides"]> = [];
  const lights: LightSpot[] = [];

  /** A skin facing `toward(its middle)`, dirty as `grime` says. */
  const skin = (
    rows: V3[][],
    color: number,
    toward: (mid: V3) => V3,
    o: { grime?: (p: V3) => number; lod?: DetailLevel } = {}
  ) => {
    let facing = 0;
    for (let i = 0; i < rows.length - 1; i += 1)
      for (let j = 0; j < rows[i].length - 1; j += 1) {
        const [a, b, d] = [rows[i][j], rows[i][j + 1], rows[i + 1][j]];
        facing += dot(cross(minus(b, a), minus(d, a)), toward(a));
      }
    skins.push({
      rows,
      color,
      ...(facing < 0 && { flip: true as const }),
      ...(o.grime && { grime: rows.map((r) => r.map(o.grime!)) }),
      ...(o.lod && { lod: o.lod }),
    });
  };
  const up = (): V3 => [0, 0, 1];
  const panel = (
    pts: [V3, V3, V3, V3],
    n: V3,
    color: number,
    lod?: DetailLevel
  ) => panels.push({ pts, n, color, ...(lod && { lod }) });
  const box = (
    c: V3,
    size: V3,
    color: number,
    o: { lod?: DetailLevel; yaw?: number; pitch?: number } = {}
  ) => boxes.push({ c, size, color, ...o });
  const tube = (points: V3[], r: number, color: number, lod?: DetailLevel) =>
    slides.push({ points, r, color, ...(lod && { lod }) });
  /** A board standing fore and aft at `y`: its outline in (x, z). */
  const sideBoard = (
    y: number,
    pts: [number, number][],
    depth: number,
    color: number,
    lod?: DetailLevel
  ) =>
    prisms.push({
      o: [0, y, 0],
      u: [1, 0, 0],
      v: [0, 0, 1],
      pts,
      depth,
      color,
      ...(lod && { lod }),
    });

  // -------------------------------------------------------------------------
  // The solid moulding round her deck's edge: up her port side, round the
  // bow, down her starboard side and across the stern.
  const capXs = [
    ...steps(stern, 1, 14),
    ...steps(0, 1, 22)
      .slice(1)
      .map((t) => lerp(1, stem, 1 - (1 - t) * (1 - t))),
  ];
  const port = capXs.map((x): [number, number] => [x, edge(x)]);
  port[port.length - 1] = [stem, 0];
  const loop = [
    ...port,
    ...port
      .slice(0, -1)
      .reverse()
      .map(([x, y]): [number, number] => [x, -y]),
  ];
  const capAt = (i: number, out: number, z: number): V3 => {
    const n = loop.length;
    const here = loop[i];
    const prev = loop[(i + n - 1) % n];
    const next = loop[(i + 1) % n];
    const normal = (
      a: readonly [number, number],
      b: readonly [number, number]
    ): [number, number] => {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const l = Math.hypot(dx, dy) || 1;
      return [-dy / l, dx / l];
    };
    const n0 = normal(prev, here);
    const n1 = normal(here, next);
    const sx = n0[0] + n1[0];
    const sy = n0[1] + n1[1];
    const k = out / Math.max(0.5, (sx * sx + sy * sy) / 2);
    return [here[0] + sx * k, here[1] + sy * k, spec.sheerZ(here[0]) + z];
  };
  const CAP: [number, number][] = [
    [-0.14, -0.4],
    [-0.14, 0.0],
    [-0.1, 0.035],
    [0.0, 0.045],
    [0.06, 0.025],
    [0.085, -0.03],
    [0.085, -0.28],
    [-0.04, -0.33],
  ];
  // Its inner side stays clear of her raked stem (the foredeck has its own).
  const capDrop = (i: number, k: number) =>
    k === 0 ? lerp(1, 0.1, smooth(3, 7, loop[i][0])) : 1;
  skin(
    CAP.map(([out, z], k) =>
      [...loop.keys(), 0].map((i) => capAt(i, out, z * capDrop(i, k)))
    ),
    UPPER,
    up,
    { grime: (p) => 0.06 + 0.3 * smooth(0.6, 0.95, noise(p[0] * 3, p[1])) }
  );

  // -------------------------------------------------------------------------
  // Her decks. The foredeck drops a little inside the moulding.
  const floorZ = (x: number) => spec.sheerZ(x) - 0.22 * smooth(2.8, 4.4, x);
  const inner = (x: number) =>
    Math.max(
      0.02,
      Math.min(edge(x) - 0.12, hull.halfBreadth(x, floorZ(x)) - 0.04)
    );
  // It ends where her raked stem leaves it no breadth.
  let nose = stem;
  while (hull.halfBreadth(nose, floorZ(nose) - 0.04) < 0.12) nose -= 0.02;
  const deckXs = [...steps(WELL.toX, 4, 38), ...steps(4, nose, 16).slice(1)];
  const across = steps(1, -1, 16);
  skin(
    deckXs.map((x) =>
      across.map((t): V3 => [x, inner(x) * t, floorZ(x) + 0.03 * (1 - t * t)])
    ),
    DECK_PAINT,
    up,
    { grime: (p) => deckGrime(p[0], p[1]) }
  );
  // Where her sides flare out past the foredeck, the moulding's inner side
  // slopes down to it.
  const foredeckXs = deckXs.filter((x) => x > 2.5);
  const top = (x: number): V3 => {
    const at = x + (stem - 0.13 - nose) * smooth(6, nose, x);
    const y = Math.max(0.03, edge(at) - 0.135);
    return [at, y, spec.sheerZ(at) + 0.01];
  };
  const foot = (x: number): V3 => [x, inner(x), floorZ(x) - 0.01];
  for (const s of SIDES)
    skin(
      [foot, top].map((at) => foredeckXs.map((x) => mirror(at(x), s))),
      UPPER,
      () => [0, -s, 0],
      { grime: (p) => 0.1 + 0.3 * noise(p[0] * 3, p[2] * 5) }
    );
  // Closed across the stem, under the anchor's roller.
  skin(
    [foot(nose), top(nose)].map((p) => [p, mirror(p, -1)]),
    UPPER,
    () => [-1, 0, 0]
  );
  // The step down to the after deck, and the after deck either side.
  const wellXs = steps(WELL.fromX, WELL.toX, 12);
  for (const s of SIDES) {
    const y0 = TONGUE.footY - 0.03;
    panel(
      [
        [WELL.toX, s * y0, WELL.z],
        [WELL.toX, s * inner(WELL.toX), WELL.z],
        [WELL.toX, s * inner(WELL.toX), deck + 0.005],
        [WELL.toX, s * (TONGUE.halfWidth - 0.02), deck + 0.04],
      ],
      [-1, 0, 0],
      SHADE
    );
    skin(
      wellXs.map((x) =>
        steps(0, 1, 5).map((t): V3 => [x, s * lerp(y0, inner(x), t), WELL.z])
      ),
      DECK_PAINT,
      up,
      { grime: (p) => 0.08 + deckGrime(p[0], p[1]) }
    );
    // The tongue's sloping sides, with a steel edge along each.
    skin(
      wellXs.map((x) => [
        [x, s * TONGUE.halfWidth, TONGUE.z],
        [x, s * TONGUE.footY, WELL.z],
      ]),
      SHADE,
      () => [0, s, 1],
      { grime: (p) => 0.1 + 0.25 * noise(p[0] * 2, p[2] * 6) }
    );
    tube(
      [
        [WELL.toX - 0.1, s * (TONGUE.halfWidth + 0.02), TONGUE.z + 0.01],
        [stern - 0.1, s * (TONGUE.halfWidth + 0.02), TONGUE.z + 0.01],
      ],
      0.014,
      STEEL,
      1
    );
  }
  skin(
    steps(stern - 0.05, WELL.toX, 14).map((x) =>
      steps(1, -1, 8).map((t): V3 => [
        x,
        TONGUE.halfWidth * t,
        x === WELL.toX ? deck + 0.03 : TONGUE.z,
      ])
    ),
    DECK_PAINT,
    up,
    { grime: (p) => deckGrime(p[0], p[1]) }
  );

  // -------------------------------------------------------------------------
  // Her platform over the stern: a notched slab on struts, rails round it.
  prisms.push({
    o: [0, 0, TONGUE.z - PLATFORM_THICK / 2],
    u: [1, 0, 0],
    v: [0, 1, 0],
    pts: PLATFORM.map(([x, y]): [number, number] => [x, y]),
    depth: PLATFORM_THICK,
    color: UPPER,
  });
  for (const y of [1.5, 0.4, -0.6, -1.6])
    tube(
      [
        [-9.5, y, TONGUE.z - PLATFORM_THICK],
        [stern, y * 0.9, 1.95],
      ],
      0.028,
      UPPER,
      1
    );
  // The ladder's bent rail round the notch.
  tube(
    [
      [-9.97, 1.0, TONGUE.z + 0.02],
      [-9.65, 0.74, TONGUE.z + 0.02],
      [-9.61, 0.0, TONGUE.z + 0.02],
      [-9.97, -0.1, TONGUE.z + 0.02],
    ],
    0.016,
    STEEL,
    1
  );
  const RAIL_R = 0.018;
  const rail = (feet: V3[], heights: number[], posts: V3[] = feet) => {
    for (const h of heights)
      tube(
        feet.map(([x, y, z]): V3 => [x, y, z + h]),
        RAIL_R,
        STEEL
      );
    for (const p of posts) {
      tube([p, [p[0], p[1], p[2] + heights[0]]], RAIL_R, STEEL);
      box([p[0], p[1], p[2] + 0.01], [0.08, 0.08, 0.02], STEEL, { lod: 2 });
    }
  };
  const PZ = TONGUE.z;
  rail(
    [
      [-8.75, -1.0, PZ],
      [-9.28, -1.98, PZ],
      [-9.78, -1.6, PZ],
      [-9.9, -0.85, PZ],
      [-9.9, 0, PZ],
      [-9.88, 1.0, PZ],
      [-9.76, 1.62, PZ],
      [-9.3, 1.98, PZ],
      [-8.75, 1.0, PZ],
    ],
    [0.86, 0.44],
    [
      [-8.75, -1.0, PZ],
      [-9.28, -1.98, PZ],
      [-9.78, -1.6, PZ],
      [-9.9, -0.3, PZ],
      [-9.88, 1.06, PZ],
      [-9.76, 1.62, PZ],
      [-9.3, 1.98, PZ],
      [-8.75, 1.0, PZ],
    ]
  );
  // The rails along her flat deck's edges, up to the saloon.
  for (const s of SIDES) {
    const xs = [-7.3, -6.2, -5.1, -4.0, -2.9, -1.8, -0.7, 0.4];
    const feet = xs.map((x): V3 => [x, s * (edge(x) - 0.05), deck + 0.04]);
    rail(feet, [0.8]);
  }

  // -------------------------------------------------------------------------
  // Her saloon. A wall point: side s, x, share t of the way up.
  const wallY = (t: number) => lerp(SALOON.footY, SALOON.topY, t);
  const wallZ = (t: number) => lerp(deck - 0.02, SALOON.topZ, t);
  const { side: fSide, mid: fMid, midY, midTopY } = SALOON.front;
  const frontX = (t: number) => lerp(fSide[0], fSide[1], t);
  const rowsUp = steps(0, 1, 4);
  const stains = (p: V3) =>
    0.05 +
    0.28 *
      smooth(0.6, 0.95, noise(p[0] * 2.6, p[2] * 0.7)) *
      smooth(4.5, 3, p[2]) +
    0.2 * smooth(2.75, 2.5, p[2]);
  for (const s of SIDES) {
    skin(
      rowsUp.map((t) =>
        steps(0, 1, 12).map((k): V3 => [
          lerp(SALOON.aftX, frontX(t), k),
          s * wallY(t),
          wallZ(t),
        ])
      ),
      UPPER,
      () => [0, s, 0],
      { grime: stains }
    );
    // The front's side face, from the corner to the middle pane.
    skin(
      rowsUp.map((t) =>
        steps(0, 1, 3).map((k): V3 => [
          lerp(frontX(t), lerp(fMid[0], fMid[1], t), k),
          s * lerp(wallY(t), lerp(midY, midTopY, t), k),
          wallZ(t),
        ])
      ),
      UPPER,
      () => [1, s, 0],
      { grime: stains }
    );
  }
  skin(
    rowsUp.map((t) =>
      steps(1, -1, 4).map((k): V3 => [
        lerp(fMid[0], fMid[1], t),
        lerp(midY, midTopY, t) * k,
        wallZ(t),
      ])
    ),
    UPPER,
    () => [1, 0, 0],
    { grime: stains }
  );
  // The after wall.
  panel(
    [
      [SALOON.aftX, SALOON.footY, deck],
      [SALOON.aftX, -SALOON.footY, deck],
      [SALOON.aftX, -SALOON.topY, SALOON.topZ],
      [SALOON.aftX, SALOON.topY, SALOON.topZ],
    ],
    [-1, 0, 0],
    UPPER
  );

  /** A flat pane between four corners of a wall, cut in and stood off. */
  const pane = (
    c: [V3, V3, V3, V3],
    [u0, u1]: [number, number],
    [v0, v1]: [number, number],
    out: V3,
    color: number,
    off = 0.015,
    lod?: DetailLevel
  ) => {
    const n0 = normalize(cross(minus(c[1], c[0]), minus(c[3], c[0])));
    const n = dot(n0, out) < 0 ? (n0.map((v) => -v) as V3) : n0;
    const at = (u: number, v: number): V3 => {
      const p = lerp3(lerp3(c[0], c[1], u), lerp3(c[3], c[2], u), v);
      return [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off];
    };
    panel([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], n, color, lod);
  };
  // The raked windscreen: two panes ahead, one round each corner.
  const frontCorner = (s: 1 | -1, t: number): V3 => [
    frontX(t),
    s * wallY(t),
    wallZ(t),
  ];
  const frontMid = (s: 1 | -1, t: number): V3 => [
    lerp(fMid[0], fMid[1], t),
    s * lerp(midY, midTopY, t),
    wallZ(t),
  ];
  const ahead: [V3, V3, V3, V3] = [
    frontMid(1, 0),
    frontMid(-1, 0),
    frontMid(-1, 1),
    frontMid(1, 1),
  ];
  const SCREEN: [number, number] = [0.2, 0.97];
  pane(ahead, [0.03, 0.48], SCREEN, [1, 0, 0], SCREEN_GLASS);
  pane(ahead, [0.52, 0.97], SCREEN, [1, 0, 0], SCREEN_GLASS);
  for (const s of SIDES)
    pane(
      [frontMid(s, 0), frontCorner(s, 0), frontCorner(s, 1), frontMid(s, 1)],
      [0.05, 0.95],
      SCREEN,
      [1, s, 0],
      SCREEN_GLASS
    );
  // Her side windows, aft to fore: a slanting pane, the side door, and the
  // sliver behind the windscreen. [foot x0, x1, top x0, x1], z0, z1.
  const sidePane = (
    s: 1 | -1,
    [a0, a1, b0, b1]: [number, number, number, number],
    t0: number,
    t1: number,
    color: number,
    off = 0.015,
    lod?: DetailLevel
  ) =>
    pane(
      [
        [a0, s * wallY(t0), wallZ(t0)],
        [a1, s * wallY(t0), wallZ(t0)],
        [b1, s * wallY(t1), wallZ(t1)],
        [b0, s * wallY(t1), wallZ(t1)],
      ],
      [0, 1],
      [0, 1],
      [0, s, 0],
      color,
      off,
      lod
    );
  for (const s of SIDES) {
    sidePane(s, [0.5, 1.62, -0.2, 1.4], 0.26, 0.93, SCREEN_GLASS);
    // The side door: to starboard it stands open on the dark.
    sidePane(s, [1.78, 2.72, 1.72, 2.5], 0.04, 0.95, STEEL);
    sidePane(
      s,
      [1.83, 2.67, 1.77, 2.45],
      0.06,
      0.93,
      s < 0 ? DARK : SCREEN_GLASS,
      0.02
    );
    if (s < 0) sidePane(s, [1.2, 1.74, 1.1, 1.68], 0.06, 0.93, UPPER, 0.05, 1);
    sidePane(s, [2.86, 3.36, 2.66, 2.72], 0.26, 0.93, SCREEN_GLASS);
    // The solid wing sloping from the flybridge down to her deck.
    sideBoard(
      s * (SALOON.footY - 0.03),
      [
        [-2.35, deck],
        [-0.3, deck],
        [-0.3, SALOON.topZ],
        [-1.12, SALOON.topZ],
        [-1.5, 3.4],
        [-2.3, 2.66],
      ],
      0.07,
      UPPER
    );
  }
  // Her after windows and the sliding door, one leaf open.
  const aft = SALOON.aftX - 0.02;
  box([aft, 0, 3.3], [0.03, 3.1, 1.46], STEEL);
  for (const y of [1.02, -1.02])
    lights.push({
      kind: "window",
      p: [aft - 0.03, y, 3.34],
      n: [-1, 0, 0],
      w: 1.0,
      h: 1.36,
      deck: deckIndex("Deck"),
      seed: UNLIT_SEED,
    });
  panel(
    [
      [aft - 0.025, 0.46, 2.6],
      [aft - 0.025, -0.48, 2.6],
      [aft - 0.025, -0.48, 4.0],
      [aft - 0.025, 0.46, 4.0],
    ],
    [-1, 0, 0],
    DARK
  );
  box([aft - 0.05, 0.36, 3.3], [0.03, 0.06, 1.42], STEEL, { lod: 1 });
  // The steps up to her flybridge, under the way through its end.
  for (const y of [FLY.gap[0] + 0.06, FLY.gap[1] - 0.06])
    box([-1.66, y, 3.46], [0.09, 0.05, 2.14], UPPER, { pitch: -0.36 });
  for (const t of [0.12, 0.31, 0.5, 0.69, 0.88])
    box(
      [lerp(-2.03, -1.29, t), 0.01, lerp(2.48, 4.44, t)],
      [0.16, 0.58, 0.035],
      UPPER,
      t === 0.12 || t === 0.5 || t === 0.88 ? {} : { lod: 1 }
    );

  // -------------------------------------------------------------------------
  // Her flybridge: its floor, the swell of its solid sides running into the
  // rounded brow over the windscreen, the crest, and the console inside.
  const fly = flyLoops();
  prisms.push({
    o: [0, 0, SALOON.topZ + 0.03],
    u: [1, 0, 0],
    v: [0, 1, 0],
    pts: fly.foot.map(([x, y]): [number, number] => [x, y]),
    depth: 0.1,
    color: UPPER,
  });
  const outward = (p: V3): V3 =>
    p[0] > FLY.shoulderX ? [p[0] - 1, p[1], 0.6] : [0, p[1], 0.1];
  const flyGrime = (p: V3) =>
    0.04 + 0.34 * smooth(0.58, 0.95, noise(p[0] * 1.9 + 9, p[1] * 1.9));
  skin([fly.low, fly.high, fly.crest, fly.inner], UPPER, outward, {
    grime: flyGrime,
  });
  // Her crest's inner side down to the floor, aft of the console.
  const [f0, f1] = FLY_FRONT;
  for (const side of [fly.inner.slice(0, f0 + 1), fly.inner.slice(f1)])
    skin(
      [side, side.map(([x, y]): V3 => [x, y, FLY.floorZ])],
      UPPER,
      (p) => [0, -p[1], 0],
      { grime: (p) => 0.08 + 0.2 * noise(p[0] * 3, p[2] * 2) }
    );
  // The floor.
  skin(
    steps(FLY.aftX, FLY.consoleX, 8).map((x) =>
      steps(1.4, -1.4, 8).map((y): V3 => [x, y, FLY.floorZ])
    ),
    DECK_PAINT,
    up,
    { grime: (p) => 0.06 + deckGrime(p[0] + 7, p[1]) }
  );
  // The console's top, from the crest's inner edge back to its after edge.
  const front = fly.inner.slice(f0, f1 + 1);
  skin(
    steps(0, 1, 3).map((t) =>
      front.map((p): V3 => lerp3(p, [FLY.consoleX, p[1], FLY.consoleZ], t))
    ),
    UPPER,
    up,
    { grime: flyGrime }
  );
  panel(
    [
      [FLY.consoleX, 1.38, FLY.floorZ],
      [FLY.consoleX, -1.38, FLY.floorZ],
      [FLY.consoleX, -1.38, FLY.consoleZ],
      [FLY.consoleX, 1.38, FLY.consoleZ],
    ],
    [-1, 0, 0],
    UPPER
  );
  // Dark lockers and foot space in the console's face, the instruments.
  const face = (
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    color: number,
    lod?: DetailLevel
  ) =>
    panel(
      [
        [FLY.consoleX - 0.012, y0, z0],
        [FLY.consoleX - 0.012, y1, z0],
        [FLY.consoleX - 0.012, y1, z1],
        [FLY.consoleX - 0.012, y0, z1],
      ],
      [-1, 0, 0],
      color,
      lod
    );
  face(1.0, 0.25, 4.5, 4.86, DARK);
  face(-0.15, -0.62, 4.6, 5.0, DARK, 1);
  for (const [y, w] of [
    [0.98, 0.2],
    [0.6, 0.3],
    [0.2, 0.22],
    [-0.16, 0.24],
  ])
    box([2.12, y, FLY.consoleZ + 0.08], [0.12, w, 0.15], BLACK, {
      pitch: -0.5,
      lod: 1,
    });
  // The wheel: a steel ring, four spokes, its hub on a short shaft.
  const lean = 0.45;
  const onWheel = (a: number, r: number): V3 => [
    WHEEL[0] - Math.sin(a) * r * Math.sin(lean) * -1,
    WHEEL[1] + Math.cos(a) * r,
    WHEEL[2] + Math.sin(a) * r * Math.cos(lean),
  ];
  const WHEEL_R = 0.24;
  tube(
    steps(0, Math.PI * 2, 18).map((a) => onWheel(a, WHEEL_R)),
    0.014,
    STEEL
  );
  for (const a of [0.4, 1.97, 3.54, 5.11])
    tube([WHEEL, onWheel(a, WHEEL_R)], 0.009, STEEL, 1);
  tube([WHEEL, [FLY.consoleX + 0.05, WHEEL[1], WHEEL[2] - 0.07]], 0.03, BLACK);
  // The captain's seat.
  box([0.98, WHEEL[1], 4.7], [0.4, 0.62, 0.46], UPPER);
  box([0.98, WHEEL[1], 4.96], [0.5, 0.7, 0.1], 0xd9d4c4);
  box([0.74, WHEEL[1], 5.2], [0.1, 0.7, 0.46], 0xd9d4c4, { pitch: 0.14 });
  // The wet bar along her starboard side: the counter, the dark fridge
  // space under it, the oval sink and its bent tap.
  box([0.95, -1.12, 4.72], [1.7, 0.5, 0.54], UPPER);
  box([0.95, -1.1, SINK[2] - 0.01], [1.76, 0.56, 0.05], UPPER);
  panel(
    [
      [1.2, -0.865, 4.52],
      [1.72, -0.865, 4.52],
      [1.72, -0.865, 4.92],
      [1.2, -0.865, 4.92],
    ],
    [0, 1, 0],
    DARK,
    1
  );
  const oval = (a: number, b: number, z: number, depth: number, c: number) =>
    prisms.push({
      o: [SINK[0], SINK[1], z],
      u: [1, 0, 0],
      v: [0, 1, 0],
      pts: steps(0, Math.PI * 2, 20)
        .slice(0, -1)
        .map((t): [number, number] => [a * Math.cos(t), b * Math.sin(t)]),
      depth,
      color: c,
      lod: 1,
    });
  oval(0.27, 0.2, SINK[2] + 0.02, 0.02, 0xd2d4d2);
  oval(0.235, 0.168, SINK[2] + 0.028, 0.02, 0x85898a);
  oval(0.15, 0.1, SINK[2] + 0.034, 0.02, 0x565b5d);
  tube(
    [
      [0.86, SINK[1] - 0.02, SINK[2]],
      [0.86, SINK[1] - 0.02, SINK[2] + 0.2],
      [0.8, SINK[1] - 0.01, SINK[2] + 0.25],
      [0.68, SINK[1], SINK[2] + 0.2],
    ],
    0.014,
    STEEL,
    1
  );
  // Its after end: a solid panel either side of the way through, with a
  // low locker behind each.
  const endZ = FLY.endZ;
  for (const [y0, y1] of [
    [FLY.gap[1], 1.6],
    [-1.6, FLY.gap[0]],
  ]) {
    const inwardY = y0 > 0 ? y0 : y1;
    prisms.push({
      o: [FLY.aftX, 0, 0],
      u: [0, 1, 0],
      v: [0, 0, 1],
      pts: [
        [y0, SALOON.topZ],
        [y1, SALOON.topZ],
        [y0 > 0 ? 1.48 : y1, endZ + 0.01],
        [y0 > 0 ? y0 : -1.48, endZ + 0.01],
      ],
      depth: 0.09,
      color: UPPER,
    });
    box(
      [FLY.aftX + 0.42, inwardY + (y0 > 0 ? 0.03 : -0.03), 4.76],
      [0.84, 0.06, 0.66],
      UPPER
    );
    box(
      [FLY.aftX + 0.42, (inwardY + (y0 > 0 ? 1.4 : -1.4)) / 2, 4.61],
      [0.78, 1.0, 0.3],
      UPPER,
      { lod: 1 }
    );
  }
  // The dark hatch in the port locker's side.
  panel(
    [
      [-0.95, FLY.gap[1] - 0.005, 4.6],
      [-0.4, FLY.gap[1] - 0.005, 4.6],
      [-0.4, FLY.gap[1] - 0.005, 4.98],
      [-0.95, FLY.gap[1] - 0.005, 4.98],
    ],
    [0, -1, 0],
    DARK,
    1
  );

  // -------------------------------------------------------------------------
  // The long row of windows low in each side: a dark band with slanting
  // ends, its glass in frames, a stained sill under it.
  const { fromX, toX, zLow, zHigh } = WINTERHAVEN_WINDOWS;
  const cabin = deckIndex("Cabin");
  /** A point on her side, `off` out from her plating. */
  const onSide = (s: 1 | -1, x: number, z: number, off: number): V3 => {
    const d = 0.1;
    const n = normalize([
      -(hull.halfBreadth(x + d, z) - hull.halfBreadth(x - d, z)) / (2 * d),
      1,
      0,
    ]);
    return [x + n[0] * off, s * (hull.halfBreadth(x, z) + n[1] * off), z];
  };
  const SLANT = 0.34;
  for (const s of SIDES) {
    const count = Math.round((toX - fromX - 0.1) / PANE.step);
    const first = (fromX + toX) / 2 - ((count - 1) * PANE.step) / 2;
    // The frame: wider at its foot than at its top.
    skin(
      [zLow - 0.03, zHigh + 0.05].map((z, k) =>
        steps(fromX - SLANT * (1 - k), toX + SLANT * (1 - k), 18).map((x) =>
          onSide(s, x, z, 0.022)
        )
      ),
      GLASS,
      () => [0, s, 0]
    );
    for (let i = 0; i < count; i += 1) {
      const x = first + i * PANE.step;
      const z = (zLow + zHigh) / 2;
      const a = onSide(s, x - 0.3, z, 0);
      const b = onSide(s, x + 0.3, z, 0);
      const n = normalize([-(b[1] - a[1]) * s, (b[0] - a[0]) * s, 0]);
      // To starboard the last but one stands open [PH].
      const isOpen = s < 0 && i === count - 2;
      if (isOpen) {
        const c = onSide(s, x, z, 0.035);
        panel(
          [
            onSide(s, x - 0.58, zLow + 0.02, 0.03),
            onSide(s, x + 0.58, zLow + 0.02, 0.03),
            onSide(s, x + 0.58, zHigh - 0.02, 0.03),
            onSide(s, x - 0.58, zHigh - 0.02, 0.03),
          ],
          [0, s, 0],
          0x050607
        );
        box([c[0] + 0.12, c[1], c[2]], [0.05, 0.03, 0.66], STEEL, { lod: 1 });
        continue;
      }
      lights.push({
        kind: "window",
        p: onSide(s, x, z, 0.034),
        n,
        w: PANE.width,
        h: zHigh - zLow,
        deck: cabin,
        seed: UNLIT_SEED,
      });
    }
    // The sill, with years of dirt on it, and the rub rail round her.
    const sill = (x0: number, x1: number, z: number, r: number, n: number) =>
      skin(
        [
          [0, r],
          [r * 0.8, r * 0.6],
          [r, 0],
          [r * 0.8, -r * 0.6],
          [0, -r],
        ].map(([off, dz]) =>
          steps(x0, x1, n).map((x) => onSide(s, x, z + dz, off))
        ),
        UPPER,
        () => [0, s, 0],
        {
          grime: (p) =>
            0.12 + 0.7 * smooth(0.45, 0.9, noise(p[0] * 2.2, 3 + s)),
        }
      );
    sill(fromX - 0.5, toX + 0.5, zLow - 0.07, 0.045, 30);
  }

  // Scuffs and dirty streaks down her sides.
  for (const s of SIDES)
    for (let i = 0; i < 26; i += 1) {
      const r = (k: number) => hash01(i * 7 + k, s > 0 ? 61 : 67);
      const x = lerp(stern + 0.3, 6.6, r(0));
      const isStreak = i % 3 !== 0;
      const top = isStreak ? lerp(1.05, 1.34, r(1)) : lerp(0.95, 1.3, r(1));
      const w = isStreak ? lerp(0.03, 0.1, r(2)) : lerp(0.15, 0.6, r(2));
      const h = isStreak ? lerp(0.2, 0.5, r(3)) : lerp(0.015, 0.035, r(3));
      if (top - h < hull.zBottom(x) + 0.25) continue;
      const g = lerp(0.4, 0.85, r(4));
      skin(
        [0, 1].map((v) =>
          [0, 0.5, 1].map((u) =>
            onSide(s, x + (u - 0.5) * w + v * 0.02, top - v * h, 0.008)
          )
        ),
        HULL_WHITE,
        () => [0, s, 0],
        {
          grime: (p) =>
            isStreak ? g * smooth(top - h, top, p[2]) * 0.9 + 0.05 : g,
          lod: 1,
        }
      );
    }

  // -------------------------------------------------------------------------
  // Her stern: the dark line across it, vents, the old fender and step.
  const transom = stern - 0.015;
  const sternHalf = (z: number) => hull.halfBreadth(stern + 0.001, z);
  box([transom, 0, 1.12], [0.05, 2 * sternHalf(1.12) - 0.06, 0.05], BLACK);
  for (const [y, w] of [
    [0.05, 0.22],
    [-1.35, 0.16],
    [1.75, 0.16],
  ]) {
    box([transom, y, 2.1], [0.03, w, 0.17], 0x5d635f, { lod: 1 });
    for (const dz of [-0.045, 0, 0.045])
      box([transom - 0.018, y, 2.1 + dz], [0.02, w - 0.05, 0.016], SHADE, {
        lod: 2,
      });
  }
  for (const y of [1.35, -1.35])
    tube(
      [
        [stern + 0.1, y, 0.98],
        [stern - 0.1, y, 0.96],
      ],
      0.06,
      BLACK,
      1
    );
  // The pale board her name is on, so it reads over every paint.
  box([stern - 0.015, 0, 1.62], [0.03, 4.12, 0.5], UPPER);
  // The swimming step, low down on its brackets.
  for (const y of [0.15, -0.75, -1.65])
    prisms.push({
      o: [0, y, 0],
      u: [1, 0, 0],
      v: [0, 0, 1],
      pts: [
        [stern, 0.94],
        [stern - 0.42, 0.94],
        [stern, 0.7],
      ],
      depth: 0.05,
      color: SHADE,
      lod: 1,
    });
  box([stern - 0.24, -0.75, 0.965], [0.46, 2.1, 0.05], UPPER);
  // Two screws and their rudders under her (ours).
  for (const s of SIDES) {
    const y = s * 0.85;
    const hub: V3 = [-7.35, y, 0.12];
    tube([[-5.4, y, 0.42], hub], 0.03, 0x9a7b45, 1);
    tube(
      [
        [hub[0] + 0.12, y, 0.14],
        [hub[0] - 0.12, y, 0.11],
      ],
      0.06,
      0x9a7b45
    );
    for (const a of [0.3, 2.39, 4.49])
      prisms.push({
        o: hub,
        u: [0.35, -Math.sin(a) * 0.937, Math.cos(a) * 0.937],
        v: [0, Math.cos(a), Math.sin(a)],
        pts: [
          [-0.04, 0.04],
          [0.04, 0.04],
          [0.12, 0.17],
          [0.07, 0.26],
          [-0.07, 0.26],
          [-0.12, 0.17],
        ],
        depth: 0.02,
        color: 0x9a7b45,
      });
    sideBoard(
      y,
      [
        [-7.72, 0.6],
        [-8.1, 0.6],
        [-8.14, -0.12],
        [-7.78, -0.12],
      ],
      0.05,
      STAIN
    );
  }

  // -------------------------------------------------------------------------
  // Fittings: cleats, deck hatches, the lifebuoy, ropes, camera mounts.
  const cleat = (x: number, s: 1 | -1, color: number) => {
    const y = s * Math.max(0, edge(x) - 0.04);
    const z = spec.sheerZ(x) + 0.045;
    const slope = (edge(x + 0.1) - edge(x - 0.1)) / 0.2;
    const dx = 0.14 / Math.hypot(1, slope);
    const dy = s * slope * dx;
    tube(
      [
        [x - dx, y - dy, z + 0.07],
        [x + dx, y + dy, z + 0.07],
      ],
      0.016,
      color,
      1
    );
    for (const k of [-0.4, 0.4])
      tube(
        [
          [x + k * dx, y + k * dy, z - 0.01],
          [x + k * dx, y + k * dy, z + 0.07],
        ],
        0.014,
        color,
        2
      );
  };
  for (const s of SIDES)
    for (const x of [-8.0, -2.7, 4.4, 7.3]) cleat(x, s, BLACK);
  const hatch = (x: number, y: number, w: number, z: number) => {
    box([x, y, z + 0.03], [w, w, 0.06], SHADE, { lod: 1 });
    box([x, y, z + 0.062], [w - 0.1, w - 0.1, 0.02], GLASS, { lod: 1 });
  };
  hatch(5.7, 0, 0.62, floorZ(5.7) + 0.02);
  for (const dy of [0.34, -0.34])
    tube(
      [
        [-4.75, dy, deck + 0.034],
        [-4.0, dy, deck + 0.034],
      ],
      0.008,
      STAIN,
      2
    );
  // The anchor's roller at her bow.
  box([stem - 0.12, 0, spec.sheerZ(stem) + 0.07], [0.5, 0.16, 0.05], STEEL, {
    lod: 1,
  });

  // The lifebuoy hung over her port windows.
  const buoyX = -1.9;
  const buoyZ = 1.98;
  const buoyY = edge(buoyX) + 0.16;
  tube(
    steps(0, Math.PI * 2, 20).map((a): V3 => [
      buoyX + 0.3 * Math.cos(a),
      buoyY,
      buoyZ + 0.3 * Math.sin(a),
    ]),
    0.075,
    0xf4f2ec
  );
  for (const a of [0.8, 2.36, 3.93, 5.5])
    tube(
      [-0.14, 0.14].map((d): V3 => [
        buoyX + 0.3 * Math.cos(a + d),
        buoyY,
        buoyZ + 0.3 * Math.sin(a + d),
      ]),
      0.08,
      0xd2603a,
      1
    );
  tube(
    [
      [buoyX, buoyY, buoyZ + 0.3],
      [buoyX, edge(buoyX) - 0.04, deck + 0.06],
    ],
    0.012,
    ROPE,
    1
  );
  // Old ropes hanging from her starboard bow.
  for (const [x, len] of [
    [6.2, 1.1],
    [6.55, 0.8],
  ])
    tube(
      [
        [x, -(edge(x) - 0.05), spec.sheerZ(x) + 0.05],
        [x, -(edge(x) + 0.08), spec.sheerZ(x)],
        [x, -(edge(x) + 0.09), spec.sheerZ(x) - 0.2],
        [x + 0.03, -(edge(x) + 0.07), spec.sheerZ(x) - len],
      ],
      0.013,
      BLACK,
      1
    );

  // Little action cameras on bent black arms.
  const camera = (foot: V3, lean2: [number, number], yaw: number) => {
    const [dx, dy] = lean2;
    const head: V3 = [foot[0] + dx, foot[1] + dy, foot[2] + 0.28];
    tube(
      [
        foot,
        [foot[0] + dx * 0.1, foot[1] + dy * 0.1, foot[2] + 0.12],
        [foot[0] + dx, foot[1] + dy, foot[2] + 0.2],
        head,
      ],
      0.013,
      BLACK,
      1
    );
    box([foot[0], foot[1], foot[2] + 0.015], [0.09, 0.09, 0.03], BLACK, {
      lod: 1,
    });
    box([head[0], head[1], head[2] + 0.03], [0.05, 0.1, 0.075], BLACK, {
      yaw,
      lod: 1,
    });
  };
  for (const [foot, l, yaw] of CAMERA_MOUNTS) camera(foot, l, yaw);

  const paint: ShipPaint = {
    funnel: UPPER,
    funnelTop: GLASS,
    sheerLine: null,
    name: "WINTER HAVEN",
    port: "",
    mast: UPPER,
    letters: { bow: GLASS, stern: GLASS, font: "serif" },
    hull: { topsides: HULL_WHITE, bottom: BOTTOM, boot: STAIN, relief: 0 },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: stem,
    poopTo: stern,
    bridgeDeckFrom: stern,
    bridgeDeckTo: stem,
    boatDeckFrom: stern,
    boatDeckTo: stem,
    promenadeEnclosedFrom: stem,
    aHouseInset: 0.5,
    loadWaterline: spec.draught,
    bootTop: 0.05,
  };

  // WINTER HAVEN across her stern, off the bows' (bigger) half of the name
  // texture, cropped to the letters.
  const names: NameBoard[] = [
    {
      where: "stern",
      x: stern,
      z: 1.62,
      side: "aft",
      width: 3.95,
      height: 0.4,
      plane: stern + 0.01,
      uv: [0, 0.67, 1, 0.83],
    },
  ];

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses: [],
    domes: [],
    funnels: [],
    masts: [],
    boats: [],
    davits: [],
    lights,
    vents: [],
    benches: [],
    bollards: [],
    capstans: [],
    cranes: [],
    hatches: [],
    rails: [],
    wires: [],
    funnelGuys: [],
    propellers: [],
    rudder: { outline: [], thickness: 0.1, posts: [] },
    bossings: [],
    anchors: [],
    names,
    paint,
    blocks: [],
    boxes,
    panels,
    prisms,
    skins,
    slides,
    drums: [],
    ledgeDecks: [],
    staffs: [],
    flatTransom: true,
    columnDensity: 2.5,
    planked: true,
    // Her upperworks follow a fun paint's "funnel", her hull its topsides.
    trimFollowsFunnel: true,
  };
}

/** Her camera mounts [PH]: foot, how far its arm leans, its turn. */
export const CAMERA_MOUNTS: readonly (readonly [
  V3,
  [number, number],
  number,
])[] = [
  [[2.3, 0.1, 5.22], [-0.04, 0], 0],
  [[2.75, -1.0, 5.1], [0.06, -0.08], 0.5],
  [[3.0, -0.8, 5.0], [0.08, -0.02], -0.4],
  [[3.75, 0, 4.62], [0.05, 0], 0],
  [[1.2, 1.42, 5.34], [0, 0.04], 0.3],
  [[-9.78, 1.5, 3.46], [0.02, 0.02], 0.8],
];
