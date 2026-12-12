import { Texture, type Mesh } from "three";
import { doria } from "@/lib/shipwreck/ships/doria";
import { empress } from "@/lib/shipwreck/ships/empress";
import { funLiveries } from "@/lib/shipwreck/ships/types";
import {
  DORIA_BLACK,
  DORIA_BOAT_COUNT,
  DORIA_FUNNEL,
  DORIA_LINE_DROP,
  DORIA_POOL_WATER,
  DORIA_WHITE_HULL,
  doriaRecipe,
} from "../doriaRecipe";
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

const r = doriaRecipe(doria);
const { hull, layout: L } = r;
const edge = (x: number) => hull.topHalfBreadth(x);

/**
 * Inside the ship's plan outline (a little slack), keel to masthead. Her
 * stem's rake carries on up through the forecastle tier: a metre forward
 * of the hull's top.
 */
function withinHull(p: V3, slack = 0.15): boolean {
  const [x, y, z] = p;
  if (x < hull.xMin - slack || x > hull.xMax + 1) return false;
  if (Math.abs(y) > edge(x) + slack + 0.6) return false;
  return z >= -slack && z <= 60;
}

describe("Andrea Doria recipe", () => {
  it("is what the model builds for her, in her Italian Line colours", () => {
    expect(recipeFor(doria).spec).toBe(doria);
    expect(recipeFor(doria)).toBe(recipeFor(doria, "italia-1956"));
    const p = recipeFor(doria).paint!;
    expect(p.name).toBe("ANDREA DORIA");
    expect(p.hull!.topsides).toBe(DORIA_BLACK);
    // The thin white line along her black hull, under the Upper Deck.
    expect(p.sheerLine).toBe(0xeeeeea);
    expect(r.sheerLineZ!(0)).toBeCloseTo(doria.sheerZ(0) - DORIA_LINE_DROP, 6);
    // The funnel white with a black cap (not the tray's red).
    expect(p.funnel).toBe(DORIA_FUNNEL.white);
    expect(p.funnelTop).toBe(DORIA_FUNNEL.cap);
  });

  it("has her line's later white hull, with no line on it", () => {
    const w = recipeFor(doria, "italia-white");
    expect(w).not.toBe(recipeFor(doria));
    expect(w.paint!.hull!.topsides).toBe(DORIA_WHITE_HULL);
    expect(w.paint!.sheerLine).toBeNull();
    // The same shape: the boats are where they were.
    expect(JSON.stringify(w.boats)).toBe(JSON.stringify(r.boats));
    expect(w.funnels[0].stripes).toEqual(r.funnels[0].stripes);
  });

  it("takes at least five of the liners' fun paints, without her bands", () => {
    const fun = funLiveries(doria);
    expect(fun.length).toBeGreaterThanOrEqual(5);
    for (const l of fun) {
      const fr = recipeFor(doria, l.id);
      expect(fr.paint!.funnel).toBe(l.fun!.paint.funnel);
      expect(fr.paint!.hull!.topsides).toBe(l.fun!.paint.topsides);
      expect(fr.paint!.name).toBe("ANDREA DORIA");
      expect(JSON.stringify(fr.boats)).toBe(JSON.stringify(r.boats));
      // Her line's red and green bands are hers alone.
      for (const f of fr.funnels)
        expect((f.stripes ?? []).some((s) => s.realOnly)).toBe(false);
    }
  });

  it("is her real length, 697 ft overall (213.8 m), within 1%", () => {
    const loa = 213.8;
    expect(L.stemX - L.sternX).toBeGreaterThan(loa * 0.99);
    expect(L.stemX - L.sternX).toBeLessThan(loa * 1.01);
  });

  it("builds her tiers from her data's boxes", () => {
    const [upper, prom, sun] = doria.superstructure;
    const block = (id: string) => r.blocks!.find((b) => b.id === id)!;
    expect(block("upper-house").x0).toBe(upper.fromX);
    expect(block("prom-house").x0).toBe(prom.fromX);
    expect(block("prom-house").x1).toBe(prom.toX);
    expect(block("sun-house").x0).toBe(sun.fromX);
    expect(block("sun-house").x1).toBe(sun.toX);
    // Her white top strake runs on to the stem, its front raked.
    expect(block("forecastle").x1).toBeCloseTo(hull.xMax, 1);
    expect(block("forecastle").rakeFwd!.lean).toBeGreaterThan(0);
    for (const b of r.blocks!) {
      expect(doria.decks.map((d) => d.name)).toContain(b.deck);
      expect(b.x0).toBeLessThan(b.x1);
      expect(b.x0).toBeGreaterThanOrEqual(hull.xMin);
      expect(b.x1).toBeLessThanOrEqual(hull.xMax);
    }
  });

  it("has her one funnel from her data in the Italian Line's bands", () => {
    expect(r.funnels).toHaveLength(1);
    const [f] = r.funnels;
    expect(f.x).toBe(doria.funnels[0].x);
    expect(f.baseZ).toBe(doria.funnels[0].baseZ);
    expect(f.topZ).toBe(doria.funnels[0].topZ);
    expect(f.wing).toBeDefined();
    // Top down: black cap, wide red, thin white, thin green, white body.
    const H = f.topZ - f.baseZ;
    const [green, red] = f.stripes!;
    expect(green.color).toBe(DORIA_FUNNEL.green);
    expect(red.color).toBe(DORIA_FUNNEL.red);
    expect(red.to).toBeCloseTo(1 - f.blackTop / H, 6);
    expect(red.to - red.from).toBeGreaterThan(2 * (green.to - green.from));
    expect(red.from - green.to).toBeGreaterThan(0);
    expect(f.blackTop / H).toBeLessThan(red.to - red.from);
    expect(r.masts.map((m) => m.id)).toEqual(["fore", "main"]);
  });

  it("has her sixteen boats, eight a side, addressable by index", () => {
    expect(r.boats).toHaveLength(DORIA_BOAT_COUNT);
    expect(r.boats.filter((b) => b.side === "port")).toHaveLength(8);
    expect(r.boats.filter((b) => b.side === "starboard")).toHaveLength(8);
    r.boats.forEach((b, i) => {
      expect(b.index).toBe(i);
      // Starboard first at each station: the starboard boats are even.
      expect(b.side).toBe(i % 2 === 0 ? "starboard" : "port");
      expect(Number(b.label) % 2).toBe(b.side === "starboard" ? 1 : 0);
      expect(Math.sign(b.y)).toBe(b.side === "port" ? 1 : -1);
      expect(Math.abs(b.y) + b.beam / 2).toBeLessThan(edge(b.x));
      expect(b.deckZ).toBeCloseTo(r.deckZ("Boat", b.x), 6);
      expect(b.z).toBeGreaterThan(b.deckZ);
      expect(b.x - b.length / 2).toBeGreaterThanOrEqual(L.boatDeckFrom);
      expect(b.x + b.length / 2).toBeLessThanOrEqual(L.boatDeckTo);
    });
    for (const a of r.boats)
      for (const b of r.boats)
        if (a !== b)
          expect(
            Math.abs(a.x - b.x) >= (a.length + b.length) / 2 ||
              Math.abs(a.y - b.y) >= (a.beam + b.beam) / 2
          ).toBe(true);
    // Gravity davits drawn as a fixed rig part, not stock radial davits.
    expect(r.davits).toHaveLength(0);
    expect(r.rig!.some((p) => p.id === "davits" && p.fixed)).toBe(true);
  });

  it("has three pools on her terraces aft", () => {
    const pools = (r.boxes ?? []).filter((b) => b.color === DORIA_POOL_WATER);
    expect(pools).toHaveLength(3);
    for (const p of pools) expect(p.c[0]).toBeLessThan(doria.funnels[0].x);
  });

  it("keeps every light and placement on the ship", () => {
    expect(
      r.lights.filter((l) => l.kind === "porthole").length
    ).toBeGreaterThan(300);
    expect(r.lights.filter((l) => l.kind === "window").length).toBeGreaterThan(
      200
    );
    for (const l of r.lights) {
      expect([l.p, withinHull(l.p)]).toEqual([l.p, true]);
      expect(l.deck).toBeGreaterThanOrEqual(0);
      expect(l.deck).toBeLessThan(doria.decks.length);
      expect(Math.hypot(...l.n)).toBeCloseTo(1, 6);
    }
    const points: V3[] = [
      ...r.vents.map((v) => v.p),
      ...r.benches.map((v) => v.p),
      ...r.bollards.map((v) => v.p),
      ...r.capstans.map((v) => v.p),
      ...(r.boxes ?? []).map((b) => b.c),
      ...r.rails.flatMap((run) => run.points),
      ...r.wires.flatMap((w) => [w.a, w.b]),
      ...r.anchors.map((a) => a.p),
      ...(r.staffs ?? []).flatMap((s) => [s.foot, s.top]),
      ...r.masts.map((m): V3 => [m.x, 0, m.baseZ]),
    ];
    for (const p of points) expect([p, withinHull(p)]).toEqual([p, true]);
  });

  it("has twin screws and names her on both bows and the counter", () => {
    expect(r.propellers).toHaveLength(2);
    for (const p of r.propellers) {
      const [x, y, z] = p.hub;
      expect(z - p.radius).toBeGreaterThan(0);
      expect(z + p.radius).toBeLessThan(doria.draught);
      expect(Math.abs(y) - p.radius).toBeGreaterThan(hull.halfBreadth(x, z));
    }
    expect(r.names.filter((n) => n.where === "bow")).toHaveLength(2);
    expect(r.names.filter((n) => n.where === "stern")).toHaveLength(1);
  });
});

describe("her model", () => {
  const count = (quality: "high" | "medium" | "low", spec = doria) => {
    const m = createTitanicModel(spec, { quality, breakX: null });
    const t = m.handles.stats.triangles;
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if ((o as Mesh).isMesh) meshes += 1;
    });
    m.dispose();
    return { t, meshes };
  };

  it("builds at every tier, fewer triangles each step down", () => {
    const high = count("high");
    const medium = count("medium");
    const low = count("low");
    expect(medium.t).toBeLessThan(high.t);
    expect(low.t).toBeLessThan(medium.t);
    // A one-funnel liner: within the Empress's budget of meshes.
    expect(high.meshes).toBeLessThanOrEqual(count("high", empress).meshes);
  });

  it("builds in her white hull and a fun paint", () => {
    for (const livery of ["italia-white", funLiveries(doria)[0].id]) {
      const m = createTitanicModel(doria, {
        quality: "medium",
        breakX: null,
        livery,
      });
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      m.dispose();
    }
  });
});
