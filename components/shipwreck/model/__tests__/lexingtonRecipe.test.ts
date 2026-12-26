import { Mesh, Texture, type Object3D } from "three";
import {
  LEXINGTON_SUPERSTRUCTURE,
  lexington,
} from "@/lib/shipwreck/ships/lexington";
import {
  LEX_DECK,
  LEX_STEM_X,
  LEX_STERN_X,
} from "@/lib/shipwreck/ships/lexingtonHull";
import { funLiveries, realLiveries } from "@/lib/shipwreck/ships/types";
import { buildShipPart } from "../buildShip";
import {
  LEX_FLIGHT_DECK,
  LEX_FUNNEL,
  LEX_GALLERIES,
  LEX_LIFTS,
  LEX_LOOKS,
  LEX_PLANES,
  LEX_PLANE_PAINT,
  LEX_PLANE_TYPES,
  LEX_QUAD_SITES,
  lexFlightHalfWidth,
} from "../lexingtonRecipe";
import { createTitanicModel, recipeFor } from "../shipModel";
import type { ShipRecipe } from "../titanicRecipe";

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

const QUALITIES = ["low", "medium", "high"] as const;
const FT = 0.3048;

function meshes(root: Object3D): Mesh[] {
  const out: Mesh[] = [];
  root.traverse((o) => {
    if ((o as Mesh).isMesh) out.push(o as Mesh);
  });
  return out;
}

function block(r: ShipRecipe, id: string) {
  const b = r.blocks?.find((x) => x.id === id);
  if (!b) throw new Error(`no block ${id}`);
  return b;
}

describe("the Lexington's model", () => {
  const r = recipeFor(lexington);
  const [hangar, island] = LEXINGTON_SUPERSTRUCTURE;

  it("is her own recipe on her data's hull", () => {
    expect(r.spec).toBe(lexington);
    expect(r.hull.xMax).toBeCloseTo(LEX_STEM_X, 6);
    expect(r.hull.xMin).toBeCloseTo(LEX_STERN_X, 6);
    // Her hull's top is her data's hangar deck (the sheer).
    for (const x of [-100, 0, 100])
      expect(r.deckZ("Hangar", x)).toBeCloseTo(lexington.sheerZ(x), 9);
    expect(r.masts).toEqual([]);
    expect(r.boats).toEqual([]);
  });

  it("has a flight deck 264 × 32.3 m at her data's height, level but for its round-downs", () => {
    const fd = block(r, "flight-deck");
    expect(fd.x1 - fd.x0).toBeCloseTo(866 * FT, 0);
    expect(2 * lexFlightHalfWidth(0)).toBeCloseTo((105 + 11 / 12) * FT, 2);
    expect(fd.roof).toBe("pine");
    expect(r.deckZ("Flight", 0)).toBe(LEX_DECK.flight);
    expect(r.deckZ("Flight", 100)).toBe(LEX_DECK.flight);
    expect(r.deckZ("Flight", -100)).toBe(LEX_DECK.flight);
    // The round-downs at both ends.
    expect(r.deckZ("Flight", fd.x0)).toBeLessThan(LEX_DECK.flight - 1);
    expect(r.deckZ("Flight", fd.x1)).toBeLessThan(LEX_DECK.flight - 0.5);
    // Narrower at its forward end.
    expect(lexFlightHalfWidth(fd.x1)).toBeLessThan(lexFlightHalfWidth(0) - 4);
    // The hangar's plated sides reach up under it from her data's hangar.
    const sides = block(r, "hangar-sides");
    expect(sides.wall).toBe("plating");
    expect(sides.x0).toBe(hangar.fromX);
    expect(sides.topZ).toBeGreaterThan(LEX_DECK.flight - LEX_FLIGHT_DECK.depth);
    expect(sides.topZ).toBeLessThan(LEX_DECK.flight);
  });

  it("has her two lifts on the centre line, 30 × 60 ft and 30 × 36 ft", () => {
    expect(LEX_LIFTS.map((l) => l.id)).toEqual(["forward", "aft"]);
    expect(LEX_LIFTS[0].length).toBeCloseTo(30 * FT, 6);
    expect(LEX_LIFTS[0].width).toBeCloseTo(60 * FT, 6);
    expect(LEX_LIFTS[1].width).toBeCloseTo(36 * FT, 6);
    for (const l of LEX_LIFTS) {
      const lift = (r.panels ?? []).find(
        (p) =>
          p.color === LEX_LOOKS["navy-blue-1942"].lift &&
          Math.abs((p.pts[0][0] + p.pts[1][0]) / 2 - l.x) < 1e-6
      );
      expect(lift).toBeDefined();
      // Centred on the centre line.
      expect(lift!.pts[0][1] + lift!.pts[2][1]).toBeCloseTo(0, 9);
    }
  });

  it("stands her island and funnel on her starboard side at her data's places", () => {
    const f = r.funnels[0];
    expect(r.funnels).toHaveLength(1);
    expect(f.x).toBe(lexington.funnels[0].x);
    expect(f.topZ).toBe(lexington.funnels[0].topZ);
    expect(f.y).toBe(LEX_FUNNEL.y);
    expect(f.y!).toBeLessThan(0);
    // Her flat-sided slab: long, narrow, its outboard face over the side.
    expect(2 * f.semiA).toBeGreaterThan(24);
    expect(f.semiA / f.semiB).toBeGreaterThan(2.5);
    expect(f.y! - f.semiB).toBeLessThan(-lexFlightHalfWidth(f.x));
    // The island: the plated tiers standing on the flight deck between her
    // data's island ends, every one to starboard.
    const isl = (r.solids ?? []).filter((s) => {
      const p = s.rings[0];
      const x = p.reduce((n, q) => n + q[0], 0) / p.length;
      return (
        x > island.fromX && x < island.toX && p[0][2] > LEX_DECK.flight - 0.2
      );
    });
    expect(isl.length).toBeGreaterThanOrEqual(5);
    for (const s of isl)
      for (const ring of s.rings)
        for (const p of ring) expect(p[1]).toBeLessThan(-4);
    // Her tripod's truck about 35 m over the flight deck (ref 08).
    const top = Math.max(...(r.rounds ?? []).map((b) => b.b[2]));
    expect(top).toBeGreaterThan(LEX_DECK.flight + 33);
  });

  it("carries her 1942 guns: twelve 5-inch in four galleries, seven quad 1.1-inch", () => {
    expect(LEX_GALLERIES).toHaveLength(4);
    const breeches = (r.boxes ?? []).filter(
      (b) => b.size[0] === 1.6 && b.size[1] === 1.0 && b.size[2] === 0.8
    );
    expect(breeches).toHaveLength(12);
    for (const g of LEX_GALLERIES)
      expect(
        breeches.filter(
          (b) => b.c[0] > g.x0 && b.c[0] < g.x1 && Math.sign(b.c[1]) === g.side
        )
      ).toHaveLength(3);
    const mounts = LEX_QUAD_SITES.reduce((n, s) => n + s.mounts, 0);
    expect(mounts).toBe(7);
    // No 8-inch turrets: every mount low on the flight deck to starboard.
    const quads = (r.boxes ?? []).filter(
      (b) => b.size[0] === 1.3 && b.size[1] === 1.5
    );
    expect(quads).toHaveLength(7);
    for (const q of quads) {
      expect(q.c[1]).toBeLessThan(0);
      expect(q.c[2]).toBeLessThan(LEX_DECK.flight + 1.5);
    }
  });

  it("parks Wildcats, Dauntlesses and Devastators aft, the Devastators' wings folded", () => {
    const count = (k: string) => LEX_PLANES.filter((p) => p.kind === k).length;
    expect(count("F4F")).toBe(6);
    expect(count("SBD")).toBe(9);
    expect(count("TBD")).toBe(8);
    expect(LEX_PLANE_TYPES.TBD.folds).toBe(true);
    expect(LEX_PLANE_TYPES.F4F.folds).toBe(false);
    expect(LEX_PLANE_TYPES.SBD.folds).toBe(false);
    const aftLift = LEX_LIFTS[1];
    // Each plane's top-coloured wings (`planeShapes.ts`), near it.
    const wings = (r.prisms ?? []).filter(
      (p) => p.color === LEX_PLANE_PAINT.top && p.depth === 0.2
    );
    for (const p of LEX_PLANES) {
      // Aft of the after lift, on the deck.
      expect(p.x).toBeLessThan(aftLift.x - aftLift.length / 2);
      expect(Math.abs(p.y)).toBeLessThan(LEX_FLIGHT_DECK.halfWidth);
      const near = wings.filter(
        (w) => Math.hypot(w.o[0] - p.x, w.o[1] - p.y) < 4
      );
      // How far each wing reaches out from the plane's centre line.
      const reach = (w: (typeof near)[number]) =>
        Math.max(...w.pts.map(([, b]) => Math.abs(w.o[1] + b * w.v[1] - p.y)));
      const span = LEX_PLANE_TYPES[p.kind].span;
      const widest = Math.max(...near.map(reach));
      // Folded: two outer panels standing up either side.
      const upright = near.filter((w) => Math.abs(w.v[2]) > 0.9);
      if (LEX_PLANE_TYPES[p.kind].folds) {
        expect(widest).toBeLessThan(span / 2 - 2);
        expect(upright).toHaveLength(2);
      } else {
        expect(widest).toBeGreaterThan(span / 2 - 0.4);
        expect(widest).toBeLessThan(span / 2 + 0.2);
        expect(upright).toHaveLength(0);
      }
    }
    // Her own planes carry the star with its red centre, 4 to a plane
    // (two panels each), and four red stripes across each side of the
    // rudder: decals, one panel each.
    const reds = (r.panels ?? []).filter(
      (p) => p.color === LEX_PLANE_PAINT.red
    );
    expect(reds).toHaveLength(LEX_PLANES.length * 16);
    for (const p of reds) expect(p.lod).toBe(2);
  });

  it("draws more at each tier, and the planes' markings only at medium and high", () => {
    const parts = QUALITIES.map((q) => buildShipPart(r, "whole", null, q));
    const tris = parts.map((d) => d.paint.triangleCount);
    expect(tris[0]).toBeLessThan(tris[1]);
    expect(tris[1]).toBeLessThan(tris[2]);
    for (const d of parts) {
      expect(d.hull.triangleCount).toBeGreaterThan(0);
      expect(d.deck.triangleCount).toBeGreaterThan(0);
    }
    // Lines (her aerials) at high only.
    expect(parts[2].lines.pos.length).toBeGreaterThan(0);
    expect(parts[1].lines.pos).toHaveLength(0);
    const marks = (lod: 0 | 1 | 2) =>
      (r.panels ?? []).filter(
        (p) =>
          (p.lod ?? 0) <= lod &&
          [LEX_PLANE_PAINT.white, LEX_PLANE_PAINT.red].includes(
            p.color as never
          )
      ).length;
    expect(marks(0)).toBe(0);
    expect(marks(1)).toBeGreaterThan(0);
    expect(marks(2)).toBeGreaterThan(marks(1));
  });

  it("wears her three real paints", () => {
    expect(realLiveries(lexington).map((l) => l.id)).toEqual([
      "navy-blue-1942",
      "measure-one-1941",
      "light-grey-1938",
    ]);
    const navy = recipeFor(lexington, "navy-blue-1942");
    const grey = recipeFor(lexington, "measure-one-1941");
    const light = recipeFor(lexington, "light-grey-1938");
    expect(navy.paint?.hull?.topsides).toBe(LEX_LOOKS["navy-blue-1942"].hull);
    expect(block(navy, "flight-deck").roofColor).toBe(
      LEX_LOOKS["navy-blue-1942"].deck
    );
    // The false bow wave only in 1941.
    expect(navy.paint?.hull?.sweep?.rise).toBe(0);
    expect(light.paint?.hull?.sweep?.rise).toBe(0);
    expect(grey.paint?.hull?.sweep?.rise).toBeGreaterThan(0);
    // Natural teak in the 1930s; a black-topped light grey funnel.
    expect(block(light, "flight-deck").roofColor).toBe(
      LEX_LOOKS["light-grey-1938"].deck
    );
    expect(light.paint?.funnel).toBe(LEX_LOOKS["light-grey-1938"].hull);
    expect(light.funnels[0].blackTop).toBeGreaterThan(0);
    expect(light.funnels[0].stripes).toBeUndefined();
    // A livery is paint only, but for the radar she was given in 1941.
    expect(grey.boxes).toHaveLength(navy.boxes!.length);
    expect(light.boxes!.length).toBeLessThan(navy.boxes!.length);
    for (const x of [grey, light]) {
      expect(x.prisms).toHaveLength(navy.prisms!.length);
      expect(x.panels).toHaveLength(navy.panels!.length);
    }
  });

  it("has at least five fun paints, none of them really hers", () => {
    const fun = funLiveries(lexington);
    expect(fun.length).toBeGreaterThanOrEqual(5);
    expect(fun.map((l) => l.id)).not.toContain("fun-navy-blue");
    for (const l of fun) {
      const f = recipeFor(lexington, l.id);
      expect(f.paint?.hull?.topsides).toBe(l.fun!.paint.topsides);
      // Her island follows the fun paint (painted boxes).
      expect(
        (f.boxes ?? []).some((b) => b.color === l.fun!.paint.topsides)
      ).toBe(true);
    }
  });

  it("builds at every quality and wears every paint", () => {
    for (const quality of QUALITIES) {
      const m = createTitanicModel(lexington, { quality, breakX: null });
      for (const l of lexington.liveries ?? []) m.handles.setLivery(l.id);
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      expect(m.handles.funnels).toHaveLength(1);
      // The funnel group stands on her starboard side (three's +z).
      expect(m.handles.funnels[0]!.position.z).toBeCloseTo(-LEX_FUNNEL.y, 6);
    }
  });

  it("has a real normal at every vertex (a zero one is NaN in the shader)", () => {
    const m = createTitanicModel(lexington, { quality: "high", breakX: null });
    for (const mesh of meshes(m.handles.root)) {
      const n = mesh.geometry.getAttribute("normal");
      if (!n) continue;
      for (let i = 0; i < n.count; i += 1)
        expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeGreaterThan(
          0.5
        );
    }
  });
});
