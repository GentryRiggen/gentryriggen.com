import { Texture } from "three";
import { stockholm } from "@/lib/shipwreck/ships/stockholm";
import { funLiveries } from "@/lib/shipwreck/ships/types";
import { columnStations } from "../buildShip";
import { createTitanicModel, recipeFor } from "../shipModel";
import {
  STOCKHOLM_BOAT_COUNT,
  STOCKHOLM_CRUSH_FROM,
  STOCKHOLM_WHITE,
  STOCKHOLM_YELLOW,
  stockholmRecipe,
} from "../stockholmRecipe";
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

const r = stockholmRecipe(stockholm);
const { hull, layout: L } = r;
const edge = (x: number) => hull.topHalfBreadth(x);
const crushX = hull.xMax - STOCKHOLM_CRUSH_FROM;

function withinHull(p: V3, slack = 0.15): boolean {
  const [x, y, z] = p;
  if (x < hull.xMin - slack || x > hull.xMax + slack) return false;
  if (Math.abs(y) > edge(x) + slack + 0.6) return false;
  return z >= -slack && z <= 50;
}

describe("Stockholm recipe", () => {
  it("is what the model builds for her, in her Swedish American colours", () => {
    expect(recipeFor(stockholm).spec).toBe(stockholm);
    expect(recipeFor(stockholm)).toBe(
      recipeFor(stockholm, "swedish-american-1956")
    );
    const p = recipeFor(stockholm).paint!;
    expect(p.name).toBe("STOCKHOLM");
    expect(p.hull!.topsides).toBe(STOCKHOLM_WHITE);
    // One squat yellow funnel, no crowns (a logo).
    expect(p.funnel).toBe(STOCKHOLM_YELLOW);
    expect(p.funnelTop).toBe(STOCKHOLM_YELLOW);
    expect(r.funnels).toHaveLength(1);
    const [f] = r.funnels;
    expect(f.emblem).toBeUndefined();
    expect(f.topZ - f.baseZ).toBeLessThan(8);
    expect(r.masts.map((m) => m.id)).toEqual(["fore", "main"]);
  });

  it("takes the liners' fun paints over her own, the same shape", () => {
    const fun = funLiveries(stockholm);
    expect(fun.length).toBeGreaterThanOrEqual(5);
    for (const l of fun) {
      const fr = recipeFor(stockholm, l.id);
      expect(fr.paint!.funnel).toBe(l.fun!.paint.funnel);
      expect(fr.paint!.name).toBe("STOCKHOLM");
      expect(JSON.stringify(fr.boats)).toBe(JSON.stringify(r.boats));
    }
  });

  it("is her real length, 160 m overall, within 1%", () => {
    expect(L.stemX - L.sternX).toBeGreaterThan(160 * 0.99);
    expect(L.stemX - L.sternX).toBeLessThan(160 * 1.01);
  });

  it("has her twelve boats, six a side, addressable by index", () => {
    expect(r.boats).toHaveLength(STOCKHOLM_BOAT_COUNT);
    expect(r.boats.filter((b) => b.side === "port")).toHaveLength(6);
    r.boats.forEach((b, i) => {
      expect(b.index).toBe(i);
      expect(Number(b.label) % 2).toBe(b.side === "starboard" ? 1 : 0);
      expect(Math.sign(b.y)).toBe(b.side === "port" ? 1 : -1);
      expect(Math.abs(b.y) + b.beam / 2).toBeLessThan(edge(b.x));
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
    for (const l of r.lights) {
      expect([l.p, withinHull(l.p)]).toEqual([l.p, true]);
      expect(Math.hypot(...l.n)).toBeCloseTo(1, 6);
    }
    const points: V3[] = [
      ...r.vents.map((v) => v.p),
      ...r.bollards.map((v) => v.p),
      ...r.capstans.map((v) => v.p),
      ...(r.boxes ?? []).map((b) => b.c),
      ...r.rails.flatMap((run) => run.points),
      ...r.wires.flatMap((w) => [w.a, w.b]),
      ...r.anchors.map((a) => a.p),
      ...(r.staffs ?? []).flatMap((s) => [s.foot, s.top]),
    ];
    for (const p of points) expect([p, withinHull(p)]).toEqual([p, true]);
    expect(r.names.filter((n) => n.where === "bow")).toHaveLength(2);
    expect(r.propellers).toHaveLength(2);
  });
});

describe("her crushable bow", () => {
  it("has no house, hatch or box across the crush line", () => {
    const spans = (x0: number, x1: number) => x0 < crushX && x1 > crushX;
    for (const h of r.houses)
      expect([h.id, spans(h.x0, h.x1)]).toEqual([h.id, false]);
    for (const h of r.hatches) expect(spans(h.x0, h.x1)).toBe(false);
    for (const b of r.boxes ?? [])
      expect(spans(b.c[0] - b.size[0] / 2, b.c[0] + b.size[0] / 2)).toBe(false);
  });

  it("keeps her name clear of the crushed part", () => {
    for (const n of r.names.filter((n) => n.where === "bow"))
      expect(n.x + n.width / 2).toBeLessThan(crushX);
  });

  it("draws the crushed part in fine columns at every quality", () => {
    for (const step of [1.2, 1.8, 2.8]) {
      const xs = columnStations(r, step).filter((x) => x >= crushX);
      expect(xs.length).toBeGreaterThanOrEqual(13);
      for (let i = 1; i < xs.length; i += 1)
        expect(xs[i] - xs[i - 1]).toBeLessThanOrEqual(step / 3 + 1e-9);
    }
  });
});

describe("her model", () => {
  it("builds at every tier, lighter each step down", () => {
    const tris = (["high", "medium", "low"] as const).map((quality) => {
      const m = createTitanicModel(stockholm, { quality, breakX: null });
      const t = m.handles.stats.triangles;
      m.dispose();
      return t;
    });
    expect(tris[1]).toBeLessThan(tris[0]);
    expect(tris[2]).toBeLessThan(tris[1]);
  });
});
