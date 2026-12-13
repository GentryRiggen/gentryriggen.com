import { Texture } from "three";
import { vasa } from "@/lib/shipwreck/ships/vasa";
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

describe("the Vasa's model", () => {
  it("has a recipe of her own (the Titanic's needs a Boat deck)", () => {
    for (const l of vasa.liveries ?? []) {
      const r = recipeFor(vasa, l.id);
      expect(r.funnels).toEqual([]);
      expect(r.masts.map((m) => m.id)).toEqual(["fore", "main", "mizzen"]);
    }
  });

  it("builds at every quality and wears every paint", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const m = createTitanicModel(vasa, { quality, breakX: null });
      for (const l of vasa.liveries ?? []) m.handles.setLivery(l.id);
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
    }
  });
});
