import { Texture, type Mesh } from "three";
import { elizabeth } from "@/lib/shipwreck/ships/elizabeth";
import { funLiveries } from "@/lib/shipwreck/ships/types";
import {
  CUNARD_PAINT,
  ELIZABETH_BOATS_A_SIDE,
  SEAWISE_PAINT,
  elizabethRecipe,
} from "../elizabethRecipe";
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

const r = elizabethRecipe(elizabeth);
const { hull, layout: L } = r;
const edge = (x: number) => hull.topHalfBreadth(x);

/** Inside the ship's plan outline (a little slack), keel to masthead. */
function withinHull(p: V3, slack = 0.15): boolean {
  const [x, y, z] = p;
  if (x < hull.xMin - slack || x > hull.xMax + 1) return false;
  if (Math.abs(y) > edge(x) + slack + 0.6) return false;
  return z >= -slack && z <= 75;
}

describe("Queen Elizabeth recipe", () => {
  it("starts in her story's Seawise University white, with no names", () => {
    expect(recipeFor(elizabeth).spec).toBe(elizabeth);
    expect(recipeFor(elizabeth)).toBe(recipeFor(elizabeth, "seawise-1972"));
    const p = recipeFor(elizabeth).paint!;
    expect(p.hull!.topsides).toBe(SEAWISE_PAINT.hull!.topsides);
    expect(p.funnel).toBe(SEAWISE_PAINT.funnel);
    expect(p.funnelTop).toBe(SEAWISE_PAINT.funnelTop);
    // Her new name's boards are a follow-up: none rather than the old one.
    expect(r.names).toHaveLength(0);
  });

  it("has her famous Cunard look: black hull, red funnels, two bands", () => {
    const c = recipeFor(elizabeth, "cunard-1946");
    expect(c).not.toBe(recipeFor(elizabeth));
    expect(c.paint!.hull!.topsides).toBe(CUNARD_PAINT.hull!.topsides);
    expect(c.paint!.funnel).toBe(CUNARD_PAINT.funnel);
    expect(c.paint!.name).toBe("QUEEN ELIZABETH");
    expect(c.names.filter((n) => n.where === "bow")).toHaveLength(2);
    expect(c.names.filter((n) => n.where === "stern")).toHaveLength(1);
    for (const f of c.funnels) expect(f.bands).toHaveLength(2);
    for (const f of r.funnels) expect(f.bands ?? []).toHaveLength(0);
    // Same shape: the boats are where they were.
    expect(JSON.stringify(c.boats)).toBe(JSON.stringify(r.boats));
  });

  it("takes at least five of the liners' fun paints", () => {
    const fun = funLiveries(elizabeth);
    expect(fun.length).toBeGreaterThanOrEqual(5);
    for (const l of fun) {
      const fr = recipeFor(elizabeth, l.id);
      expect(fr.paint!.funnel).toBe(l.fun!.paint.funnel);
      expect(fr.paint!.hull!.topsides).toBe(l.fun!.paint.topsides);
      expect(JSON.stringify(fr.boats)).toBe(JSON.stringify(r.boats));
    }
  });

  it("is her real length, 1,031 ft overall (314 m), within 1%", () => {
    const loa = 314.2;
    expect(L.stemX - L.sternX).toBeGreaterThan(loa * 0.99);
    expect(L.stemX - L.sternX).toBeLessThan(loa * 1.01);
  });

  it("has her two funnels and two masts from her data", () => {
    expect(r.funnels).toHaveLength(2);
    r.funnels.forEach((f, i) => {
      expect(f.x).toBe(elizabeth.funnels[i].x);
      expect(f.baseZ).toBe(elizabeth.funnels[i].baseZ);
      expect(f.topZ).toBe(elizabeth.funnels[i].topZ);
    });
    expect(r.masts).toHaveLength(2);
  });

  it("has her boats along both sides, addressable by index", () => {
    expect(r.boats).toHaveLength(2 * ELIZABETH_BOATS_A_SIDE);
    expect(r.boats.filter((b) => b.side === "port")).toHaveLength(
      ELIZABETH_BOATS_A_SIDE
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
      expect(l.deck).toBeLessThan(elizabeth.decks.length);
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
      expect(z + p.radius).toBeLessThan(elizabeth.draught);
    }
  });
});

describe("her model", () => {
  const triangles = (quality: "high" | "medium" | "low", livery?: string) => {
    const m = createTitanicModel(elizabeth, { quality, breakX: null, livery });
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
    for (const livery of ["cunard-1946", funLiveries(elizabeth)[0].id])
      expect(triangles("medium", livery).t).toBeGreaterThan(0);
  });
});
