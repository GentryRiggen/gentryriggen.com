import { britannic } from "@/lib/shipwreck/ships/britannic";
import {
  OLYMPIC_DAZZLE_COLOURS,
  OLYMPIC_FUNNEL_PAINTS,
  OLYMPIC_LIVERIES,
  olympic,
} from "@/lib/shipwreck/ships/olympic";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { britannicRecipe } from "../britannicRecipe";
import { buildShipPart } from "../buildShip";
import {
  OLYMPIC_DAZZLE_GROUND,
  olympicDazzleShapes,
  schemeShapes,
} from "../dazzle";
import { olympicRecipe } from "../olympicRecipe";
import { dazzleFrame, recipeFor } from "../shipModel";
import { titanicRecipe, type LightSpot, type V3 } from "../titanicRecipe";

const r = olympicRecipe(olympic);
const dazzle = olympicRecipe(olympic, "dazzle-1918");
const t = titanicRecipe(titanic);
const { hull, layout: L } = r;
const edge = (x: number) => hull.topHalfBreadth(x);
const A = r.deckIndex("A");
const B = r.deckIndex("B");
const sideFacing = (l: LightSpot) => Math.abs(l.n[1]) > 0.5;
const onSide = (s: 1 | -1) => (l: LightSpot) => Math.sign(l.p[1]) === s;
/** The A deck screen's big windows (the Titanic's enclosed promenade). */
const aScreen = (l: LightSpot) =>
  l.deck === A && l.kind === "window" && l.w === 1.45 && l.h === 1.2;

/** Inside the ship's plan outline (a little slack), keel to masthead. */
function withinHull(p: V3, slack = 0.15): boolean {
  const [x, y, z] = p;
  if (x < hull.xMin - slack || x > hull.xMax + slack) return false;
  if (Math.abs(y) > edge(x) + slack + 0.6) return false;
  return z >= -slack && z <= 75;
}

describe("Olympic recipe", () => {
  it("is what the model builds for her, in her White Star paint by default", () => {
    expect(OLYMPIC_LIVERIES.find((l) => l.default)?.id).toBe("white-star-1911");
    expect(recipeFor(olympic).spec).toBe(olympic);
    expect(recipeFor(olympic)).toBe(recipeFor(olympic, "white-star-1911"));
    expect(recipeFor(olympic, "dazzle-1918").paint?.dazzle).toBe(true);
    expect(recipeFor(olympic).paint?.dazzle).toBeFalsy();
    // An unknown id is her default; the Titanic keeps hers.
    expect(olympicRecipe(olympic, "no-such").paint).toEqual(r.paint);
    expect(recipeFor(titanic).paint).toBeUndefined();
    expect(recipeFor(titanic).dazzleWalls).toBeUndefined();
    expect(recipeFor(titanic).dazzleScheme).toBeUndefined();
  });

  it("is her sister's hull, frames and fittings", () => {
    expect(L.stemX).toBe(t.layout.stemX);
    expect(L.sternX).toBe(t.layout.sternX);
    expect(r.boats).toEqual(t.boats);
    expect(r.davits).toEqual(t.davits);
    expect(r.masts).toEqual(t.masts);
    expect(r.vents).toEqual(t.vents);
    expect(r.rudder).toEqual(t.rudder);
    for (const l of r.lights) expect(withinHull(l.p)).toBe(true);
  });

  it("reads OLYMPIC on her bows and counter, LIVERPOOL under it", () => {
    expect(r.paint?.name).toBe("OLYMPIC");
    expect(r.paint?.port ?? "LIVERPOOL").toBe("LIVERPOOL");
    expect(r.names).toEqual(t.names);
    expect(r.names.map((n) => n.where).sort()).toEqual(["bow", "bow", "stern"]);
  });

  it("has her White Star paint: the Titanic's colours", () => {
    const p = r.paint!;
    expect(p.funnel).toBe(OLYMPIC_FUNNEL_PAINTS.whiteStar.funnel);
    expect(p.funnelTop).toBe(OLYMPIC_FUNNEL_PAINTS.whiteStar.top);
    expect(p.sheerLine).toBe(0xc9a03a);
    expect(p.hull).toBeUndefined();
    expect(p.walls).toBeUndefined();
    expect(r.funnels).toEqual(t.funnels);
  });

  it("has a four-bladed centre propeller", () => {
    const centre = r.propellers.find((p) => p.hub[1] === 0)!;
    expect(centre.blades).toBe(4);
    expect(r.propellers.filter((p) => p.hub[1] !== 0)).toHaveLength(2);
  });
});

describe("her A deck (R17a): open from end to end", () => {
  it("has no enclosed promenade's screen windows; the Titanic's has them", () => {
    expect(r.lights.filter(aScreen)).toHaveLength(0);
    expect(t.lights.filter(aScreen).length).toBeGreaterThan(60);
    expect(L.promenadeEnclosedFrom).toBe(L.boatDeckTo);
    expect(t.layout.promenadeEnclosedFrom).toBe(-4);
  });

  it("shows the house's windows behind the promenade the whole way", () => {
    for (const s of [1, -1] as const) {
      const xs = r.lights
        .filter((l) => l.deck === A && sideFacing(l) && onSide(s)(l))
        .map((l) => l.p[0]);
      expect(Math.min(...xs)).toBeLessThan(L.boatDeckFrom + 3);
      expect(Math.max(...xs)).toBeGreaterThan(L.boatDeckTo - 4);
      // Set in from the side by the house's inset (behind the promenade).
      for (const l of r.lights.filter(
        (l) => l.deck === A && sideFacing(l) && onSide(s)(l)
      ))
        expect(Math.abs(l.p[1])).toBeLessThan(edge(l.p[0]) - 2.5);
    }
  });

  it("has the promenade's rail the whole way", () => {
    const onA = (p: V3) => Math.abs(p[2] - r.deckZ("A", p[0])) < 1e-6;
    const aRails = r.rails.filter((run) => run.points.every(onA));
    expect(aRails).toHaveLength(2);
    for (const run of aRails) {
      const xs = run.points.map((p) => p[0]);
      expect(Math.min(...xs)).toBeCloseTo(L.boatDeckFrom, 6);
      expect(Math.max(...xs)).toBeCloseTo(L.boatDeckTo, 6);
    }
  });

  it("builds no screen along A deck (no walls at the side there)", () => {
    const d = buildShipPart(r, "whole", null, "high");
    expect(d.paint.vertexCount + d.dazzle.vertexCount).toBeGreaterThan(0);
    // The house's walls sit at the inset; nothing white stands at the side
    // between A deck and the boat deck forward of x = 0.
    const pos = [...d.paint.pos, ...d.dazzle.pos];
    const az = r.deckZ("A", 30) + 1.2;
    let atSide = 0;
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
      if (x > 5 && x < 60 && Math.abs(z - az) < 0.9)
        if (Math.abs(Math.abs(y) - (edge(x) - 0.05)) < 0.02) atSide += 1;
    }
    expect(atSide).toBe(0);
  });
});

describe("her B deck (R17b): the first-class promenade", () => {
  const promenade = (s: 1 | -1) =>
    r.lights
      .filter(
        (l) =>
          l.deck === B &&
          l.kind === "window" &&
          sideFacing(l) &&
          onSide(s)(l) &&
          l.p[0] > -42 &&
          l.p[0] < 67
      )
      .map((l) => l.p[0])
      .sort((a, b) => a - b);

  it.each([1, -1] as const)(
    "runs evenly spaced from the bridge deck's forward end past the third funnel (side %d)",
    (s) => {
      const xs = promenade(s);
      // From her forward openings aft past the third funnel (x -15.3).
      expect(Math.max(...xs)).toBeGreaterThan(L.bridgeDeckTo - 10);
      expect(Math.min(...xs)).toBeLessThan(olympic.funnels[2].x);
      const gaps = xs.slice(1).map((x, i) => x - xs[i]);
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      const sd = Math.sqrt(
        gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length
      );
      expect(mean).toBeCloseTo(1.43, 2);
      expect(sd).toBeLessThan(0.01);
    }
  );

  it("has the big openings at its forward end, both sides", () => {
    for (const s of [1, -1] as const) {
      const big = r.lights.filter(
        (l) =>
          l.deck === B &&
          sideFacing(l) &&
          onSide(s)(l) &&
          l.p[0] > 67 &&
          l.w > 1.5
      );
      expect(big.map((l) => l.p[0]).sort()).toEqual(
        [68.6, 71.1].map((x) => expect.closeTo(x, 1))
      );
    }
  });

  it("keeps the Titanic's cabin windows aft of it, and where hers are cabins", () => {
    const aftOf = (rec: typeof r) =>
      rec.lights
        .filter((l) => l.deck === B && sideFacing(l) && l.p[0] < -42.7)
        .map((l) => [l.p, l.w, l.h]);
    expect(aftOf(r)).toEqual(aftOf(t));
    expect(aftOf(r).length).toBeGreaterThan(20);
    // The Titanic's run through there has her cabin gaps (not even).
    const tx = t.lights
      .filter(
        (l) =>
          l.deck === B &&
          sideFacing(l) &&
          l.p[1] > 0 &&
          l.p[0] > -40 &&
          l.p[0] < 66
      )
      .map((l) => l.p[0])
      .sort((a, b) => a - b);
    const tg = tx.slice(1).map((x, i) => x - tx[i]);
    expect(Math.max(...tg) - Math.min(...tg)).toBeGreaterThan(1);
  });
});

describe("her sister's and the Britannic's recipes (no change)", () => {
  it("builds the Titanic the same with or without the Olympic's inputs absent", () => {
    const a = titanicRecipe(titanic);
    const b = titanicRecipe(titanic, {});
    expect(JSON.stringify({ ...b, hull: 0, spec: 0 })).toBe(
      JSON.stringify({ ...a, hull: 0, spec: 0 })
    );
    expect(a.dazzleWalls).toBeUndefined();
    expect(a.houses.every((h) => h.dazzle === undefined)).toBe(true);
    // The Titanic and the Britannic draw nothing in the dazzle list.
    for (const rec of [a, britannicRecipe(britannic)])
      expect(buildShipPart(rec, "whole", null, "low").dazzle.vertexCount).toBe(
        0
      );
  });
});

describe("her dazzle, 1918 (R18)", () => {
  const sides = ["port", "starboard"] as const;
  const frame = dazzleFrame(dazzle);
  const colours = new Set(Object.keys(OLYMPIC_DAZZLE_COLOURS));

  it("is paint only: the same shape as her White Star paint", () => {
    expect(dazzle.lights).toEqual(r.lights);
    expect(dazzle.boats).toEqual(r.boats);
    expect(dazzle.rails).toEqual(r.rails);
    expect(dazzle.funnelGuys).toEqual(r.funnelGuys);
    expect(dazzle.houses.map((h) => ({ ...h, wallColor: 0 }))).toEqual(
      r.houses.map((h) => ({ ...h, wallColor: 0 }))
    );
    expect(dazzle.dazzleWalls).toBe(true);
    expect(r.dazzleWalls).toBe(true);
    expect(r.houses.every((h) => h.dazzle)).toBe(true);
    // Her houses' and decks' walls are in the dazzle list in both.
    const dw = buildShipPart(r, "whole", null, "low").dazzle;
    const dd = buildShipPart(dazzle, "whole", null, "low").dazzle;
    expect(dw.vertexCount).toBeGreaterThan(0);
    expect(dd.vertexCount).toBe(dw.vertexCount);
  });

  it("paints the hull, houses and funnels: dazzle on, walls white under it, names out", () => {
    const p = dazzle.paint!;
    expect(p.dazzle).toBe(true);
    expect(p.walls).toBe(0xffffff);
    expect(p.name).toBe("OLYMPIC");
    expect(dazzle.names).toEqual([]);
    expect(p.funnel).toBe(OLYMPIC_FUNNEL_PAINTS.dazzle.funnel);
    expect(p.funnelTop).toBe(OLYMPIC_FUNNEL_PAINTS.dazzle.top);
    // Slanted bands on every funnel, in her colours, below the top.
    const palette = new Set<number>(Object.values(OLYMPIC_DAZZLE_COLOURS));
    dazzle.funnels.forEach((f, i) => {
      expect(f.slants!.length).toBeGreaterThan(0);
      const H = f.topZ - f.baseZ;
      for (const s of f.slants!) {
        expect(palette.has(s.color)).toBe(true);
        expect(s.tilt).not.toBe(0);
        const reach =
          Math.abs(s.tilt) * f.semiA + Math.abs(s.roll ?? 0) * f.semiB;
        expect(H * s.z + reach + s.height / 2).toBeLessThan(H - f.blackTop);
        expect(H * s.z - reach - s.height / 2).toBeGreaterThan(0);
      }
      expect({ ...f, slants: undefined }).toEqual({
        ...r.funnels[i],
        slants: undefined,
      });
    });
    // Her own pattern, reaching over the boat deck's houses.
    expect(frame.scheme).toBe("olympic");
    expect(frame.height).toBeGreaterThan(r.deckZ("Boat", 0) + 3);
    expect(dazzleFrame(r)).toEqual(frame);
  });

  it("has her four colours on each side, and port is not starboard", () => {
    for (const side of sides) {
      const shapes = olympicDazzleShapes(side, frame.length, frame.height);
      expect(shapes).toEqual(
        olympicDazzleShapes(side, frame.length, frame.height)
      );
      expect(shapes[0].color).toBe(OLYMPIC_DAZZLE_GROUND);
      const used = new Set(shapes.map((s) => s.color));
      expect(used).toEqual(colours);
      expect(shapes.length).toBeGreaterThan(12);
      for (const s of shapes)
        for (const [ps, pz] of s.pts) {
          expect(Number.isFinite(ps) && Number.isFinite(pz)).toBe(true);
        }
      // Shapes along her whole length, stern to stem.
      const starts = shapes
        .slice(1)
        .map((s) => Math.min(...s.pts.map((p) => p[0])));
      const ends = shapes
        .slice(1)
        .map((s) => Math.max(...s.pts.map((p) => p[0])));
      expect(Math.min(...starts)).toBeLessThan(0.1 * frame.length);
      expect(Math.max(...ends)).toBeGreaterThan(0.9 * frame.length);
    }
    expect(olympicDazzleShapes("port", frame.length, frame.height)).not.toEqual(
      olympicDazzleShapes("starboard", frame.length, frame.height)
    );
    // Drawn in her colours (sRGB from her data).
    const palette = new Set<number>(Object.values(OLYMPIC_DAZZLE_COLOURS));
    for (const side of sides)
      for (const s of schemeShapes("olympic", side, frame.length, frame.height))
        expect(palette.has(s.rgb)).toBe(true);
  });
});
