import { createHullSurface } from "@/components/shipwreck/model/hullSurface";
import {
  ICON_ARCH_COLOR,
  ICON_POOL,
  iconRecipe,
} from "@/components/shipwreck/model/iconRecipe";
import { boatSpot, nearestBoardable } from "../../boatRide";
import { signedArea } from "../../interior/kit";
import { ICON_MAX_BEAM, ICON_OVERHANG_M, deckZ, icon } from "../../ships/icon";
import { ICON_DOME } from "../../ships/iconLayout";
import { legend } from "../../ships/legend";
import type { BodyPose } from "../../sim/track";
import {
  ICON_DECK16_X,
  ICON_HOUSE,
  ICON_LOW_TUBE_M,
  ICON_SPOTS,
  ICON_WALK,
  iconDeckEdge,
} from "../iconDecks";
import { interiorFor, spotsFor, walkMapFor } from "../registry";
import { stepWalker, type StepContext, type WalkerState } from "../step";
import {
  floorZ,
  insideBlocker,
  pointInPolygon,
  WALK_RADIUS_M,
  type V2,
  type WalkArea,
} from "../types";

const map = ICON_WALK;
const area = (id: string) => map.areas.find((a) => a.id === id)!;
const recipe = iconRecipe(icon);
const boxes = recipe.boxes ?? [];
const PARK_Z = deckZ(16);
const hit = (id: string, x: number, y: number) =>
  insideBlocker(map, id, [x, y], 0);

/** Distance from p to the nearest edge of an outline. */
function toEdge(p: V2, poly: readonly V2[]): number {
  let best = Infinity;
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = Math.max(
      0,
      Math.min(
        1,
        ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)
      )
    );
    best = Math.min(
      best,
      Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
    );
  }
  return best;
}

/** Where a walker's body fits: inside the outline, clear of its edges and every blocker. */
const fits = (a: WalkArea, p: V2) =>
  pointInPolygon(p, a.outline) &&
  toEdge(p, a.outline) >= WALK_RADIUS_M &&
  !insideBlocker(map, a.id, p, WALK_RADIUS_M);

/**
 * The connected pieces of where a body fits in an area, on a grid of
 * `step` m (4-connected): each piece's cells.
 */
function pieces(a: WalkArea, step = 0.25): V2[][] {
  const xs = a.outline.map((p) => p[0]);
  const ys = a.outline.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const nx = Math.ceil((Math.max(...xs) - x0) / step) + 1;
  const ny = Math.ceil((Math.max(...ys) - y0) / step) + 1;
  const at = (i: number, j: number): V2 => [x0 + i * step, y0 + j * step];
  const free = new Uint8Array(nx * ny);
  for (let i = 0; i < nx; i += 1)
    for (let j = 0; j < ny; j += 1) if (fits(a, at(i, j))) free[i * ny + j] = 1;
  const seen = new Uint8Array(nx * ny);
  const out: V2[][] = [];
  for (let k = 0; k < nx * ny; k += 1) {
    if (!free[k] || seen[k]) continue;
    const cells: V2[] = [];
    const queue = [k];
    seen[k] = 1;
    while (queue.length > 0) {
      const c = queue.pop()!;
      const i = Math.floor(c / ny);
      const j = c % ny;
      cells.push(at(i, j));
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const ii = i + di;
        const jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
        const n = ii * ny + jj;
        if (free[n] && !seen[n]) {
          seen[n] = 1;
          queue.push(n);
        }
      }
    }
    out.push(cells);
  }
  return out.sort((p, q) => q.length - p.length);
}

describe("the Icon of the Seas's walk map", () => {
  it("is hers, open decks only (no rooms yet)", () => {
    expect(walkMapFor("icon")).toBe(map);
    expect(interiorFor("icon")).toBeNull();
    expect(spotsFor("icon")).toBe(ICON_SPOTS);
    expect(map.areas.map((a) => a.id)).toEqual([
      "deck-16",
      "sun-deck",
      "boat-deck-p",
      "boat-deck-s",
    ]);
  });

  it("is her sister the Legend's too, by reference (one hull)", () => {
    expect(walkMapFor("legend")).toBe(map);
    expect(spotsFor("legend")).toBe(ICON_SPOTS);
    expect(interiorFor("legend")).toBeNull();
    // Same steel: the same stations and decks the map was laid on.
    expect(legend.stations).toEqual(icon.stations);
    expect(legend.decks).toEqual(icon.decks);
    // Her spots name nothing only the Icon has.
    for (const s of ICON_SPOTS) expect(s.label).not.toMatch(/icon/i);
  });

  it("draws her deck edge as the model's hull does, and deck 16's rail at her upper works' edge", () => {
    const hull = createHullSurface(icon);
    for (let x = -178; x <= 176; x += 2)
      expect([
        x,
        Math.abs(iconDeckEdge(x) - hull.topHalfBreadth(x)) < 0.2,
      ]).toEqual([x, true]);
    // Deck 16's outline: every point within her upper works (edge +
    // overhang), its rail within 0.2 m of it.
    const d16 = area("deck-16");
    let onRail = 0;
    for (const [x, y] of d16.outline) {
      const up = hull.topHalfBreadth(x) + ICON_OVERHANG_M;
      expect([x, y, Math.abs(y) <= up]).toEqual([x, y, true]);
      if (up - Math.abs(y) < 0.2) onRail += 1;
    }
    expect(onRail).toBeGreaterThan(4);
  });

  it("lays areas on her decks, inside her widest beam, counter-clockwise", () => {
    const decks = icon.decks.map((d) => d.name);
    for (const a of map.areas) {
      expect(decks).toContain(a.deck);
      expect(signedArea(a.outline)).toBeGreaterThan(0);
      for (const [x, y] of a.outline) {
        expect(Math.abs(y)).toBeLessThanOrEqual(ICON_MAX_BEAM / 2);
        expect(x).toBeGreaterThanOrEqual(icon.stations[0].x);
      }
    }
    expect(area("deck-16").deck).toBe("16");
    expect(area("sun-deck").deck).toBe("18");
    expect(area("boat-deck-p").deck).toBe("5");
  });

  it("rails her sides over the sea; the canyon, the towers' ends, the dome's foot and the roof are walls", () => {
    const d16 = area("deck-16");
    const walls = new Set(d16.wallEdges);
    const n = d16.outline.length;
    let rails = 0;
    for (let i = 0; i < n; i += 1) {
      const a = d16.outline[i];
      const b = d16.outline[(i + 1) % n];
      const mx = (a[0] + b[0]) / 2;
      const my = Math.abs((a[1] + b[1]) / 2);
      const up = iconDeckEdge(mx) + ICON_OVERHANG_M;
      const outboard = up - my < 0.3 && a[0] !== b[0];
      expect([i, walls.has(i)]).toEqual([i, !outboard]);
      if (outboard) rails += 1;
    }
    expect(rails).toBeGreaterThan(2);
    expect(area("sun-deck").wallEdges).toHaveLength(
      area("sun-deck").outline.length
    );
    // The boat deck: only her rail is over the sea.
    for (const id of ["boat-deck-p", "boat-deck-s"]) {
      const bd = area(id);
      const bw = new Set(bd.wallEdges);
      for (let i = 0; i < bd.outline.length; i += 1) {
        const a = bd.outline[i];
        const b = bd.outline[(i + 1) % bd.outline.length];
        const mx = (a[0] + b[0]) / 2;
        const atRail =
          iconDeckEdge(mx) - Math.abs((a[1] + b[1]) / 2) < 0.3 && a[0] !== b[0];
        expect([id, i, bw.has(i)]).toEqual([id, i, !atRail]);
      }
    }
  });

  it("ends deck 16 at the AquaDome's glass, just short of it", () => {
    const [dome] = recipe.ballrooms!;
    expect(dome.x).toBe(ICON_DOME.x);
    // The glass shell's plan where it comes through deck 16.
    const sinE = (PARK_Z - (dome.z + dome.drumH + 0.5)) / dome.domeH;
    const k = Math.cos(Math.asin(sinE));
    const inGlass = ([x, y]: V2) =>
      ((x - dome.x) / ((x < dome.x ? dome.aft! : dome.fore!) * k)) ** 2 +
        (y / (dome.radius * k)) ** 2 <
      1;
    for (const p of area("deck-16").outline)
      expect([p, inGlass(p)]).toEqual([p, false]);
    const tip = dome.x - dome.aft! * k;
    expect(tip - ICON_DECK16_X[1]).toBeGreaterThan(0.5);
    expect(tip - ICON_DECK16_X[1]).toBeLessThan(1.5);
  });

  it("blocks the pool deck's house, and the pools, hot tubs, loungers, funnels, signs, mast and radomes on its roof", () => {
    const block = (recipe.blocks ?? []).find((b) => b.id === "pool-deck")!;
    for (const x of [block.x0 + 0.5, 0, block.x1 - 0.5])
      for (const y of [0, block.halfWidth! - 0.3, -block.halfWidth! + 0.3])
        expect([x, y, hit("deck-16", x, y)]).toEqual([x, y, true]);
    expect(ICON_HOUSE).toEqual({
      fromX: block.x0,
      toX: block.x1,
      halfWidth: block.halfWidth,
    });
    const roofZ = deckZ(18) + 0.06;
    const onRoof = boxes.filter(
      (b) =>
        Math.abs(b.c[2] - roofZ) < 0.01 &&
        (b.color === ICON_POOL || b.size[2] <= 0.12)
    );
    expect(onRoof).toHaveLength(6);
    for (const b of onRoof)
      for (const [dx, dy] of [
        [0, 0],
        [0.45, 0.45],
        [-0.45, -0.45],
        [0.45, -0.45],
      ]) {
        const x = b.c[0] + dx * b.size[0];
        const y = b.c[1] + dy * b.size[1];
        expect([x, y, hit("sun-deck", x, y)]).toEqual([x, y, true]);
      }
    const [f] = recipe.funnels;
    for (const s of [1, -1]) {
      const fy = s * f.twinY!;
      for (const [x, y] of [
        [f.x, fy],
        [f.x + f.semiA * 0.95, fy],
        [f.x - f.semiA * 0.95, fy],
        [f.x, fy + f.semiB * 0.95],
        [f.x, fy - f.semiB * 0.95],
      ])
        expect([x, y, hit("sun-deck", x, y)]).toEqual([x, y, true]);
    }
    const fins = boxes.filter((b) => b.size[1] === 0.6 && b.size[0] > 10);
    expect(fins).toHaveLength(2);
    for (const b of fins)
      for (const dx of [-5.5, 0, 5.5])
        expect(hit("sun-deck", b.c[0] + dx, b.c[1])).toBe(true);
    const [mast] = recipe.masts;
    for (const y of [1.6, -1.6]) expect(hit("sun-deck", mast.x, y)).toBe(true);
    expect(recipe.radomes).toHaveLength(4);
    for (const d of recipe.radomes!)
      expect(hit("sun-deck", d.p[0], d.p[1])).toBe(true);
  });

  it("blocks the water park's slides wherever they come under head height, their towers, the pool and Thrill Island's legs", () => {
    const slides = recipe.slides!.filter((s) => s.color !== ICON_ARCH_COLOR);
    expect(slides).toHaveLength(8);
    const d16 = area("deck-16");
    let low = 0;
    for (const s of slides)
      for (let i = 0; i < s.points.length; i += 1) {
        const a = s.points[i];
        const b = s.points[Math.min(i + 1, s.points.length - 1)];
        for (const u of [0, 0.5]) {
          const p: V2 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
          const z = a[2] + (b[2] - a[2]) * u - PARK_Z;
          if (z >= ICON_LOW_TUBE_M || !pointInPolygon(p, d16.outline)) continue;
          low += 1;
          expect([p, z, hit("deck-16", p[0], p[1])]).toEqual([p, z, true]);
        }
      }
    expect(low).toBeGreaterThan(30);
    const legH = (b: { size: readonly number[] }) => b.size[2] > 9;
    const towers = boxes.filter((b) => b.size[0] === 2.2 && b.size[2] === 8.6);
    expect(towers).toHaveLength(6);
    for (const b of towers) expect(hit("deck-16", b.c[0], b.c[1])).toBe(true);
    const legs = boxes.filter((b) => b.size[0] === 0.5 && legH(b));
    expect(legs).toHaveLength(6);
    for (const b of legs) expect(hit("deck-16", b.c[0], b.c[1])).toBe(true);
    const parkPool = boxes.find(
      (b) => b.color === ICON_POOL && Math.abs(b.c[2] - (PARK_Z + 0.07)) < 0.01
    )!;
    expect(hit("deck-16", parkPool.c[0], parkPool.c[1])).toBe(true);
  });

  it("blocks the stern towers' FlowRider, pool and loungers", () => {
    const tops = boxes.filter(
      (b) =>
        b.c[0] < -150 &&
        b.c[2] > PARK_Z &&
        b.c[2] < PARK_Z + 0.2 &&
        Math.abs(b.c[1]) > 10
    );
    expect(tops.length).toBeGreaterThanOrEqual(3);
    for (const b of tops)
      for (const [dx, dy] of [
        [0, 0],
        [0.45, 0.45],
        [-0.45, -0.45],
      ]) {
        const x = b.c[0] + dx * b.size[0];
        const y = b.c[1] + dy * b.size[1];
        expect([x, y, hit("deck-16", x, y)]).toEqual([x, y, true]);
      }
  });

  it("puts her boats and liferaft racks on the boat deck, a promenade inboard of them, every boat boardable from it", () => {
    expect(recipe.boats).toHaveLength(36);
    for (const b of recipe.boats) {
      const id = b.side === "port" ? "boat-deck-p" : "boat-deck-s";
      expect([b.index, hit(id, b.x, b.y)]).toEqual([b.index, true]);
      const tagged = map.blockers.find(
        (k) => k.kind === "box" && k.boat === b.index
      );
      expect(tagged?.area).toBe(id);
    }
    for (const d of recipe.davits) {
      const id = d.footY > 0 ? "boat-deck-p" : "boat-deck-s";
      const y = Math.sign(d.footY) * (Math.abs(d.footY) - 0.2);
      expect([d.x, hit(id, d.x, y)]).toEqual([d.x, true]);
    }
    const z5 = deckZ(5);
    const rafts = recipe.canisters!.filter((c) => Math.abs(c.c[2] - z5) < 2);
    expect(rafts.length).toBeGreaterThan(0);
    for (const c of rafts) {
      const id = c.c[1] > 0 ? "boat-deck-p" : "boat-deck-s";
      expect(hit(id, c.c[0], c.c[1])).toBe(true);
    }
    // At every boat, a body fits between the recess wall and the boat, and
    // standing there it can climb in (its inboard side is in reach, from
    // the boat deck's floor only).
    for (const b of recipe.boats) {
      const id = b.side === "port" ? "boat-deck-p" : "boat-deck-s";
      const s = b.side === "port" ? 1 : -1;
      const spot = boatSpot(b);
      const stand: V2 = [b.x, spot.y - s * 1.0];
      expect([b.index, fits(area(id), stand)]).toEqual([b.index, true]);
      const floor = floorZ(map, id, b.x, icon, stand[1]);
      expect(nearestBoardable(stand[0], stand[1], [spot], 3, floor)).toBe(
        b.index
      );
      const roof = floorZ(map, "deck-16", b.x, icon);
      expect(nearestBoardable(stand[0], stand[1], [spot], 3, roof)).toBeNull();
    }
  });

  it("puts every blocker's middle, stair end, spot and the spawn on clear deck", () => {
    for (const b of map.blockers) {
      const c =
        b.kind === "circle"
          ? b.at
          : ([(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2] as const);
      expect([b, pointInPolygon(c, area(b.area).outline)]).toEqual([b, true]);
    }
    const stands = [
      ...map.stairs.flatMap((s) => [s.from, s.to]),
      ...ICON_SPOTS.map((s) => ({ area: s.area, at: s.at })),
      { area: map.spawn.area, at: map.spawn.at },
    ];
    for (const e of stands)
      expect([e, fits(area(e.area), e.at)]).toEqual([e, true]);
    expect(map.spawn.area).toBe("sun-deck");
    // By the big pool.
    expect(map.spawn.at[0]).toBeLessThan(-51);
    expect(map.spawn.at[0]).toBeGreaterThan(-60);
  });

  it("joins decks of different heights with stairs, and reaches every deck from the spawn", () => {
    for (const s of map.stairs) {
      const dz =
        floorZ(map, s.to.area, s.to.at[0], icon) -
        floorZ(map, s.from.area, s.from.at[0], icon);
      expect([s.id, Math.abs(dz) > 1]).toEqual([s.id, true]);
    }
    const seen = new Set([map.spawn.area]);
    for (let grew = true; grew;) {
      grew = false;
      for (const s of map.stairs)
        if (seen.has(s.from.area) !== seen.has(s.to.area)) {
          seen.add(s.from.area).add(s.to.area);
          grew = true;
        }
    }
    expect([...seen].sort()).toEqual(map.areas.map((a) => a.id).sort());
  });

  it("lets a body round every slide, leg and pool: each deck is one piece, every stair end, spot and the water park in it", () => {
    const stands = [
      ...map.stairs.flatMap((s) => [s.from, s.to]),
      ...ICON_SPOTS.map((s) => ({ area: s.area, at: s.at })),
      { area: map.spawn.area, at: map.spawn.at },
      // The water park's corners and middle, each tower's top, the strips.
      ...(
        [
          [-148, 25],
          [-148, -25],
          [-128, 0],
          [-138, 2],
          [-118, -14],
          [-170, 28],
          [-174, -20],
          [-160, -28.5],
          [0, 29],
          [0, -29],
          [72, 0],
        ] as V2[]
      ).map((at) => ({ area: "deck-16", at })),
    ];
    for (const a of map.areas) {
      const [main, ...rest] = pieces(a);
      // Nothing walled off but a sliver (under a square metre).
      for (const p of rest)
        expect([a.id, p[0], p.length * 0.0625 < 1]).toEqual([a.id, p[0], true]);
      const inMain = (p: V2) =>
        main.some(
          (c) => Math.abs(c[0] - p[0]) <= 0.25 && Math.abs(c[1] - p[1]) <= 0.25
        );
      for (const e of stands.filter((s) => s.area === a.id))
        expect([e, inMain(e.at)]).toEqual([e, true]);
    }
  });

  it("walks the boat deck's promenade end to end without taking a stair", () => {
    const pose: BodyPose = {
      part: "whole",
      x: 0,
      y: 0,
      z: -9,
      pitch: 0,
      roll: 0,
      yaw: 0,
    };
    const ctx: StepContext = {
      map,
      spec: icon,
      pose,
      breakX: null,
      seaZ: () => -1000,
    };
    for (const s of [1, -1] as const) {
      const id = s > 0 ? "boat-deck-p" : "boat-deck-s";
      const midY = (x: number) => s * (iconDeckEdge(x) - (6.6 + 4.55) / 2);
      let w: WalkerState = {
        part: "whole",
        area: id,
        x: -136,
        y: midY(-136),
        yaw: 0,
      };
      for (let i = 0; i < 60 * 70 && w.x < 104; i += 1) {
        const aim = Math.atan2(midY(w.x + 3) - w.y, 3);
        const r = stepWalker(
          { ...w, yaw: aim },
          { forward: 1, strafe: 0, lookDx: 0, lookDy: 0 },
          ctx,
          1 / 60
        );
        w = r.state;
        expect([id, i, w.area, r.via]).toEqual([id, i, id, undefined]);
      }
      expect(w.x).toBeGreaterThan(104);
    }
  });

  it("leans as the Poseidon does, and ends the walk at 30° (her wave)", () => {
    expect(map.heelFeel).toBe(true);
    expect(map.eyesShipUp).toBe(true);
    expect(map.swimAroundSuperstructure).toBe(true);
    expect(map.walkEndsAtHeelDeg).toBe(30);
  });

  it("never leaves an outline or gets held in a corner (a seeded random walk from every stair end and the water park)", () => {
    const pose: BodyPose = {
      part: "whole",
      x: 0,
      y: 0,
      z: -9,
      pitch: 0,
      roll: 0,
      yaw: 0,
    };
    const ctx: StepContext = {
      map,
      spec: icon,
      pose,
      breakX: null,
      seaZ: () => -1000,
    };
    let seed = 7;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const starts = [
      ...map.areas.map((a) =>
        map.stairs
          .flatMap((st) => [st.from, st.to])
          .find((e) => e.area === a.id)!
      ),
      // Among the slides, and on each stern tower.
      { area: "deck-16", at: [-128, 0] as V2 },
      { area: "deck-16", at: [-138, 2] as V2 },
      { area: "deck-16", at: [-170, 28] as V2 },
      { area: "deck-16", at: [-168, -13] as V2 },
    ];
    for (const start of starts) {
      let w: WalkerState = {
        part: "whole",
        area: start.area,
        x: start.at[0],
        y: start.at[1],
        yaw: 0,
      };
      let input = { forward: 1, strafe: 0, lookDx: 0, lookDy: 0 };
      let stuck = 0;
      for (let i = 0; i < 60 * 20; i += 1) {
        if (i % 30 === 0)
          input = {
            forward: rnd() * 2 - 1,
            strafe: rnd() * 2 - 1,
            lookDx: (rnd() * 2 - 1) * 200,
            lookDy: 0,
          };
        const r = stepWalker(w, input, ctx, 1 / 60);
        input = { ...input, lookDx: 0 };
        const moved = Math.hypot(r.state.x - w.x, r.state.y - w.y);
        w = r.state;
        expect([
          start.at,
          i,
          pointInPolygon([w.x, w.y], area(w.area).outline),
        ]).toEqual([start.at, i, true]);
        expect(r.inWater).toBeNull();
        stuck = moved < 1e-4 ? stuck + 1 : 0;
        expect([start.at, i, stuck < 60 * 3]).toEqual([start.at, i, true]);
      }
    }
  });
});
