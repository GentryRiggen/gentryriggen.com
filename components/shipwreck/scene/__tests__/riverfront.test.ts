import { wharfFaceY } from "@/lib/shipwreck/moored";
import { SHIP_IDS, specFor } from "@/lib/shipwreck/ships";
import { heritage } from "@/lib/shipwreck/ships/heritage";
import { normandie } from "@/lib/shipwreck/ships/normandie";
import {
  PIER,
  THALIA,
  WHARVES,
  pierGround,
  pierLayout,
  wharfLayoutOf,
} from "../pierLayout";
import {
  BRIDGE,
  LEVEE_Z,
  RIVER_COUNTS,
  WEST_BANK_Y,
  bridgeMembers,
  riverGround,
  riverSkyline,
  trussDepth,
  westBankTrees,
} from "../riverfront";
import { BOX_INDICES, buildRiverfront } from "../ThaliaWharf";

const stemOf = (s: { stations: readonly { x: number }[] }) =>
  Math.max(...s.stations.map((st) => st.x));

describe("pierLayout: the side and the wharf's sizes", () => {
  it("keeps the Normandie's Pier 88 exactly as it was", () => {
    // Pier 88 before the wharf's side and sizes were generalised (1.36).
    const stem = stemOf(normandie);
    const x1 = stem + 28;
    const apronY = -(normandie.beam / 2 + 2.5);
    const farY = apronY - 46;
    const lampXs: number[] = [];
    for (let x = x1 - 335 + 10; x < x1 - 4; x += 24) lampXs.push(x);
    const p = pierLayout(normandie);
    expect(p).toMatchObject({
      kind: "finger",
      out: -1,
      x0: x1 - 335,
      x1,
      apronY,
      farY,
      shedNearY: apronY - 5,
      shedFarY: farY + 3,
      deckZ: 3,
      shedZ: 15,
      ridgeZ: 18,
      lampXs,
    });
    // Her own `moored` names the same pier on the same side.
    expect(wharfLayoutOf(normandie)).toEqual(p);
    expect(pierLayout(normandie, "pier88", "starboard")).toEqual(p);
  });

  it("puts the Thalia Street Wharf where the sim's shore line is", () => {
    const p = pierLayout(heritage, "thalia", "starboard");
    expect(p.apronY).toBeCloseTo(wharfFaceY(heritage)!, 9);
    expect(p.apronY).toBeCloseTo(-(heritage.beam / 2 + THALIA.gapM), 9);
    expect(heritage.seabed?.shore[0][1]).toBeCloseTo(p.apronY, 9);
    expect(p.kind).toBe("marginal");
    expect(p.farY).toBeCloseTo(p.apronY - THALIA.widthM, 9);
    // The shed set back behind its apron, inside the wharf's ends.
    expect(p.shedNearY).toBeCloseTo(p.apronY - THALIA.apronM, 9);
    expect(p.shedFarY).toBeGreaterThan(p.farY);
    expect(p.shedX0).toBeGreaterThan(p.x0);
    expect(p.shedX1).toBeLessThan(p.x1);
    // Along her whole length, and on past both her ends.
    expect(p.x1).toBeGreaterThan(stemOf(heritage) + 100);
    expect(p.x0).toBeLessThan(-heritage.loa);
    expect(wharfLayoutOf(heritage)).toEqual(p);
  });

  it("mirrors a wharf on her port side", () => {
    for (const wharf of ["pier88", "thalia"] as const) {
      const s = pierLayout(heritage, wharf, "starboard");
      const p = pierLayout(heritage, wharf, "port");
      expect(p.out).toBe(1);
      for (const k of ["apronY", "farY", "shedNearY", "shedFarY"] as const)
        expect(p[k]).toBeCloseTo(-s[k], 9);
      expect(p.x0).toBe(s.x0);
      expect(p.x1).toBe(s.x1);
      expect(p.apronY).toBeGreaterThan(heritage.beam / 2);
    }
  });

  it("gives every wharf its own sizes", () => {
    expect(WHARVES.pier88).toBe(PIER);
    expect(WHARVES.thalia).toBe(THALIA);
    for (const w of Object.values(WHARVES)) {
      expect(w.ridgeZ).toBeGreaterThan(w.shedZ);
      expect(w.shedZ).toBeGreaterThan(w.deckZ);
      expect(w.apronM + w.shedBackM).toBeLessThan(w.widthM);
    }
  });

  it("stands the camera's ground on a marginal wharf, its shed and the land behind", () => {
    const p = pierLayout(heritage, "thalia", "starboard");
    const g = pierGround(p, heritage.seaDepthM);
    const mid = (p.shedX0 + p.shedX1) / 2;
    // Three z is −y: the river off her port side, the wharf beyond her
    // starboard side (three +z).
    expect(g(0, 0)).toBe(-heritage.seaDepthM);
    expect(g(0, -(p.apronY - 2))).toBe(p.deckZ);
    expect(g(mid, -((p.shedNearY + p.shedFarY) / 2))).toBe(p.ridgeZ);
    expect(g(mid, -(p.farY - 500))).toBe(p.deckZ);
    // Past the wharf's ends the bank goes on.
    expect(g(p.x1 + 500, -(p.apronY - 2))).toBe(p.deckZ);
  });
});

describe("the riverfront (R12)", () => {
  const p = pierLayout(heritage, "thalia", "starboard");

  it("puts downtown's blocks behind the wharf, inland, the tallest first", () => {
    const blocks = riverSkyline(p);
    expect(blocks.length).toBe(RIVER_COUNTS.high.blocks);
    expect(riverSkyline(p)).toEqual(blocks);
    for (const b of blocks) {
      // Inland of the wharf's back (her starboard side: −y).
      expect(b.y + b.d / 2).toBeLessThan(p.farY);
      expect(b.h).toBeGreaterThan(5);
      expect(b.h).toBeLessThan(200);
      // Clear of the bridge's approach.
      if (Math.abs(b.y) < 900)
        expect(Math.abs(b.x - BRIDGE.x)).toBeGreaterThan(BRIDGE.twinHalfM);
    }
    // The low tier's first blocks hold the tallest of the business district.
    const tallest = Math.max(...blocks.map((b) => b.h));
    expect(
      Math.max(...blocks.slice(0, RIVER_COUNTS.low.blocks).map((b) => b.h))
    ).toBe(tallest);
  });

  it("draws fewer blocks, trees and members at lower tiers", () => {
    const { high, medium, low } = RIVER_COUNTS;
    expect(medium.blocks).toBeLessThan(high.blocks);
    expect(low.blocks).toBeLessThan(medium.blocks);
    expect(low.trees).toBeLessThan(medium.trees);
    expect(low.bracing).toBe(false);
    const { tierIndices } = buildRiverfront(p, heritage.seaDepthM);
    expect(tierIndices.low).toBeLessThan(tierIndices.medium);
    expect(tierIndices.medium).toBeLessThan(tierIndices.high);
    // Each tier adds whole boxes.
    expect((tierIndices.high - tierIndices.medium) % BOX_INDICES).toBe(0);
    expect((tierIndices.medium - tierIndices.low) % BOX_INDICES).toBe(0);
  });

  it("lines the far bank with trees about 600 m across the river", () => {
    const trees = westBankTrees();
    expect(trees.length).toBe(RIVER_COUNTS.high.trees);
    for (const t of trees) expect(t.y).toBeGreaterThan(WEST_BANK_Y + 40);
    // Nearest her first, so the low tier keeps the trees in view.
    const near = trees.slice(0, RIVER_COUNTS.low.trees);
    expect(Math.max(...near.map((t) => Math.abs(t.x)))).toBeLessThan(2000);
  });

  it("spans the river with the twin truss bridge upstream", () => {
    const { members, core } = bridgeMembers(-heritage.seaDepthM);
    expect(core).toBeLessThan(members.length);
    // Cheap: a few hundred boxes in one instanced draw.
    expect(members.length).toBeLessThan(1500);
    for (const m of members) {
      for (const v of [...m.a, ...m.b, m.w, m.h])
        expect(Number.isFinite(v)).toBe(true);
      // Upstream of her bow, across the river from bank to bank.
      expect(Math.min(m.a[0], m.b[0])).toBeGreaterThan(stemOf(heritage) + 250);
    }
    // Its main piers stand in the river, its deck over the water.
    expect(BRIDGE.pierE).toBeGreaterThan(p.apronY);
    expect(BRIDGE.pierW).toBeLessThan(WEST_BANK_Y);
    expect(BRIDGE.eastEnd).toBeLessThan(p.apronY);
    expect(BRIDGE.westEnd).toBeGreaterThan(WEST_BANK_Y);
    // The cantilever's trusses deepest over the main piers.
    expect(trussDepth(BRIDGE.pierE)).toBeCloseTo(BRIDGE.depthPier, 6);
    expect(trussDepth((BRIDGE.pierE + BRIDGE.pierW) / 2)).toBeCloseTo(
      BRIDGE.depthMid,
      6
    );
    expect(trussDepth(BRIDGE.eastEnd)).toBeCloseTo(BRIDGE.depthEnd, 6);
  });

  it("stands the camera's ground on the far bank and the wharf", () => {
    const g = riverGround(p, heritage.seaDepthM);
    expect(g(0, -300)).toBe(-heritage.seaDepthM); // mid-river
    expect(g(0, -(WEST_BANK_Y + 100))).toBe(LEVEE_Z);
    expect(g(0, -(p.apronY - 3))).toBe(p.deckZ);
  });

  it("places the wharf beside every ship in her story", () => {
    for (const id of SHIP_IDS) {
      const s = specFor(id, "heritage");
      const w = wharfLayoutOf(s);
      expect(w).not.toBeNull();
      expect(w!.apronY).toBeCloseTo(-(s.beam / 2 + THALIA.gapM), 6);
      expect(w!.x1).toBeGreaterThan(stemOf(s));
    }
  });
});
