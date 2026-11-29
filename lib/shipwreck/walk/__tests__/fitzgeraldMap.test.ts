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
      (b) => b.kind === "box" && b.area === "spar-deck"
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
});
