import { createHullSurface } from "@/components/shipwreck/model/hullSurface";
import { deckEdgeOf } from "../deckEdge";
import { signedArea } from "../../interior/kit";
import { FITZGERALD_INTERIOR } from "../../interior/fitzgerald";
import { fitzgerald, FITZGERALD_STRUCTURE } from "../../ships/fitzgerald";
import { insideBlocker, pointInPolygon } from "../types";
import { FITZGERALD_SPOTS, FITZGERALD_WALK } from "../fitzgeraldDecks";
import { walkMapFor } from "../registry";
import { WALK_RADIUS_M } from "../types";

const map = FITZGERALD_WALK;
const area = (id: string) => map.areas.find((a) => a.id === id)!;

describe("the Edmund Fitzgerald's walk map", () => {
  it("is her map, with her rooms merged in", () => {
    expect(walkMapFor("fitzgerald")?.areas.length).toBe(
      map.areas.length + FITZGERALD_INTERIOR.rooms.length
    );
  });

  it("keeps the houses where her spec has them", () => {
    const sup = fitzgerald.superstructure;
    const s = FITZGERALD_STRUCTURE;
    expect([s.AH, s.AT0, s.AT1]).toEqual([
      sup[2].toX,
      sup[1].fromX,
      sup[1].toX,
    ]);
    expect([s.FC, s.TX0, s.TX1]).toEqual([
      sup[3].fromX,
      sup[4].fromX,
      sup[4].toX,
    ]);
  });

  it("lays areas on her decks, inside her beam, counter-clockwise", () => {
    const decks = fitzgerald.decks.map((d) => d.name);
    for (const a of map.areas) {
      expect(decks).toContain(a.deck);
      expect(signedArea(a.outline)).toBeGreaterThan(0);
      for (const [, y] of a.outline)
        expect(Math.abs(y)).toBeLessThanOrEqual(fitzgerald.beam / 2);
    }
  });

  it("blocks all 21 hatches, each inside the spar deck, with a gap between", () => {
    const hatches = map.blockers.filter(
      (b) =>
        b.kind === "box" &&
        b.area === "spar-deck" &&
        b.min[1] < 0 &&
        b.max[1] > 0
    );
    expect(hatches).toHaveLength(21);
    const sorted = hatches
      .map((b) => (b.kind === "box" ? b.min[0] : 0))
      .sort((a, b) => a - b);
    const ends = hatches
      .map((b) => (b.kind === "box" ? b.max[0] : 0))
      .sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i += 1)
      expect(sorted[i] - ends[i - 1]).toBeGreaterThan(2 * WALK_RADIUS_M);
  });

  it("blocks the crane's trucks, both lifeboats, the raft and the capstans", () => {
    const at = (area: string, x: number, y: number) =>
      insideBlocker(map, area, [x, y], 0);
    expect(at("spar-deck", -64.5, 9.1)).toBe(true);
    expect(at("spar-deck", -64.5, -9.1)).toBe(true);
    expect(at("poop", -96, 9.6)).toBe(true);
    expect(at("poop", -96, -9.6)).toBe(true);
    expect(at("poop", -108, 0)).toBe(true);
    expect(at("forecastle", 104.26, 1.4)).toBe(true);
    expect(at("poop", -108.84, -3.2)).toBe(true);
  });

  it("puts every blocker, stair end, spot and the spawn on clear deck", () => {
    for (const b of map.blockers) {
      const c =
        b.kind === "circle"
          ? b.at
          : ([(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2] as const);
      expect(pointInPolygon(c, area(b.area).outline)).toBe(true);
    }
    const stands = [
      ...map.stairs.flatMap((s) => [s.from, s.to]),
      ...FITZGERALD_SPOTS.map((s) => ({ area: s.area, at: s.at })),
      { area: map.spawn.area, at: map.spawn.at },
    ];
    for (const e of stands) {
      expect(pointInPolygon(e.at, area(e.area).outline)).toBe(true);
      expect([e, insideBlocker(map, e.area, e.at, WALK_RADIUS_M)]).toEqual([
        e,
        false,
      ]);
    }
  });

  it("reaches every open deck and room from the spawn", () => {
    const merged = walkMapFor("fitzgerald")!;
    const seen = new Set([merged.spawn.area]);
    const links = [
      ...merged.stairs.map((s) => [s.from.area, s.to.area] as const),
      ...(merged.seams ?? []).map((s) => [s.a, s.b] as const),
    ];
    for (let grew = true; grew;) {
      grew = false;
      for (const [a, b] of links)
        if (seen.has(a) !== seen.has(b)) {
          seen.add(a).add(b);
          grew = true;
        }
    }
    expect([...seen].sort()).toEqual(merged.areas.map((a) => a.id).sort());
  });

  it("offers the pilothouse, the mess and a cabin to the camera picker", () => {
    expect((FITZGERALD_INTERIOR.entries ?? []).map((e) => e.id)).toEqual([
      "pilothouse",
      "crew-mess",
      "crew-cabin",
    ]);
  });

  it("draws her deck edge as the model's hull does, bow flare and counter", () => {
    const hull = createHullSurface(
      fitzgerald,
      { fromX: -84, exponent: 2.8, zFrom: 8.6, zTo: 11.7, blend: 3.5 },
      { fromX: 80, exponent: 2, zFrom: 8.75, zTo: 11.5, tip: 4.5, blend: 2.5 }
    );
    const edge = deckEdgeOf(
      fitzgerald,
      { fromX: -84, exponent: 2.8, blend: 3.5 },
      { fromX: 80, exponent: 2, tip: 4.5, blend: 2.5 }
    );
    for (let x = -112; x <= 108; x += 2)
      expect([x, Math.abs(edge(x) - hull.topHalfBreadth(x)) < 0.2]).toEqual([
        x,
        true,
      ]);
  });
});
