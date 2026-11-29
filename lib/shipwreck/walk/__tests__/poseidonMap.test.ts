import { createHullSurface } from "@/components/shipwreck/model/hullSurface";
import { poseidonRecipe } from "@/components/shipwreck/model/poseidonRecipe";
import { deckEdgeOf } from "../deckEdge";
import { signedArea } from "../../interior/kit";
import {
  BALLROOM_APOTHEM_M,
  BALLROOM_EAVES_M,
  HOUSE_HALF_Y,
  POSEIDON_INTERIOR,
} from "../../interior/poseidon";
import { poseidon } from "../../ships/poseidon";
import {
  DECK_12_X,
  DRUM_R,
  HOUSE_X,
  MAST_X,
  POSEIDON_SPOTS,
  POSEIDON_WALK,
  RADOME,
} from "../poseidonDecks";
import { walkMapFor } from "../registry";
import {
  areaById,
  insideBlocker,
  pointInPolygon,
  WALK_RADIUS_M,
} from "../types";

const map = POSEIDON_WALK;
const merged = walkMapFor("poseidon")!;
const recipe = poseidonRecipe(poseidon);

describe("the Poseidon's walk map", () => {
  it("is her map with her rooms merged in", () => {
    expect(merged.areas.length).toBe(
      map.areas.length + POSEIDON_INTERIOR.rooms.length - 1
    );
  });

  it("lays areas on her decks, inside her beam, counter-clockwise", () => {
    const decks = poseidon.decks.map((d) => d.name);
    for (const a of map.areas) {
      expect(decks).toContain(a.deck);
      expect(signedArea(a.outline)).toBeGreaterThan(0);
      for (const [, y] of a.outline)
        expect(Math.abs(y)).toBeLessThanOrEqual(poseidon.beam / 2);
    }
  });

  it("draws her deck edge as the model's hull does", () => {
    const hull = createHullSurface(poseidon);
    const edge = deckEdgeOf(poseidon, {
      fromX: poseidon.stations[0].x,
      exponent: 2,
    });
    for (let x = -140; x <= 120; x += 2)
      expect([x, Math.abs(edge(x) - hull.topHalfBreadth(x)) < 0.2]).toEqual([
        x,
        true,
      ]);
  });

  it("keeps the deck within the model's tiers and its rails off the sea", () => {
    const deck = areaById(map, "deck-12")!;
    const hull = createHullSurface(poseidon);
    for (const [x, y] of deck.outline)
      expect(Math.abs(y)).toBeLessThanOrEqual(hull.topHalfBreadth(x));
    expect(deck.wallEdges?.length).toBe(deck.outline.length);
  });

  it("puts the house, funnel, mast, radome and drum where the model draws them", () => {
    const house = (recipe.blocks ?? []).find((b) => b.id === "deck-12-aft")!;
    expect([house.x0, house.x1]).toEqual(HOUSE_X);
    expect(house.halfWidth).toBe(HOUSE_HALF_Y);
    expect(recipe.funnels[0].x).toBe(poseidon.funnels[0].x);
    // The funnel's oval (semi-axes) fits its blocker with room for the rake.
    const f = recipe.funnels[0];
    const block = map.blockers.find(
      (b) => b.kind === "box" && b.area === "sun-deck" && b.min[1] < -4
    );
    expect(block?.kind).toBe("box");
    if (block?.kind === "box") {
      expect(block.max[0] - block.min[0]).toBeGreaterThanOrEqual(2 * f.semiA);
      expect(block.max[1]).toBeGreaterThanOrEqual(f.semiB);
    }
    expect(recipe.masts[0].x).toBe(MAST_X);
    const dome = recipe.radomes!.find((r) => r.p[0] === RADOME.x)!;
    expect(dome.r).toBe(RADOME.r);
    const ball = recipe.ballrooms![0];
    expect(ball.radius).toBeCloseTo(DRUM_R, 6);
    expect(ball.x).toBeCloseTo(
      POSEIDON_INTERIOR.rooms[0].outline.reduce((s, p) => s + p[0], 0) /
        POSEIDON_INTERIOR.rooms[0].outline.length,
      3
    );
    // Her glass wall and eaves stand inside the drum.
    expect(BALLROOM_APOTHEM_M).toBeLessThan(ball.radius);
    expect(BALLROOM_EAVES_M).toBeCloseTo(ball.drumH, 6);
    expect(DECK_12_X[0]).toBeGreaterThan(recipe.layout.sternX);
  });

  it("puts every blocker, stair end, spot and the spawn on clear deck", () => {
    for (const b of map.blockers) {
      const c =
        b.kind === "circle"
          ? b.at
          : ([(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2] as const);
      expect([b, pointInPolygon(c, areaById(merged, b.area)!.outline)]).toEqual(
        [b, true]
      );
    }
    const stands = [
      ...merged.stairs.flatMap((s) => [s.from, s.to]),
      ...POSEIDON_SPOTS.map((s) => ({ area: s.area, at: s.at })),
      { area: map.spawn.area, at: map.spawn.at },
    ];
    for (const e of stands) {
      expect(pointInPolygon(e.at, areaById(merged, e.area)!.outline)).toBe(
        true
      );
      expect([e, insideBlocker(merged, e.area, e.at, WALK_RADIUS_M)]).toEqual([
        e,
        false,
      ]);
    }
  });

  it("reaches every open deck and room from the spawn", () => {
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

  it("offers the atrium and a cabin to the picker, the ballroom as a place", () => {
    expect((POSEIDON_INTERIOR.entries ?? []).map((e) => e.id)).toEqual([
      "atrium",
      "cabin",
    ]);
    expect(POSEIDON_SPOTS.map((s) => s.id)).toEqual([
      "ballroom",
      "dome",
      "pool",
      "bow",
      "stern",
    ]);
  });
});
