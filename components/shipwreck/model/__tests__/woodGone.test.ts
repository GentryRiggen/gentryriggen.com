import { getShip } from "@/lib/shipwreck/ships";
import { lusitania } from "@/lib/shipwreck/ships/lusitania";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import type { InstancedMesh, Mesh } from "three";
import { buildShipPart } from "../buildShip";
import { createTitanicModel, recipeFor } from "../shipModel";

// The canvases the textures draw need a browser: stand-ins here.
jest.mock("../textures", () => {
  const tex = () => new (jest.requireActual("three").Texture)();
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
 * Her wooden houses (`House.wood`: the Olympic class's wheelhouse), which
 * a dive where her wood is gone does not draw (the Titanic's telemotor
 * stands in the open): built into the tail of her paint (and dazzle) mesh,
 * no mesh of its own, hidden by a draw range (`setWoodGone`).
 */

const meshesWithWood = (m: ReturnType<typeof createTitanicModel>) => {
  const out: Mesh[] = [];
  m.handles.root.traverse((o) => {
    if (o.userData.woodFrom !== undefined) out.push(o as Mesh);
  });
  return out;
};

describe("her wooden houses", () => {
  it("are only the wheelhouse: its walls and roof, from her bridge deck up", () => {
    const r = recipeFor(titanic);
    const wood = r.houses.filter((h) => h.wood);
    expect(wood.map((h) => h.id)).toEqual(["wheelhouse"]);
    const h = wood[0];
    const d = buildShipPart(r, "whole", null, "low");
    expect(d.wood.triangleCount).toBeGreaterThan(0);
    expect(d.woodDazzle.triangleCount).toBe(0);
    const pos = d.wood.pos;
    for (let i = 0; i < pos.length; i += 3) {
      // Three axes (x, z, −y): inside the house's own box.
      expect(pos[i]).toBeGreaterThanOrEqual(h.x0 - 1e-6);
      expect(pos[i]).toBeLessThanOrEqual(h.x1 + 1e-6);
      expect(pos[i + 1]).toBeGreaterThanOrEqual(Math.min(h.z0, h.z1) - 1e-6);
      expect(pos[i + 1]).toBeLessThanOrEqual(Math.max(h.z0, h.z1) + h.h + 1e-6);
      expect(-pos[i + 2]).toBeGreaterThanOrEqual(h.y0 - 1e-6);
      expect(-pos[i + 2]).toBeLessThanOrEqual(h.y1 + 1e-6);
    }
  });

  it("moves her geometry into the tail, never adds or drops any", () => {
    const r = recipeFor(titanic);
    const plain = {
      ...r,
      houses: r.houses.map((h) => ({ ...h, wood: undefined })),
    };
    const before = buildShipPart(plain, "whole", null, "low");
    const after = buildShipPart(r, "whole", null, "low");
    expect(after.paint.triangleCount + after.wood.triangleCount).toBe(
      before.paint.triangleCount
    );
  });

  it("hide and show by her paint mesh's draw range, the rest still drawn", () => {
    const m = createTitanicModel(titanic, { quality: "low", breakX: null });
    try {
      const meshes = meshesWithWood(m);
      expect(meshes.map((x) => x.name)).toEqual(["paint"]);
      const paint = meshes[0];
      const from = paint.userData.woodFrom as number;
      expect(from).toBeGreaterThan(0);
      expect(from).toBeLessThan(paint.geometry.index!.count);
      m.handles.setWoodGone(true);
      expect(paint.geometry.drawRange.count).toBe(from);
      m.handles.setWoodGone(false);
      expect(paint.geometry.drawRange.count).toBe(Infinity);
    } finally {
      m.dispose();
    }
  });

  it("take their windows with them: the pane mesh's last instances", () => {
    const d = buildShipPart(recipeFor(titanic), "whole", null, "low");
    // The wheelhouse front's nine windows (titanicRecipe.ts, x 70.9).
    expect(d.woodLights).toHaveLength(9);
    for (const l of d.woodLights) expect(l.p[0]).toBeCloseTo(70.93, 2);
    expect(d.windows.some((l) => Math.abs(l.p[0] - 70.93) < 0.05)).toBe(false);
    const m = createTitanicModel(titanic, { quality: "low", breakX: null });
    try {
      let panes: InstancedMesh | null = null;
      m.handles.root.traverse((o) => {
        if (o.userData.woodInstances !== undefined) panes = o as InstancedMesh;
      });
      const windows = panes as InstancedMesh | null;
      expect(windows?.name).toBe("windows");
      const all = windows!.instanceMatrix.count;
      expect(windows!.userData.woodInstances).toBe(9);
      m.handles.setWoodGone(true);
      expect(windows!.count).toBe(all - 9);
      m.handles.setWoodGone(false);
      expect(windows!.count).toBe(all);
    } finally {
      m.dispose();
    }
  });

  it("ride on both halves' side of the break they stand on", () => {
    const m = createTitanicModel(titanic, { quality: "low", breakX: -27 });
    try {
      // The wheelhouse (x 66–71) is on the bow half.
      const meshes = meshesWithWood(m);
      expect(meshes).toHaveLength(1);
      let inBow = false;
      m.handles.bow.traverse((o) => {
        if (o === meshes[0]) inBow = true;
      });
      expect(inBow).toBe(true);
    } finally {
      m.dispose();
    }
  });

  it("follow the Olympic's dazzle walls into the dazzle mesh's tail", () => {
    const olympic = getShip("olympic");
    const d = buildShipPart(
      recipeFor(olympic, "dazzle-1918"),
      "whole",
      null,
      "low"
    );
    expect(d.woodDazzle.triangleCount).toBeGreaterThan(0);
    const m = createTitanicModel(olympic, { quality: "low", breakX: null });
    try {
      const names = meshesWithWood(m)
        .map((x) => x.name)
        .sort();
      expect(names).toEqual(["dazzle", "paint"]);
    } finally {
      m.dispose();
    }
  });

  it("are none on a ship without wooden houses", () => {
    const m = createTitanicModel(lusitania, { quality: "low", breakX: null });
    try {
      expect(meshesWithWood(m)).toHaveLength(0);
      m.handles.setWoodGone(true);
    } finally {
      m.dispose();
    }
  });
});
