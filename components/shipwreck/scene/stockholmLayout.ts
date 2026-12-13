import type { QualityTier } from "@/lib/shipwreck/playback";

/**
 * Stockholm harbour round the Vasa on Sunday 10 August 1628 (README "The
 * Vasa's afternoon"), pure of three.js: the shores, the islands, the town,
 * the castle and the spires, the windmills, the trees, the small boats and
 * the people waving on the quay.
 *
 * The earth frame. She was warped from below the castle along the town's
 * eastern waterfront to the south side of the harbour, set four sails and
 * made her way east "under the lee of the bluffs to the south" [WP]
 * (Södermalm), and sank about 1,300 m out, "just south of the Gustav V
 * dock on Beckholmen" (where the wreck was found again [WP]), about 120 m
 * from shore [WP]. Her heading is ours: 100° (her course east along
 * Södermalm's shore, a little south of east as the shore bends toward
 * Danvikstull), so the sim's wind on her starboard beam blows from 190°
 * (between the south-west breeze [WP] and the south-south-west one [CMU]).
 * The scene's origin is her place at the first event (t = 0, 3:44:30 PM):
 * 250 m short of where she sank along her course (the sim's run carries her
 * there by the time she goes down), about 59.3204° N 18.0957° E.
 *
 * Places are given in metres east and north of that origin (from their
 * latitude and longitude: 111,200 m a degree north, 56,840 m a degree east
 * at 59.32° N), each read off a modern map and the town plan of the 1620s
 * as it is known (ours, to tens of metres): Stadsholmen (the old town) with
 * the Tre Kronor castle at its north-east corner, the Great Church
 * (Storkyrkan) beside it and the Grey Friars' church on Riddarholmen
 * (Riddarholmskyrkan) to the west; Södermalm's bluffs along the south of
 * the harbour, windmills on top; Skeppsholmen and Kastellholmen to the
 * north-west, Blasieholmen beyond them (the navy's yard, where she was
 * built [WP]); Djurgården's wooded shore to the north; Beckholmen, the
 * small rocky island just north-east of where she sank. Every height, count
 * and building is ours: a hint of the place, no plan of any building, no
 * names or signs. The Tre Kronor ("three crowns") has three gilded crowns
 * on its spire (ours, the look its name gives it); the castle burned on 7
 * May 1697 [WP-TK] and the palace stands there now.
 */

/** Her heading (true °, ours) and where the scene's origin is. */
export const STOCKHOLM_PLACE = {
  latDeg: 59.3204,
  lonDeg: 18.0957,
  headingDeg: 100,
} as const;

/** A point east and north of the origin (m). */
export type EN = readonly [number, number];

/** East and north (m) into scene axes (x along her bow, z to starboard). */
export function enToThree(
  e: number,
  n: number,
  headingDeg: number = STOCKHOLM_PLACE.headingDeg
): [number, number] {
  const h = (headingDeg * Math.PI) / 180;
  const sh = Math.sin(h);
  const ch = Math.cos(h);
  return [e * sh + n * ch, e * ch - n * sh];
}

/**
 * A shore drawn as a line with the land on one side: Södermalm's (land to
 * the south of the line, its right as drawn west to east), Djurgården's
 * and the north shore's (land to the north, the left). `heights` (m) are
 * the bluff's top behind each point.
 */
export interface Shore {
  points: readonly EN[];
  landOn: "left" | "right";
  heights: readonly number[];
  /** How far behind the water's edge the bluff reaches its top (m). */
  cliffM: number;
  /** "grass": summer grass and rock; "wood": the woods' darker green. */
  cover: "grass" | "wood";
}

export const STOCKHOLM_SHORES: readonly Shore[] = [
  // Södermalm, from Slussen east along Stadsgården to the point under
  // Fåfängan and on past Danvikstull to the Nacka shore: steep bluffs
  // 25–45 m high behind a narrow strip along the water.
  {
    points: [
      [-3200, -150],
      [-1743, -99],
      [-1317, -99],
      [-891, -176],
      [-436, -265],
      [-38, -354],
      [246, -421],
      [502, -543],
      [928, -599],
      [1667, -488],
      [2520, -321],
      [4200, -260],
    ],
    landOn: "right",
    heights: [22, 24, 30, 40, 42, 38, 40, 30, 34, 38, 30, 26],
    cliffM: 45,
    cover: "grass",
  },
  // Djurgården's south shore, low and wooded, from its west tip by
  // Kastellholmen east past Beckholmen.
  {
    points: [
      [-560, 620],
      [-436, 513],
      [-209, 313],
      [104, 246],
      [417, 313],
      [1099, 402],
      [1951, 346],
      [3800, 420],
    ],
    landOn: "left",
    heights: [14, 16, 20, 18, 24, 28, 30, 24],
    cliffM: 70,
    cover: "wood",
  },
  // Norrmalm and Blasieholmen across the water north of the town.
  {
    points: [
      [-3000, 1050],
      [-1700, 1010],
      [-1250, 960],
      [-1080, 870],
      [-950, 980],
      [-700, 1180],
      [-450, 1180],
    ],
    landOn: "left",
    heights: [12, 12, 10, 8, 10, 12, 14],
    cliffM: 50,
    cover: "grass",
  },
];

/** An island: its outline (m east, north) and its top (m). */
export interface Island {
  id: string;
  outline: readonly EN[];
  heightM: number;
  cover: "town" | "grass" | "wood" | "rock";
}

export const STOCKHOLM_ISLANDS: readonly Island[] = [
  // Stadsholmen with Riddarholmen: the town, low over the water.
  {
    id: "stadsholmen",
    outline: [
      [-1203, 813],
      [-1073, 569],
      [-1147, 179],
      [-1431, 102],
      [-1687, 235],
      [-1914, 457],
      [-1744, 735],
      [-1459, 869],
    ],
    heightM: 9,
    cover: "town",
  },
  // Skeppsholmen, a long green island north-west of her.
  {
    id: "skeppsholmen",
    outline: [
      [-980, 760],
      [-760, 700],
      [-560, 540],
      [-600, 470],
      [-800, 520],
      [-960, 620],
    ],
    heightM: 14,
    cover: "grass",
  },
  // Kastellholmen, small and rocky, a few trees.
  {
    id: "kastellholmen",
    outline: [
      [-600, 420],
      [-500, 450],
      [-440, 400],
      [-470, 350],
      [-570, 355],
    ],
    heightM: 16,
    cover: "wood",
  },
  // Beckholmen, the small rocky island north-east of where she sank.
  {
    id: "beckholmen",
    outline: [
      [340, 140],
      [460, 210],
      [640, 200],
      [680, 120],
      [560, 60],
      [400, 70],
    ],
    heightM: 18,
    cover: "rock",
  },
];

/** Far hills on the horizon (Lidingö, the Nacka shore): mounds. */
export interface Mound {
  e: number;
  n: number;
  radiusM: number;
  heightM: number;
}

export const STOCKHOLM_FAR_HILLS: readonly Mound[] = [
  { e: 3200, n: 3200, radiusM: 2200, heightM: 45 },
  { e: 5200, n: 1400, radiusM: 2600, heightM: 50 },
  { e: 4200, n: -2200, radiusM: 2600, heightM: 55 },
  { e: -4200, n: 2600, radiusM: 2400, heightM: 35 },
  { e: -4400, n: -2200, radiusM: 2400, heightM: 40 },
];

/** A tower with a spire (the castle's, the churches'). */
export interface Spire {
  id: string;
  e: number;
  n: number;
  /** The square tower's side and its top (m over the water). */
  sideM: number;
  towerM: number;
  /** The spire's tip (m over the water). */
  tipM: number;
  /** The three gilded crowns at the tip (the castle's). */
  crowns?: true;
}

export const STOCKHOLM_SPIRES: readonly Spire[] = [
  // The Tre Kronor's central tower (ours: about 80 m to the crowns).
  {
    id: "tre-kronor",
    e: -1368,
    n: 713,
    sideM: 15,
    towerM: 50,
    tipM: 82,
    crowns: true,
  },
  // The Great Church (Storkyrkan), its tall spire before 1743 (ours).
  { id: "storkyrkan", e: -1431, n: 591, sideM: 12, towerM: 40, tipM: 66 },
  // The Grey Friars' church on Riddarholmen (ours).
  { id: "riddarholmen", e: -1760, n: 491, sideM: 11, towerM: 36, tipM: 70 },
];

/** A big block: the castle's wings, the churches' naves (m east, north). */
export interface Block {
  e: number;
  n: number;
  /** Along its length's bearing (°), length, width, eaves, ridge. */
  bearingDeg: number;
  lengthM: number;
  widthM: number;
  eavesM: number;
  ridgeM: number;
  tone: "castle" | "church";
}

export const STOCKHOLM_BLOCKS: readonly Block[] = [
  // The Tre Kronor's wings round its courtyard (ours).
  {
    e: -1368,
    n: 760,
    bearingDeg: 100,
    lengthM: 110,
    widthM: 18,
    eavesM: 30,
    ridgeM: 38,
    tone: "castle",
  },
  {
    e: -1378,
    n: 660,
    bearingDeg: 100,
    lengthM: 110,
    widthM: 18,
    eavesM: 30,
    ridgeM: 38,
    tone: "castle",
  },
  {
    e: -1315,
    n: 712,
    bearingDeg: 10,
    lengthM: 90,
    widthM: 18,
    eavesM: 32,
    ridgeM: 40,
    tone: "castle",
  },
  {
    e: -1425,
    n: 705,
    bearingDeg: 10,
    lengthM: 90,
    widthM: 18,
    eavesM: 28,
    ridgeM: 36,
    tone: "castle",
  },
  // The churches' naves, west of their towers.
  {
    e: -1462,
    n: 596,
    bearingDeg: 100,
    lengthM: 55,
    widthM: 28,
    eavesM: 24,
    ridgeM: 34,
    tone: "church",
  },
  {
    e: -1795,
    n: 497,
    bearingDeg: 100,
    lengthM: 50,
    widthM: 22,
    eavesM: 22,
    ridgeM: 32,
    tone: "church",
  },
];

/** A gabled house (scene axes): its middle on the ground and its size. */
export interface House {
  x: number;
  z: number;
  /** Ground under it (m). */
  y: number;
  /** Its ridge runs along this angle (rad, scene axes). */
  yaw: number;
  w: number;
  d: number;
  /** Eaves over its ground (m). */
  h: number;
  /** 0..1: its plaster or timber and its roof. */
  tone: number;
}

/** A tree (scene axes): its foot, height and crown's radius. */
export interface Tree {
  x: number;
  z: number;
  y: number;
  h: number;
  r: number;
  tone: number;
}

/** A post mill on the bluffs (m east, north, ground). */
export interface Windmill {
  e: number;
  n: number;
  ground: number;
  /** Its sails' turn (rad), fixed. */
  sailAngle: number;
}

/** A person on the quay (scene axes). */
export interface Person {
  x: number;
  z: number;
  y: number;
  tone: number;
}

export const STOCKHOLM_COUNTS: Record<
  QualityTier,
  { houses: number; trees: number; people: number }
> = {
  high: { houses: 420, trees: 700, people: 90 },
  medium: { houses: 300, trees: 420, people: 60 },
  low: { houses: 160, trees: 200, people: 30 },
};

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** The unit normal of a shore toward its land at point i (m east, north). */
export function shoreInland(s: Shore, i: number): EN {
  const p = s.points;
  const a = p[Math.max(0, i - 1)];
  const b = p[Math.min(p.length - 1, i + 1)];
  const de = b[0] - a[0];
  const dn = b[1] - a[1];
  const len = Math.hypot(de, dn) || 1;
  // Walking a → b, right is (dn, −de), left (−dn, de).
  return s.landOn === "right" ? [dn / len, -de / len] : [-dn / len, de / len];
}

/**
 * The land's height (m) a distance `d` inland of a shore whose bluff
 * tops out at `top`: under the water out to the edge, a low strip along
 * the water (the quay, 1.5 m), then the bluff up to its top `cliffM` in.
 */
export function shoreProfile(d: number, top: number, cliffM: number): number {
  if (d <= 0) return Math.max(-6, d * 0.4);
  if (d <= 12) return 1.5;
  if (d >= cliffM) return top;
  const u = (d - 12) / (cliffM - 12);
  return 1.5 + (top - 1.5) * (u * u * (3 - 2 * u));
}

/** A point `d` m along and `inM` inland of a shore's segment i (east, north). */
function alongShore(
  s: Shore,
  i: number,
  u: number,
  inM: number
): { e: number; n: number; top: number } {
  const a = s.points[i];
  const b = s.points[i + 1];
  const na = shoreInland(s, i);
  const nb = shoreInland(s, i + 1);
  const e = a[0] + (b[0] - a[0]) * u + (na[0] + (nb[0] - na[0]) * u) * inM;
  const n = a[1] + (b[1] - a[1]) * u + (na[1] + (nb[1] - na[1]) * u) * inM;
  const top = s.heights[i] + (s.heights[i + 1] - s.heights[i]) * u;
  return { e, n, top };
}

/** An island's middle (the mean of its outline). */
export function islandMiddle(isl: Island): EN {
  let e = 0;
  let n = 0;
  for (const p of isl.outline) {
    e += p[0];
    n += p[1];
  }
  return [e / isl.outline.length, n / isl.outline.length];
}

/**
 * Inside an island's top (shrunk toward its middle by `share`), by a
 * winding test on the shrunk outline.
 */
function insideIsland(isl: Island, e: number, n: number, share = 0.8): boolean {
  const [me, mn] = islandMiddle(isl);
  const pts = isl.outline.map(
    (p) => [me + (p[0] - me) * share, mn + (p[1] - mn) * share] as const
  );
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > n !== yj > n && e < ((xj - xi) * (n - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

/** Near any of the spires or blocks (houses keep clear of them). */
function nearLandmark(e: number, n: number): boolean {
  for (const s of STOCKHOLM_SPIRES)
    if (Math.hypot(e - s.e, n - s.n) < 30) return true;
  for (const b of STOCKHOLM_BLOCKS)
    if (Math.hypot(e - b.e, n - b.n) < b.lengthM * 0.6) return true;
  return false;
}

/**
 * The houses, the town's first (so a lower tier keeps Stadsholmen's
 * waterfront): Stadsholmen packed with tall gabled houses; Södermalm's
 * small red timber houses along Stadsgården and on the heights; a few on
 * Blasieholmen and Norrmalm. Deterministic.
 */
export function stockholmHouses(): House[] {
  const out: (House & { rank: number })[] = [];
  const town = STOCKHOLM_ISLANDS[0];
  const [me, mn] = islandMiddle(town);
  let k = 0;
  for (let tries = 0; out.length < 250 && tries < 4000; tries += 1) {
    const e = me - 420 + 840 * hash(tries, 1);
    const n = mn - 380 + 760 * hash(tries, 2);
    if (!insideIsland(town, e, n, 0.9) || nearLandmark(e, n)) continue;
    const [x, z] = enToThree(e, n);
    // Facing the water east (Skeppsbron) more or less.
    const yaw = ((10 + (hash(tries, 3) - 0.5) * 30) * Math.PI) / 180;
    const edge = insideIsland(town, e, n, 0.7) ? 1 : 0;
    out.push({
      x,
      z,
      y: town.heightM,
      yaw: yaw + Math.PI / 2,
      w: 9 + 7 * hash(tries, 4),
      d: 12 + 8 * hash(tries, 5),
      h: 11 + 9 * hash(tries, 6),
      tone: hash(tries, 7) * 0.5,
      // The waterfront first.
      rank: edge + hash(tries, 8) * 0.5,
    });
    k += 1;
  }
  // Södermalm's: along the quay and on top of the bluffs.
  const sod = STOCKHOLM_SHORES[0];
  for (let i = 0; i < 140; i += 1) {
    const seg = 1 + Math.floor(hash(i, 21) * 6);
    const onTop = hash(i, 22) > 0.45;
    const inM = onTop
      ? sod.cliffM + 20 + 260 * hash(i, 23)
      : 4 + hash(i, 24) * 5;
    const p = alongShore(sod, seg, hash(i, 25), inM);
    const [x, z] = enToThree(p.e, p.n);
    const [ie, inn] = shoreInland(sod, seg);
    out.push({
      x,
      z,
      y: onTop ? p.top : 1.5,
      yaw: Math.atan2(enToThree(ie, inn)[1], enToThree(ie, inn)[0]),
      w: 6 + 4 * hash(i, 26),
      d: 8 + 5 * hash(i, 27),
      h: onTop ? 4 + 3 * hash(i, 28) : 6 + 5 * hash(i, 28),
      tone: 0.5 + 0.5 * hash(i, 29),
      rank: 0.3 + hash(i, 30) * 0.9,
    });
  }
  // Blasieholmen and Norrmalm across the water.
  const nor = STOCKHOLM_SHORES[2];
  for (let i = 0; i < 60; i += 1) {
    const seg = Math.floor(hash(i, 41) * (nor.points.length - 1));
    const p = alongShore(nor, seg, hash(i, 42), 15 + 160 * hash(i, 43));
    const [x, z] = enToThree(p.e, p.n);
    out.push({
      x,
      z,
      y: p.top,
      yaw: hash(i, 44) * Math.PI,
      w: 7 + 6 * hash(i, 45),
      d: 9 + 7 * hash(i, 46),
      h: 6 + 6 * hash(i, 47),
      tone: hash(i, 48),
      rank: 0.2 + hash(i, 49) * 0.9,
    });
  }
  void k;
  out.sort((a, b) => b.rank - a.rank);
  return out.map(({ rank: _rank, ...h }) => {
    void _rank;
    return h;
  });
}

/**
 * The trees, nearest the water first: Djurgården's woods, Kastellholmen's
 * and Skeppsholmen's few, Beckholmen's handful, Södermalm's on the heights.
 */
export function stockholmTrees(): Tree[] {
  const out: (Tree & { rank: number })[] = [];
  const dj = STOCKHOLM_SHORES[1];
  for (let i = 0; i < 420; i += 1) {
    const seg = Math.floor(hash(i, 61) * (dj.points.length - 1));
    const inM = 10 + 700 * Math.pow(hash(i, 62), 1.4);
    const p = alongShore(dj, seg, hash(i, 63), inM);
    const [x, z] = enToThree(p.e, p.n);
    out.push({
      x,
      z,
      y: shoreProfile(inM, p.top, dj.cliffM) - 0.5,
      h: 12 + 10 * hash(i, 64),
      r: 3.5 + 3 * hash(i, 65),
      tone: hash(i, 66),
      rank: 1 - inM / 800,
    });
  }
  const isl: [number, number][] = [
    [1, 70],
    [2, 40],
    [3, 30],
  ];
  for (const [j, n] of isl) {
    const is = STOCKHOLM_ISLANDS[j];
    const [me, mn] = islandMiddle(is);
    let made = 0;
    for (let i = 0; made < n && i < 600; i += 1) {
      const e = me - 220 + 440 * hash(i, 70 + j);
      const nn = mn - 160 + 320 * hash(i, 80 + j);
      if (!insideIsland(is, e, nn, 0.85)) continue;
      const [x, z] = enToThree(e, nn);
      out.push({
        x,
        z,
        y: is.heightM - 1,
        h: 9 + 8 * hash(i, 90 + j),
        r: 3 + 2.5 * hash(i, 100 + j),
        tone: hash(i, 110 + j),
        rank: 0.9 - j * 0.05 + hash(i, 120) * 0.1,
      });
      made += 1;
    }
  }
  const sod = STOCKHOLM_SHORES[0];
  for (let i = 0; i < 210; i += 1) {
    const seg = Math.floor(hash(i, 131) * (sod.points.length - 1));
    const inM = sod.cliffM + 30 + 700 * hash(i, 132);
    const p = alongShore(sod, seg, hash(i, 133), inM);
    const [x, z] = enToThree(p.e, p.n);
    out.push({
      x,
      z,
      y: p.top - 0.5,
      h: 10 + 8 * hash(i, 134),
      r: 3 + 3 * hash(i, 135),
      tone: hash(i, 136),
      rank: 0.4 * (1 - inM / 800) + 0.3 * hash(i, 137),
    });
  }
  out.sort((a, b) => b.rank - a.rank);
  return out.map(({ rank: _rank, ...t }) => {
    void _rank;
    return t;
  });
}

/** Post mills along Södermalm's heights (ours: a hint of them). */
export function stockholmWindmills(): Windmill[] {
  const sod = STOCKHOLM_SHORES[0];
  const at: [number, number, number][] = [
    [1, 0.7, 120],
    [2, 0.4, 90],
    [3, 0.5, 80],
    [4, 0.6, 85],
    [5, 0.7, 100],
    [6, 0.3, 140],
  ];
  return at.map(([seg, u, inM], i) => {
    const p = alongShore(sod, seg, u, inM);
    return { e: p.e, n: p.n, ground: p.top, sailAngle: 0.3 + i * 0.47 };
  });
}

/**
 * The people on Stadsgården's quay, nearest her start, who came to see her
 * off: tiny figures waving (the cruise terminal's precedent; none aboard
 * her). Scene axes.
 */
export function stockholmPeople(): Person[] {
  const sod = STOCKHOLM_SHORES[0];
  const out: Person[] = [];
  for (let i = 0; i < STOCKHOLM_COUNTS.high.people; i += 1) {
    // Segments 3 and 4 run past her start.
    const seg = 3 + (i % 2);
    const p = alongShore(sod, seg, hash(i, 151), 3 + 7 * hash(i, 152));
    const [x, z] = enToThree(p.e, p.n);
    out.push({ x, z, y: 1.5, tone: hash(i, 153) });
  }
  return out;
}

// ---------------------------------------------------------------------------
// The small boats (scene axes, shown time).

/** A boat on the harbour: a rowing boat or a small sailing boat. */
export interface HarbourBoat {
  kind: "row" | "sail";
  /** Where she lies (scene axes, m) and her heading (rad, scene axes). */
  x: number;
  z: number;
  yaw: number;
  /** A sailing boat's speed along her heading (m/s). */
  speedMs?: number;
  /** She rows over to where the Vasa went down (survivors, gently). */
  rescues?: true;
  lengthM: number;
}

/**
 * The boats, the rowing boats that rescue first: rowing boats lying about
 * the harbour (some near her, as the boats that picked up survivors), and
 * a few small sailing boats on the breeze. Scene axes from her place at
 * t = 0 (her course along +x, Södermalm to starboard, +z).
 */
export const HARBOUR_BOATS: readonly HarbourBoat[] = [
  { kind: "row", x: 120, z: 120, yaw: 2.4, rescues: true, lengthM: 6 },
  { kind: "row", x: 40, z: -150, yaw: 0.6, rescues: true, lengthM: 5.5 },
  { kind: "row", x: 230, z: 90, yaw: -2.2, rescues: true, lengthM: 6.5 },
  { kind: "row", x: -170, z: 170, yaw: 0.2, lengthM: 5 },
  { kind: "row", x: 330, z: -170, yaw: 1.8, lengthM: 6 },
  { kind: "row", x: -320, z: -120, yaw: -0.9, lengthM: 5.5 },
  { kind: "sail", x: -420, z: 230, yaw: 0, speedMs: 1.6, lengthM: 9 },
  { kind: "sail", x: 520, z: -190, yaw: Math.PI, speedMs: 1.4, lengthM: 8 },
  { kind: "sail", x: -760, z: -150, yaw: 0.15, speedMs: 1.2, lengthM: 10 },
];

/** Boats drawn per tier (the rescuers first). */
export const HARBOUR_BOAT_COUNTS: Record<QualityTier, number> = {
  high: 9,
  medium: 7,
  low: 4,
};

/** A rowing boat's speed rowing over (m/s, ours: an easy stroke). */
export const ROW_MS = 1.2;

/** Where the rescuers make for: round her mast tops, this far off (m). */
export const RESCUE_OFF_M = [18, 24, 30] as const;

/** A boat's pose now (scene axes) and whether she is rowing. */
export interface BoatPose {
  x: number;
  z: number;
  yaw: number;
  rowing: boolean;
}

/**
 * A boat's pose at shown time t. `rescue`: when the rescuers set off and
 * where she went down (scene axes), or null when she does not go over (a
 * What if she rides out): then they lie where they are. Pure, so a seek
 * shows the same harbour.
 */
export function boatPoseAt(
  k: number,
  t: number,
  rescue: { t: number; x: number; z: number } | null,
  out: BoatPose
): BoatPose {
  const b = HARBOUR_BOATS[k];
  if (b.kind === "sail") {
    const v = b.speedMs ?? 0;
    out.x = b.x + Math.cos(b.yaw) * v * t;
    out.z = b.z + Math.sin(b.yaw) * v * t;
    out.yaw = b.yaw;
    out.rowing = false;
    return out;
  }
  // Lying still, swinging a little on the breeze.
  const swing = 0.12 * Math.sin(t / 30 + k * 1.7);
  out.x = b.x;
  out.z = b.z;
  out.yaw = b.yaw + swing;
  out.rowing = false;
  if (!b.rescues || rescue === null) return out;
  const i = HARBOUR_BOATS.slice(0, k).filter((o) => o.rescues).length;
  const start = rescue.t + i * 4;
  if (t <= start) return out;
  // Round her mast tops from her own side of them.
  const a = Math.atan2(b.z - rescue.z, b.x - rescue.x);
  const off = RESCUE_OFF_M[i % RESCUE_OFF_M.length];
  const tx = rescue.x + Math.cos(a) * off;
  const tz = rescue.z + Math.sin(a) * off;
  const dx = tx - b.x;
  const dz = tz - b.z;
  const dist = Math.hypot(dx, dz);
  const gone = Math.min(dist, (t - start) * ROW_MS);
  const u = dist > 0 ? gone / dist : 1;
  out.x = b.x + dx * u;
  out.z = b.z + dz * u;
  out.yaw = Math.atan2(dz, dx);
  out.rowing = gone < dist;
  return out;
}
