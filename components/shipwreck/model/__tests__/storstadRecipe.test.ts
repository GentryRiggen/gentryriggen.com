import { Texture, type Mesh } from "three";
import { carpathia } from "@/lib/shipwreck/ships/carpathia";
import { empress } from "@/lib/shipwreck/ships/empress";
import { storstad } from "@/lib/shipwreck/ships/storstad";
import { funLiveries, type ShipSpec } from "@/lib/shipwreck/ships/types";
import { createTitanicModel, recipeFor } from "../shipModel";
import { STORSTAD_BOAT_COUNT, storstadRecipe } from "../storstadRecipe";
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

const r = storstadRecipe(storstad);
const { hull, layout: L } = r;
const edge = (x: number) => hull.topHalfBreadth(x);

function withinHull(p: V3, slack = 0.15): boolean {
  const [x, y, z] = p;
  if (x < hull.xMin - slack || x > hull.xMax + slack) return false;
  if (Math.abs(y) > edge(x) + slack + 0.6) return false;
  return z >= -slack && z <= 40;
}

describe("Storstad recipe", () => {
  it("is what the model builds for her, in her collier's colours", () => {
    expect(recipeFor(storstad).spec).toBe(storstad);
    expect(recipeFor(storstad)).toBe(recipeFor(storstad, "collier-1914"));
    const p = r.paint!;
    expect(p.name).toBe("STORSTAD");
    // One black funnel, a black hull with a red boot-top.
    expect(p.funnel).toBe(0x121315);
    expect(p.funnelTop).toBe(0x121315);
    expect(p.hull!.topsides).toBe(0x121315);
    expect((p.hull!.boot! >> 16) & 0xff).toBeGreaterThan(0x70);
    expect(r.funnels.every((f) => !f.emblem && !f.stripes)).toBe(true);
    // The white bridge house.
    const bridge = r.blocks!.find((b) => b.id === "bridge-house")!;
    expect(bridge.wall).toBe("white");
    expect(bridge.wallColor).toBeUndefined();
  });

  it("has one real paint and one fun paint", () => {
    expect(storstad.liveries).toHaveLength(2);
    const [fun] = funLiveries(storstad);
    const fr = recipeFor(storstad, fun.id);
    expect(fr.paint!.hull!.topsides).toBe(fun.fun!.paint.topsides);
    expect(fr.paint!.funnel).toBe(fun.fun!.paint.funnel);
    // The wells' black bulwarks follow the fun topsides.
    expect(
      fr.blocks!.find((b) => b.id === "forward-well-bulwark")!.wallColor
    ).toBe(fun.fun!.paint.topsides);
  });

  it("is her length and her data's houses", () => {
    expect(L.stemX).toBe(storstad.stations[storstad.stations.length - 1].x);
    expect(L.sternX).toBe(storstad.stations[0].x);
    const [aft, bridge, fc] = storstad.superstructure;
    const block = (id: string) => r.blocks!.find((b) => b.id === id)!;
    expect(block("forecastle").x0).toBe(fc.fromX);
    expect(block("bridge-house").x0).toBe(bridge.fromX);
    expect(block("bridge-house").x1).toBe(bridge.toX);
    const after = r.houses.find((h) => h.id === "after-house")!;
    expect([after.x0, after.x1, after.y1]).toEqual([
      aft.fromX,
      aft.toX,
      aft.halfBreadthM,
    ]);
    for (const b of r.blocks!)
      expect(storstad.decks.map((d) => d.name)).toContain(b.deck);
  });

  it("stands her funnel on the casing just abaft the bridge house", () => {
    expect(r.funnels).toHaveLength(1);
    const [f] = r.funnels;
    expect(f.x).toBe(storstad.funnels[0].x);
    expect(f.baseZ).toBe(storstad.funnels[0].baseZ);
    expect(f.x).toBeLessThan(L.bridgeDeckFrom);
    const casing = r.houses.find((h) => h.id === "engine-casing")!;
    expect(f.x).toBeGreaterThan(casing.x0);
    expect(f.x).toBeLessThan(casing.x1);
    // Its foot on the casing's roof.
    expect(f.baseZ).toBeCloseTo(casing.z0 + casing.h, 1);
  });

  it("has two masts with cargo derricks and four hatches", () => {
    expect(r.masts.map((m) => m.id)).toEqual(["fore", "main"]);
    expect(r.masts.every((m) => m.yard === false)).toBe(true);
    expect(r.hatches).toHaveLength(4);
    const [fore, main] = r.masts;
    expect(fore.x).toBeGreaterThan(L.bridgeDeckTo);
    expect(fore.x).toBeLessThan(L.forecastleFrom);
    expect(main.x).toBeLessThan(L.bridgeDeckFrom);
    // Derricks: long thin boxes in the mast paint, two a mast.
    const derricks = r.boxes!.filter(
      (b) => b.size[0] > 8 && b.color === r.paint!.mast
    );
    expect(derricks).toHaveLength(4);
    // Each hatch in a well, clear of the masts and houses.
    for (const h of r.hatches) {
      for (const m of r.masts)
        expect(m.x < h.x0 - 1 || m.x > h.x1 + 1).toBe(true);
      expect(h.x1 < L.bridgeDeckFrom - 4 || h.x0 > L.bridgeDeckTo).toBe(true);
    }
  });

  it("has her boats on the bridge deck, two a side", () => {
    expect(r.boats).toHaveLength(STORSTAD_BOAT_COUNT);
    for (const b of r.boats) {
      expect(b.deckZ).toBeCloseTo(r.deckZ("Bridge", b.x), 6);
      expect(b.x - b.length / 2).toBeGreaterThan(L.bridgeDeckFrom);
      expect(b.x + b.length / 2).toBeLessThan(L.bridgeDeckTo);
      expect(Math.abs(b.y) + b.beam / 2).toBeLessThan(edge(b.x));
    }
    for (const a of r.boats)
      for (const b of r.boats)
        if (a !== b)
          expect(
            Math.abs(a.x - b.x) >= (a.length + b.length) / 2 ||
              Math.abs(a.y - b.y) >= (a.beam + b.beam) / 2
          ).toBe(true);
    expect(r.davits).toHaveLength(2 * STORSTAD_BOAT_COUNT);
  });

  it("keeps every light and placement on the ship", () => {
    expect(r.lights.length).toBeGreaterThan(60);
    for (const l of r.lights) {
      expect([l.p, withinHull(l.p)]).toEqual([l.p, true]);
      expect(l.deck).toBeGreaterThanOrEqual(0);
      expect(l.deck).toBeLessThan(storstad.decks.length);
    }
    const points: V3[] = [
      ...r.vents.map((v) => v.p),
      ...r.bollards.map((v) => v.p),
      ...r.capstans.map((v) => v.p),
      ...(r.boxes ?? []).map((b) => b.c),
      ...r.rails.flatMap((run) => run.points),
      ...r.wires.flatMap((w) => [w.a, w.b]),
      ...r.funnelGuys.flat().flatMap((w) => [w.a, w.b]),
      ...r.anchors.map((a) => a.p),
      ...(r.staffs ?? []).flatMap((s) => [s.foot, s.top]),
    ];
    for (const p of points) expect([p, withinHull(p)]).toEqual([p, true]);
  });

  it("has one screw in its aperture and the rudder abaft it", () => {
    expect(r.propellers).toHaveLength(1);
    const [p] = r.propellers;
    expect(p.hub[1]).toBe(0);
    expect(p.hub[2] - p.radius).toBeGreaterThan(0.3);
    expect(p.hub[2] + p.radius).toBeLessThan(storstad.draught);
    // The aperture: no hull where the blades turn.
    expect(hull.halfBreadth(p.hub[0], p.hub[2])).toBe(0);
    const xs = r.rudder.outline.map(([x]) => x);
    expect(Math.max(...xs)).toBeLessThan(p.hub[0] - 0.5);
  });

  it("names her on both bows", () => {
    expect(r.names.filter((n) => n.where === "bow")).toHaveLength(2);
    expect(r.paint!.port).toBe("KRISTIANIA");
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
    m.dispose();
    return { t, meshes };
  };

  it("draws well under a liner's triangles", () => {
    const hers = count(storstad);
    const liner = count(empress);
    const carp = count(carpathia);
    console.log(
      `Storstad ${hers.t} tris / ${hers.meshes} meshes; Empress ${liner.t}; Carpathia ${carp.t} / ${carp.meshes}`
    );
    expect(hers.t).toBeLessThan(liner.t / 2);
    // Most of hers is the hull, which every ship builds the same way.
    expect(hers.t).toBeLessThan(carp.t * 0.65);
    expect(hers.meshes).toBeLessThanOrEqual(carp.meshes);
  });

  it("builds broken and at every tier", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const m = createTitanicModel(storstad, { quality, breakX: -10 });
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      console.log(`Storstad ${quality} broken ${m.handles.stats.triangles}`);
      m.dispose();
      const w = createTitanicModel(storstad, { quality, breakX: null });
      console.log(`Storstad ${quality} whole ${w.handles.stats.triangles}`);
      w.dispose();
    }
  });
});
