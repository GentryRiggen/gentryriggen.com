import { bowOf } from "@/lib/shipwreck/ram/bow";
import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import { recipeFor } from "../shipModel";
import {
  STAND_IN_PARTS,
  buildRammerGeometry,
  standInPaint,
} from "../rammerGeometry";

/**
 * Ram mode's stand-in rammer (R15): every ship of the game, built from her
 * own spec and recipe, a few thousand triangles in one geometry, her bow
 * at +x where the run-in places it (`bowOf(spec).stemX`), her keel at y 0.
 */
describe.each(SHIP_IDS)("the %s's stand-in", (id) => {
  const spec = getShip(id);
  const stemX = bowOf(spec).stemX;
  const recipe = recipeFor(spec);
  const g = buildRammerGeometry(spec, stemX, recipe);
  const pos = g.getAttribute("position");
  const parts = g.getAttribute("aPart");
  const n = pos.count;

  it("is a few thousand triangles, finite, in one geometry", () => {
    const tris = n / 3;
    expect(tris).toBeGreaterThan(800);
    expect(tris).toBeLessThan(5000);
    for (let i = 0; i < n * 3; i += 1)
      expect(Number.isFinite(pos.array[i])).toBe(true);
  });

  it("has her hull, deck, upperworks, funnels and their tops", () => {
    const seen = new Set<number>();
    for (let i = 0; i < n; i += 1) seen.add(parts.getX(i));
    for (const p of [
      STAND_IN_PARTS.hull,
      STAND_IN_PARTS.deck,
      STAND_IN_PARTS.upper,
      STAND_IN_PARTS.funnel,
      STAND_IN_PARTS.funnelTop,
    ])
      expect([id, p, seen.has(p)]).toEqual([id, p, true]);
  });

  it("has her bow at +x, at her stem, her keel at y 0, her length and beam", () => {
    g.computeBoundingBox();
    const b = g.boundingBox!;
    // Her foremost hull (wider than a stem line) is her stem.
    let fore = -Infinity;
    for (let i = 0; i < n; i += 1)
      if (parts.getX(i) === STAND_IN_PARTS.hull && Math.abs(pos.getZ(i)) > 0.05)
        fore = Math.max(fore, pos.getX(i));
    expect(Math.abs(fore - stemX)).toBeLessThan(0.5);
    expect(b.max.x).toBeLessThanOrEqual(
      spec.stations[spec.stations.length - 1].x + 0.01
    );
    expect(b.min.x).toBeGreaterThanOrEqual(spec.stations[0].x - 0.01);
    expect(b.min.y).toBeGreaterThanOrEqual(-0.01);
    expect(b.min.y).toBeLessThan(1);
    expect(b.max.z - b.min.z).toBeCloseTo(spec.beam, -0.5);
  });

  it("is painted from her recipe", () => {
    const paint = standInPaint(recipe);
    for (const v of Object.values(paint)) expect(Number.isFinite(v)).toBe(true);
    expect(paint.loadWaterline).toBeGreaterThan(0);
  });
});

it("paints a fun livery's colours and the Fitzgerald's own", () => {
  const fitz = getShip("fitzgerald");
  const own = standInPaint(recipeFor(fitz));
  expect(own.topsides).toBe(recipeFor(fitz).paint!.hull!.topsides);
  const fun = fitz.liveries!.find((l) => l.fun)!;
  const p = standInPaint(recipeFor(fitz, fun.id));
  expect(p.topsides).toBe(fun.fun!.paint.topsides);
  expect(p.funnel).toBe(fun.fun!.paint.funnel);
});
