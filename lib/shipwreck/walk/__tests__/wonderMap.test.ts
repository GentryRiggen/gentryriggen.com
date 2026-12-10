import { createHullSurface } from "@/components/shipwreck/model/hullSurface";
import {
  WONDER_ABYSS_COLORS,
  WONDER_AQUA_POOL,
  WONDER_ARCH,
  WONDER_DIVE,
  WONDER_GLASS_BALCONY,
  WONDER_SEATS,
  wonderRecipe,
} from "@/components/shipwreck/model/wonderRecipe";
import { boatSpot, nearestBoardable } from "../../boatRide";
import { signedArea } from "../../interior/kit";
import { WONDER_PLACES } from "../../places";
import type { BodyPose } from "../../sim/track";
import {
  AQUATHEATER,
  BOARDWALK,
  CENTRAL_PARK,
  ULTIMATE_ABYSS,
  WONDER_MAX_BEAM,
  WONDER_SUPERSTRUCTURE,
  wonder,
  wonderDeckZ,
} from "../../ships/wonder";
import {
  WONDER_AFT_END,
  WONDER_SLOT,
  WONDER_SLOT_FWD,
} from "../../ships/wonderLayout";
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
import {
  WONDER_LOW_TUBE_M,
  WONDER_SPOTS,
  WONDER_WALK,
  wonderDeckEdge,
  wonderDrumX,
} from "../wonderDecks";

const map = WONDER_WALK;
const area = (id: string) => map.areas.find((a) => a.id === id)!;
const recipe = wonderRecipe(wonder);
const boxes = recipe.boxes ?? [];
const block = (id: string) => recipe.blocks!.find((b) => b.id === id)!;
const Z5 = wonderDeckZ(5);
const Z7 = wonderDeckZ(7);
const Z8 = wonderDeckZ(8);
const hit = (id: string, x: number, y: number) =>
  insideBlocker(map, id, [x, y], 0);
const near = (a: number, b: number, tol = 0.011) => Math.abs(a - b) < tol;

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
 * `step` m (4-connected): each piece's cells, biggest first.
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
  spec: wonder,
  pose,
  breakX: null,
  seaZ: () => -1000,
};
const still = { forward: 0, strafe: 0, lookDx: 0, lookDy: 0 };
/** Walks `secs` seconds at a fixed heading, from w. */
function walk(w: WalkerState, yaw: number, secs: number): WalkerState {
  let s: WalkerState = { ...w, yaw };
  for (let i = 0; i < secs * 60; i += 1)
    s = stepWalker(s, { ...still, forward: 1 }, ctx, 1 / 60).state;
  return s;
}
const at = (id: string, x: number, y: number): WalkerState => ({
  part: "whole",
  area: id,
  x,
  y,
  yaw: 0,
});

describe("the Wonder of the Seas's walk map", () => {
  it("is hers, open decks only (no rooms yet)", () => {
    expect(walkMapFor("wonder")).toBe(map);
    expect(interiorFor("wonder")).toBeNull();
    expect(spotsFor("wonder")).toBe(WONDER_SPOTS);
    expect(map.ship).toBe("wonder");
    expect(map.areas.map((a) => a.id)).toEqual([
      "central-park",
      "boardwalk",
      "aqua-seats",
      "aquatheater",
      "boat-deck-p",
      "boat-deck-s",
    ]);
    expect(WONDER_SPOTS.map((s) => s.label)).toEqual([
      "Central Park",
      "The Boardwalk",
      "AquaTheater",
      "Lifeboats",
    ]);
  });

  it("has her data follow the model: the park to the slot's end wall, the Boardwalk on deck 7's top, the pool on deck 5", () => {
    expect(CENTRAL_PARK.toX).toBe(WONDER_SLOT_FWD);
    expect(block("park-end").x0).toBe(CENTRAL_PARK.toX);
    expect(block("deck-7-park").x0).toBe(CENTRAL_PARK.fromX);
    expect(block("deck-7-park").x1).toBe(CENTRAL_PARK.toX);
    expect(area("central-park").deck).toBe(CENTRAL_PARK.deck);
    expect(area("boardwalk").deck).toBe(BOARDWALK.deck);
    expect(area("aquatheater").deck).toBe(AQUATHEATER.poolDeck);
    // The X-ray's AquaTheater measures the water from the pool's floor.
    const aqua = WONDER_PLACES.aquatheater;
    expect(aqua.floorZ).toBe(wonderDeckZ(Number(AQUATHEATER.poolDeck)));
    expect(aqua.at[2]).toBeGreaterThan(aqua.floorZ);
    expect(ULTIMATE_ABYSS.footDeck).toBe(BOARDWALK.deck);
    // The lawn's top is deck 8; the Boardwalk's floor deck 7's top.
    const park = block("deck-7-park");
    expect(near(Z7 + park.h, Z8)).toBe(true);
    const slab = block("boardwalk");
    expect(near(Z7 + (slab.dz ?? 0) + slab.h, Z7)).toBe(true);
    const aft = block("deck-5-aft");
    expect(near(Z5 + aft.h, Z7)).toBe(true);
    // Every place still sits over her hull, under her funnels' tops.
    expect(CENTRAL_PARK.toX).toBeLessThan(
      WONDER_SUPERSTRUCTURE.find((b) => b.id === "upper")!.toX
    );
  });

  it("draws her deck edge as the model's hull does", () => {
    const hull = createHullSurface(wonder);
    for (let x = -183; x <= 176; x += 2)
      expect([
        x,
        Math.abs(wonderDeckEdge(x) - hull.topHalfBreadth(x)) < 0.2,
      ]).toEqual([x, true]);
  });

  it("lays areas on her decks, inside her beam, counter-clockwise", () => {
    const decks = wonder.decks.map((d) => d.name);
    for (const a of map.areas) {
      expect(decks).toContain(a.deck);
      expect(signedArea(a.outline)).toBeGreaterThan(0);
      for (const [x, y] of a.outline) {
        expect(Math.abs(y)).toBeLessThanOrEqual(WONDER_MAX_BEAM / 2);
        expect(x).toBeGreaterThan(wonder.stations[0].x);
      }
    }
    expect(area("central-park").deck).toBe("8");
    expect(area("boardwalk").deck).toBe("7");
    expect(area("aquatheater").deck).toBe("5");
    expect(area("boat-deck-s").deck).toBe("5");
  });

  it("keeps the park and the Boardwalk inside the slot: the balcony glass and the shop fronts are walls, never rails", () => {
    // The inner balconies' glass on deck 8 (the park's level).
    const glass = boxes.filter(
      (b) =>
        b.color === WONDER_GLASS_BALCONY &&
        near(b.c[2], Z8 + 0.55) &&
        Math.abs(b.c[1]) < WONDER_SLOT + 1
    );
    expect(glass.length).toBeGreaterThan(0);
    const glassIn = Math.min(
      ...glass.map((b) => Math.abs(b.c[1]) - b.size[1] / 2)
    );
    // The shops' fronts: deck 7's after tier, open over the slot.
    const shops = block("deck-7-aft");
    const shopIn = shops.halfWidth! - shops.strip!;
    for (const [id, wallY] of [
      ["central-park", glassIn],
      ["boardwalk", shopIn],
    ] as const) {
      const a = area(id);
      expect(a.wallEdges).toHaveLength(a.outline.length);
      for (const [x, y] of a.outline)
        expect([id, x, y, Math.abs(y) < wallY]).toEqual([id, x, y, true]);
    }
    // The park between the step and the slot's end wall; the Boardwalk
    // from the AquaTheater's roof to the step, over its floor.
    const xs = (id: string) => area(id).outline.map((p) => p[0]);
    expect(Math.min(...xs("central-park"))).toBeGreaterThan(CENTRAL_PARK.fromX);
    expect(Math.max(...xs("central-park"))).toBeLessThan(block("park-end").x0);
    expect(Math.min(...xs("boardwalk"))).toBeGreaterThan(
      block("deck-5-aft").x0
    );
    expect(Math.max(...xs("boardwalk"))).toBeLessThan(block("boardwalk").x1);
    // Walking hard at either side for ten seconds: never past the wall,
    // never off the Boardwalk.
    for (const yaw of [Math.PI / 2, -Math.PI / 2]) {
      const w = walk(at("boardwalk", -98, 0), yaw, 10);
      expect(w.area).toBe("boardwalk");
      expect(Math.abs(w.y)).toBeLessThan(shopIn - WALK_RADIUS_M + 0.01);
    }
  });

  it("rails only her sides and stern aft of the wings over the sea; the AquaTheater's wings, its wall and the seats are walls", () => {
    for (const id of ["aquatheater", "aqua-seats"]) {
      const a = area(id);
      const walls = new Set(a.wallEdges);
      for (let i = 0; i < a.outline.length; i += 1) {
        const p = a.outline[i];
        const q = a.outline[(i + 1) % a.outline.length];
        const mx = (p[0] + q[0]) / 2;
        const my = Math.abs((p[1] + q[1]) / 2);
        const sea =
          id === "aquatheater" &&
          mx < WONDER_AFT_END + 0.01 &&
          (wonderDeckEdge(mx) - my < 0.3 ||
            (p[0] === q[0] && mx < WONDER_AFT_END - 1));
        expect([id, i, walls.has(i)]).toEqual([id, i, !sea]);
      }
    }
    // The boat deck: only her rail is over the sea.
    for (const id of ["boat-deck-p", "boat-deck-s"]) {
      const bd = area(id);
      const bw = new Set(bd.wallEdges);
      for (let i = 0; i < bd.outline.length; i += 1) {
        const p = bd.outline[i];
        const q = bd.outline[(i + 1) % bd.outline.length];
        const mx = (p[0] + q[0]) / 2;
        const atRail =
          wonderDeckEdge(mx) - Math.abs((p[1] + q[1]) / 2) < 0.3 &&
          p[0] !== q[0];
        expect([id, i, bw.has(i)]).toEqual([id, i, !atRail]);
      }
    }
  });

  it("walks the seats as their rows step: inside the roof's glass band, its floor at each row's inner corner, down to the pool's floor", () => {
    const seats = boxes
      .filter((b) => b.color === WONDER_SEATS)
      .sort((p, q) => p.c[0] - q.c[0]);
    expect(seats).toHaveLength(10);
    const a = area("aqua-seats");
    const [roof] = recipe.ballrooms!.filter((b) => b.x < -100);
    expect(near(roof.z, Z7)).toBe(true);
    // Inside the drum (from deck 7 up), and over the seats.
    for (const [x, y] of a.outline) {
      const inDrum =
        x <= roof.x ||
        ((x - roof.x) / roof.fore!) ** 2 + (y / roof.radius) ** 2 < 1;
      expect([x, y, inDrum]).toEqual([x, y, true]);
      expect(Math.abs(y)).toBeLessThanOrEqual(seats[0].size[1] / 2);
      expect(x).toBeGreaterThanOrEqual(seats[0].c[0] - seats[0].size[0] / 2);
    }
    expect(wonderDrumX(0)).toBeLessThan(roof.x + roof.fore!);
    // Each row's floor at its forward (inner) corner is its top; nowhere
    // more than a row's rise under it, never over it.
    for (const b of seats) {
      const top = b.c[2] + b.size[2] / 2;
      const x0 = b.c[0] - b.size[0] / 2;
      const x1 = b.c[0] + b.size[0] / 2;
      if (x1 < wonderDrumX(0)) {
        expect(near(floorZ(map, "aqua-seats", x1, wonder, 0), top)).toBe(true);
      }
      for (const u of [0.05, 0.5, 0.95]) {
        const x = x0 + (x1 - x0) * u;
        if (x > wonderDrumX(0)) continue;
        const f = floorZ(map, "aqua-seats", x, wonder, 0);
        expect(f).toBeLessThanOrEqual(top + 0.01);
        expect(top - f).toBeLessThan(0.6);
      }
    }
    // The foot meets the floor at its height (the seam).
    const foot = Math.min(...a.outline.map((p) => p[0]));
    expect(near(floorZ(map, "aqua-seats", foot, wonder, 0), Z5)).toBe(true);
    expect(floorZ(map, "aquatheater", foot, wonder)).toBe(Z5);
    // The seam is the seats' foot, edge to edge.
    expect(map.seams).toHaveLength(1);
    const [seam] = map.seams!;
    for (const p of seam.at) expect(p[0]).toBe(foot);
  });

  it("blocks Central Park's hedges and trunks, never its path", () => {
    const hedges = boxes.filter(
      (b) =>
        b.size[0] === 8 && b.size[1] === 0.8 && near(b.c[2], Z8 + 0.45, 0.01)
    );
    expect(hedges.length).toBeGreaterThan(10);
    for (const b of hedges)
      for (const dx of [-3.8, 0, 3.8]) {
        const x = Math.min(b.c[0] + dx, WONDER_SLOT_FWD - 0.5);
        expect([x, b.c[1], hit("central-park", x, b.c[1])]).toEqual([
          x,
          b.c[1],
          true,
        ]);
      }
    const trunks = boxes.filter(
      (b) =>
        b.size[0] === 0.5 &&
        b.size[1] === 0.5 &&
        b.c[2] > Z8 &&
        b.c[2] < Z8 + 3 &&
        b.c[0] > CENTRAL_PARK.fromX
    );
    expect(trunks.length).toBeGreaterThan(40);
    for (const b of trunks)
      expect(hit("central-park", b.c[0], b.c[1])).toBe(true);
    // The path is clear all the way down the park.
    for (let x = CENTRAL_PARK.fromX + 0.5; x < WONDER_SLOT_FWD - 0.5; x += 0.5)
      expect([x, fits(area("central-park"), [x, 0])]).toEqual([x, true]);
  });

  it("blocks the Boardwalk's carousel, stalls, arch legs and the Abyss's tubes wherever they come under head height", () => {
    const carousel = boxes.find(
      (b) => b.color === 0xffd21f && b.size[0] === 7
    )!;
    for (const [dx, dy] of [
      [0, 0],
      [3.3, 3.3],
      [-3.3, -3.3],
    ])
      expect(hit("boardwalk", carousel.c[0] + dx, carousel.c[1] + dy)).toBe(
        true
      );
    const stalls = boxes.filter(
      (b) => b.size[0] === 4 && b.size[1] === 2.4 && b.size[2] === 2.6
    );
    expect(stalls).toHaveLength(6);
    for (const b of stalls)
      for (const [dx, dy] of [
        [0, 0],
        [1.9, 1.1],
        [-1.9, -1.1],
      ])
        expect(hit("boardwalk", b.c[0] + dx, b.c[1] + dy)).toBe(true);
    const legs = boxes.filter(
      (b) => b.color === WONDER_ARCH && b.size[0] === 0.9
    );
    expect(legs).toHaveLength(2);
    for (const b of legs) expect(hit("boardwalk", b.c[0], b.c[1])).toBe(true);
    const tubes = recipe.slides!.filter((s) =>
      (WONDER_ABYSS_COLORS as readonly number[]).includes(s.color)
    );
    expect(tubes).toHaveLength(2);
    const bw = area("boardwalk");
    let low = 0;
    for (const s of tubes)
      for (let i = 0; i < s.points.length - 1; i += 1) {
        const a = s.points[i];
        const b = s.points[i + 1];
        for (const u of [0, 0.5, 1]) {
          const p: V2 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
          const z = a[2] + (b[2] - a[2]) * u - Z7;
          if (z >= WONDER_LOW_TUBE_M || !pointInPolygon(p, bw.outline))
            continue;
          low += 1;
          expect([p, z, hit("boardwalk", p[0], p[1])]).toEqual([p, z, true]);
        }
      }
    expect(low).toBeGreaterThan(5);
  });

  it("blocks the AquaTheater's pool, diving towers and roof posts", () => {
    const pool = boxes.find((b) => b.color === WONDER_AQUA_POOL)!;
    const rim = boxes.find(
      (b) =>
        near(b.c[0], pool.c[0]) &&
        b.size[0] > pool.size[0] &&
        b.size[1] > pool.size[1] &&
        near(b.c[2], Z5 + b.size[2] / 2)
    )!;
    expect(rim).toBeDefined();
    for (const [dx, dy] of [
      [0, 0],
      [0.49, 0.49],
      [-0.49, -0.49],
      [0.49, -0.49],
      [-0.49, 0.49],
    ])
      expect(
        hit(
          "aquatheater",
          rim.c[0] + dx * rim.size[0],
          rim.c[1] + dy * rim.size[1]
        )
      ).toBe(true);
    const diveLegs = boxes.filter(
      (b) => b.color === WONDER_DIVE && b.size[0] === 0.3
    );
    expect(diveLegs).toHaveLength(8);
    for (const b of diveLegs)
      expect(hit("aquatheater", b.c[0], b.c[1])).toBe(true);
    const posts = boxes.filter(
      (b) =>
        b.size[0] === 0.6 &&
        b.size[1] === 0.6 &&
        near(b.c[2], Z5 + b.size[2] / 2) &&
        b.c[0] < -150
    );
    expect(posts).toHaveLength(6);
    for (const b of posts)
      for (const [dx, dy] of [
        [0, 0],
        [0.25, 0.25],
        [-0.25, -0.25],
      ])
        expect(hit("aquatheater", b.c[0] + dx, b.c[1] + dy)).toBe(true);
    // The floor's forward wall is the tier under the Boardwalk.
    const xs = area("aquatheater").outline.map((p) => p[0]);
    expect(Math.max(...xs)).toBeLessThan(block("deck-5-aft").x0);
    expect(Math.min(...xs)).toBeGreaterThan(block("deck-2").x0);
    // The wings (decks 5–7) are walls beside it.
    const wings = block("stern-wings");
    for (const x of [wings.x0 + 1, -160, wings.x1 - 1])
      for (const y of [1, -1].map(
        (s) => s * (wonderDeckEdge(x) - wings.strip! + 0.05)
      ))
        expect([
          x,
          y,
          pointInPolygon([x, y], area("aquatheater").outline),
        ]).toEqual([x, y, false]);
  });

  it("never lets a walker into the AquaTheater's pool", () => {
    const rim = boxes.find((b) => b.color === WONDER_AQUA_POOL)!;
    const pool = {
      x0: rim.c[0] - rim.size[0] / 2,
      x1: rim.c[0] + rim.size[0] / 2,
      y: rim.size[1] / 2,
    };
    for (const [x, y, yaw] of [
      [-174.45, 0, Math.PI],
      [-178, 9.0, -Math.PI / 2],
      [-180, -12, Math.PI / 2],
      [-178, 12, Math.PI * 0.75],
    ] as const) {
      let w = at("aquatheater", x, y);
      w = walk(w, yaw, 6);
      expect(w.area).toBe("aquatheater");
      const inPool = w.x > pool.x0 && w.x < pool.x1 && Math.abs(w.y) < pool.y;
      expect([x, y, w.x, w.y, inPool]).toEqual([x, y, w.x, w.y, false]);
    }
  });

  it("puts her boats and liferaft racks on the boat deck, a promenade inboard of them, every boat boardable from it", () => {
    expect(recipe.boats).toHaveLength(18);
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
    const rafts = recipe.canisters!.filter((c) => Math.abs(c.c[2] - Z5) < 2);
    expect(rafts.length).toBeGreaterThan(0);
    for (const c of rafts) {
      const id = c.c[1] > 0 ? "boat-deck-p" : "boat-deck-s";
      expect(hit(id, c.c[0], c.c[1])).toBe(true);
    }
    for (const b of recipe.boats) {
      const id = b.side === "port" ? "boat-deck-p" : "boat-deck-s";
      const s = b.side === "port" ? 1 : -1;
      const spot = boatSpot(b);
      const stand: V2 = [b.x, spot.y - s * 0.75];
      expect([b.index, fits(area(id), stand)]).toEqual([b.index, true]);
      const floor = floorZ(map, id, b.x, wonder, stand[1]);
      expect(nearestBoardable(stand[0], stand[1], [spot], 3, floor)).toBe(
        b.index
      );
      // Never from the Boardwalk two decks over it.
      const over = floorZ(map, "boardwalk", b.x, wonder);
      expect(nearestBoardable(stand[0], stand[1], [spot], 3, over)).toBeNull();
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
      ...WONDER_SPOTS.map((s) => ({ area: s.area, at: s.at })),
      { area: map.spawn.area, at: map.spawn.at },
    ];
    for (const e of stands)
      expect([e, fits(area(e.area), e.at)]).toEqual([e, true]);
    // On the path in Central Park.
    expect(map.spawn.area).toBe("central-park");
    expect(Math.abs(map.spawn.at[1])).toBeLessThan(1.3);
  });

  it("joins decks with stairs (the steps under the arch 2.9 m, the door through the roof's glass band) and the seats' foot, reaching every deck from the spawn", () => {
    for (const s of map.stairs) {
      const dz =
        floorZ(map, s.to.area, s.to.at[0], wonder, s.to.at[1]) -
        floorZ(map, s.from.area, s.from.at[0], wonder, s.from.at[1]);
      if (s.id === "aqua-door") {
        // Through the glass band onto the top rows: a short step down.
        expect(dz).toBeLessThan(0);
        expect(dz).toBeGreaterThan(-1);
      } else expect([s.id, Math.abs(dz) > 1]).toEqual([s.id, true]);
    }
    const steps = map.stairs.find((s) => s.id === "park-steps")!;
    expect(steps.from.area).toBe("boardwalk");
    expect(steps.to.area).toBe("central-park");
    const links = [
      ...map.stairs.map((s) => [s.from.area, s.to.area]),
      ...(map.seams ?? []).map((s) => [s.a, s.b]),
    ];
    const seen = new Set([map.spawn.area]);
    for (let grew = true; grew;) {
      grew = false;
      for (const [a, b] of links)
        if (seen.has(a) !== seen.has(b)) {
          seen.add(a).add(b);
          grew = true;
        }
    }
    expect([...seen].sort()).toEqual(map.areas.map((a) => a.id).sort());
  });

  it("lets a body round every tree, stall, tube and post: each deck is one piece, every stair end and spot in it", () => {
    const stands = [
      ...map.stairs.flatMap((s) => [s.from, s.to]),
      ...WONDER_SPOTS.map((s) => ({ area: s.area, at: s.at })),
      { area: map.spawn.area, at: map.spawn.at },
      // The park's corners, the Boardwalk round the Abyss's foot, the
      // AquaTheater's aisles, the strip in front of the pool and its sides.
      ...(
        [
          [-39, 8],
          [47, -8],
          [30, 7.5],
        ] as V2[]
      ).map((a) => ({ area: "central-park", at: a })),
      ...(
        [
          [-147, 7],
          [-147, -7],
          [-134, 0],
          [-134, 7],
          [-134, -7],
        ] as V2[]
      ).map((a) => ({ area: "boardwalk", at: a })),
      ...(
        [
          [-174.45, 0],
          [-160, 13],
          [-160, -13],
          [-182, 15],
          [-182, -15],
        ] as V2[]
      ).map((a) => ({ area: "aquatheater", at: a })),
    ];
    for (const a of map.areas) {
      const [main, ...rest] = pieces(a);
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

  it("walks from the park down the steps under the arch to the Boardwalk, aft through the roof's door, down the seats to the pool", () => {
    let w: WalkerState = {
      part: "whole",
      area: map.spawn.area,
      x: map.spawn.at[0],
      y: map.spawn.at[1],
      yaw: map.spawn.yaw,
    };
    // Aft down the path, down the steps.
    w = walk(w, Math.PI, 4);
    expect(w.area).toBe("boardwalk");
    expect(w.x).toBeLessThan(-41);
    // Down the Boardwalk's port side (clear of the carousel and stalls) to
    // its after end, then into the door through the roof's glass band.
    w = walk(at("boardwalk", -146, 5), Math.PI, 0.1);
    w = walk(w, -Math.PI / 2, 1.5);
    w = walk(w, Math.PI, 2);
    expect(w.area).toBe("aqua-seats");
    const top = floorZ(map, w.area, w.x, wonder, w.y);
    // Down the seats and off their foot onto the floor by the pool.
    w = walk(w, Math.PI, 8);
    expect(w.area).toBe("aquatheater");
    expect(top).toBeGreaterThan(Z5 + 3);
    expect(floorZ(map, w.area, w.x, wonder, w.y)).toBe(Z5);
    // And back up again.
    w = walk(w, 0, 3);
    expect(w.area).toBe("aqua-seats");
  });

  it("walks the boat deck's promenade end to end without taking a stair", () => {
    for (const s of [1, -1] as const) {
      const id = s > 0 ? "boat-deck-p" : "boat-deck-s";
      const midY = (x: number) => s * (wonderDeckEdge(x) - (6.6 + 4.95) / 2);
      let w: WalkerState = at(id, -121, midY(-121));
      for (let i = 0; i < 60 * 70 && w.x < 101; i += 1) {
        const aim = Math.atan2(midY(w.x + 3) - w.y, 3);
        const r = stepWalker(
          { ...w, yaw: aim },
          { ...still, forward: 1 },
          ctx,
          1 / 60
        );
        w = r.state;
        expect([id, i, w.area, r.via]).toEqual([id, i, id, undefined]);
      }
      expect(w.x).toBeGreaterThan(101);
    }
  });

  it("leans as the Poseidon does, and ends the walk at 30° (her wave)", () => {
    expect(map.heelFeel).toBe(true);
    expect(map.eyesShipUp).toBe(true);
    expect(map.swimAroundSuperstructure).toBe(true);
    expect(map.walkEndsAtHeelDeg).toBe(30);
  });

  it("never leaves an outline or gets held in a corner (a seeded random walk from every stair end and the AquaTheater)", () => {
    let seed = 11;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const starts = [
      ...map.stairs.flatMap((st) => [st.from, st.to]),
      { area: "boardwalk", at: [-134, 0] as V2 },
      { area: "aqua-seats", at: [-165, 5] as V2 },
      { area: "aquatheater", at: [-174.45, 0] as V2 },
      { area: "aquatheater", at: [-182, 15] as V2 },
      { area: "central-park", at: [20, 7] as V2 },
    ];
    for (const start of starts) {
      let w = at(start.area, start.at[0], start.at[1]);
      let input = { ...still, forward: 1 };
      let stuck = 0;
      for (let i = 0; i < 60 * 15; i += 1) {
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
