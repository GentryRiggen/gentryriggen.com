import { Texture, type Mesh } from "three";
import { bowOf } from "@/lib/shipwreck/ram/bow";
import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import { createTitanicModel } from "../../model/shipModel";

// The textures draw into canvases: stand-ins here, as liveries.test.ts.
jest.mock("../../model/textures", () => {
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

/**
 * Every ship is a full-model rammer (1.54): her pose puts her bow's stem
 * (`bowOf(spec).stemX`, from the sim's hull) at the struck side, so her
 * model's hull must end there too, or the blow lands in the air or inside
 * her. Her hull mesh's foremost vertex, at the low tier (the same lofted
 * stations as every tier).
 */
describe("a full-model rammer's stem is where her blow lands", () => {
  it.each([...SHIP_IDS])("%s: her model's stem is her bow's", (id) => {
    const spec = getShip(id);
    const m = createTitanicModel(spec, { quality: "low", breakX: null });
    m.handles.root.updateMatrixWorld(true);
    let foremost = -Infinity;
    m.handles.root.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh || mesh.name !== "hull") return;
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox!.clone();
      box.applyMatrix4(mesh.matrixWorld);
      foremost = Math.max(foremost, box.max.x);
    });
    m.dispose();
    expect(Number.isFinite(foremost)).toBe(true);
    expect(Math.abs(foremost - bowOf(spec).stemX)).toBeLessThan(0.3);
  });
});
