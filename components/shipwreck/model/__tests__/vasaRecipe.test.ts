import { Mesh, Texture, type Object3D } from "three";
import { DIVE_SITES } from "@/lib/shipwreck/dive/sites";
import { vasa, vasaSheerZ } from "@/lib/shipwreck/ships/vasa";
import { buildShipPart } from "../buildShip";
import { createTitanicModel, recipeFor } from "../shipModel";
import {
  VASA_CANVAS,
  VASA_FLAG,
  VASA_LOOKS,
  VASA_RIG,
  VASA_SAILS_FURLED,
  VASA_SAILS_SET,
  vasaGunports,
} from "../vasaRecipe";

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

describe("the Vasa's model", () => {
  const r = recipeFor(vasa);

  it("has a recipe of her own: three masts and a bowsprit, no funnels", () => {
    for (const l of vasa.liveries ?? []) {
      const lr = recipeFor(vasa, l.id);
      expect(lr.funnels).toEqual([]);
      expect(lr.funnelGuys).toEqual([]);
      expect(lr.masts.map((m) => m.id)).toEqual(["fore", "main", "mizzen"]);
    }
    expect((r.rig ?? []).map((p) => p.id)).toEqual(
      expect.arrayContaining(["fore", "main", "mizzen", "bowsprit"])
    );
    // Nothing of hers moves on its own: every rig part is fixed.
    expect((r.rig ?? []).every((p) => p.fixed)).toBe(true);
  });

  it("stands 52.5 m from her keel to her main truck (R1)", () => {
    const main = r.rig!.find((p) => p.id === "main")!;
    const top = Math.max(...main.spars.flatMap((s) => [s.a[2], s.b[2]]));
    expect(top).toBeCloseTo(52.5, 5);
    expect(r.masts.find((m) => m.id === "main")!.topZ).toBe(
      VASA_RIG.main.truck
    );
  });

  it("draws her gunports where her data's rows put them (R4)", () => {
    const rows = vasa.portholes ?? [];
    expect(rows).toHaveLength(4);
    const lids = (r.boxes ?? []).filter(
      (b) => Math.abs(Math.abs(b.yaw ?? 0) - Math.PI / 2) < 1e-9 && !b.lod
    );
    expect(lids).toHaveLength(48);
    for (const row of rows) {
      const ports = vasaGunports(row);
      expect(ports).toHaveLength(12);
      const mid = (row.fromX + row.toX) / 2;
      for (const p of ports) {
        expect(p.x).toBeGreaterThan(row.fromX);
        expect(p.x).toBeLessThan(row.toX);
        // The sim's rule (run.ts): the row's height plus the sheer's rise.
        expect(p.z).toBeCloseTo(row.z + vasaSheerZ(p.x) - vasaSheerZ(mid), 9);
        const s = row.side === "port" ? 1 : -1;
        // A lid hinged over each, on her own side.
        expect(
          lids.some(
            (b) =>
              Math.abs(b.c[0] - p.x) < 1e-6 &&
              Math.sign(b.c[1]) === s &&
              b.c[2] > p.z + 0.3 &&
              b.c[2] < p.z + 0.8
          )
        ).toBe(true);
      }
    }
  });

  it("sets the four sails of 10 August 1628 and furls the other six", () => {
    expect(VASA_SAILS_SET).toHaveLength(4);
    expect(VASA_SAILS_FURLED).toHaveLength(6);
    const set = (r.sails ?? []).filter((s) => !s.flag);
    expect(set).toHaveLength(VASA_SAILS_SET.length);
    for (const s of set) {
      expect(s.color).toBe(VASA_CANVAS);
      // Full to leeward: the wind is on her starboard side, so to port.
      expect(s.toward[1]).toBeGreaterThan(0);
      expect(s.belly).toBeGreaterThan(0);
    }
    const furled = (r.rig ?? [])
      .flatMap((p) => p.spars)
      .filter((sp) => sp.paint === VASA_CANVAS);
    expect(furled).toHaveLength(VASA_SAILS_FURLED.length);
    // Swedish flags: blue with a yellow cross.
    const flags = (r.sails ?? []).filter((s) => s.flag);
    expect(flags.length).toBeGreaterThanOrEqual(4);
    for (const f of flags) {
      expect(f.color).toBe(VASA_FLAG.blue);
      expect(f.cross?.color).toBe(VASA_FLAG.yellow);
    }
  });

  it("draws more at each tier, sails and hull at every one", () => {
    const tris = QUALITIES.map((q) => {
      const d = buildShipPart(r, "whole", null, q);
      // Her canvas is in the wooden tail (gone in her dive).
      expect(d.wood.vertexCount).toBeGreaterThan(0);
      expect(d.hull.triangleCount).toBeGreaterThan(0);
      return d.paint.triangleCount + d.wood.triangleCount;
    });
    expect(tris[0]).toBeLessThan(tris[1]);
    expect(tris[1]).toBeLessThan(tris[2]);
    // Ratlines and the rest of her rigging are lines, at high only.
    expect(
      buildShipPart(r, "whole", null, "high").lines.pos.length
    ).toBeGreaterThan(3000);
    expect(buildShipPart(r, "whole", null, "medium").lines.pos).toHaveLength(0);
  });

  it("wears both her real paints: oiled oak and red, then the museum's dark", () => {
    const c = recipeFor(vasa, "colours-1628");
    const m = recipeFor(vasa, "museum-today");
    expect(c.paint?.hull?.topsides).toBe(VASA_LOOKS["colours-1628"].oak);
    expect(m.paint?.hull?.topsides).toBe(VASA_LOOKS["museum-today"].oak);
    const waist = (x: typeof c) => x.blocks!.find((b) => b.id === "waist")!;
    expect(waist(c).wallColor).toBe(VASA_LOOKS["colours-1628"].trim);
    expect(waist(m).wallColor).toBe(VASA_LOOKS["museum-today"].trim);
    // The carvings go dark too: no gilt left in the museum.
    const gold = VASA_LOOKS["colours-1628"].gold;
    expect((c.prisms ?? []).some((p) => p.color === gold)).toBe(true);
    expect((m.prisms ?? []).some((p) => p.color === gold)).toBe(false);
    // Same shape in both (a livery is paint only).
    expect(m.prisms).toHaveLength(c.prisms!.length);
    expect(m.boxes).toHaveLength(c.boxes!.length);
  });

  it("repaints her trim in a fun paint", () => {
    for (const l of vasa.liveries ?? []) {
      if (!l.fun) continue;
      const f = recipeFor(vasa, l.id);
      const waist = f.blocks!.find((b) => b.id === "waist")!;
      expect(waist.wallColor).toBe(l.fun.paint.funnel);
      expect(f.paint?.hull?.topsides).toBe(l.fun.paint.topsides);
    }
  });

  it("builds at every quality, wears every paint, and has no funnel", () => {
    for (const quality of QUALITIES) {
      const m = createTitanicModel(vasa, { quality, breakX: null });
      for (const l of vasa.liveries ?? []) m.handles.setLivery(l.id);
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      expect(m.handles.funnels).toHaveLength(0);
      expect(meshes(m.handles.root).some((o) => /funnel/.test(o.name))).toBe(
        false
      );
      // Her canvas folds into the paint mesh's wooden tail.
      expect(
        meshes(m.handles.root).some(
          (o) => typeof o.userData.woodFrom === "number"
        )
      ).toBe(true);
    }
  });

  it("leaves her sails out of her dive (the canvas rotted; her wood stayed)", () => {
    const site = DIVE_SITES.vasa!;
    expect(site.woodGone).toBe(false);
    expect(site.canvasGone).toBe(true);
  });

  it("has a real normal at every vertex (a zero one is NaN in the shader)", () => {
    const m = createTitanicModel(vasa, { quality: "high", breakX: null });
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
