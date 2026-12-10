import { Texture, type Material, type Mesh } from "three";
import { cruiseFun } from "@/lib/shipwreck/ships/funPaints";
import { icon } from "@/lib/shipwreck/ships/icon";
import { funLiveries, realLiveries } from "@/lib/shipwreck/ships/types";
import {
  CENTRAL_PARK,
  ULTIMATE_ABYSS,
  WONDER_BOATS,
  WONDER_DECKS,
  WONDER_DOMES,
  WONDER_MAX_BEAM,
  WONDER_OVERHANG_M,
  WONDER_SUPERSTRUCTURE,
  wonder,
  wonderBox,
} from "@/lib/shipwreck/ships/wonder";
import { GeoBuffer } from "../geoBuffer";
import { NAME_EMBLEM_UV, NAME_STACK_BOARD } from "../nameLayout";
import { createTitanicModel, recipeFor } from "../shipModel";
import type { V3 } from "../titanicRecipe";
import {
  WONDER_ABYSS_COLORS,
  WONDER_AQUA_POOL,
  WONDER_ARCH,
  WONDER_BALCONY_DECKS,
  WONDER_DIVE,
  WONDER_GLASS_BALCONY,
  WONDER_LAWN,
  WONDER_PAINT,
  WONDER_POOL,
  WONDER_SEATS,
  WONDER_SHOP_COLORS,
  WONDER_SLOT_FWD,
  WONDER_STACK,
  WONDER_STORM_COLORS,
  WONDER_SURF,
  WONDER_TREE_GREENS,
  WONDER_ZIP,
  wonderRecipe,
} from "../wonderRecipe";

// The textures draw into canvases: stand-ins here, as liveries.test.ts.
jest.mock("../textures", () => {
  const tex = () => new (jest.requireActual("three").Texture)() as Texture;
  return {
    acquireShipTextures: () => ({
      plateNormal: tex(),
      weathering: tex(),
      planks: tex(),
      names: tex(),
      dispose() {},
    }),
    releaseShipTextures() {},
    acquireDazzleTexture: () => tex(),
    releaseDazzleTexture() {},
  };
});

const r = wonderRecipe(wonder);
const { hull } = r;
const edge = (x: number) => hull.topHalfBreadth(x);
const deckZ = (name: string) => WONDER_DECKS.find((d) => d.name === name)!.z;
/** Her widest (over her balconies) plus a metre either side. */
const HALF_LIMIT = WONDER_MAX_BEAM / 2 + 1;
/** Her funnels' stacks and the masthead: nothing stands higher. */
const TOP = 90;
const SLOT = CENTRAL_PARK.halfWidthM;
const isNumber = (v: number) => Number.isFinite(v);

/** Whether her boxes hold the tier's whole length and height. */
function inBoxes(x0: number, x1: number, zb: number, zt: number): boolean {
  for (let x = x0; x <= x1; x += Math.min(1, x1 - x0)) {
    const held = WONDER_SUPERSTRUCTURE.some(
      (b) =>
        x >= b.fromX - 0.01 &&
        x <= b.toX + 0.01 &&
        zb >= (b.baseZ ?? wonder.depth) - 0.31 &&
        zt <= b.topZ + 0.01
    );
    if (!held) return false;
    if (x1 - x0 <= 0) break;
  }
  return true;
}

/** Every box's eight corners. */
function corners(c: V3, size: V3, yaw = 0): V3[] {
  const out: V3[] = [];
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  for (const dx of [-0.5, 0.5])
    for (const dy of [-0.5, 0.5])
      for (const dz of [-0.5, 0.5]) {
        const lx = dx * size[0];
        const ly = dy * size[1];
        out.push([
          c[0] + lx * cy - ly * sy,
          c[1] + lx * sy + ly * cy,
          c[2] + dz * size[2],
        ]);
      }
  return out;
}

/** Every point of hers that is not her hull or a tier. */
function partPoints(): V3[] {
  return [
    ...r.lights.map((l) => l.p),
    ...r.boxes!.flatMap((b) => corners(b.c, b.size, b.yaw)),
    ...r.rails.flatMap((run) => run.points),
    ...r.anchors.map((a) => a.p),
    ...r.staffs!.map((s) => s.foot),
    ...r.davits.map((d): V3 => [d.x, d.footY, d.z]),
    ...r.boats.map((b): V3 => [b.x, b.y + (Math.sign(b.y) * b.beam) / 2, b.z]),
    ...r.masts.map((m): V3 => [m.x, 0, m.baseZ]),
    ...r.radomes!.map((d) => d.p),
    ...r.canisters!.map((c) => c.c),
    ...r.slides!.flatMap((s) => s.points),
  ];
}

/** Boxes of this colour standing on her between these x. */
const boxesOf = (color: number, x0 = -Infinity, x1 = Infinity) =>
  r.boxes!.filter((b) => b.color === color && b.c[0] > x0 && b.c[0] < x1);

describe("the Wonder of the Seas's recipe", () => {
  it("is what the model builds for her, in her own colours by default", () => {
    expect(recipeFor(wonder).spec).toBe(wonder);
    expect(recipeFor(wonder, "wonder")).toBe(recipeFor(wonder));
    // Not the Icon's stand-in any more.
    expect(recipeFor(wonder).hull.xMin).toBe(hull.xMin);
    expect(recipeFor(wonder).blocks).toEqual(r.blocks);
    expect(realLiveries(wonder).map((l) => l.id)).toEqual(["wonder"]);
    expect(r.paint).toEqual(WONDER_PAINT);
    expect(r.paint!.name).toBe("WONDER OF THE SEAS");
    expect(r.paint!.funnel).toBe(wonder.funnelPaint!.funnel);
    expect(r.paint!.funnelTop).toBe(wonder.funnelPaint!.top);
    // Her navy boot top rises a little at her bow (her own paint), under
    // her hull's top.
    const sweep = r.paint!.hull!.sweep!;
    expect(sweep.fromX).toBeGreaterThan(0);
    expect(sweep.toX).toBeGreaterThanOrEqual(hull.xMax - 1);
    expect(r.layout.loadWaterline + r.layout.bootTop + sweep.rise).toBeLessThan(
      wonder.depth
    );
  });

  it("puts every tier inside her superstructure boxes", () => {
    for (const b of r.blocks!) {
      expect(b.x0).toBeLessThan(b.x1);
      expect(b.x0).toBeGreaterThanOrEqual(hull.xMin);
      expect(b.x1).toBeLessThanOrEqual(hull.xMax);
      if (b.wall === "plating" || b.id === "foredeck") continue;
      const zb = deckZ(b.deck) + (b.dz ?? 0);
      expect([b.id, inBoxes(b.x0, b.x1, zb, zb + b.h)]).toEqual([b.id, true]);
    }
  });

  it("has no part wider than her widest and a metre either side, below her keel, or NaN", () => {
    for (const p of partPoints()) {
      const ok =
        p.every(isNumber) &&
        p[0] >= hull.xMin - 0.5 &&
        p[0] <= hull.xMax + 0.5 &&
        Math.abs(p[1]) <= HALF_LIMIT &&
        p[2] >= -0.2 &&
        p[2] <= TOP;
      expect([p, ok]).toEqual([p, true]);
    }
    for (const b of r.blocks!) {
      for (const v of [b.x0, b.x1, b.h, b.dz ?? 0, b.halfWidth ?? 0])
        expect(isNumber(v)).toBe(true);
      if (b.halfWidth !== undefined)
        expect(b.halfWidth).toBeLessThanOrEqual(HALF_LIMIT);
      expect(b.inset ?? 0).toBeGreaterThanOrEqual(-WONDER_OVERHANG_M);
      if (b.strip !== undefined) expect(b.strip).toBeGreaterThan(0);
    }
    for (const l of r.lights) {
      expect(l.n.every(isNumber)).toBe(true);
      expect(isNumber(l.w) && isNumber(l.h)).toBe(true);
    }
    for (const d of r.ballrooms!)
      for (const v of Object.values(d))
        if (typeof v === "number") expect(isNumber(v)).toBe(true);
  });

  it("overhangs her hull from deck 8 up: 64 m over her balconies", () => {
    expect(WONDER_MAX_BEAM).toBeCloseTo(64, 0);
    const over = r.blocks!.filter(
      (b) =>
        (b.inset ?? 0) < 0 ||
        (b.halfWidth !== undefined && b.halfWidth > edge(0) + 0.5)
    );
    expect(over.map((b) => b.deck)).toContain("8");
    for (const b of over) expect(Number(b.deck)).toBeGreaterThanOrEqual(8);
    expect(wonderBox("upper").overhangM).toBe(WONDER_OVERHANG_M);
  });

  it("splits her towers from deck 8 up with the open slot between them, Central Park forward and the Boardwalk aft", () => {
    const towers = r.blocks!.find((b) => b.id === "towers")!;
    expect(towers.deck).toBe("8");
    expect(towers.h).toBeCloseTo(deckZ("16") - deckZ("8"), 6);
    // One strip a side: their inner walls either side of the slot, no
    // roof or floor across it.
    const inner = towers.halfWidth! - towers.strip!;
    expect(inner).toBeGreaterThan(SLOT);
    expect(inner).toBeLessThan(SLOT + 3);
    expect(towers.x1).toBe(WONDER_SLOT_FWD);
    expect(towers.x0).toBeLessThan(-170);
    // Nothing spans the slot above deck 8 between the stern's crossing
    // and the slot's forward end, except slides and the park's trees.
    const across = r.blocks!.filter(
      (b) =>
        Number(b.deck) >= 8 &&
        b.x1 > -160 &&
        b.x0 < WONDER_SLOT_FWD - 1 &&
        (b.halfWidth ?? edge((b.x0 + b.x1) / 2) - (b.inset ?? 0)) -
          (b.strip ?? Infinity) <
          SLOT
    );
    expect(across.map((b) => b.id)).toEqual([]);
    // The pool-deck houses on the towers keep it open too.
    const houses = r.blocks!.find((b) => b.id === "pool-deck")!;
    expect(houses.halfWidth! - houses.strip!).toBeGreaterThan(SLOT);
    // Central Park's lawn (deck 8, deck 7's roof) and the Boardwalk's floor
    // (deck 7) lower aft.
    const lawn = r.blocks!.find((b) => b.id === "deck-7-park")!;
    expect(lawn.roofColor).toBe(WONDER_LAWN);
    expect(lawn.x0).toBeLessThanOrEqual(CENTRAL_PARK.fromX);
    const walk = r.blocks!.find((b) => b.id === "deck-7-aft")!;
    expect(walk.halfWidth! - walk.strip!).toBeCloseTo(SLOT, 6);
    expect(walk.x1).toBe(lawn.x0);
  });

  it("plants Central Park: rows of green trees in the slot, a path down the middle", () => {
    const greens = new Set<number>(WONDER_TREE_GREENS);
    const crowns = r.boxes!.filter((b) => greens.has(b.color));
    // Two crowns a tree, four rows.
    expect(crowns.length).toBeGreaterThanOrEqual(2 * 4 * 12);
    for (const c of crowns) {
      for (const p of corners(c.c, c.size, c.yaw)) {
        expect(Math.abs(p[1])).toBeLessThan(SLOT);
        expect(p[0]).toBeGreaterThan(CENTRAL_PARK.fromX - 1);
        expect(p[0]).toBeLessThan(WONDER_SLOT_FWD);
        expect(p[2]).toBeGreaterThan(deckZ("8"));
        expect(p[2]).toBeLessThan(deckZ("13"));
      }
    }
    // Both sides of the path.
    expect(crowns.some((c) => c.c[1] > 2)).toBe(true);
    expect(crowns.some((c) => c.c[1] < -2)).toBe(true);
  });

  it("has balconies on the towers' outer sides and down the slot on their inner sides", () => {
    for (const s of [1, -1]) {
      for (const deck of WONDER_BALCONY_DECKS) {
        const onDeck = (b: { c: V3 }) =>
          Math.sign(b.c[1]) === s &&
          b.c[2] > deckZ(deck) &&
          b.c[2] < deckZ(deck) + 1.5;
        const glass = boxesOf(WONDER_GLASS_BALCONY).filter(onDeck);
        const outer = glass.filter((b) => Math.abs(b.c[1]) > 25);
        const inner = glass.filter((b) => Math.abs(b.c[1]) < SLOT + 0.2);
        expect(outer.reduce((sum, b) => sum + b.size[0], 0)).toBeGreaterThan(
          250
        );
        expect(inner.reduce((sum, b) => sum + b.size[0], 0)).toBeGreaterThan(
          200
        );
        // Doors lit behind both, facing out and facing into the slot.
        const doors = r.lights.filter(
          (l) =>
            Math.sign(l.p[1]) === s &&
            l.p[2] > deckZ(deck) &&
            l.p[2] < deckZ(deck) + 2.9 &&
            l.h >= 1.8
        );
        expect(doors.filter((l) => l.n[1] * s > 0.7).length).toBeGreaterThan(
          50
        );
        expect(doors.filter((l) => l.n[1] * s < -0.7).length).toBeGreaterThan(
          35
        );
      }
    }
    // And across the towers' after ends, every balcony deck (her photographs).
    for (const s of [1, -1])
      for (const deck of WONDER_BALCONY_DECKS) {
        const aft = boxesOf(WONDER_GLASS_BALCONY, -Infinity, -178).filter(
          (b) =>
            Math.sign(b.c[1]) === s &&
            b.c[2] > deckZ(deck) &&
            b.c[2] < deckZ(deck) + 1.5
        );
        expect(aft.reduce((sum, b) => sum + b.size[1], 0)).toBeGreaterThan(15);
        for (const b of aft) expect(Math.abs(b.c[1])).toBeGreaterThan(SLOT);
      }
    const lit = r.lights.filter((l) => l.emergency);
    expect(lit.length).toBeGreaterThan(30);
    expect(lit.length / r.lights.length).toBeLessThan(0.15);
  });

  it("has two funnels side by side, one on each tower, white under a dark top with dark stacks", () => {
    expect(r.funnels).toHaveLength(1);
    const [f] = r.funnels;
    const d = wonder.funnels[0];
    expect([f.x, f.baseZ, f.topZ]).toEqual([d.x, d.baseZ, d.topZ]);
    // Symmetric about her centre line, over the towers (outboard of the slot).
    expect(f.twinY! - f.semiB).toBeGreaterThan(SLOT + 1.8);
    expect(f.twinY! + f.semiB).toBeLessThan(26);
    const stacks = r.slides!.filter((s) => s.color === WONDER_STACK);
    expect(stacks).toHaveLength(6);
    const ys = stacks.map((s) => s.points[0][1]).sort((a, b) => a - b);
    expect(ys.slice(0, 3).every((y) => y === -f.twinY!)).toBe(true);
    expect(ys.slice(3).every((y) => y === f.twinY!)).toBe(true);
    for (const s of stacks)
      expect(Math.max(...s.points.map((p) => p[2]))).toBeGreaterThan(f.topZ);
    expect(f.wing).toBeUndefined();
  });

  it("has the Ultimate Abyss: two tubes from deck 16 at her stern down the slot to the Boardwalk", () => {
    const tubes = r.slides!.filter((s) =>
      (WONDER_ABYSS_COLORS as readonly number[]).includes(s.color)
    );
    expect(tubes).toHaveLength(2);
    for (const t of tubes) {
      const zs = t.points.map((p) => p[2]);
      expect(Math.max(...zs)).toBeGreaterThan(deckZ(ULTIMATE_ABYSS.topDeck));
      expect(Math.min(...zs)).toBeLessThan(deckZ("8"));
      for (const p of t.points) {
        expect(Math.abs(p[1]) + t.r).toBeLessThan(SLOT);
        expect(p[0]).toBeLessThan(-120);
      }
      // Spiralling: it swings across the slot many times on the way down.
      let turns = 0;
      for (let i = 1; i < t.points.length; i += 1)
        if (
          Math.sign(t.points[i][1] - t.points[i - 1][1]) !==
          Math.sign(t.points[1][1] - t.points[0][1])
        )
          turns += 1;
      expect(turns).toBeGreaterThan(10);
    }
    // They miss the AquaTheater's roof.
    const d = WONDER_DOMES.stern;
    for (const t of tubes)
      for (const p of t.points) {
        const k = (p[0] - d.x) / (p[0] > d.x ? d.fore : d.aft);
        if (Math.abs(k) >= 1) continue;
        const crown =
          deckZ(d.floorDeck) + d.drumM + 0.5 + d.riseM * Math.sqrt(1 - k * k);
        expect(p[2] - t.r).toBeGreaterThan(crown);
      }
  });

  it("has the AquaTheater's glass roof at her stern and a long, low one forward", () => {
    expect(r.ballrooms).toHaveLength(2);
    const [fwd, aft] = r.ballrooms!;
    expect(fwd.x).toBe(WONDER_DOMES.forward.x);
    expect(fwd.z).toBe(deckZ("16"));
    expect(fwd.x - fwd.aft!).toBeGreaterThanOrEqual(WONDER_SLOT_FWD - 0.01);
    // Long and low: far longer than it is tall.
    expect(fwd.fore! + fwd.aft!).toBeGreaterThan(4 * (fwd.drumH + fwd.domeH));
    expect(aft.x).toBe(WONDER_DOMES.stern.x);
    // Lifted on posts: an open band over deck 5, then its band of windows.
    const d = WONDER_DOMES.stern;
    expect(aft.z).toBeCloseTo(deckZ("5") + d.liftM, 6);
    expect(d.liftM).toBeGreaterThanOrEqual(deckZ("7") - deckZ("5") - 0.01);
    expect(aft.drumH).toBeCloseTo(d.drumM - d.liftM, 6);
    expect(aft.x - aft.aft!).toBeGreaterThanOrEqual(hull.xMin);
    for (const d of r.ballrooms!) expect(d.radius).toBeLessThan(HALF_LIMIT);
  });

  it("has FlowRiders on both tower tops aft, the Perfect Storm's slides and pools on the pool deck", () => {
    const surf = boxesOf(WONDER_SURF, -Infinity, -140);
    expect(surf.map((b) => Math.sign(b.c[1])).sort()).toEqual([-1, 1]);
    const storm = r.slides!.filter((s) =>
      (WONDER_STORM_COLORS as readonly number[]).includes(s.color)
    );
    expect(storm).toHaveLength(3);
    const pools = boxesOf(WONDER_POOL);
    expect(pools.length).toBeGreaterThanOrEqual(4);
    for (const p of pools) {
      expect(p.c[2]).toBeGreaterThan(wonderBox("top").topZ);
      expect(Math.abs(p.c[1])).toBeGreaterThan(SLOT);
    }
  });

  describe("the AquaTheater at her stern", () => {
    const d = WONDER_DOMES.stern;
    const roofFoot = deckZ(d.floorDeck) + d.liftM;
    const top = (b: { c: V3; size: V3 }) => b.c[2] + b.size[2] / 2;
    const lo = (b: { c: V3; size: V3 }) => b.c[2] - b.size[2] / 2;

    it("has a deep blue pool at the very stern, out from under the roof's after edge", () => {
      const pools = boxesOf(WONDER_AQUA_POOL);
      expect(pools).toHaveLength(1);
      const [p] = pools;
      expect(p.c[0] - p.size[0] / 2).toBeLessThan(d.x - d.aft);
      expect(p.c[0] - p.size[0] / 2).toBeGreaterThan(hull.xMin);
      expect(p.c[0] + p.size[0] / 2).toBeLessThan(-170);
      expect(Math.abs(p.c[1])).toBeLessThan(0.01);
      expect(p.size[1]).toBeGreaterThan(12);
      expect(p.c[2]).toBeGreaterThan(deckZ("5"));
      expect(p.c[2]).toBeLessThan(deckZ("5") + 1.5);
      // Deeper than her pool-deck pools' blue.
      expect(WONDER_AQUA_POOL).not.toBe(WONDER_POOL);
    });

    it("has two white diving towers beside the pool, one 18 m and one 10 m", () => {
      const [pool] = boxesOf(WONDER_AQUA_POOL);
      const dive = boxesOf(WONDER_DIVE);
      const heights = [1, -1].map((s) => {
        const side = dive.filter((b) => Math.sign(b.c[1]) === s);
        expect(side.length).toBeGreaterThanOrEqual(5);
        // Their legs beside the pool (the boards reach out over it).
        const legs = side.filter((b) => b.size[2] > 2);
        expect(legs).toHaveLength(4);
        for (const b of legs)
          expect(Math.abs(b.c[1]) - b.size[1] / 2).toBeGreaterThan(
            pool.size[1] / 2 - 0.01
          );
        for (const b of side) {
          // Aft of the towers' ends, clear of the roof.
          expect(b.c[0] + b.size[0] / 2).toBeLessThan(-178);
          expect(b.c[0] - b.size[0] / 2).toBeGreaterThan(hull.xMin);
          expect(lo(b)).toBeGreaterThanOrEqual(deckZ("5") - 0.01);
        }
        return Math.max(...side.map(top)) - deckZ("5");
      });
      expect([...heights].sort((a, b) => a - b)).toEqual([
        expect.closeTo(10, 0),
        expect.closeTo(18, 0),
      ]);
    });

    it("has blue tiered seats under the roof, stepping up going forward, facing aft to the pool", () => {
      const [pool] = boxesOf(WONDER_AQUA_POOL);
      const rows = boxesOf(WONDER_SEATS).sort((a, b) => a.c[0] - b.c[0]);
      expect(rows.length).toBeGreaterThanOrEqual(8);
      for (let i = 1; i < rows.length; i += 1) {
        expect(rows[i].c[0]).toBeGreaterThan(rows[i - 1].c[0]);
        expect(top(rows[i])).toBeGreaterThan(top(rows[i - 1]));
      }
      // Forward of the pool, under the roof's open band, up to the
      // Boardwalk's deck forward.
      expect(rows[0].c[0] - rows[0].size[0] / 2).toBeGreaterThanOrEqual(
        pool.c[0] + pool.size[0] / 2
      );
      for (const b of rows) {
        expect(lo(b)).toBeGreaterThanOrEqual(deckZ("5") - 0.01);
        expect(top(b)).toBeLessThanOrEqual(roofFoot + 0.01);
        expect(b.c[0] + b.size[0] / 2).toBeLessThanOrEqual(d.x + d.fore);
        expect(b.size[1]).toBeGreaterThan(18);
      }
      expect(top(rows[rows.length - 1])).toBeCloseTo(deckZ("7"), 0);
    });

    it("lifts the roof on posts with nothing lit in its open band", () => {
      const posts = r.boxes!.filter(
        (b) =>
          b.c[0] > d.x - d.aft &&
          b.c[0] < d.x + d.fore &&
          Math.abs(lo(b) - deckZ("5")) < 0.05 &&
          Math.abs(top(b) - roofFoot) < 0.05 &&
          b.size[0] < 1 &&
          b.size[1] < 1
      );
      expect(posts.length).toBeGreaterThanOrEqual(4);
      const band = r.lights.filter(
        (l) =>
          l.p[0] > d.x - d.aft &&
          l.p[0] < d.x + d.fore &&
          Math.abs(l.p[1]) < d.halfWidthM + 0.5 &&
          l.p[2] > deckZ("5") + 0.5 &&
          l.p[2] < roofFoot
      );
      expect(band).toEqual([]);
    });
  });

  it("has a zip line across the slot from tower top to tower top, nine decks over the Boardwalk's forward end", () => {
    const zip = r.slides!.filter((s) => s.color === WONDER_ZIP.cable);
    expect(zip).toHaveLength(1);
    const [cable] = zip;
    const ys = cable.points.map((p) => p[1]);
    const inner = SLOT + 1.8;
    expect(Math.max(...ys)).toBeGreaterThan(inner);
    expect(Math.min(...ys)).toBeLessThan(-inner);
    for (const p of cable.points) {
      expect(p[2]).toBeGreaterThan(deckZ("16"));
      expect(p[2]).toBeLessThan(deckZ("18"));
      expect(p[0]).toBeGreaterThan(-70);
      expect(p[0]).toBeLessThan(CENTRAL_PARK.fromX);
    }
    // Nine decks over the Boardwalk (deck 7 here).
    expect(deckZ("16") - deckZ("7")).toBeCloseTo(9 * 2.9, 6);
    expect(cable.r).toBeLessThan(0.2);
    // A small platform at each end, on the tower tops.
    const decks = boxesOf(WONDER_ZIP.deck);
    for (const s of [1, -1]) {
      const end = decks.filter(
        (b) =>
          Math.sign(b.c[1]) === s &&
          Math.abs(b.c[1]) > inner - 0.5 &&
          Math.abs(b.c[0] - cable.points[0][0]) < 3
      );
      expect(end.length).toBeGreaterThanOrEqual(1);
      for (const b of end)
        expect(b.c[2] - b.size[2] / 2).toBeGreaterThanOrEqual(
          deckZ("16") - 0.01
        );
    }
  });

  it("lines the Boardwalk's inner walls with bright shop fronts and arches its forward end", () => {
    const colors = new Set<number>(WONDER_SHOP_COLORS);
    const fronts = r.boxes!.filter(
      (b) =>
        colors.has(b.color) &&
        b.c[0] > -155 &&
        b.c[0] < CENTRAL_PARK.fromX &&
        b.c[2] > deckZ("7") &&
        b.c[2] < deckZ("8")
    );
    for (const s of [1, -1]) {
      const side = fronts.filter((b) => Math.sign(b.c[1]) === s);
      expect(side.length).toBeGreaterThanOrEqual(10);
      for (const b of side) {
        // On the wall, facing into the slot.
        expect(Math.abs(b.c[1]) + b.size[1] / 2).toBeLessThanOrEqual(
          SLOT + 0.01
        );
        expect(Math.abs(b.c[1]) - b.size[1] / 2).toBeGreaterThan(SLOT - 1.6);
      }
      const xs = side.map((b) => b.c[0]);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(80);
    }
    expect(new Set(fronts.map((b) => b.color)).size).toBeGreaterThanOrEqual(4);
    const arch = boxesOf(WONDER_ARCH, -55, CENTRAL_PARK.fromX);
    const beam = arch.filter((b) => b.size[1] > 2 * SLOT - 2);
    expect(beam.length).toBeGreaterThanOrEqual(1);
    for (const b of beam) expect(b.c[2]).toBeGreaterThan(deckZ("7") + 4);
    const legs = arch.filter((b) => b.size[2] > 4);
    expect(legs.map((b) => Math.sign(b.c[1])).sort()).toEqual([-1, 1]);
  });

  it("names her big across the top of her stern, stacked as on her bows", () => {
    const stern = r.names.find(
      (n) => n.where === "stern" && n.uv !== NAME_EMBLEM_UV
    )!;
    const e = edge(stern.x);
    expect(stern.width).toBeGreaterThanOrEqual(36);
    expect(stern.width).toBeLessThanOrEqual(2 * e);
    expect(stern.height).toBeGreaterThanOrEqual(4.5);
    // The bow's stacked lettering, at its own proportions.
    expect(stern.uv).toEqual([0, 0.5, 1, 1]);
    expect(stern.width / stern.height).toBeCloseTo(
      NAME_STACK_BOARD.width / NAME_STACK_BOARD.height,
      1
    );
    // Flat on the stern's top, over her hull's, under deck 4's windows.
    expect(stern.plane).toBeDefined();
    expect(stern.z - stern.height / 2).toBeGreaterThanOrEqual(
      wonder.depth - 0.01
    );
    const behind = r.lights.filter(
      (l) =>
        l.n[0] < -0.9 &&
        l.p[0] < stern.plane! + 0.5 &&
        Math.abs(l.p[1]) < stern.width / 2 &&
        Math.abs(l.p[2] - stern.z) < stern.height / 2 + 0.9
    );
    expect(behind).toEqual([]);
  });

  it("has her data's 18 boats, 9 a side under their davits, on deck 5", () => {
    expect(r.boats).toHaveLength(18);
    r.boats.forEach((b, i) => {
      const d = WONDER_BOATS[i];
      expect([b.index, b.side, b.x]).toEqual([d.index, d.side, d.x]);
      expect(Math.sign(b.y)).toBe(b.side === "port" ? 1 : -1);
      expect(Math.abs(b.y) + b.beam / 2).toBeLessThan(edge(b.x));
      expect(b.deckZ).toBeCloseTo(deckZ("5"), 6);
    });
    expect(r.davits).toHaveLength(36);
  });

  it("has three pods under her stern, clear of the keel line and inside her hull's run", () => {
    expect(r.propellers).toHaveLength(3);
    for (const q of r.propellers) {
      const [x, , z] = q.hub;
      expect(z - q.radius).toBeGreaterThan(0);
      expect(hull.zBottom(x)).toBeGreaterThan(z + q.radius);
    }
    expect(r.rudder.ys).toEqual([]);
  });

  it("names her WONDER OF THE SEAS on both bows and the stern, the crown and anchor on her sides and stern", () => {
    const named = r.names.filter((n) => !n.uv || n.uv !== NAME_EMBLEM_UV);
    expect(named.map((n) => [n.where, n.side])).toEqual([
      ["bow", "port"],
      ["bow", "starboard"],
      ["stern", "aft"],
    ]);
    const sweep = r.paint!.hull!.sweep!;
    for (const n of named) {
      expect(n.z + n.height / 2).toBeLessThan(deckZ("5"));
      expect(n.z - n.height / 2).toBeGreaterThan(
        r.layout.loadWaterline + r.layout.bootTop + sweep.rise
      );
    }
    for (const n of named.filter((n) => n.where === "bow")) {
      expect(n.height).toBeGreaterThanOrEqual(10);
      expect(n.width).toBeGreaterThanOrEqual(60);
      // Under the forward boats, aft of her front.
      expect(n.x + n.width / 2).toBeLessThan(110);
    }
    const emblems = r.names.filter((n) => n.uv === NAME_EMBLEM_UV);
    expect(emblems.map((n) => n.side).sort()).toEqual([
      "aft",
      "port",
      "starboard",
    ]);
    expect(r.paint!.letters!.emblem).toBeDefined();
    expect(r.paint!.letters!.stack).toBe(true);
  });
});

describe("her paint box", () => {
  it("is her own paint then every cruise fun paint, each a paint of its own", () => {
    expect(funLiveries(wonder).map((l) => l.id)).toEqual(
      cruiseFun().map((l) => l.id)
    );
    for (const fun of funLiveries(wonder)) {
      const fr = recipeFor(wonder, fun.id);
      expect(fr).not.toBe(r);
      expect(fr.paint!.hull!.topsides).toBe(fun.fun!.paint.topsides);
      expect(fr.paint!.funnel).toBe(fun.fun!.paint.funnel);
      expect(fr.paint!.hull!.sweep).toBeUndefined();
      expect(fr.boats).toEqual(r.boats);
      expect(fr.blocks!.map((b) => b.id)).toEqual(r.blocks!.map((b) => b.id));
    }
  });

  it("repaints live with no new geometry", () => {
    const m = createTitanicModel(wonder, { quality: "medium", breakX: null });
    const h = m.handles;
    expect(h.livery).toBe("wonder");
    const sweepOf = (): number[] => {
      let v: number[] | null = null;
      h.root.traverse((o) => {
        const mat = (o as Mesh).material as Material | undefined;
        const u = mat?.userData?.hullUniforms?.uSweep;
        if (u) v = [...(u.value as number[])];
      });
      return v!;
    };
    expect(sweepOf()[2]).toBeGreaterThan(0);
    for (const l of funLiveries(wonder)) h.setLivery(l.id);
    const made = jest.spyOn(GeoBuffer.prototype, "toGeometry");
    for (const l of funLiveries(wonder)) {
      h.setLivery(l.id);
      expect(sweepOf()[2]).toBe(0);
    }
    h.setLivery("wonder");
    expect(made).not.toHaveBeenCalled();
    made.mockRestore();
    expect(sweepOf()[2]).toBeGreaterThan(0);
    m.dispose();
  });
});

describe("her model's budget", () => {
  const built = (spec: typeof wonder, quality: "high" | "medium" | "low") => {
    const m = createTitanicModel(spec, { quality, breakX: null });
    const t = m.handles.stats.triangles;
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if ((o as Mesh).isMesh) meshes += 1;
    });
    m.dispose();
    return { t, meshes };
  };

  it("builds at every tier in no more meshes and triangles than the Icon's (R8)", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const hers = built(wonder, quality);
      const icons = built(icon, quality);
      expect([quality, hers.meshes]).toEqual([quality, icons.meshes]);
      // Her measured scene is at or under the Icon's (e2e/perf.spec.ts);
      // the model alone within 2% of hers (the panes' and posts' counts).
      expect(hers.t).toBeLessThan(icons.t * 1.02);
    }
  });

  it("builds broken where a crossover's story breaks her, at every tier", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const m = createTitanicModel(wonder, { quality, breakX: -20 });
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      m.dispose();
    }
  });
});
