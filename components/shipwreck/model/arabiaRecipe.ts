import {
  ARABIA_CHIMNEY,
  ARABIA_GUARD_HB,
  ARABIA_WHEEL,
} from "@/lib/shipwreck/ships/arabia";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { SIDES, cruiseFrame } from "./cruiseKit";
import { NAME_STERN_UV } from "./nameLayout";
import {
  hash01,
  type Block,
  type BoatRecipe,
  type BoxPart,
  type FretBay,
  type FretPost,
  type FunnelRecipe,
  type LightSpot,
  type NameBoard,
  type Prism,
  type RigPart,
  type RoundPart,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type Solid,
  type V3,
  type Wire,
} from "./titanicRecipe";

/**
 * The steamboat Arabia's details (1853), over her data (`ships/arabia.ts`).
 * Nobody drew her, so she is a Missouri River side-wheeler of the 1850s
 * (ours): a low white hull; the main deck out over it on guards, round her
 * wheels; her boilers, cordwood and freight in the open under the boiler
 * deck; the white cabin with its doors behind a balcony on turned posts; the
 * hurricane deck with its skylights, the texas and the glazed pilothouse;
 * two tall black chimneys with crowns; and her two paddle wheels in boxes
 * with open fans, so they are seen to turn.
 *
 * The wheels are rig parts (`wheel-port`, `wheel-starboard`: turn them about
 * their shaft, three.js z). `wound` is what the tree does to her, hidden
 * until it does.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel.
 */

const WHITE = 0xf1ede2;
const CREAM = 0xe6dfcd;
const RED = 0x8e2f26;
const GOLD = 0xc9a14a;
const DECK = 0x8a7458;
const ROOF = 0xa9a497;
const BLACK = 0x1b1a19;
const IRON = 0x3a3836;
const WHEEL_RED = 0xa8382c;
const BUCKET = 0xb08a58;
const WOOD = 0x8a6238;
const WOOD_DARK = 0x5d4126;
const SPLINTER = 0xd9b67c;
const GREEN = 0x3f5a45;

export const ARABIA_PAINT: ShipPaint = {
  funnel: BLACK,
  funnelTop: BLACK,
  sheerLine: RED,
  name: "ARABIA",
  port: "",
  letters: { bow: RED, stern: RED, font: "serif", condensed: false },
  mast: 0xe9e2d0,
  hull: { topsides: 0xe9e4d6, bottom: 0x6d3a2a, relief: 0.35 },
  boat: { hull: WHITE, bottom: 0x7b4a2e },
  fittings: WHITE,
  vent: WHITE,
};

const SLAB = 0.24;
/** The boiler deck's and the hurricane deck's fronts and backs. */
const BOILER_X = [-24.2, 14.6] as const;
const HURRICANE_X = [-23, 13.4] as const;
const PITCH = 2.35;

/** Half her main deck's breadth at x, out on its guards. */
export function arabiaGuardHB(x: number, edge: number): number {
  const W = ARABIA_WHEEL;
  const from = W.x + W.r + 1.2;
  const wide = ARABIA_GUARD_HB;
  if (x > from) {
    const u = Math.min(1, (x - from) / (22 - from));
    const k = u * u * (3 - 2 * u);
    return Math.max(edge + 0.28, wide + (edge + 0.28 - wide) * k);
  }
  const aft = W.x - W.r - 1.2;
  if (x < aft) {
    const u = Math.min(1, (aft - x) / (aft + 25.6));
    return wide - 2.1 * u ** 1.5;
  }
  return wide;
}

/** Where the tree comes up through her foredeck (`snag.ts`). */
export const ARABIA_BURST: V3 = [20.5, 1.0, 2.62];

export function arabiaRecipe(spec: ShipSpec): ShipRecipe {
  const frame = cruiseFrame(spec);
  const { hull, deckIndex, deckZ, Z, edge } = frame;
  const stern = hull.xMin;
  const stem = hull.xMax;
  const MAIN = "Main";
  const BOILER = "Boiler";
  const HURRICANE = "Hurricane";
  const zM = (x: number) => deckZ(MAIN, x);
  const zB = (x: number) => deckZ(BOILER, x);
  const zH = (x: number) => deckZ(HURRICANE, x);
  const guard = (x: number) => arabiaGuardHB(x, edge(x));
  const W = ARABIA_WHEEL;
  const boxA = W.x - W.r - 0.55;
  const boxF = W.x + W.r + 0.55;

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: BOILER_X[1],
    poopTo: stern,
    bridgeDeckFrom: BOILER_X[0],
    bridgeDeckTo: BOILER_X[1],
    boatDeckFrom: HURRICANE_X[0],
    boatDeckTo: HURRICANE_X[1],
    promenadeEnclosedFrom: stem,
    aHouseInset: 3,
    loadWaterline: spec.draught,
    bootTop: 0,
  };

  // Rounded fronts and sterns for the three decks' outlines.
  const rounded = (x: number, x0: number, x1: number, hw: number) => {
    const rf = 4.2;
    const ra = 2.6;
    let w = hw;
    if (x > x1 - rf) {
      const u = (x - (x1 - rf)) / rf;
      w = hw * Math.sqrt(Math.max(0.03, 1 - u * u * 0.86));
    }
    if (x < x0 + ra) {
      const u = (x0 + ra - x) / ra;
      w = Math.min(w, hw * Math.sqrt(Math.max(0.03, 1 - u * u * 0.6)));
    }
    return w;
  };
  const mainHB = (x: number) => rounded(x, stern - 0.25, 60, guard(x));
  const boilerHB = (x: number) =>
    rounded(x, BOILER_X[0], BOILER_X[1], Math.min(guard(x), 7.4));
  const hurricaneHB = (x: number) =>
    rounded(x, HURRICANE_X[0], HURRICANE_X[1], Math.min(guard(x), 6.9));
  /** Clear of the wheel boxes. */
  const inboard = (f: (x: number) => number) => (x: number) =>
    x > boxA && x < boxF ? Math.min(f(x), W.y0 - 0.3) : f(x);
  const railB = inboard(boilerHB);
  const railH = inboard(hurricaneHB);

  const blocks: Block[] = [];
  const slab = (
    id: string,
    deck: string,
    x0: number,
    x1: number,
    hw: (x: number) => number,
    roofColor: number
  ) => {
    blocks.push(
      {
        id,
        x0,
        x1,
        deck,
        dz: -SLAB,
        h: SLAB,
        halfWidthAt: hw,
        wall: "white",
        wallColor: WHITE,
        roof: "paint",
        roofColor,
        under: true,
      },
      {
        id: `${id}-line`,
        x0: x0 - 0.02,
        x1: x1 + 0.02,
        deck,
        dz: -SLAB + 0.02,
        h: 0.09,
        halfWidthAt: (x) => hw(Math.min(x1, Math.max(x0, x))) + 0.025,
        wall: "white",
        wallColor: RED,
        roof: "none",
      }
    );
  };
  slab("guards", MAIN, stern - 0.25, stem + 0.12, mainHB, DECK);
  slab("boiler-deck", BOILER, BOILER_X[0], BOILER_X[1], boilerHB, 0xb3ab9a);
  slab(
    "hurricane-deck",
    HURRICANE,
    HURRICANE_X[0],
    HURRICANE_X[1],
    hurricaneHB,
    ROOF
  );
  const box = (id: string) => spec.superstructure.find((s) => s.id === id)!;
  const engine = box("engine-house");
  const cabin = box("cabin");
  const texas = box("texas");
  const pilot = box("pilothouse");
  const house = (
    id: string,
    deck: string,
    x0: number,
    x1: number,
    hw: number,
    h: number,
    extra: Partial<Block> = {}
  ) =>
    blocks.push({
      id,
      x0,
      x1,
      deck,
      h,
      halfWidth: hw,
      wall: "white",
      wallColor: WHITE,
      roof: "none",
      ...extra,
    });
  house(
    "engine-house",
    MAIN,
    engine.fromX,
    engine.toX,
    engine.halfBreadthM!,
    3.6 - SLAB,
    { wallColor: CREAM }
  );
  house(
    "cabin",
    BOILER,
    cabin.fromX,
    cabin.toX - 0.6,
    cabin.halfBreadthM!,
    2.9 - SLAB,
    { roundFwd: 2 }
  );
  // The skylights down the middle of the hurricane deck.
  house("skylights", HURRICANE, -20.5, 9, 1.75, 0.55, {
    wallColor: 0x6f93a4,
    roof: "paint",
    roofColor: WHITE,
    camber: 0.12,
  });
  const texH = texas.topZ - Z(HURRICANE);
  house(
    "texas",
    HURRICANE,
    texas.fromX,
    texas.toX,
    texas.halfBreadthM!,
    texH,
    {}
  );
  house(
    "texas-roof",
    HURRICANE,
    texas.fromX - 0.7,
    texas.toX + 0.7,
    texas.halfBreadthM! + 0.6,
    0.14,
    { dz: texH, roof: "paint", roofColor: ROOF, under: true, wallColor: RED }
  );
  const pilotZ = texH + 0.14;
  const pilotH = pilot.topZ - Z(HURRICANE) - pilotZ;
  house(
    "pilothouse",
    HURRICANE,
    pilot.fromX,
    pilot.toX,
    pilot.halfBreadthM!,
    1.0,
    { dz: pilotZ }
  );
  house(
    "pilothouse-roof",
    HURRICANE,
    pilot.fromX - 0.35,
    pilot.toX + 0.35,
    pilot.halfBreadthM! + 0.35,
    0.16,
    {
      dz: pilotZ + pilotH,
      roof: "paint",
      roofColor: RED,
      camber: 0.45,
      under: true,
    }
  );

  const boxes: BoxPart[] = [];
  const rounds: RoundPart[] = [];
  const solids: Solid[] = [];
  const prisms: Prism[] = [];
  const wires: Wire[] = [];

  // The pilothouse: glass all round between white posts, a gold ball.
  {
    const z0 = zH(3) + pilotZ + 1.0;
    const h = pilotH - 1.0;
    const hw = pilot.halfBreadthM!;
    boxes.push({
      c: [(pilot.fromX + pilot.toX) / 2, 0, z0 + h / 2],
      size: [pilot.toX - pilot.fromX - 0.12, 2 * hw - 0.12, h],
      color: 0x33505e,
    });
    for (const s of SIDES)
      for (let i = 0; i <= 3; i += 1)
        boxes.push({
          c: [
            pilot.fromX + 0.05 + ((pilot.toX - pilot.fromX - 0.1) * i) / 3,
            s * (hw - 0.05),
            z0 + h / 2,
          ],
          size: [0.13, 0.13, h],
          color: WHITE,
        });
    for (const x of [pilot.fromX + 0.05, pilot.toX - 0.05])
      for (const y of [-0.55, 0.55])
        boxes.push({
          c: [x, y, z0 + h / 2],
          size: [0.13, 0.13, h],
          color: WHITE,
        });
    const top = zH(3) + pilotZ + pilotH + 0.6;
    rounds.push(
      {
        a: [3, 0, top - 0.1],
        b: [3, 0, top + 0.5],
        r0: 0.16,
        r1: 0.05,
        color: WHITE,
        lod: 1,
      },
      {
        a: [3, 0, top + 0.45],
        b: [3, 0, top + 0.72],
        r0: 0.16,
        r1: 0.1,
        color: GOLD,
        lod: 1,
      }
    );
  }

  // Posts and balustrades. No posts where the wheel boxes stand.
  const posts: FretPost[] = [];
  const bays: FretBay[] = [];
  const along = (x0: number, x1: number, hw: (x: number) => number) => {
    const out: { x: number; y: number; yaw: number }[] = [];
    const n = Math.max(1, Math.round((x1 - x0) / PITCH));
    for (let i = 0; i <= n; i += 1) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = hw(x) - 0.14;
      const yaw = Math.atan((hw(x + 0.05) - hw(x - 0.05)) / 0.1);
      out.push({ x, y, yaw });
    }
    return out;
  };
  const stretch = (
    x0: number,
    x1: number,
    hw: (x: number) => number,
    z: (x: number) => number,
    h: number | null,
    rail: boolean
  ) => {
    for (const s of SIDES) {
      const pts = along(x0, x1, hw);
      pts.forEach((p, i) => {
        if (h !== null)
          posts.push({ p: [p.x, s * p.y, z(p.x)], h, yaw: s * p.yaw });
        const q = pts[i + 1];
        if (rail && q)
          bays.push({
            a: [p.x, s * p.y, z(p.x)],
            b: [q.x, s * q.y, z(q.x)],
          });
      });
    }
  };
  const mainPost = (x: number) => Math.min(mainHB(x), boilerHB(x));
  stretch(BOILER_X[0] + 0.5, boxA, mainPost, zM, 3.6 - SLAB, false);
  stretch(boxF, BOILER_X[1] - 1.0, mainPost, zM, 3.6 - SLAB, false);
  const upPost = (x: number) => Math.min(boilerHB(x), hurricaneHB(x));
  stretch(HURRICANE_X[0] + 0.4, boxA, upPost, zB, 2.9 - SLAB, false);
  stretch(boxF, HURRICANE_X[1] - 0.8, upPost, zB, 2.9 - SLAB, false);
  stretch(BOILER_X[0] + 0.3, boxA, boilerHB, zB, null, true);
  stretch(boxA, boxF, railB, zB, null, true);
  stretch(boxF, BOILER_X[1] - 0.15, boilerHB, zB, null, true);
  // Across the boiler deck's front and stern.
  for (const [x, hw, z] of [
    [BOILER_X[1] - 0.15, boilerHB, zB],
    [BOILER_X[0] + 0.3, boilerHB, zB],
  ] as const) {
    const w = hw(x) - 0.14;
    const n = Math.max(2, Math.round((2 * w) / 2));
    for (let i = 0; i < n; i += 1)
      bays.push({
        a: [x, -w + (2 * w * i) / n, z(x)],
        b: [x, -w + (2 * w * (i + 1)) / n, z(x)],
      });
  }
  // A low gold-topped rail round the hurricane deck.
  for (const s of SIDES) {
    const pts = along(HURRICANE_X[0] + 0.3, HURRICANE_X[1] - 0.2, railH);
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a: V3 = [pts[i].x, s * pts[i].y, zH(pts[i].x) + 0.32];
      const b: V3 = [pts[i + 1].x, s * pts[i + 1].y, zH(pts[i + 1].x) + 0.32];
      rounds.push(
        { a, b, r0: 0.04, r1: 0.04, color: WHITE, seg: 4, lod: 1 },
        {
          a: [a[0], a[1], a[2] - 0.32],
          b: a,
          r0: 0.05,
          r1: 0.05,
          color: WHITE,
          seg: 4,
          lod: 1,
        }
      );
    }
  }

  // -------------------------------------------------------------------------
  // The cabin's doors and windows, the texas's, the engine house's.
  const lights: LightSpot[] = [];
  let serial = 0;
  const pane = (p: V3, n: V3, w: number, h: number, deck: string) =>
    lights.push({
      kind: "window",
      p: [p[0] + n[0] * 0.03, p[1] + n[1] * 0.03, p[2] + n[2] * 0.03],
      n,
      w,
      h,
      deck: deckIndex(deck),
      seed: hash01(serial++, 1856),
    });
  for (const s of SIDES) {
    const hw = cabin.halfBreadthM!;
    for (let x = cabin.fromX + 1.2; x < cabin.toX - 3; x += 1.75) {
      // A green louvred door, a window beside it.
      boxes.push({
        c: [x, s * (hw + 0.02), zB(x) + 1.02],
        size: [0.72, 0.07, 1.95],
        color: GREEN,
        lod: 1,
      });
      pane([x + 0.87, s * hw, zB(x) + 1.35], [0, s, 0], 0.6, 1.0, BOILER);
    }
    for (let x = engine.fromX + 1.6; x < engine.toX - 1; x += 2.6)
      pane(
        [x, s * engine.halfBreadthM!, zM(x) + 1.9],
        [0, s, 0],
        1.0,
        1.0,
        MAIN
      );
    for (let x = texas.fromX + 0.9; x < texas.toX - 0.4; x += 1.5)
      pane(
        [x, s * texas.halfBreadthM!, zH(x) + 1.45],
        [0, s, 0],
        0.62,
        0.95,
        HURRICANE
      );
  }
  for (const y of [-2, -0.9, 0.9, 2])
    pane(
      [cabin.toX - 0.6 - (Math.abs(y) > 1.5 ? 0.24 : 0.05), y, zB(12) + 1.4],
      [1, 0, 0],
      0.7,
      1.2,
      BOILER
    );
  boxes.push({
    c: [cabin.toX - 0.58, 0, zB(12) + 1.05],
    size: [0.08, 1.0, 2.0],
    color: GREEN,
  });

  // -------------------------------------------------------------------------
  // Her chimneys: tall, black, flared crowns; a brace with a gold star.
  const C = ARABIA_CHIMNEY;
  const funnels: FunnelRecipe[] = spec.funnels.map((f, index) => ({
    index,
    x: f.x,
    twinY: C.y,
    baseZ: zH(f.x),
    topZ: f.topZ,
    dummy: false,
    semiA: C.r,
    semiB: C.r,
    rake: 0,
    blackTop: 0.4,
    bands: [0.3, 0.62],
    pipes: [],
    hasWhistle: false,
  }));
  for (const s of SIDES) {
    const y = s * C.y;
    const n = 12;
    for (let i = 0; i < n; i += 1) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const leaf = (r: number, z: number, w: number): V3[] => [
        [
          C.x + r * Math.cos(a) - w * Math.sin(a),
          y + r * Math.sin(a) + w * Math.cos(a),
          z,
        ],
        [
          C.x + r * Math.cos(a) + w * Math.sin(a),
          y + r * Math.sin(a) - w * Math.cos(a),
          z,
        ],
        [
          C.x + (r - 0.06) * Math.cos(a) + w * Math.sin(a),
          y + (r - 0.06) * Math.sin(a) - w * Math.cos(a),
          z,
        ],
        [
          C.x + (r - 0.06) * Math.cos(a) - w * Math.sin(a),
          y + (r - 0.06) * Math.sin(a) + w * Math.cos(a),
          z,
        ],
      ];
      solids.push({
        rings: [
          leaf(C.r + 0.04, C.topZ - 0.55, 0.14),
          leaf(C.r + 0.2, C.topZ + 0.15, 0.17),
          leaf(C.r + 0.52, C.topZ + 0.62, 0.02),
        ],
        color: BLACK,
        lod: i % 2 ? 1 : undefined,
      });
    }
    for (const z of [C.topZ - 0.62, 12.2])
      rounds.push({
        a: [C.x, y, z],
        b: [C.x, y, z + 0.16],
        r0: C.r + 0.09,
        r1: C.r + 0.09,
        color: z > 15 ? GOLD : IRON,
      });
    // The jacket where it comes through the roof.
    rounds.push({
      a: [C.x, y, zH(C.x) - 0.05],
      b: [C.x, y, zH(C.x) + 0.7],
      r0: C.r + 0.34,
      r1: C.r + 0.12,
      color: WHITE,
    });
    for (const [dx, dy] of [
      [-9, 2.4],
      [-3.5, 3.2],
      [2.1, 1.8],
    ])
      wires.push({
        a: [C.x, y, C.topZ - 1.4],
        b: [C.x + dx, s * (C.y + dy), zH(C.x + dx) + 0.1],
        kind: "rig",
      });
  }
  for (const z of [13.6, 15.4])
    rounds.push({
      a: [C.x, -C.y, z],
      b: [C.x, C.y, z],
      r0: 0.05,
      r1: 0.05,
      color: IRON,
      seg: 5,
    });
  {
    const star: [number, number][] = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.34 : 0.82;
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    prisms.push({
      o: [C.x, 0, 14.5],
      u: [0, 1, 0],
      v: [0, 0, 1],
      pts: star,
      depth: 0.09,
      color: GOLD,
    });
  }
  // Her two 'scape pipes abaft the texas, where the steam puffs out.
  for (const s of SIDES)
    rounds.push(
      {
        a: [-10.2, s * 1.2, zH(-10)],
        b: [-10.2, s * 1.2, zH(-10) + 4.6],
        r0: 0.17,
        r1: 0.15,
        color: BLACK,
      },
      {
        a: [-10.2, s * 1.2, zH(-10) + 4.5],
        b: [-10.2, s * 1.2, zH(-10) + 4.9],
        r0: 0.17,
        r1: 0.3,
        color: BLACK,
      }
    );

  // -------------------------------------------------------------------------
  // The wheel boxes: a round-topped house over each wheel, its outer face an
  // open fan with her name, red and gold round the rim.
  const wheelZ = W.z;
  const R = W.r + 0.5;
  const baseZ = zM(W.x);
  const names: NameBoard[] = [];
  for (const s of SIDES) {
    const yIn = s * (W.y0 - 0.12);
    const yOut = s * (W.y1 + 0.2);
    const from = Math.asin((baseZ - wheelZ) / R);
    const N = 20;
    const at = (i: number) => from + ((Math.PI - 2 * from) * i) / N;
    // The curved top.
    for (let i = 0; i < N; i += 1) {
      const a0 = at(i);
      const a1 = at(i + 1);
      const p = (a: number, y: number, r = R): V3 => [
        W.x + r * Math.cos(a),
        y,
        wheelZ + r * Math.sin(a),
      ];
      solids.push({
        rings: [
          [p(a0, yIn), p(a1, yIn), p(a1, yIn, R - 0.12), p(a0, yIn, R - 0.12)],
          [
            p(a0, yOut),
            p(a1, yOut),
            p(a1, yOut, R - 0.12),
            p(a0, yOut, R - 0.12),
          ],
        ],
        color: WHITE,
      });
    }
    const arc = (r0: number, r1: number): [number, number][] => [
      ...Array.from({ length: N + 1 }, (_, i): [number, number] => [
        r1 * Math.cos(at(i)),
        r1 * Math.sin(at(i)),
      ]),
      ...Array.from({ length: N + 1 }, (_, i): [number, number] => [
        r0 * Math.cos(at(N - i)),
        r0 * Math.sin(at(N - i)),
      ]),
    ];
    const face = (
      pts: [number, number][],
      out: number,
      color: number,
      depth = 0.1
    ) =>
      prisms.push({
        o: [W.x, s * (W.y1 + 0.15 + out), wheelZ],
        u: [1, 0, 0],
        v: [0, 0, 1],
        pts,
        depth,
        color,
      });
    face(arc(R - 0.62, R + 0.06), 0, WHITE);
    face(arc(R - 0.2, R - 0.08), 0.05, RED);
    face(arc(R - 0.62, R - 0.54), 0.05, GOLD);
    // The middle: a half round with her name under it.
    const mid = 1.75;
    face(
      Array.from({ length: 17 }, (_, i): [number, number] => {
        const a = (i / 16) * Math.PI;
        return [mid * Math.cos(a), mid * Math.sin(a) + 0.9];
      }),
      0,
      WHITE
    );
    face(
      Array.from({ length: 17 }, (_, i): [number, number] => {
        const a = (i / 16) * Math.PI;
        return [1.2 * Math.cos(a), 1.2 * Math.sin(a) + 1.0];
      }),
      0.05,
      RED
    );
    face(
      Array.from({ length: 17 }, (_, i): [number, number] => {
        const a = (i / 16) * Math.PI;
        return [0.55 * Math.cos(a), 0.55 * Math.sin(a) + 1.0];
      }),
      0.09,
      GOLD
    );
    const board = R - 0.35;
    face(
      [
        [-board, -0.25],
        [board, -0.25],
        [board, 0.95],
        [-board, 0.95],
      ],
      0.02,
      WHITE,
      0.12
    );
    for (const z of [-0.2, 0.86])
      boxes.push({
        c: [W.x, s * (W.y1 + 0.24), wheelZ + z + 0.02],
        size: [2 * board, 0.05, 0.07],
        color: GOLD,
      });
    names.push({
      where: "bow",
      x: W.x,
      z: wheelZ + 0.34,
      side: s > 0 ? "port" : "starboard",
      width: 6.4,
      height: 0.98,
      uv: NAME_STERN_UV,
      plane: W.y1 + 0.26,
    });
    // The fan's ribs, and slats below the board, with gaps to see through.
    const ribs = 13;
    for (let i = 1; i < ribs; i += 1) {
      const a = (i / ribs) * Math.PI;
      const c = Math.cos(a);
      const q = Math.sin(a);
      const r0 = mid + 0.2;
      const r1 = R - 0.55;
      const zoff = 0.9 * (1 - 0.5);
      const w = 0.13;
      face(
        [
          [r0 * c - w * q * 0.6, r0 * q + zoff + w * c * 0.6],
          [r1 * c - w * q * 1.35, r1 * q + w * c * 1.35],
          [r1 * c + w * q * 1.35, r1 * q - w * c * 1.35],
          [r0 * c + w * q * 0.6, r0 * q + zoff - w * c * 0.6],
        ],
        -0.02,
        WHITE,
        0.08
      );
    }
    for (let i = 0; i < 9; i += 1) {
      const x = W.x - R + 0.6 + ((2 * R - 1.2) * i) / 8;
      boxes.push({
        c: [x, s * (W.y1 + 0.13), (baseZ + wheelZ - 0.25) / 2],
        size: [0.14, 0.07, wheelZ - 0.25 - baseZ],
        color: WHITE,
      });
    }
    // The shaft's bearing outside, and the inner wall behind the wheel.
    rounds.push({
      a: [W.x, s * (W.y1 + 0.1), wheelZ],
      b: [W.x, s * (W.y1 + 0.16), wheelZ],
      r0: 0.4,
      r1: 0.4,
      color: IRON,
    });
    prisms.push({
      o: [W.x, yIn, wheelZ],
      u: [1, 0, 0],
      v: [0, 0, 1],
      pts: Array.from({ length: N + 1 }, (_, i): [number, number] => [
        R * Math.cos(at(i)),
        R * Math.sin(at(i)),
      ]),
      depth: 0.08,
      color: CREAM,
    });
  }

  // -------------------------------------------------------------------------
  // The wheels themselves, turned by the scene.
  const rig: RigPart[] = SIDES.map((s): RigPart => {
    const part: RigPart = {
      id: s > 0 ? "wheel-port" : "wheel-starboard",
      pivot: [W.x, s * ((W.y0 + W.y1) / 2), W.z],
      spars: [
        {
          a: [W.x, s * (W.y0 - 0.1), W.z],
          b: [W.x, s * (W.y1 + 0.1), W.z],
          r0: 0.2,
          r1: 0.2,
          paint: IRON,
        },
      ],
      boxes: [],
    };
    const n = 16;
    for (const y of [W.y0 + 0.25, W.y1 - 0.25]) {
      for (const [i, r] of [
        [0, W.r - 0.1],
        [1, W.r - 1.15],
      ] as const)
        for (let k = 0; k < n; k += 1) {
          const a = ((k + 0.5) / n) * Math.PI * 2;
          const len = 2 * r * Math.tan(Math.PI / n);
          part.boxes!.push({
            c: [W.x + r * Math.cos(a), s * y, W.z + r * Math.sin(a)],
            size: [len + 0.06, 0.12, i ? 0.13 : 0.2],
            paint: WHEEL_RED,
            pitch: a + Math.PI / 2,
          });
        }
      for (let k = 0; k < n; k += 1) {
        const a = (k / n) * Math.PI * 2;
        const r = (W.r - 0.1) / 2 + 0.1;
        part.boxes!.push({
          c: [W.x + r * Math.cos(a), s * y, W.z + r * Math.sin(a)],
          size: [W.r - 0.25, 0.1, 0.15],
          paint: WHEEL_RED,
          pitch: a,
        });
      }
    }
    for (let k = 0; k < n; k += 1) {
      const a = (k / n) * Math.PI * 2;
      const r = W.r - 0.42;
      part.boxes!.push({
        c: [
          W.x + r * Math.cos(a),
          s * ((W.y0 + W.y1) / 2),
          W.z + r * Math.sin(a),
        ],
        size: [0.84, W.y1 - W.y0 - 0.1, 0.08],
        paint: BUCKET,
        pitch: a,
      });
    }
    return part;
  });

  // -------------------------------------------------------------------------
  // The main deck forward: three boilers with their fire doors, cordwood,
  // barrels and crates for the frontier's stores.
  for (const y of [-1.5, 0, 1.5]) {
    const z = zM(7) + 1.25;
    rounds.push(
      { a: [4.2, y, z], b: [10.4, y, z], r0: 0.6, r1: 0.6, color: IRON },
      {
        a: [10.4, y, z],
        b: [10.55, y, z],
        r0: 0.48,
        r1: 0.48,
        color: BLACK,
        lod: 1,
      }
    );
  }
  boxes.push(
    {
      c: [10.1, 0, zM(10) + 0.42],
      size: [0.9, 4.6, 0.85],
      color: 0x6d3b2c,
    },
    { c: [5.4, 0, zM(5) + 0.35], size: [2.2, 4.4, 0.7], color: 0x6d3b2c }
  );
  const barrel = (x: number, y: number, z = 0) => {
    const b = zM(x) + z;
    rounds.push(
      {
        a: [x, y, b],
        b: [x, y, b + 0.42],
        r0: 0.27,
        r1: 0.33,
        color: WOOD,
        seg: 8,
      },
      {
        a: [x, y, b + 0.42],
        b: [x, y, b + 0.84],
        r0: 0.33,
        r1: 0.27,
        color: WOOD,
        seg: 8,
      },
      {
        a: [x, y, b + 0.56],
        b: [x, y, b + 0.62],
        r0: 0.34,
        r1: 0.335,
        color: IRON,
        seg: 8,
        lod: 2,
      }
    );
  };
  const crate = (
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    yaw = 0
  ) => {
    const c: V3 = [x, y, zM(x) + z + sz / 2];
    boxes.push(
      { c, size: [sx, sy, sz], color: 0xa5794a, yaw },
      {
        c: [c[0], c[1], c[2] + sz / 2 - 0.05],
        size: [sx + 0.05, sy + 0.05, 0.09],
        color: WOOD_DARK,
        yaw,
        lod: 1,
      },
      {
        c: [c[0], c[1], c[2] - sz / 2 + 0.05],
        size: [sx + 0.05, sy + 0.05, 0.09],
        color: WOOD_DARK,
        yaw,
        lod: 1,
      }
    );
  };
  for (const s of SIDES) {
    // Cordwood stacked under the boiler deck, ends out.
    for (let row = 0; row < 5; row += 1)
      for (let i = 0; i < 7; i += 1)
        rounds.push({
          a: [6.6 + i * 0.36, s * 3.6, zM(7) + 0.17 + row * 0.33],
          b: [6.6 + i * 0.36, s * 5.0, zM(7) + 0.17 + row * 0.33],
          r0: 0.165,
          r1: 0.165,
          color: hash01(row * 7 + i, s + 3) > 0.5 ? 0x7a5a3a : 0x94704a,
          seg: 6,
          lod: row > 2 ? undefined : 1,
        });
    for (const [x, y] of [
      [11.6, 3.4],
      [12.3, 3.6],
      [11.9, 2.8],
      [13.1, 3.1],
      [12.7, 2.5],
    ])
      barrel(x, s * y);
    barrel(12.2, s * 3.2, 0.84);
  }
  crate(15.6, -2.2, 0, 1.3, 1.1, 0.9, 0.1);
  crate(15.4, -2.1, 0.9, 0.9, 0.8, 0.6, -0.2);
  crate(17.1, -1.9, 0, 1.0, 0.9, 0.7, 0.4);
  crate(15.5, 2.5, 0, 1.2, 1.0, 0.8, -0.15);
  barrel(18.2, -1.7);
  barrel(18.8, -1.2);
  barrel(16.9, 2.3);
  // Stairs up from the foredeck to the boiler deck, the grand way in.
  {
    const x0 = 16.4;
    const x1 = 13.2;
    const z0 = zM(x0);
    const z1 = zB(x1);
    const steps = 12;
    for (let i = 0; i < steps; i += 1) {
      const k = (i + 0.5) / steps;
      boxes.push({
        c: [x0 + (x1 - x0) * k, 0, z0 + (z1 - z0) * k],
        size: [0.34, 1.5, 0.07],
        color: DECK,
      });
    }
    for (const y of [-0.8, 0.8])
      for (const up of [0, 0.85])
        rounds.push({
          a: [x0, y, z0 + 0.1 + up],
          b: [x1, y, z1 + 0.05 + up],
          r0: up ? 0.045 : 0.09,
          r1: up ? 0.045 : 0.09,
          color: WHITE,
          seg: 5,
        });
  }
  // The capstan, the bell on the hurricane deck, a landing stage each side.
  const capstans = [{ p: [23.2, 0, zM(23.2)] as V3, yaw: 0, scale: 0.75 }];
  const bells = [
    { p: [12.2, 0, zH(12.2) + 0.85] as V3, r: 0.32, footZ: zH(12.2) },
  ];
  // The jackstaff at her stem, which her pilot steered by.
  rounds.push(
    {
      a: [stem - 1.0, 0, zM(stem - 1)],
      b: [stem - 1.0, 0, zM(stem - 1) + 9.2],
      r0: 0.1,
      r1: 0.045,
      color: 0xe9e2d0,
      seg: 6,
    },
    {
      a: [stem - 1.0, 0, zM(stem - 1) + 7.0],
      b: [stem - 1.0, 0, zM(stem - 1) + 7.35],
      r0: 0.2,
      r1: 0.2,
      color: GOLD,
      seg: 8,
    }
  );

  // -------------------------------------------------------------------------
  // What the tree does to her: a burst through her foredeck, its planks
  // standing up round it, and a jagged dark hole in her port bow.
  const wound: RigPart = {
    id: "wound",
    pivot: ARABIA_BURST,
    hidden: true,
    spars: [],
    boxes: [],
    prisms: [],
  };
  {
    const [bx, by, bz] = ARABIA_BURST;
    const jag = (q: number) => hash01(q, 77);
    const pts: [number, number][] = Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      const r = i % 2 ? 1.0 + jag(i) * 0.25 : 1.35 + jag(i) * 0.5;
      return [r * 1.35 * Math.cos(a), r * Math.sin(a)];
    });
    wound.prisms!.push({
      o: [bx, by, bz + 0.035],
      u: [1, 0, 0],
      v: [0, 1, 0],
      pts,
      depth: 0.05,
      color: 0x15100c,
    });
    for (let i = 0; i < 22; i += 1) {
      const a = (i / 22) * Math.PI * 2 + jag(i + 40) * 0.2;
      const r = 1.15 + jag(i + 60) * 0.35;
      const l = 0.8 + jag(i + 80) * 1.5;
      const lean = 0.25 + jag(i + 100) * 0.6;
      const p: V3 = [bx + r * 1.35 * Math.cos(a), by + r * Math.sin(a), bz];
      wound.spars.push({
        a: p,
        b: [
          p[0] + Math.cos(a) * l * lean,
          p[1] + Math.sin(a) * l * lean,
          p[2] + l * Math.sqrt(1 - lean * lean * 0.8),
        ],
        r0: 0.12,
        r1: 0.015,
        paint: i % 3 ? SPLINTER : DECK,
        lod: i % 2 ? 1 : undefined,
      });
    }
    const hx = 23.4;
    const hz = 0.95;
    const hb = (x: number, z: number) => hull.halfBreadth(x, z);
    for (let j = 0; j < 5; j += 1) {
      const z = hz - 0.55 + j * 0.27;
      const half = 1.0 - Math.abs(j - 2) * 0.22 + jag(j + 200) * 0.3;
      const y = hb(hx, z);
      const slope = (hb(hx + 0.4, z) - hb(hx - 0.4, z)) / 0.8;
      const len = Math.hypot(1, slope);
      wound.prisms!.push({
        o: [hx, y + 0.05, z],
        u: [-1 / len, -slope / len, 0],
        v: [0, 0, 1],
        pts: [
          [-half, -0.15],
          [half, -0.15],
          [half * 0.86, 0.15],
          [-half * 0.9, 0.15],
        ],
        depth: 0.1,
        color: 0x15100c,
      });
      for (const e of [-1, 1]) {
        const x = hx + e * half;
        const l = 0.5 + jag(j * 2 + e + 220) * 0.5;
        wound.spars.push({
          a: [x + e * 0.2, hb(x, z) + 0.04, z],
          b: [x - e * l * 0.7, hb(x, z) + 0.35 + jag(j + 240) * 0.35, z + 0.05],
          r0: 0.11,
          r1: 0.02,
          paint: j % 2 ? SPLINTER : 0xe9e4d6,
        });
      }
    }
  }
  rig.push(wound);

  // Her two yawls, hung over the boiler deck's stern quarters.
  const boats: BoatRecipe[] = SIDES.map((s, index) => {
    const x = -18.5;
    return {
      index,
      label: s > 0 ? "Yawl, left side" : "Yawl, right side",
      kind: "lifeboat",
      side: s > 0 ? "port" : "starboard",
      x,
      y: s * (boilerHB(x) + 0.75),
      z: zB(x) + 0.2,
      length: 5.6,
      beam: 1.6,
      depth: 0.7,
      hasDavits: true,
      edgeY: s * boilerHB(x),
      deckZ: zB(x),
    };
  });
  for (const b of boats)
    for (const dx of [-1.9, 1.9]) {
      const s = b.side === "port" ? 1 : -1;
      const foot = b.edgeY - s * 0.2;
      rounds.push(
        {
          a: [b.x + dx, foot, b.deckZ],
          b: [b.x + dx, foot, b.deckZ + 1.9],
          r0: 0.07,
          r1: 0.06,
          color: WHITE,
          seg: 5,
        },
        {
          a: [b.x + dx, foot, b.deckZ + 1.9],
          b: [b.x + dx, b.y, b.deckZ + 2.1],
          r0: 0.06,
          r1: 0.05,
          color: WHITE,
          seg: 5,
        }
      );
    }

  const post = stern + 0.25;
  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses: [],
    domes: [],
    funnels,
    masts: [],
    boats,
    davits: [],
    lights,
    vents: [],
    benches: [],
    bollards: SIDES.map((s) => ({
      p: [21.8, s * (edge(21.8) - 0.35), zM(21.8)] as V3,
      yaw: 0,
      scale: 0.7,
    })),
    capstans,
    cranes: [],
    hatches: [],
    rails: [],
    wires,
    funnelGuys: funnels.map(() => []),
    propellers: [],
    rudder: {
      outline: [
        [post + 1.2, 0.25],
        [post - 1.1, 0.25],
        [post - 1.0, 2.0],
        [post, 2.2],
      ],
      thickness: 0.14,
      centre: [post - 0.4, 0, 1.0],
      posts: [],
    },
    bossings: [],
    anchors: [],
    names,
    paint: ARABIA_PAINT,
    blocks,
    boxes,
    rounds,
    solids,
    prisms,
    bells,
    rig,
    ledgeDecks: [MAIN],
    staffs: [
      {
        foot: [BOILER_X[0] + 0.4, 0, zB(BOILER_X[0])],
        top: [BOILER_X[0] - 0.8, 0, zB(BOILER_X[0]) + 4.6],
      },
    ],
    fretwork: { posts, bays, color: WHITE },
    planked: true,
  };
}
