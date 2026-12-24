import type { Texture } from "three";
import { createTitanicModel } from "@/components/shipwreck/model/shipModel";
import { getShip, SHIP_IDS } from "@/lib/shipwreck/ships";

// The textures draw into canvases: stand-ins here, as liveries.test.ts.
jest.mock("@/components/shipwreck/model/textures", () => {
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

// The ice cube snaps every ship in two, so every ship's model needs halves.
test.each(SHIP_IDS)("%s's model breaks in two", (id) => {
  const spec = getShip(id);
  const first = spec.stations[0].x;
  const last = spec.stations[spec.stations.length - 1].x;
  const model = createTitanicModel(spec, {
    quality: "low",
    breakX: first + (last - first) * 0.4,
  });
  expect(model.handles.bow).toBeDefined();
  expect(model.handles.stern).toBeDefined();
  model.dispose();
});
