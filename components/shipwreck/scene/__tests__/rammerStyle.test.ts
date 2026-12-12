import { Box3, type Material, type Mesh, type Object3D } from "three";
import { bowOf } from "@/lib/shipwreck/ram/bow";
import { ramRun } from "@/lib/shipwreck/ram/ramSpec";
import { getShip, specFor } from "@/lib/shipwreck/ships";
import { doria } from "@/lib/shipwreck/ships/doria";
import type { ShipStyle } from "@/lib/shipwreck/style";
import { createTitanicModel } from "../../model/shipModel";
import { addBowCrush, createBowCrush } from "../rammerCrush";

/**
 * A player's own style (1.45) on the two crushing full-model rammers, the
 * Stockholm and the Andrea Doria. `Rammer.tsx` crushes every material of
 * her model once, on ready (`addBowCrush`); a style put on after that
 * swaps her name boards' texture on the same (crushed) materials and adds
 * her own funnels' meshes, unwrapped. These hold that a styled rammer
 * still crushes as built: the boards stay crushed, and her own funnels lie
 * aft of the deepest crush any of her runs gives.
 */

// The canvases the textures draw need a browser: stand-ins here.
jest.mock("../../model/textures", () => {
  const { Texture } = jest.requireActual("three");
  const names = new WeakSet<object>();
  const tex = () => new Texture();
  const nameTex = () => {
    const t = tex();
    names.add(t);
    return t;
  };
  return {
    acquireShipTextures: () => ({
      plateNormal: tex(),
      weathering: tex(),
      planks: tex(),
      names: nameTex(),
      dispose() {},
    }),
    releaseShipTextures() {},
    acquireNameTexture: nameTex,
    releaseNameTexture() {},
    isNameTexture: (t: object | null | undefined) => !!t && names.has(t),
    acquireDazzleTexture: () => tex(),
    releaseDazzleTexture() {},
  };
});

// No 2D canvas in jsdom: the funnels' letters draw nothing here.
beforeAll(() => {
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

const STYLE: ShipStyle = {
  name: { text: "SUPER LEO", font: "bold", color: "yellow", big: false },
  funnel: {
    pattern: "stripe",
    body: "red",
    trim: "white",
    mark: { text: "SL", shape: "star", color: "navy", badge: "gold" },
  },
};

/** Her deepest crush in her runs as the rammer: the Doria's night, its
 *  swap and ram mode. */
function deepestCrushM(kind: "stockholm" | "doria"): number {
  const runs = [
    doria.rammer!,
    specFor("stockholm", "doria").rammer!,
    ramRun("titanic", kind).target.rammer!,
  ].filter((r) => r.kind === kind);
  return Math.max(...runs.map((r) => r.crushM ?? 0));
}

function isCrushed(m: Material): boolean {
  return m.customProgramCacheKey().endsWith("-crush");
}

describe.each(["stockholm", "doria"] as const)(
  "a styled %s as the rammer",
  (kind) => {
    const spec = getShip(kind);
    const stemX = bowOf(spec).stemX;
    const crush = createBowCrush(stemX, deepestCrushM(kind));
    // The crush's aft end at its deepest (`rammerCrush.ts`, `x0`).
    const crushFromX = stemX - crush.uCrushM.value - crush.uCrushPile.value;
    let h: ReturnType<typeof createTitanicModel>["handles"];
    beforeAll(() => {
      h = createTitanicModel(spec, { quality: "low", breakX: null }).handles;
      addBowCrush(h.root, crush);
      h.setStyle(STYLE);
      h.root.updateMatrixWorld(true);
    });

    it("crushes at all in her runs", () => {
      expect(crush.uCrushM.value).toBeGreaterThan(5);
    });

    it("keeps every material of hers crushed under a player's style (her name boards' too)", () => {
      let crushed = 0;
      h.root.traverse((o: Object3D) => {
        const mesh = o as Mesh;
        if (!mesh.isMesh || o.userData.ownStyle) return;
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        for (const m of mats) {
          expect(isCrushed(m)).toBe(true);
          crushed += 1;
        }
      });
      expect(crushed).toBeGreaterThan(0);
    });

    it("puts her own funnels aft of her deepest crush", () => {
      const own: Object3D[] = [];
      h.root.traverse((o) => {
        if (o.userData.ownStyle) own.push(o);
      });
      expect(own.length).toBeGreaterThan(0);
      for (const o of own) {
        const box = new Box3().setFromObject(o);
        expect(box.max.x).toBeLessThan(crushFromX);
      }
    });
  }
);
