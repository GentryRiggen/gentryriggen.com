import {
  ICECREAM_CHERRY_Z,
  ICECREAM_COLOURS,
  ICECREAM_SCOOPS,
  ICECREAM_SHAKE,
  scoopZ,
} from "@/lib/shipwreck/ships/icecream";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { SIDES, cruiseFrame } from "./cruiseKit";
import {
  hash01,
  type BoatRecipe,
  type LightSpot,
  type NameBoard,
  type RigPart,
  type RigSkin,
  type RoundPart,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type Skin,
  type V3,
} from "./titanicRecipe";

/**
 * The Ice Cream Ship's details (made up, ours), over her data
 * (`ships/icecream.ts`): a hull of waffle cone with its ridges standing
 * proud, pink icing for a deck that drips down her sides, portholes with
 * white rims, three giant scoops, a cherry, a milkshake, a striped straw
 * and a penguin for a captain.
 *
 * The scoops, the cherry, the shake, the straw and the penguins are rig
 * parts: the scene melts them, rolls them off and lets them jump in
 * (`scene/icecream/`).
 *
 * Ship frame: metres, x forward, y to port, z up from the keel.
 */

const WHITE = 0xffffff;
const RED = 0xe0243f;
const CREAM = 0xfff6e3;
const CHOCOLATE = 0x5b3219;
const CHIP = 0x3a1e10;
const MINT = 0x7fdcb0;
const STRAWBERRY = 0xf77fa6;
const BANANA = 0xffd83d;
const NAVY = 0x25304a;
const BEAK = 0xffa51f;
const SPRINKLES = [0xff4f8b, 0xffd83d, 0x3fc1ff, 0x6ee06a, 0xffffff, 0xff8a2b];

export const ICECREAM_PAINT: ShipPaint = {
  funnel: ICECREAM_COLOURS.icing,
  funnelTop: RED,
  sheerLine: null,
  name: "ICE CREAM",
  port: "",
  letters: { bow: WHITE, stern: WHITE, font: "sans", weight: "heavy" },
  mast: CREAM,
  hull: {
    topsides: ICECREAM_COLOURS.waffle,
    bottom: ICECREAM_COLOURS.ridge,
    relief: 0,
  },
  boat: { hull: BANANA, bottom: 0x9a6a1c },
  fittings: WHITE,
  vent: WHITE,
};

/** Smooth noise on a ball, about -1..1. */
function lump(a: number, b: number, seed: number): number {
  return (
    (Math.sin(a * 5 + seed) * Math.cos(b * 6 + seed * 2.1) +
      Math.sin(a * 11 + b * 7 + seed * 3.7) * 0.6 +
      Math.cos(a * 17 - b * 13 + seed) * 0.45) /
    2.05
  );
}

/** Where a direction (round `a`, down from the top `b`) meets a scoop. */
function scoopPoint(
  c: V3,
  r: readonly [number, number, number],
  a: number,
  b: number,
  bumps: number,
  seed: number,
  /** A frilly foot at this height (a scoop's skirt). */
  skirtZ?: number
): V3 {
  let k = 1 + bumps * lump(a, b, seed);
  const z = c[2] + r[2] * Math.cos(b);
  if (skirtZ !== undefined) {
    const near = Math.exp(-(((z - skirtZ) / (r[2] * 0.11)) ** 2));
    k +=
      near * (0.1 + 0.05 * Math.sin(a * 13 + seed) + 0.03 * Math.sin(a * 29));
  }
  return [
    c[0] + r[0] * k * Math.sin(b) * Math.cos(a),
    c[1] + r[1] * k * Math.sin(b) * Math.sin(a),
    c[2] + r[2] * (skirtZ === undefined ? k : 1) * Math.cos(b),
  ];
}

/** A ball (or an egg) as one smooth skin. */
function ball(
  c: V3,
  r: number | readonly [number, number, number],
  paint: RigSkin["paint"],
  o: {
    seg?: number;
    rows?: number;
    to?: number;
    bumps?: number;
    seed?: number;
    skirtZ?: number;
  } = {}
): RigSkin {
  const { seg = 14, rows = 8, to = Math.PI, bumps = 0, seed = 1 } = o;
  const rr = typeof r === "number" ? ([r, r, r] as const) : r;
  return {
    paint,
    rows: Array.from({ length: rows + 1 }, (_, i) =>
      Array.from({ length: seg + 1 }, (_, j) =>
        scoopPoint(
          c,
          rr,
          ((j % seg) / seg) * Math.PI * 2,
          (i / rows) * to,
          bumps,
          seed,
          o.skirtZ
        )
      )
    ),
    // Rows run round, then down: they face in without this.
    flip: true,
  };
}

/** A captain penguin (or a crew one), looking to `yaw`, `h` m tall. */
function penguin(id: string, foot: V3, yaw: number, h: number): RigPart {
  const k = h / 2.4;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const at = (f: number, l: number, u: number): V3 => [
    foot[0] + k * (f * cos - l * sin),
    foot[1] + k * (f * sin + l * cos),
    foot[2] + k * u,
  ];
  const s = (n: number) => n * k;
  return {
    id,
    pivot: foot,
    boxes: [],
    spars: [
      // Beak, feet, wings, the hat's band.
      {
        a: at(0.4, 0, 1.72),
        b: at(0.82, 0, 1.64),
        r0: s(0.14),
        r1: s(0.02),
        paint: BEAK,
      },
      ...[-0.24, 0.24].map((l) => ({
        a: at(0.0, l, 0.06),
        b: at(0.5, l * 1.25, 0.05),
        r0: s(0.09),
        r1: s(0.15),
        paint: BEAK,
        thin: true as const,
      })),
      ...[-1, 1].map((l) => ({
        a: at(0.0, l * 0.5, 1.25),
        b: at(0.08, l * 0.86, 0.6),
        r0: s(0.15),
        r1: s(0.07),
        paint: NAVY,
      })),
      {
        a: at(0, 0, 2.06),
        b: at(0, 0, 2.2),
        r0: s(0.36),
        r1: s(0.38),
        paint: WHITE,
      },
    ],
    skins: [
      ball(at(0, 0, 0.82), [s(0.58), s(0.58), s(0.8)], NAVY),
      ball(at(0.13, 0, 0.76), [s(0.5), s(0.47), s(0.66)], WHITE),
      ball(at(0, 0, 1.72), s(0.44), NAVY),
      ball(at(0.12, 0, 1.68), [s(0.36), s(0.36), s(0.32)], WHITE),
      // A round white sailor's cap.
      ball(at(0, 0, 2.28), [s(0.46), s(0.46), s(0.15)], WHITE),
      ...[-0.16, 0.16].map((l) =>
        ball(at(0.42, l, 1.84), s(0.07), 0x101010, { seg: 6, rows: 4 })
      ),
    ],
  };
}

export function icecreamRecipe(spec: ShipSpec): ShipRecipe {
  const frame = cruiseFrame(spec);
  const { hull, deckIndex, deckZ, edge } = frame;
  const stern = hull.xMin;
  const stem = hull.xMax;
  const top = (x: number) => spec.sheerZ(x);
  const hb = (x: number, z: number) => hull.halfBreadth(x, z);
  const ICING = "Icing";

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: 14,
    poopTo: stern,
    bridgeDeckFrom: -14,
    bridgeDeckTo: 14,
    boatDeckFrom: -14,
    boatDeckTo: 14,
    promenadeEnclosedFrom: stem,
    aHouseInset: 3,
    loadWaterline: spec.draught,
    bootTop: 0,
  };

  const rounds: RoundPart[] = [];
  const skins: Skin[] = [];
  const lights: LightSpot[] = [];
  const names: NameBoard[] = [];
  const rig: RigPart[] = [];

  /** Out of her side at x, z on side s. */
  const normal = (x: number, z: number, s: number): V3 => {
    const d = 0.15;
    const nx = -(hb(x + d, z) - hb(x - d, z)) / (2 * d);
    const nz = -(hb(x, z + d) - hb(x, z - d)) / (2 * d);
    const l = Math.hypot(nx, 1, nz);
    return [nx / l, s / l, nz / l];
  };

  // Her name, and her portholes in white rims.
  const NAME = { x: 13.6, z: 4.7, w: 8.4, h: 1.45 };
  for (const side of ["port", "starboard"] as const)
    names.push({
      where: "bow",
      side,
      x: NAME.x,
      z: NAME.z,
      width: NAME.w,
      height: NAME.h,
      rows: 3,
    });
  const PORTS = [-15.4, -11, -6.6, -2.2, 2.2, 6.6];
  const PORT_Z = 4.35;
  PORTS.forEach((x, i) => {
    for (const s of SIDES) {
      const n = normal(x, PORT_Z, s);
      const p: V3 = [x, s * hb(x, PORT_Z), PORT_Z];
      const out = (m: number): V3 => [
        p[0] + n[0] * m,
        p[1] + n[1] * m,
        p[2] + n[2] * m,
      ];
      rounds.push(
        {
          a: out(-0.2),
          b: out(0.2),
          r0: 0.95,
          r1: 0.88,
          color: WHITE,
          seg: 20,
        },
        {
          a: out(0.1),
          b: out(0.215),
          r0: 0.66,
          r1: 0.66,
          color: 0x7fd4ee,
          seg: 16,
        }
      );
      lights.push({
        kind: "porthole",
        p: out(0.24),
        n,
        w: 1.2,
        h: 1.2,
        deck: deckIndex(ICING),
        seed: hash01(i, s + 9),
      });
    }
  });

  // The waffle's ridges: two sets of slanting lines, standing proud.
  const ridges: RigPart = {
    id: "waffle",
    pivot: [0, 0, 0],
    fixed: true,
    spars: [],
    skins: [],
  };
  const isClear = (x: number, z: number) =>
    !(
      Math.abs(x - NAME.x) < NAME.w / 2 + 0.2 &&
      Math.abs(z - NAME.z) < NAME.h / 2 + 0.12
    );
  const STEPS = 10;
  for (const s of SIDES)
    for (const dir of [1, -1])
      for (let x0 = stern - 12; x0 < stem + 12; x0 += 2.05) {
        let rows: V3[][] = [];
        const end = () => {
          if (rows.length > 1)
            ridges.skins!.push({
              rows,
              paint: "bottom",
              ...(s > 0 === dir > 0 && { flip: true as const }),
            });
          rows = [];
        };
        for (let i = 0; i <= STEPS; i += 1) {
          const u = i / STEPS;
          const zt = 0.35 + u * 7.4;
          const x = x0 + dir * zt * 1.05;
          const z = Math.min(zt, top(x) - 0.25);
          const y = x > stern && x < stem ? hb(x, z) : 0;
          if (y < 0.25 || !isClear(x, z)) {
            end();
            continue;
          }
          const n = normal(x, z, s);
          // Across the ridge, on her side.
          const w = 0.17;
          const cx = dir * 0.69;
          const cz = -0.72;
          const foot = (m: number): V3 => {
            const fx = x + cx * m;
            const fz = z + cz * m;
            return [
              fx - n[0] * 0.05,
              s * Math.max(0, hb(fx, fz)) - n[1] * 0.05,
              fz - n[2] * 0.05,
            ];
          };
          rows.push([
            foot(-w),
            [x + n[0] * 0.15, s * y + n[1] * 0.15, z + n[2] * 0.15],
            foot(w),
          ]);
        }
        end();
      }
  rig.push(ridges);

  // The icing: over her deck, rolled over the edge and dripping down.
  const drips = Array.from({ length: 34 }, (_, i) => {
    const x = stern + 1.2 + (i * (stem - stern - 2.4)) / 33;
    return {
      x: x + (hash01(i, 3) - 0.5) * 0.7,
      w: 0.34 + hash01(i, 5) * 0.26,
      l: 0.5 + hash01(i, 7) ** 1.4 * 1.9,
    };
  });
  for (const s of SIDES) {
    const rows: V3[][] = [];
    const N = 190;
    for (let i = 0; i <= N; i += 1) {
      const x = stern + 0.05 + ((stem - stern - 0.1) * i) / N;
      const z = top(x);
      const e = Math.max(0.02, edge(x));
      let len = 0.62 + 0.1 * Math.sin(x * 1.7);
      for (const d of drips) {
        // Short ones over her name and her portholes.
        const over =
          Math.abs(d.x - NAME.x) < NAME.w / 2 + 0.5
            ? 0.9
            : PORTS.some((p) => Math.abs(p - d.x) < 1.2)
              ? 1.2
              : 3;
        const u = Math.abs(x - d.x) / d.w;
        if (u < 1.6) len += Math.min(over, d.l) * Math.exp(-((u * 1.15) ** 4));
      }
      const wave = 0.05 * Math.sin(x * 2.3) + 0.04 * Math.sin(x * 5.1);
      const fat = Math.min(1, e / 1.5);
      const down = (k: number, off: number): V3 => {
        const zz = z - len * k;
        return [x, s * (Math.max(0, hb(x, zz)) + off * fat), zz];
      };
      const row: V3[] = [
        [x, 0, z + 0.34 + wave],
        [x, s * e * 0.55, z + 0.34 + wave],
        [x, s * Math.max(0, e - 0.35), z + 0.4],
        [x, s * (e + 0.16 * fat), z + 0.28],
        [x, s * (e + 0.34 * fat), z - 0.02],
        down(0.4, 0.3),
        down(0.8, 0.28),
        down(0.96, 0.18),
        down(1.03, -0.06),
      ];
      rows.push(row);
    }
    skins.push({
      rows,
      color: ICECREAM_COLOURS.icing,
      ...(s > 0 && { flip: true as const }),
    });
  }

  // Three giant scoops.
  const FLAVOUR = {
    strawberry: { paint: STRAWBERRY, seed: 2 },
    chocolate: { paint: CHOCOLATE, seed: 5 },
    mint: { paint: MINT, seed: 9 },
  } as const;
  for (const sc of ICECREAM_SCOOPS) {
    const deck = top(sc.x) + 0.3;
    const c: V3 = [sc.x, 0, scoopZ(sc)];
    const f = FLAVOUR[sc.id];
    const r = [sc.r, Math.min(sc.r, edge(sc.x) - 0.7), sc.r] as const;
    const bumps = 0.028;
    const skirtZ = deck + sc.r * 0.08;
    const to = Math.acos(Math.max(-1, (deck - 0.5 - c[2]) / sc.r));
    const part: RigPart = {
      id: `scoop-${sc.id}`,
      pivot: [sc.x, 0, deck - 0.2],
      spars: [],
      boxes: [],
      skins: [
        ball(c, r, f.paint, {
          seg: 64,
          rows: 30,
          to,
          bumps,
          seed: f.seed,
          skirtZ,
        }),
      ],
    };
    /** A point on her surface, and one a little further along it. */
    const on = (a: number, b: number) =>
      scoopPoint(c, r, a, b, bumps, f.seed, skirtZ);
    const bits = sc.id === "chocolate" ? 90 : sc.id === "mint" ? 60 : 46;
    for (let i = 0; i < bits; i += 1) {
      const a = hash01(i, sc.r) * Math.PI * 2;
      const b = 0.18 + Math.acos(1 - hash01(i, sc.r + 1) * 0.92);
      if (b > to - 0.25) continue;
      const p = on(a, b);
      if (sc.id === "chocolate") {
        const t = hash01(i, 21) * Math.PI;
        const l = 0.34 / sc.r;
        const q = on(
          a + (l * Math.cos(t)) / Math.max(0.3, Math.sin(b)),
          b + l * Math.sin(t)
        );
        part.spars.push({
          a: p,
          b: q,
          r0: 0.13,
          r1: 0.13,
          paint: SPRINKLES[i % SPRINKLES.length],
          thin: true,
          lod: i % 3 === 0 ? 1 : undefined,
        });
      } else
        part.boxes!.push({
          c: p,
          size: sc.id === "mint" ? [0.5, 0.42, 0.26] : [0.26, 0.26, 0.26],
          paint: sc.id === "mint" ? CHIP : 0xd9365f,
          yaw: a,
          pitch: hash01(i, 23) * 1.2,
          lod: i % 3 === 0 ? 1 : undefined,
        });
    }
    // A little whipped cream for the cherry to sit in.
    if (sc.id === "chocolate")
      for (const [z, w] of [
        [0.0, 1.7],
        [0.55, 1.2],
      ])
        part.skins!.push(
          ball([sc.x, 0, scoopZ(sc) + sc.r + z - 0.15], [w, w, 0.55], CREAM, {
            seg: 22,
            rows: 8,
            bumps: 0.08,
            seed: 3,
          })
        );
    rig.push(part);
  }
  {
    const x = ICECREAM_SCOOPS[1].x;
    const z = ICECREAM_CHERRY_Z;
    rig.push({
      id: "cherry",
      pivot: [x, 0, z],
      spars: [
        {
          a: [x, 0, z + 0.85],
          b: [x + 0.25, 0.1, z + 1.7],
          r0: 0.09,
          r1: 0.07,
          paint: 0x4f7a2a,
        },
        {
          a: [x + 0.25, 0.1, z + 1.7],
          b: [x + 0.8, 0.2, z + 2.3],
          r0: 0.07,
          r1: 0.1,
          paint: 0x4f7a2a,
        },
      ],
      skins: [
        ball([x, 0, z], 1.05, RED, { seg: 22, rows: 14 }),
        ball([x + 0.5, -0.45, z + 0.6], 0.2, 0xffc4cf, { seg: 8, rows: 5 }),
      ],
    });
  }

  // The straw, stuck in between the scoops; a wafer behind.
  {
    const a: V3 = [5.6, -2.4, top(5) + 0.2];
    const b: V3 = [8.6, -4.4, top(5) + 12.6];
    const N = 12;
    const at = (u: number): V3 => [
      a[0] + (b[0] - a[0]) * u,
      a[1] + (b[1] - a[1]) * u,
      a[2] + (b[2] - a[2]) * u,
    ];
    rig.push({
      id: "straw",
      pivot: a,
      spars: Array.from({ length: N }, (_, i) => ({
        a: at(i / N),
        b: at((i + 1) / N),
        r0: 0.42,
        r1: 0.42,
        paint: i % 2 ? WHITE : RED,
      })),
    });
    const w0: V3 = [-5.4, 2.2, top(-5) + 0.2];
    const w1: V3 = [-7.2, 3.6, top(-5) + 9.6];
    rig.push({
      id: "wafer",
      pivot: w0,
      spars: [
        { a: w0, b: w1, r0: 0.62, r1: 0.62, paint: 0xe3ad62 },
        ...Array.from({ length: 7 }, (_, i) => {
          const u = 0.16 + i * 0.13;
          const p = (v: number): V3 => [
            w0[0] + (w1[0] - w0[0]) * v,
            w0[1] + (w1[1] - w0[1]) * v,
            w0[2] + (w1[2] - w0[2]) * v,
          ];
          return {
            a: p(u),
            b: p(u + 0.045),
            r0: 0.68,
            r1: 0.68,
            paint: CHOCOLATE,
          };
        }),
      ],
    });
  }

  // The milkshake on her foredeck: a striped cup, whipped cream, a straw.
  {
    const { x, r, h } = ICECREAM_SHAKE;
    const z = top(x) + 0.25;
    const N = 6;
    const rad = (u: number) => r * (0.72 + 0.28 * u);
    rig.push({
      id: "shake",
      pivot: [x, 0, z],
      spars: [
        ...Array.from({ length: N }, (_, i) => ({
          a: [x, 0, z + (h * i) / N] as V3,
          b: [x, 0, z + (h * (i + 1)) / N] as V3,
          r0: rad(i / N),
          r1: rad((i + 1) / N),
          paint: i % 2 ? WHITE : 0xff8fc0,
        })),
        {
          a: [x + 0.3, 0.3, z + h],
          b: [x + 1.3, 0.8, z + h + 3.1],
          r0: 0.18,
          r1: 0.18,
          paint: 0x3fc1ff,
        },
      ],
      skins: [
        ball([x, 0, z + h + 0.1], [r * 1.05, r * 1.05, 0.7], CREAM, {
          seg: 22,
          bumps: 0.09,
          seed: 4,
        }),
        ball([x, 0, z + h + 0.75], [r * 0.72, r * 0.72, 0.6], CREAM, {
          seg: 20,
          bumps: 0.09,
          seed: 6,
        }),
        ball([x, 0, z + h + 1.3], [r * 0.38, r * 0.38, 0.5], CREAM, {
          seg: 16,
          bumps: 0.06,
          seed: 8,
        }),
      ],
    });
  }

  // The captain at the stern, a lookout at the bow.
  rig.push(
    penguin("penguin-captain", [-18.3, 0, top(-18.3) + 0.36], 0.5, 3.1),
    penguin("penguin-mate", [-16.6, -3.1, top(-16.6) + 0.36], -1.0, 2.1),
    penguin("penguin-lookout", [20.6, 0, top(20.6) + 0.34], 0.2, 2.1)
  );

  // Two banana boats, hung from candy canes.
  const BOAT_X = -4.9;
  const boats: BoatRecipe[] = SIDES.map((s, index) => ({
    index,
    label: s > 0 ? "Banana boat, left side" : "Banana boat, right side",
    kind: "lifeboat",
    side: s > 0 ? "port" : "starboard",
    x: BOAT_X,
    y: s * (edge(BOAT_X) + 1.35),
    z: top(BOAT_X) + 0.1,
    length: 6.4,
    beam: 1.9,
    depth: 0.85,
    hasDavits: true,
    edgeY: s * edge(BOAT_X),
    deckZ: top(BOAT_X),
  }));
  for (const b of boats)
    for (const dx of [-2.3, 2.3]) {
      const s = b.side === "port" ? 1 : -1;
      const x = b.x + dx;
      const foot = s * (edge(x) - 0.35);
      const path: V3[] = [
        [x, foot, b.deckZ],
        [x, foot, b.deckZ + 0.7],
        [x, foot, b.deckZ + 1.4],
        [x, foot, b.deckZ + 2.1],
        [x, foot + s * 0.3, b.deckZ + 2.65],
        [x, foot + s * 0.9, b.deckZ + 2.85],
        [x, b.y, b.deckZ + 2.6],
      ];
      for (let i = 0; i + 1 < path.length; i += 1)
        rounds.push({
          a: path[i],
          b: path[i + 1],
          r0: 0.15,
          r1: 0.15,
          color: i % 2 ? WHITE : RED,
          seg: 8,
        });
    }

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
    boats,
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
    rudder: {
      outline: [
        [-16.6, 0.4],
        [-18.4, 0.4],
        [-18.6, 2.6],
        [-17.6, 3.0],
      ],
      thickness: 0.3,
      centre: [-17.7, 0, 1.4],
      posts: [],
    },
    bossings: [],
    anchors: [],
    names,
    paint: ICECREAM_PAINT,
    blocks: [],
    boxes: [],
    rounds,
    skins,
    rig,
    trimFollowsFunnel: true,
    ledgeDecks: [ICING],
    staffs: [],
  };
}
