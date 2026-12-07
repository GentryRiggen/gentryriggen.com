import { Texture, type Mesh } from "three";
import {
  NORMANDIE_SUPERSTRUCTURE,
  normandie,
} from "@/lib/shipwreck/ships/normandie";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import {
  funLiveries,
  realLiveries,
  type ShipSpec,
} from "@/lib/shipwreck/ships/types";
import { buildShipPart } from "../buildShip";
import {
  LAFAYETTE_PAINT,
  NORMANDIE_BOATS_A_SIDE,
  NORMANDIE_PAINT,
  normandieRecipe,
} from "../normandieRecipe";
import { createTitanicModel, recipeFor } from "../shipModel";
import { swungOutY } from "../titanicRecipe";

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

const r = normandieRecipe(normandie);
const { hull, layout: L } = r;
const edge = (x: number) => hull.topHalfBreadth(x);
const box = (id: string) => NORMANDIE_SUPERSTRUCTURE.find((b) => b.id === id)!;

describe("Normandie recipe", () => {
  it("is what the model builds for her, in her French Line paint", () => {
    expect(recipeFor(normandie).spec).toBe(normandie);
    expect(recipeFor(normandie)).toBe(recipeFor(normandie, "french-line-1935"));
    expect(recipeFor(normandie).paint?.name).toBe("NORMANDIE");
    expect(recipeFor(titanic).paint).toBeUndefined();
  });

  it("is her real length: 313.6 m overall, within 1%", () => {
    expect(L.stemX - L.sternX).toBeGreaterThan(313.6 * 0.99);
    expect(L.stemX - L.sternX).toBeLessThan(313.6 * 1.01);
    expect(L.sternX).toBe(normandie.stations[0].x);
    expect(L.stemX).toBe(normandie.stations[normandie.stations.length - 1].x);
    // Her beam: the widest deck edge is hers.
    let widest = 0;
    for (let x = -100; x <= 100; x += 5) widest = Math.max(widest, edge(x));
    expect(2 * widest).toBeCloseTo(normandie.beam, 0);
  });

  it("has three funnels raked aft, smaller fore to aft, the third a dummy", () => {
    expect(r.funnels).toHaveLength(3);
    r.funnels.forEach((f, i) => {
      expect(f.x).toBe(normandie.funnels[i].x);
      expect(f.baseZ).toBe(normandie.funnels[i].baseZ);
      expect(f.topZ).toBe(normandie.funnels[i].topZ);
      // Raked aft: the top's middle is abaft the foot's.
      const topX = f.x - Math.tan(f.rake) * (f.topZ - f.baseZ);
      expect(topX).toBeLessThan(f.x - 1.5);
      expect(f.rake).toBeGreaterThan(5 * (Math.PI / 180));
      expect(f.rake).toBeLessThan(11 * (Math.PI / 180));
      // Oval in plan, longer fore and aft.
      expect(f.semiA).toBeGreaterThan(f.semiB * 1.3);
      // Clean: no guys, no pipes up their faces.
      expect(r.funnelGuys[i]).toEqual([]);
      expect(f.pipes).toEqual([]);
    });
    expect(r.funnels.map((f) => f.dummy)).toEqual([false, false, true]);
    const size = (f: (typeof r.funnels)[number]) =>
      f.semiA * f.semiB * (f.topZ - f.baseZ);
    expect(size(r.funnels[0])).toBeGreaterThan(size(r.funnels[1]));
    expect(size(r.funnels[1])).toBeGreaterThan(size(r.funnels[2]));
    expect(r.funnels[2].hasWhistle).toBe(false);
    // They stand on her sun house, inside the sim's sun box.
    for (const f of r.funnels) {
      expect(f.x).toBeGreaterThan(box("sun").fromX);
      expect(f.x).toBeLessThan(box("sun").toX);
    }
  });

  it("builds her tiers inside the sim's boxes, stepping down aft", () => {
    const block = (id: string) => r.blocks!.find((b) => b.id === id)!;
    expect(block("promenade-house").x0).toBe(box("promenade").fromX);
    expect(block("promenade-house").x1).toBe(box("promenade").toX);
    expect(block("boat-house").x0).toBe(box("boat").fromX);
    expect(block("boat-house").x1).toBe(box("bridge").toX);
    expect(block("boat-house").halfWidth).toBe(box("boat").halfBreadthM);
    expect(block("sun-house").x0).toBe(box("sun").fromX);
    expect(block("sun-house").x1).toBe(box("sun").toX);
    const ah = block("after-house");
    expect(ah.x0).toBeGreaterThanOrEqual(box("aft").fromX);
    expect(ah.x1).toBeLessThanOrEqual(box("aft").toX);
    // The terraces: each tier ends forward of the one under it.
    expect(box("aft").toX).toBeLessThanOrEqual(box("promenade").fromX);
    expect(block("boat-house").x0).toBeGreaterThan(block("promenade-house").x0);
    expect(block("sun-house").x0).toBeGreaterThan(block("boat-house").x0);
    // Her upperworks white; the hull black over a red boot-top.
    for (const b of r.blocks!) expect(b.wallColor).toBe(0xe8e4d8);
    expect(r.paint!.hull!.topsides).toBe(0x16171a);
    expect(r.paint!.hull!.boot).not.toBe(r.paint!.hull!.topsides);
    expect(L.loadWaterline + L.bootTop).toBeGreaterThan(normandie.draught);
  });

  it("has the whaleback over her anchor deck and a bulbous forefoot", () => {
    const w = r.whaleback!;
    expect(w.x0).toBeGreaterThan(box("promenade").toX + 20);
    expect(w.x0).toBeLessThan(L.stemX - 20);
    expect(w.rise).toBeGreaterThan(1.5);
    const d = buildShipPart(r, "whole", null, "high");
    const noBack = buildShipPart(
      { ...r, whaleback: undefined },
      "whole",
      null,
      "high"
    );
    expect(d.hull.vertexCount).toBeGreaterThan(noBack.hull.vertexCount);
    // The bulb under the water, its nose ahead of the stem's foot.
    const b = r.bulb!;
    expect(b.z + b.c).toBeLessThan(normandie.draught);
    expect(b.x + b.a).toBeGreaterThan(normandie.lbp / 2);
    expect(b.x + b.a).toBeLessThan(L.stemX);
  });

  it("has her boats along the boat deck, between its house and its edge", () => {
    expect(r.boats).toHaveLength(2 * NORMANDIE_BOATS_A_SIDE);
    const hw = box("boat").halfBreadthM!;
    r.boats.forEach((b, i) => {
      expect(b.index).toBe(i);
      expect(Math.sign(b.y)).toBe(b.side === "port" ? 1 : -1);
      expect(Math.abs(b.y) - b.beam / 2).toBeGreaterThan(hw);
      expect(Math.abs(b.y) + b.beam / 2).toBeLessThan(edge(b.x));
      expect(b.deckZ).toBeCloseTo(r.deckZ("Boat", b.x), 6);
      expect(b.x).toBeGreaterThan(box("boat").fromX);
      expect(b.x).toBeLessThan(box("boat").toX);
      expect(Math.abs(swungOutY(b))).toBeGreaterThan(Math.abs(b.edgeY));
    });
    for (const a of r.boats)
      for (const b of r.boats)
        if (a !== b && a.side === b.side)
          expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(a.length);
    expect(r.davits).toHaveLength(2 * r.boats.length);
  });

  it("has two masts, raked as her funnels, fore and aft of her houses", () => {
    const [fore, main] = r.masts;
    expect(fore.id).toBe("fore");
    expect(main.id).toBe("main");
    expect(fore.x).toBeGreaterThan(box("promenade").toX);
    expect(fore.x).toBeLessThan(r.whaleback!.x0);
    expect(main.x).toBeLessThan(box("promenade").fromX);
    expect(fore.rake).toBe(r.funnels[0].rake);
  });

  it("has four propellers and one rudder under her cruiser stern", () => {
    expect(r.propellers).toHaveLength(4);
    for (const p of r.propellers) {
      const [x, y, z] = p.hub;
      expect(z - p.radius).toBeGreaterThan(0);
      expect(z + p.radius).toBeLessThan(normandie.draught);
      expect(Math.abs(y) - p.radius).toBeGreaterThan(hull.halfBreadth(x, z));
      expect(x).toBeGreaterThan(L.sternX);
    }
    const xs = r.rudder.outline.map(([x]) => x);
    expect(Math.max(...xs)).toBeLessThan(-normandie.lbp / 2);
    expect(Math.min(...xs)).toBeGreaterThan(L.sternX);
  });

  it("carries NORMANDIE on her bows and counter, painted out as USS Lafayette", () => {
    expect(r.names.filter((n) => n.where === "bow")).toHaveLength(2);
    expect(r.names.filter((n) => n.where === "stern")).toHaveLength(1);
    for (const n of r.names.filter((b) => b.where === "bow")) {
      expect(n.x).toBeGreaterThan(r.whaleback!.x0 - 5);
      expect(n.z).toBeLessThan(normandie.sheerZ(n.x));
    }
    expect(r.paint!.port).toBe("LE HAVRE");
    expect(recipeFor(normandie, "lafayette-1942").names).toEqual([]);
  });

  it("is navy grey all over as USS Lafayette: hull, walls, funnels", () => {
    const g = recipeFor(normandie, "lafayette-1942");
    const grey = LAFAYETTE_PAINT.hull!.topsides;
    expect(g.paint!.hull!.topsides).toBe(grey);
    expect(g.paint!.funnel).toBe(grey);
    expect(g.paint!.funnelTop).toBe(grey);
    for (const b of g.blocks!) expect(b.wallColor).toBe(grey);
    for (const h of g.houses) expect(h.wallColor).toBe(grey);
    // Paint only: the same shape in both.
    expect(g.boats).toEqual(r.boats);
    expect(g.lights.length).toBe(r.lights.length);
    expect(g.funnels.map((f) => f.blackTop)).toEqual(
      r.funnels.map((f) => f.blackTop)
    );
    expect(NORMANDIE_PAINT.funnel).not.toBe(NORMANDIE_PAINT.funnelTop);
  });

  it("resolves both real paints and every fun paint", () => {
    expect(realLiveries(normandie).map((l) => l.id)).toEqual([
      "french-line-1935",
      "lafayette-1942",
    ]);
    const fun = funLiveries(normandie);
    expect(fun.length).toBeGreaterThanOrEqual(5);
    for (const l of fun) {
      const fr = recipeFor(normandie, l.id);
      expect(fr.paint!.funnel).toBe(l.fun!.paint.funnel);
      expect(fr.paint!.hull!.topsides).toBe(l.fun!.paint.topsides);
      // Painted over her French Line look: her name stays.
      expect(fr.names).toHaveLength(3);
    }
  });
});

describe("her model's budget", () => {
  const count = (spec: ShipSpec, quality: "high" | "low") => {
    const m = createTitanicModel(spec, { quality, breakX: null });
    const t = m.handles.stats.triangles;
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if ((o as Mesh).isMesh) meshes += 1;
    });
    m.dispose();
    return { t, meshes };
  };

  it("draws fewer triangles and meshes than the Titanic", () => {
    for (const q of ["high", "low"] as const) {
      const hers = count(normandie, q);
      const theirs = count(titanic, q);
      console.log(
        `${q}: Normandie ${hers.t} tris / ${hers.meshes} meshes; Titanic ${theirs.t} / ${theirs.meshes}`
      );
      expect(hers.t).toBeLessThan(theirs.t);
      expect(hers.meshes).toBeLessThanOrEqual(theirs.meshes);
    }
  });

  it("builds broken (in another ship's wreck) and at every tier", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const m = createTitanicModel(normandie, { quality, breakX: -20 });
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      m.dispose();
    }
  });
});
