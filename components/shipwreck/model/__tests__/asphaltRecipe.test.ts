import {
  Texture,
  type BufferAttribute,
  type InstancedMesh,
  type Mesh,
  type Object3D,
} from "three";
import {
  ASPHALT_BULB,
  ASPHALT_BULB_TIP_X,
  ASPHALT_GREEN,
  ASPHALT_STEM_TOP_X,
  asphalt,
} from "@/lib/shipwreck/ships/asphalt";
import { funLiveries } from "@/lib/shipwreck/ships/types";
import { GeoBuffer } from "../geoBuffer";
import {
  ASPHALT_ORANGE,
  ASPHALT_WHITE,
  CRANE,
  FREEFALL,
  HOUSE_FRONT,
  LOAD_LINE,
  VENT_POSTS,
  asphaltRecipe,
} from "../asphaltRecipe";
import { NAME_STERN_UV } from "../nameLayout";
import { createTitanicModel, recipeFor } from "../shipModel";
import type { ModelQuality } from "../buildShip";
import type { V3 } from "../titanicRecipe";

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

const r = asphaltRecipe(asphalt);
const { hull, layout: L } = r;
const deckZ = (name: string) => asphalt.decks.find((d) => d.name === name)!.z;
const dataBox = (id: string) =>
  asphalt.superstructure.find((b) => b.id === id)!;
const blockById = (id: string) => {
  const b = r.blocks!.find((x) => x.id === id);
  if (!b) throw new Error(`no block ${id}`);
  return b;
};
/** A block's top, over the keel. */
const blockTop = (id: string) => {
  const b = blockById(id);
  return r.deckZ(b.deck, 0) + (b.dz ?? 0) + b.h;
};
const stern = hull.xMin;

/** Inside her outline (her beam, the lifeboat over her stern and the bulb
 *  past her stem), keel to the radar mast's top. */
function onShip(p: V3): boolean {
  const [x, y, z] = p;
  if (x < stern - 4.5 || x > ASPHALT_BULB_TIP_X + 0.1) return false;
  if (Math.abs(y) > asphalt.beam / 2 + 0.35) return false;
  return z >= -0.1 && z <= 40;
}

describe("Atlantic Asphalt recipe", () => {
  it("is what the model builds for her, in her own colours", () => {
    expect(recipeFor(asphalt).spec).toBe(asphalt);
    expect(recipeFor(asphalt)).toBe(recipeFor(asphalt, "asphalt-2017"));
    const p = recipeFor(asphalt).paint!;
    expect(p.name).toBe("ATLANTIC ASPHALT");
    // A green hull, red from her load line down: well over her 6.9 m.
    expect(p.hull!.topsides).toBe(ASPHALT_GREEN);
    expect((p.hull!.bottom >> 16) & 0xff).toBeGreaterThan(0x70);
    expect(L.loadWaterline).toBe(LOAD_LINE);
    expect(L.loadWaterline - asphalt.draught).toBeGreaterThan(2);
    expect(L.bootTop).toBe(0);
    // White letters, her name only: no port, no marks.
    expect(p.letters!.bow).toBe(ASPHALT_WHITE);
    expect(p.letters!.stern).toBe(ASPHALT_WHITE);
    expect(p.letters!.emblem).toBeUndefined();
    expect(p.port).toBe("");
    // Her livery's colours are the model's.
    const own = asphalt.liveries!.find((l) => l.default)!;
    expect(own.look.hull).toBe(p.hull!.topsides);
    expect(own.look.funnel).toBe(p.funnel);
  });

  it("takes the tanker's fun paint over her own, the same shape", () => {
    const fun = funLiveries(asphalt);
    expect(fun.length).toBeGreaterThanOrEqual(1);
    for (const l of fun) {
      expect(l.id).toMatch(/^fun-tanker/);
      const fr = recipeFor(asphalt, l.id);
      expect(fr.paint!.funnel).toBe(l.fun!.paint.funnel);
      expect(fr.paint!.hull!.topsides).toBe(l.fun!.paint.topsides);
      expect(fr.paint!.name).toBe("ATLANTIC ASPHALT");
      expect(fr.boats).toBe(recipeFor(asphalt).boats);
      expect(fr.lights).toBe(recipeFor(asphalt).lights);
      // The forecastle's after face in her topsides' colour follows it.
      expect(
        fr.blocks!.find((b) => b.id === "forecastle-back")!.wallColor
      ).toBe(l.fun!.paint.topsides);
    }
  });

  it("is her size: 160 m with the bulb, 23.5 m beam, 13.2 m deep", () => {
    expect(L.sternX).toBe(asphalt.stations[0].x);
    expect(L.stemX).toBeCloseTo(ASPHALT_STEM_TOP_X, 6);
    // The bulb drawn whole, its tip her overall length's end.
    const b = r.bulb!;
    expect(b.x + b.a).toBeCloseTo(ASPHALT_BULB_TIP_X, 6);
    expect(b.z).toBe(ASPHALT_BULB.z);
    expect(b.x + b.a - L.sternX).toBeCloseTo(asphalt.loa, 1);
    let beam = 0;
    for (let x = hull.xMin; x <= hull.xMax; x += 0.5)
      beam = Math.max(beam, hull.topHalfBreadth(x));
    expect(2 * beam).toBeCloseTo(asphalt.beam, 1);
    expect(hull.zTop(0)).toBeCloseTo(asphalt.depth, 6);
    // Her data's lines amidships and at her waterline.
    for (const x of [-30, 0, 30])
      expect(hull.halfBreadth(x, asphalt.draught)).toBeCloseTo(
        asphalt.beam / 2,
        1
      );
    // A broad transom over her waterline (her data's lines close to a
    // point there), and her flare forward.
    expect(hull.topHalfBreadth(stern + 2)).toBeGreaterThan(7);
    expect(hull.topHalfBreadth(70)).toBeGreaterThan(6);
  });

  it("raises the forecastle and the poop on her data and stands the house's tiers at its heights", () => {
    const fc = dataBox("forecastle");
    const fcDeck = blockById("forecastle-deck");
    expect(fcDeck.x0).toBeCloseTo(fc.fromX + 0.1, 6);
    expect(blockTop("forecastle-deck")).toBeCloseTo(fc.topZ, 6);
    expect(blockById("forecastle").wall).toBe("plating");
    expect(blockTop("forecastle")).toBeGreaterThan(fc.topZ + 1);
    // The poop: her plating one tier up, aft of the house's front.
    expect(blockById("poop").wall).toBe("plating");
    expect(blockById("poop").x1).toBe(HOUSE_FRONT);
    // The tiers: the house's to her data's heights, the wheelhouse on top.
    expect(blockTop("house-low")).toBeCloseTo(dataBox("house-low").topZ, 6);
    expect(blockTop("house-high")).toBeCloseTo(dataBox("house-high").topZ, 6);
    expect(blockTop("house-high")).toBeCloseTo(deckZ("Bridge"), 6);
    expect(r.deckZ(blockById("wheelhouse").deck, 0)).toBeCloseTo(
      deckZ("Bridge"),
      6
    );
    // Five tiers over the main deck to the bridge (header).
    expect(Math.round((deckZ("Bridge") - deckZ("Main")) / 2.8)).toBe(5);
  });

  it("has the bridge's wide window band and wings out to her side", () => {
    const z = deckZ("Bridge");
    const band = r.lights.filter(
      (l) => l.n[0] === 1 && l.p[2] > z && l.p[2] < z + 2.8
    );
    expect(band.length).toBeGreaterThanOrEqual(10);
    const wings = r.boxes!.filter(
      (b) =>
        Math.abs(b.c[2] - (z - 0.15)) < 0.01 &&
        Math.abs(b.c[1]) + b.size[1] / 2 > asphalt.beam / 2
    );
    expect(wings).toHaveLength(2);
    // The radar mast on top, its scanners, two domes.
    expect(r.masts.map((m) => m.id)).toEqual(["fore", "main"]);
    expect(r.masts[1].baseZ).toBeGreaterThan(z);
    expect(r.radomes!.length).toBe(2);
  });

  it("has her funnel against the house: her data's, dark with a light band", () => {
    expect(r.funnels).toHaveLength(1);
    const [f] = r.funnels;
    const d = asphalt.funnels[0];
    expect([f.x, f.baseZ, f.topZ]).toEqual([d.x, d.baseZ, d.topZ]);
    expect(f.shape).toBeGreaterThan(3);
    expect(f.emblem).toBeUndefined();
    expect(f.stripes).toHaveLength(1);
    expect(f.stripes![0].color >> 16).toBeGreaterThan(0xd0);
    // Abaft the upper house, touching it.
    const high = blockById("house-high");
    expect(f.x).toBeLessThan(high.x0);
    expect(f.x + f.semiA).toBeGreaterThan(high.x0);
    // Exhaust pipes out of its top.
    const pipes = (r.slides ?? []).filter(
      (s) => s.points[1][2] > d.topZ && Math.abs(s.points[0][0] - d.x) < 3
    );
    expect(pipes.length).toBeGreaterThanOrEqual(3);
  });

  it("has the catwalk, pipes, vent posts, trunks, the manifold and the hose crane on her main deck", () => {
    const zMain = deckZ("Main");
    const zCat = zMain + 2.8;
    const walk = r.boxes!.filter(
      (b) => b.c[1] === 0 && Math.abs(b.c[2] - (zCat - 0.06)) < 0.01
    );
    const span =
      Math.max(...walk.map((b) => b.c[0] + b.size[0] / 2)) -
      Math.min(...walk.map((b) => b.c[0] - b.size[0] / 2));
    expect(span).toBeGreaterThan(110);
    // Long pipe runs down her deck.
    const runs = (r.slides ?? []).filter(
      (s) => Math.abs(s.points[1][0] - s.points[0][0]) > 100
    );
    expect(runs.length).toBeGreaterThanOrEqual(5);
    // The vent posts, each a T on top.
    for (const x of VENT_POSTS) {
      const post = (r.slides ?? []).filter(
        (s) => s.points[0][0] === x && s.points[1][0] === x
      );
      expect(post.length).toBeGreaterThanOrEqual(2);
      expect(post.some((s) => s.points[0][1] !== s.points[1][1])).toBe(true);
    }
    // A trunk over each pair of tanks, both sides.
    const trunks = r.boxes!.filter(
      (b) => b.size[0] > 8 && b.size[1] === 3 && b.size[2] === 1
    );
    expect(trunks).toHaveLength(12);
    // The manifold's crossovers reach both sides.
    const across = (r.slides ?? []).filter(
      (s) =>
        s.points[0][0] === s.points[1][0] &&
        s.points[1][1] - s.points[0][1] > 15
    );
    expect(across).toHaveLength(3);
    // The crane: its post at amidships, the jib stowed aft over its rest.
    const post = (r.slides ?? []).find(
      (s) => s.points[0][0] === CRANE.x && s.points[0][1] === CRANE.y
    );
    expect(post).toBeDefined();
    const jib = r.boxes!.find(
      (b) => b.size[0] > 12 && b.c[1] === CRANE.y && b.c[2] > zMain + 5
    );
    expect(jib).toBeDefined();
    expect(jib!.c[0] - jib!.size[0] / 2).toBeLessThan(CRANE.restX);
  });

  it("has the free-fall lifeboat on its ramp over her stern and a rescue boat", () => {
    const orange = r.boxes!.filter((b) => b.color === ASPHALT_ORANGE);
    expect(orange.length).toBeGreaterThanOrEqual(2);
    for (const b of orange) expect(b.pitch).toBeCloseTo(FREEFALL.pitch, 6);
    // Its bow out past her transom, low; its after end high by the house.
    const tubes = (r.slides ?? []).filter((s) => s.color === ASPHALT_ORANGE);
    const xs = tubes.flatMap((s) => s.points.map((p) => p[0]));
    expect(Math.min(...xs)).toBeLessThan(stern);
    expect(Math.max(...xs)).toBeGreaterThan(stern);
    expect(r.boats).toHaveLength(1);
    expect(r.boats[0].side).toBe("starboard");
    expect(r.boats[0].deckZ).toBeCloseTo(dataBox("house-low").topZ, 6);
    expect(r.paint!.boat!.hull).toBe(ASPHALT_ORANGE);
  });

  it("has the foremast, windlasses and bitts on the forecastle", () => {
    const fc = dataBox("forecastle");
    expect(r.masts[0].x).toBeGreaterThan(fc.fromX);
    expect(r.masts[0].baseZ).toBe(fc.topZ);
    const winches = (r.slides ?? []).filter(
      (s) =>
        s.points[0][0] > fc.fromX &&
        s.points[0][1] !== s.points[1][1] &&
        s.r > 0.5
    );
    expect(winches.length).toBe(4);
    expect(r.bollards.filter((b) => b.p[2] === fc.topZ).length).toBe(6);
    expect(r.anchors).toHaveLength(2);
  });

  it("names her in white on both bows and across her stern", () => {
    const bow = r.names.filter((n) => n.where === "bow");
    expect(bow.map((n) => n.side).sort()).toEqual(["port", "starboard"]);
    for (const n of bow) {
      // On her plating under the main deck, by the forecastle.
      expect(n.z + n.height / 2).toBeLessThan(deckZ("Main"));
      expect(n.z - n.height / 2).toBeGreaterThan(LOAD_LINE);
      expect(n.x).toBeGreaterThan(50);
    }
    const aft = r.names.filter((n) => n.side === "aft");
    expect(aft).toHaveLength(1);
    expect(aft[0].uv).toEqual(NAME_STERN_UV);
  });

  it("keeps every light, box and fitting on her", () => {
    const points: V3[] = [
      ...r.lights.map((l) => l.p),
      ...(r.boxes ?? []).map((b) => b.c),
      ...(r.slides ?? []).flatMap((s) => s.points),
      ...r.bollards.map((b) => b.p),
      ...(r.drums ?? []).map((b) => b.p),
      ...(r.canisters ?? []).map((c) => c.c),
      ...r.rails.flatMap((rail) => rail.points),
      ...(r.staffs ?? []).flatMap((s) => [s.foot, s.top]),
      ...r.wires.flatMap((w) => [w.a, w.b]),
    ];
    for (const p of points) expect([p, onShip(p)]).toEqual([p, true]);
    for (const l of r.lights) {
      expect(l.deck).toBeGreaterThanOrEqual(0);
      expect(l.deck).toBeLessThan(asphalt.decks.length);
      expect(Math.hypot(...l.n)).toBeCloseTo(1, 6);
    }
    expect(r.lights.length).toBeGreaterThan(100);
  });
});

describe("her model", () => {
  const build = (quality: ModelQuality, breakX: number | null = null) => {
    const m = createTitanicModel(asphalt, { quality, breakX });
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if ((o as Mesh).isMesh || (o as InstancedMesh).isInstancedMesh)
        meshes += 1;
    });
    return { m, t: m.handles.stats.triangles, meshes };
  };

  it("stays in budget at every quality, lighter lower down", () => {
    // She is drawn with the riverboat on an iPad mini 6 (the task's
    // budget: high about 120k triangles and 15 draw calls).
    const budget: Record<ModelQuality, number> = {
      high: 120_000,
      medium: 60_000,
      low: 30_000,
    };
    const seen: Record<string, number> = {};
    for (const q of ["high", "medium", "low"] as const) {
      const { m, t, meshes } = build(q);
      seen[q] = t;
      expect(t).toBeLessThan(budget[q]);
      expect(meshes).toBeLessThanOrEqual(15);
      m.dispose();
    }
    expect(seen.medium).toBeLessThan(seen.high * 0.7);
    expect(seen.low).toBeLessThan(seen.medium * 0.7);
  });

  it("builds broken (a crossover) at every tier", () => {
    for (const q of ["high", "medium", "low"] as const) {
      const broken = build(q, -10);
      expect(broken.t).toBeGreaterThan(0);
      broken.m.dispose();
    }
  });

  it("repaints live with no new geometry", () => {
    const { m } = build("medium");
    const h = m.handles;
    expect(h.livery).toBe("asphalt-2017");
    const colours = (root: Object3D) => {
      const out: number[][] = [];
      root.traverseVisible((o) => {
        const c = (o as Mesh).geometry?.getAttribute("color") as
          BufferAttribute | undefined;
        if (c) out.push(Array.from(c.array));
      });
      return out;
    };
    const before = colours(h.root);
    for (const l of funLiveries(asphalt)) h.setLivery(l.id);
    const made = jest.spyOn(GeoBuffer.prototype, "toGeometry");
    for (const l of funLiveries(asphalt)) h.setLivery(l.id);
    h.setLivery("asphalt-2017");
    expect(made).not.toHaveBeenCalled();
    made.mockRestore();
    expect(colours(h.root)).toEqual(before);
    m.dispose();
  });
});
