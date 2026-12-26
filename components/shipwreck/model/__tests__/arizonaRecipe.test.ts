import { Texture, type Mesh } from "three";
import {
  ARIZONA_MASTS,
  ARIZONA_TURRETS,
  arizona,
} from "@/lib/shipwreck/ships/arizona";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { funLiveries, type ShipSpec } from "@/lib/shipwreck/ships/types";
import { arizonaRecipe } from "../arizonaRecipe";
import { createTitanicModel, recipeFor } from "../shipModel";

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

const r = arizonaRecipe(arizona);

describe("Arizona recipe", () => {
  it("is what the model builds for her, in her 1941 dark grey", () => {
    expect(recipeFor(arizona).spec).toBe(arizona);
    expect(recipeFor(arizona)).toBe(recipeFor(arizona, "dark-grey-1941"));
    expect(recipeFor(arizona).paint?.hull?.topsides).toBe(0x4f555c);
    expect(recipeFor(arizona, "light-grey-1916").paint?.hull?.topsides).toBe(
      0x9a9fa3
    );
  });

  it("is her real length, 185.3 m overall, within 1%", () => {
    const L = r.layout.stemX - r.layout.sternX;
    expect(L).toBeGreaterThan(185.3 * 0.99);
    expect(L).toBeLessThan(185.3 * 1.01);
  });

  it("has four turrets of three guns each, two tripod masts, one funnel", () => {
    expect(ARIZONA_TURRETS).toHaveLength(4);
    expect(r.funnels).toHaveLength(1);
    expect(r.masts.map((m) => m.id)).toEqual(["fore", "main"]);
    // Each mast's top stands where her data puts it.
    for (const m of r.masts)
      expect(
        m.shapes!.solids!.some((s) =>
          s.rings.some((ring) =>
            ring.every(
              (p) =>
                Math.abs(p[0] - ARIZONA_MASTS[m.id as "fore" | "main"].x) < 6 &&
                p[2] >= ARIZONA_MASTS[m.id as "fore" | "main"].fightingTopZ
            )
          )
        )
      ).toBe(true);
    // Muzzles: three abreast ahead of (or abaft) each turret.
    for (const t of ARIZONA_TURRETS) {
      const dir = t.x > 0 ? 1 : -1;
      const muzzles = r.rounds!.filter((p) => {
        const reach = (p.b[0] - t.x) * dir;
        return (
          reach > 14 &&
          reach < 22 &&
          Math.abs(p.b[1]) < 2.5 &&
          Math.abs(p.b[2] - t.deckZ) < 8
        );
      });
      const guns = new Set(muzzles.map((p) => p.b[1].toFixed(1)));
      expect([t.id, guns.size]).toEqual([t.id, 3]);
    }
  });

  it("carries no port of registry on her stern: a navy ship has none", () => {
    expect(r.paint?.port).toBe("");
  });

  it("paints her turrets with a fun paint's topsides", () => {
    for (const l of funLiveries(arizona)) {
      const fr = recipeFor(arizona, l.id);
      expect(fr.paint!.hull!.topsides).toBe(l.fun!.paint.topsides);
      for (const list of [fr.boxes!, fr.solids!, fr.rounds!])
        expect(list.some((b) => b.color === 0x4f555c)).toBe(false);
    }
  });
});

describe("her model", () => {
  const count = (spec: ShipSpec) => {
    const m = createTitanicModel(spec, { quality: "high", breakX: null });
    const t = m.handles.stats.triangles;
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if ((o as Mesh).isMesh) meshes += 1;
    });
    const foremast = m.handles.foremast;
    m.dispose();
    return { t, meshes, foremast };
  };

  it("draws fewer triangles than the Titanic, her foremast its own part", () => {
    const hers = count(arizona);
    const theirs = count(titanic);
    console.log(
      `Arizona ${hers.t} tris / ${hers.meshes} meshes; Titanic ${theirs.t} / ${theirs.meshes}`
    );
    expect(hers.t).toBeLessThan(theirs.t);
    expect(hers.meshes).toBeLessThanOrEqual(theirs.meshes + 1);
    expect(hers.foremast?.mast.id).toBe("fore");
  });

  it("builds broken (in another ship's wreck) and at every tier", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const m = createTitanicModel(arizona, { quality, breakX: -20 });
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      m.dispose();
    }
  });
});
