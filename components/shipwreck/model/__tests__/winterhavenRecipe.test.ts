import { Mesh, type Object3D, type Texture } from "three";
import { findsFor } from "@/lib/shipwreck/dive";
import {
  WINTERHAVEN_DECK_Z,
  WINTERHAVEN_WINDOWS,
  winterhaven,
} from "@/lib/shipwreck/ships/winterhaven";
import { buildShipPart } from "../buildShip";
import { createTitanicModel, recipeFor } from "../shipModel";
import type { V3 } from "../titanicRecipe";
import { PLATFORM, SINK, WHEEL, WINTERHAVEN_SPOTS } from "../winterhavenShape";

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

function meshes(root: Object3D): Mesh[] {
  const out: Mesh[] = [];
  root.traverse((o) => {
    if ((o as Mesh).isMesh) out.push(o as Mesh);
  });
  return out;
}

describe("the $1 Yacht's model", () => {
  const r = recipeFor(winterhaven);

  it("is a motor yacht of her own: no funnel, mast or ship's boats", () => {
    expect(r.funnels).toEqual([]);
    expect(r.masts).toEqual([]);
    expect(r.boats).toEqual([]);
  });

  it("has her data's deck, length and flybridge, the platform over her stern", () => {
    expect(r.hull.xMax).toBe(winterhaven.stations.at(-1)!.x);
    for (const x of [-8, -4, 0])
      expect(r.hull.topHalfBreadth(x)).toBeCloseTo(2.3, 0);
    const skins = r.skins!.flatMap((s) => s.rows.flat());
    const top = Math.max(...skins.map((p) => p[2]));
    const fly = winterhaven.superstructure.find((b) => b.id === "flybridge")!;
    expect(Math.abs(top - fly.topZ)).toBeLessThan(0.2);
    const after = Math.min(...PLATFORM.map(([x]) => x));
    expect(after).toBeLessThan(r.hull.xMin - 1.2);
  });

  it("puts her big windows where her data's row is, the same each side but one open", () => {
    const { fromX, toX, zLow, zHigh } = WINTERHAVEN_WINDOWS;
    const row = r.lights.filter((l) => Math.abs(l.n[1]) > 0.5);
    const of = (s: number) => row.filter((l) => Math.sign(l.p[1]) === s);
    expect(of(1)).toHaveLength(7);
    expect(of(-1)).toHaveLength(6);
    for (const l of row) {
      expect(l.p[0] - l.w / 2).toBeGreaterThan(fromX - 0.2);
      expect(l.p[0] + l.w / 2).toBeLessThan(toX + 0.2);
      expect(l.p[2] - l.h / 2).toBeCloseTo(zLow, 5);
      expect(l.p[2] + l.h / 2).toBeCloseTo(zHigh, 5);
    }
  });

  it("has only WINTER HAVEN painted on her, across her stern", () => {
    expect(r.paint!.name).toBe("WINTER HAVEN");
    expect(r.paint!.port).toBe("");
    expect(r.names.map((n) => [n.where, n.side])).toEqual([["stern", "aft"]]);
  });

  it("stands her people on a floor at every spot", () => {
    // Her decks' points (the seat is a box, its own height).
    const floors = r.skins!.flatMap((s) => s.rows.flat());
    const { seat, ...spots } = WINTERHAVEN_SPOTS;
    for (const [where, list] of Object.entries(spots))
      for (const [x, y, z] of list as readonly V3[]) {
        const near = floors.filter(
          (p) => Math.hypot(p[0] - x, p[1] - y) < 0.35 && p[2] < z + 0.3
        );
        const platform =
          where === "platform" || where === "deck" ? [WINTERHAVEN_DECK_Z] : [];
        const off = Math.min(
          ...[...near.map((p) => p[2]), ...platform].map((f) => Math.abs(f - z))
        );
        expect({ where, x, onFloor: off < 0.06 }).toEqual({
          where,
          x,
          onFloor: true,
        });
      }
    expect(seat[0][2]).toBeGreaterThan(WINTERHAVEN_SPOTS.flybridge[0][2]);
  });

  it("has the wheel and the sink where the dive finds them", () => {
    const at = (id: string) => {
      const w = findsFor("winterhaven").find((f) => f.id === id)!.where;
      return w.on === "hull" ? [w.x, w.y, w.z] : null;
    };
    expect(at("wheel")).toEqual(WHEEL);
    expect(at("sink")).toEqual(SINK);
  });

  it("draws more at each tier", () => {
    const tris = QUALITIES.map((q) => {
      const d = buildShipPart(r, "whole", null, q);
      return d.hull.triangleCount + d.paint.triangleCount;
    });
    expect(tris[0]).toBeLessThan(tris[1]);
    expect(tris[1]).toBeLessThan(tris[2]);
  });

  it("keeps to her budget (60k triangles, 12 draws), lit at every vertex", () => {
    const model = createTitanicModel(winterhaven, {
      quality: "high",
      breakX: null,
    });
    const all = meshes(model.handles.root);
    expect(all.length).toBeLessThanOrEqual(12);
    expect(model.triangles).toBeLessThanOrEqual(60_000);
    for (const mesh of all) {
      const n = mesh.geometry.getAttribute("normal");
      if (!n) continue;
      let least = Infinity;
      for (let i = 0; i < n.count; i += 1)
        least = Math.min(least, Math.hypot(n.getX(i), n.getY(i), n.getZ(i)));
      expect(least).toBeGreaterThan(0.5);
    }
    model.dispose();
  });

  it("wears her real white first, then the billion-dollar gold and the rest", () => {
    const liveries = winterhaven.liveries!;
    expect(liveries[0].fun).toBeUndefined();
    const fun = liveries.filter((l) => l.fun);
    expect(fun[0].id).toBe("fun-billion-gold");
    expect(fun.length).toBeGreaterThanOrEqual(5);
    const real = buildShipPart(r, "whole", null, "low").paint;
    for (const l of fun) {
      const p = recipeFor(winterhaven, l.id);
      expect(p.paint!.hull!.topsides).toBe(l.fun!.paint.topsides);
      // Her upperworks follow it: none left in her own white.
      const own = r.paint!.funnel;
      expect(p.skins!.some((s) => s.color === l.fun!.paint.funnel)).toBe(true);
      expect(p.skins!.some((s) => s.color === own)).toBe(false);
      // Colours only: the same shape, so a swap in the dock is quick.
      const swapped = buildShipPart(p, "whole", null, "low").paint;
      expect(swapped.vertexCount).toBe(real.vertexCount);
    }
  });
});
