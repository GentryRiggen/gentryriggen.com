import { Texture, type Mesh } from "three";
import { MARY_LIVERIES, mary } from "@/lib/shipwreck/ships/mary";
import { funLiveries } from "@/lib/shipwreck/ships/types";
import {
  FORECASTLE_M,
  MARY_BOATS_A_SIDE,
  MARY_CUNARD_PAINT,
  MARY_GREY_PAINT,
  maryRecipe,
} from "../maryRecipe";
import { createTitanicModel, recipeFor } from "../shipModel";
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

const r = maryRecipe(mary);
const { hull, layout: L } = r;
const edge = (x: number) => hull.topHalfBreadth(x);
const look = (id: string) => MARY_LIVERIES.find((l) => l.id === id)!.look!;

/** Inside the ship's plan outline (a little slack), keel to masthead. */
function withinHull(p: V3, slack = 0.15): boolean {
  const [x, y, z] = p;
  if (x < hull.xMin - slack || x > hull.xMax + 1) return false;
  if (Math.abs(y) > edge(x) + slack + 0.6) return false;
  return z >= -slack && z <= 75;
}

describe("Queen Mary recipe", () => {
  it("starts in her story's wartime grey, her name still on her bows", () => {
    expect(recipeFor(mary).spec).toBe(mary);
    expect(recipeFor(mary)).toBe(recipeFor(mary, "grey-1942"));
    const p = recipeFor(mary).paint!;
    expect(p).toBe(MARY_GREY_PAINT);
    // The paint matches her data's paint tray.
    expect(p.hull!.topsides).toBe(look("grey-1942").hull);
    expect(p.funnel).toBe(look("grey-1942").funnel);
    expect(p.funnelTop).toBe(look("grey-1942").top);
    expect(p.walls).toBe(p.hull!.topsides);
    expect(r.names.filter((n) => n.where === "bow")).toHaveLength(2);
    // No bands on grey funnels; the guys are rigging and stay.
    for (const f of r.funnels) expect(f.bands).toHaveLength(0);
    for (const g of r.funnelGuys) expect(g.length).toBeGreaterThan(0);
  });

  it("has her Cunard look: black hull, red funnels, two bands", () => {
    const c = recipeFor(mary, "cunard-1936");
    expect(c).not.toBe(recipeFor(mary));
    expect(c.paint).toBe(MARY_CUNARD_PAINT);
    expect(c.paint!.hull!.topsides).toBe(look("cunard-1936").hull);
    expect(c.paint!.funnel).toBe(look("cunard-1936").funnel);
    expect(c.paint!.funnelTop).toBe(look("cunard-1936").top);
    expect(c.paint!.name).toBe("QUEEN MARY");
    expect(c.paint!.port).toBe("LIVERPOOL");
    expect(c.names.filter((n) => n.where === "bow")).toHaveLength(2);
    expect(c.names.filter((n) => n.where === "stern")).toHaveLength(1);
    for (const f of c.funnels) expect(f.bands).toHaveLength(2);
    // Same shape: the boats and the guys are where they were.
    expect(JSON.stringify(c.boats)).toBe(JSON.stringify(r.boats));
    expect(JSON.stringify(c.funnelGuys)).toBe(JSON.stringify(r.funnelGuys));
  });

  it("takes at least five of the liners' fun paints", () => {
    const fun = funLiveries(mary);
    expect(fun.length).toBeGreaterThanOrEqual(5);
    expect(fun.map((l) => l.id)).not.toContain("fun-cunard");
    for (const l of fun) {
      const fr = recipeFor(mary, l.id);
      expect(fr.paint!.funnel).toBe(l.fun!.paint.funnel);
      expect(fr.paint!.hull!.topsides).toBe(l.fun!.paint.topsides);
      expect(JSON.stringify(fr.boats)).toBe(JSON.stringify(r.boats));
    }
  });

  it("is her real length, 1,019 ft overall (310.7 m), within 1%", () => {
    const loa = 310.7;
    expect(L.stemX - L.sternX).toBeGreaterThan(loa * 0.99);
    expect(L.stemX - L.sternX).toBeLessThan(loa * 1.01);
  });

  it("has her three funnels from her data and two masts", () => {
    expect(r.funnels).toHaveLength(3);
    r.funnels.forEach((f, i) => {
      expect(f.x).toBe(mary.funnels[i].x);
      expect(f.baseZ).toBe(mary.funnels[i].baseZ);
      expect(f.topZ).toBe(mary.funnels[i].topZ);
      expect(f.semiA).toBeGreaterThan(f.semiB);
    });
    expect(r.masts).toHaveLength(2);
    // The foremast in the well deck, between her houses and the forecastle.
    const promenade = mary.superstructure.find((b) => b.id === "promenade")!;
    const fore = r.masts.find((m) => m.id === "fore")!;
    expect(fore.x).toBeGreaterThan(promenade.toX);
    expect(fore.x).toBeLessThan(L.stemX - FORECASTLE_M);
  });

  it("stands her houses on her data's boxes", () => {
    const box = (id: string) => mary.superstructure.find((b) => b.id === id)!;
    const block = (id: string) => r.blocks!.find((b) => b.id === id)!;
    expect([block("promenade-house").x0, block("promenade-house").x1]).toEqual([
      box("promenade").fromX,
      box("promenade").toX,
    ]);
    expect(block("boat-house").x0).toBe(box("boat").fromX);
    expect(block("boat-house").x1).toBe(box("bridge").toX);
    expect([block("sun-house").x0, block("sun-house").x1]).toEqual([
      box("sun").fromX,
      box("sun").toX,
    ]);
    expect(block("forecastle").x1).toBeCloseTo(L.stemX, 1);
  });

  it("has her boats along both sides, addressable by index", () => {
    expect(r.boats).toHaveLength(2 * MARY_BOATS_A_SIDE);
    expect(r.boats.filter((b) => b.side === "port")).toHaveLength(
      MARY_BOATS_A_SIDE
    );
    r.boats.forEach((b, i) => {
      expect(b.index).toBe(i);
      expect(Math.sign(b.y)).toBe(b.side === "port" ? 1 : -1);
      expect(b.z).toBeGreaterThan(b.deckZ);
    });
    for (const a of r.boats)
      for (const b of r.boats)
        if (a !== b)
          expect(
            Math.abs(a.x - b.x) >= (a.length + b.length) / 2 ||
              Math.abs(a.y - b.y) >= (a.beam + b.beam) / 2
          ).toBe(true);
  });

  it("keeps every light and placement on the ship", () => {
    expect(
      r.lights.filter((l) => l.kind === "porthole").length
    ).toBeGreaterThan(300);
    for (const l of r.lights) {
      expect([l.p, withinHull(l.p)]).toEqual([l.p, true]);
      expect(l.deck).toBeGreaterThanOrEqual(0);
      expect(l.deck).toBeLessThan(mary.decks.length);
      expect(Math.hypot(...l.n)).toBeCloseTo(1, 6);
    }
    const points: V3[] = [
      ...r.vents.map((v) => v.p),
      ...r.bollards.map((v) => v.p),
      ...(r.boxes ?? []).map((b) => b.c),
      ...r.rails.flatMap((run) => run.points),
      ...r.anchors.map((a) => a.p),
      ...r.masts.map((m): V3 => [m.x, 0, m.baseZ]),
    ];
    for (const p of points) expect([p, withinHull(p)]).toEqual([p, true]);
  });

  it("has four screws under the water, outside her hull", () => {
    expect(r.propellers).toHaveLength(4);
    for (const p of r.propellers) {
      const [, , z] = p.hub;
      expect(z - p.radius).toBeGreaterThan(-0.5);
      expect(z + p.radius).toBeLessThan(mary.draught);
    }
  });
});

describe("her model", () => {
  const triangles = (quality: "high" | "medium" | "low", livery?: string) => {
    const m = createTitanicModel(mary, { quality, breakX: null, livery });
    const t = m.handles.stats.triangles;
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if ((o as Mesh).isMesh) meshes += 1;
    });
    m.dispose();
    return { t, meshes };
  };

  it("builds at every tier, fewer triangles each step down", () => {
    const high = triangles("high");
    const medium = triangles("medium");
    const low = triangles("low");
    expect(medium.t).toBeLessThan(high.t);
    expect(low.t).toBeLessThan(medium.t);
  });

  it("builds in her Cunard paint and a fun paint", () => {
    for (const livery of ["cunard-1936", funLiveries(mary)[0].id])
      expect(triangles("medium", livery).t).toBeGreaterThan(0);
  });
});
