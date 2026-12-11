import { type BufferAttribute, type Mesh, type Object3D, Texture } from "three";
import { cruiseFun } from "@/lib/shipwreck/ships/funPaints";
import { concordia } from "@/lib/shipwreck/ships/concordia";
import {
  STEM_X,
  STERN_X,
  TRIUMPH_BOATS,
  TRIUMPH_COLOURS,
  TRIUMPH_DECKS,
  TRIUMPH_FUNNEL_PAINTS,
  TRIUMPH_FUNNEL_TOP_Z,
  triumph,
} from "@/lib/shipwreck/ships/triumph";
import { funLiveries, realLiveries } from "@/lib/shipwreck/ships/types";
import { corkscrewSlide, hullStripe, cruiseFrame } from "../cruiseKit";
import { GeoBuffer } from "../geoBuffer";
import { NAME_EMBLEM_UV } from "../nameLayout";
import { createTitanicModel, recipeFor } from "../shipModel";
import type { V3 } from "../titanicRecipe";
import {
  TRIUMPH_BALCONY_DECKS,
  TRIUMPH_FWD_BLOCK,
  TRIUMPH_PAINT,
  TRIUMPH_SLIDE,
  TRIUMPH_SLIDE_TEAL,
  TRIUMPH_UPPER_BALCONY_DECKS,
  TRIUMPH_WHALE_TAIL,
  TRIUMPH_WING_HALF,
  triumphRecipe,
} from "../triumphRecipe";
import { finThickness, trunkEdges, whaleTailTop } from "../whaleTail";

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

const r = triumphRecipe(triumph);
const { hull } = r;
const edge = (x: number) => hull.topHalfBreadth(x);
const deckZ = (name: string) => TRIUMPH_DECKS.find((d) => d.name === name)!.z;
/** Her bridge wings reach furthest out; nothing of hers goes past them. */
const HALF_LIMIT = TRIUMPH_WING_HALF + 0.5;
/** The whale tail's fins' tips (her data); nothing stands higher. */
const TOP = TRIUMPH_FUNNEL_TOP_Z + 0.5;

/** Every point of hers that is not her hull, a tier or her funnel. */
function partPoints(): V3[] {
  const corners = (c: V3, size: V3, yaw = 0): V3[] => {
    const out: V3[] = [];
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    for (const dx of [-0.5, 0.5])
      for (const dy of [-0.5, 0.5])
        for (const dz of [-0.5, 0.5]) {
          const lx = dx * size[0];
          const ly = dy * size[1];
          out.push([
            c[0] + lx * cy - ly * sy,
            c[1] + lx * sy + ly * cy,
            c[2] + dz * size[2],
          ]);
        }
    return out;
  };
  return [
    ...r.lights.map((l) => l.p),
    ...r.boxes!.flatMap((b) => corners(b.c, b.size, b.yaw)),
    ...r.rails.flatMap((run) => run.points),
    ...r.anchors.map((a) => a.p),
    ...r.staffs!.map((s) => s.foot),
    ...r.davits.map((d): V3 => [d.x, d.footY, d.z]),
    ...r.boats.map((b): V3 => [b.x, b.y + (Math.sign(b.y) * b.beam) / 2, b.z]),
    ...r.masts.map((m): V3 => [m.x, 0, m.topZ]),
    ...r.radomes!.map((d) => d.p),
    ...r.canisters!.map((c) => c.c),
    ...r.slides!.flatMap((s) => s.points),
  ];
}

describe("the Carnival Triumph's recipe", () => {
  it("is what the model builds for her, in her 2013 colours by default", () => {
    expect(recipeFor(triumph).spec).toBe(triumph);
    expect(recipeFor(triumph, "carnival-2013")).toBe(recipeFor(triumph));
    expect(realLiveries(triumph).map((l) => l.id)).toEqual([
      "carnival-2013",
      "sunrise-2019",
    ]);
    expect(r.paint).toEqual(TRIUMPH_PAINT);
    expect(r.paint!.funnel).toBe(TRIUMPH_FUNNEL_PAINTS.carnival2013.funnel);
    expect(r.paint!.funnelTop).toBe(TRIUMPH_FUNNEL_PAINTS.carnival2013.top);
  });

  it("puts every tier inside her length and on one of her decks", () => {
    for (const b of r.blocks!) {
      expect(b.x0).toBeLessThan(b.x1);
      expect(b.x0).toBeGreaterThanOrEqual(hull.xMin);
      expect(b.x1).toBeLessThanOrEqual(hull.xMax);
      expect(TRIUMPH_DECKS.map((d) => d.name)).toContain(b.deck);
      if (b.halfWidth !== undefined)
        expect(b.halfWidth).toBeLessThanOrEqual(HALF_LIMIT);
      // Her upper works never overhang her hull.
      expect(b.inset ?? 0).toBeGreaterThanOrEqual(0);
    }
  });

  it("has no part outside her length, past her bridge wings, below her keel or over her funnel", () => {
    for (const p of partPoints()) {
      const ok =
        p[0] >= hull.xMin - 0.5 &&
        p[0] <= hull.xMax + 0.5 &&
        Math.abs(p[1]) <= HALF_LIMIT &&
        p[2] >= -0.2 &&
        p[2] <= TOP;
      expect([p, ok]).toEqual([p, true]);
    }
  });

  it("has the whale-tail funnel at her data's place, its fins' tips at her data's top", () => {
    expect(r.funnels).toHaveLength(1);
    const [f] = r.funnels;
    const d = triumph.funnels[0];
    expect([f.x, f.baseZ]).toEqual([d.x, d.baseZ]);
    // Aft of midships, 0.64–0.71 of her length from the bow (photographs).
    const fromBow = (STEM_X - f.x) / (STEM_X - STERN_X);
    expect(fromBow).toBeGreaterThan(0.64);
    expect(fromBow).toBeLessThan(0.71);
    expect(f.whaleTail).toBe(TRIUMPH_WHALE_TAIL);
    expect(f.baseZ + whaleTailTop(TRIUMPH_WHALE_TAIL)).toBeCloseTo(d.topZ, 0);
    // On her funnel deck, one level over the Lido's roof.
    expect(f.baseZ).toBe(deckZ("12"));
  });

  it("has her data's 24 boats, 12 a side in the recess on deck 4, two davits each", () => {
    expect(r.boats).toHaveLength(24);
    r.boats.forEach((b, i) => {
      const d = TRIUMPH_BOATS[i];
      expect([b.index, b.side, b.x]).toEqual([d.index, d.side, d.x]);
      expect(Math.sign(b.y)).toBe(b.side === "port" ? 1 : -1);
      expect(Math.abs(b.y) + b.beam / 2).toBeLessThan(edge(b.x));
    });
    expect(r.boats.filter((b) => b.side === "port")).toHaveLength(12);
    expect(r.davits).toHaveLength(48);
  });

  it("has balcony doors along most of her length and the upper balconies forward", () => {
    const on = (s: number, deck: string, x0: number, x1: number) =>
      r.lights.filter(
        (l) =>
          Math.abs(l.n[1]) > 0.7 &&
          Math.sign(l.p[1]) === s &&
          l.p[0] > x0 &&
          l.p[0] < x1 &&
          l.p[2] > deckZ(deck) &&
          l.p[2] < deckZ(deck) + 2.8 &&
          l.h >= 2
      );
    for (const s of [1, -1]) {
      for (const deck of TRIUMPH_BALCONY_DECKS)
        expect(on(s, deck, -110, 100).length).toBeGreaterThan(50);
      for (const deck of TRIUMPH_UPPER_BALCONY_DECKS) {
        expect(on(s, deck, TRIUMPH_FWD_BLOCK[0], 100).length).toBeGreaterThan(
          14
        );
        // None aft of the forward block (the Lido's restaurant is there).
        expect(on(s, deck, -130, TRIUMPH_FWD_BLOCK[0] - 1)).toHaveLength(0);
      }
    }
    const lit = r.lights.filter((l) => l.emergency);
    expect(lit.length).toBeGreaterThan(20);
    expect(lit.length / r.lights.length).toBeLessThan(0.15);
  });

  it("paints a red stripe over a navy one along both sides, rising to the bow", () => {
    for (const color of [TRIUMPH_COLOURS.red, TRIUMPH_COLOURS.navy]) {
      const runs = r.boxes!.filter(
        (b) => b.color === color && b.size[1] < 0.1 && b.c[2] < deckZ("4") + 2
      );
      for (const s of [1, -1]) {
        const side = runs.filter((b) => Math.sign(b.c[1]) === s);
        const length = side.reduce((sum, b) => sum + b.size[0], 0);
        expect(length).toBeGreaterThan(250);
        const aft = side.reduce((a, b) => (b.c[0] < a.c[0] ? b : a));
        const fwd = side.reduce((a, b) => (b.c[0] > a.c[0] ? b : a));
        expect(fwd.c[2] - aft.c[2]).toBeGreaterThan(1);
      }
    }
  });

  it("has a teal corkscrew slide coiling down from its tower to its pool on the Lido", () => {
    const slides = r.slides!.filter((s) => s.color === TRIUMPH_SLIDE_TEAL);
    expect(slides).toHaveLength(1);
    const pts = slides[0].points;
    const zs = pts.map((p) => p[2]);
    expect(Math.max(...zs)).toBeCloseTo(TRIUMPH_SLIDE.head, 0);
    expect(Math.min(...zs)).toBeGreaterThan(deckZ("11") - 0.1);
    // At least two full turns about its tower.
    const [cx, cy] = TRIUMPH_SLIDE.c;
    let turned = 0;
    for (let i = 1; i < pts.length - 2; i += 1) {
      const a = Math.atan2(pts[i - 1][1] - cy, pts[i - 1][0] - cx);
      const b = Math.atan2(pts[i][1] - cy, pts[i][0] - cx);
      turned += Math.atan2(Math.sin(b - a), Math.cos(b - a));
    }
    expect(Math.abs(turned)).toBeGreaterThan(4 * Math.PI);
  });

  it("names her CARNIVAL TRIUMPH of NASSAU in plain capitals, no emblem", () => {
    expect(r.paint!.name).toBe("CARNIVAL TRIUMPH");
    expect(r.paint!.port).toBe("NASSAU");
    expect(r.paint!.letters!.emblem).toBeUndefined();
    expect(r.names.some((n) => n.uv === NAME_EMBLEM_UV)).toBe(false);
    // Both bows, both sides over the boats, both quarters, the stern.
    expect(r.names).toHaveLength(7);
    expect(r.names.filter((n) => n.side === "aft")).toHaveLength(1);
  });
});

describe("her paint box", () => {
  it("is her 2013 paint, her 2019 one, then every cruise fun paint", () => {
    expect(triumph.liveries!.map((l) => l.id)).toEqual([
      "carnival-2013",
      "sunrise-2019",
      ...cruiseFun().map((l) => l.id),
    ]);
  });

  it("paints 2019 as the same white ship with a blue funnel, her name the same (one name texture)", () => {
    const s = recipeFor(triumph, "sunrise-2019");
    expect(s).not.toBe(recipeFor(triumph));
    expect(s.paint!.funnel).toBe(TRIUMPH_FUNNEL_PAINTS.sunrise2019.funnel);
    expect(s.paint!.funnelTop).toBe(TRIUMPH_FUNNEL_PAINTS.sunrise2019.top);
    expect(s.paint!.hull).toEqual(r.paint!.hull);
    expect(s.paint!.name).toBe(r.paint!.name);
    expect(s.blocks).toEqual(r.blocks);
    expect(s.boats).toEqual(r.boats);
    expect(s.funnels).toEqual(r.funnels);
  });

  it("paints each fun paint over her shape", () => {
    for (const fun of funLiveries(triumph)) {
      const fr = recipeFor(triumph, fun.id);
      expect(fr.paint!.hull!.topsides).toBe(fun.fun!.paint.topsides);
      expect(fr.paint!.funnel).toBe(fun.fun!.paint.funnel);
      expect(fr.boats).toEqual(r.boats);
      expect(fr.funnels).toEqual(r.funnels);
    }
  });

  it("repaints live with no new geometry", () => {
    const m = createTitanicModel(triumph, { quality: "medium", breakX: null });
    const h = m.handles;
    expect(h.livery).toBe("carnival-2013");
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
    const ids = triumph.liveries!.map((l) => l.id);
    for (const id of ids) h.setLivery(id);
    const made = jest.spyOn(GeoBuffer.prototype, "toGeometry");
    for (const id of ids) h.setLivery(id);
    h.setLivery("carnival-2013");
    expect(made).not.toHaveBeenCalled();
    made.mockRestore();
    expect(colours(h.root)).toEqual(before);
    m.dispose();
  });
});

describe("her model's budget", () => {
  const stats = (spec: typeof triumph) => {
    const m = createTitanicModel(spec, { quality: "high", breakX: null });
    const t = m.handles.stats.triangles;
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if ((o as Mesh).isMesh) meshes += 1;
    });
    m.dispose();
    return { t, meshes };
  };

  it("builds at high under 250k triangles and no heavier than the Concordia × 1.2", () => {
    const hers = stats(triumph);
    expect(hers.t).toBeLessThan(250_000);
    expect(hers.t).toBeLessThan(stats(concordia).t * 1.2);
    expect(hers.meshes).toBeLessThanOrEqual(60);
  });

  it("builds broken and at every tier", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const m = createTitanicModel(triumph, { quality, breakX: -20 });
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      m.dispose();
    }
  });
});

describe("the whale tail and the kit's new parts", () => {
  it("shapes a fin section closed at both ends and thickest near the front", () => {
    expect(finThickness(0)).toBe(0);
    expect(finThickness(1)).toBeLessThan(0.03);
    expect(finThickness(0.3)).toBeCloseTo(1, 1);
    expect(finThickness(0.3)).toBeGreaterThan(finThickness(0.7));
  });

  it("leans the trunk aft and sweeps its after edge further aft as it rises", () => {
    const [f0, a0] = trunkEdges(TRIUMPH_WHALE_TAIL, 0);
    const [f1, a1] = trunkEdges(TRIUMPH_WHALE_TAIL, 15);
    expect(f1).toBeLessThan(f0);
    expect(a1).toBeLessThan(a0);
    expect(f0 - a0).toBeCloseTo(2 * TRIUMPH_WHALE_TAIL.footA, 6);
  });

  it("coils a corkscrew slide down from top to bottom, then out to its exit", () => {
    const pts = corkscrewSlide({
      c: [0, 0],
      top: 20,
      bottom: 10,
      radius: 4,
      turns: 2,
      start: 0,
      exit: [8, 0],
    });
    expect(pts[0]).toEqual([4, 0, 20]);
    for (let i = 1; i < pts.length; i += 1)
      expect(pts[i][2]).toBeLessThanOrEqual(pts[i - 1][2]);
    expect(pts[pts.length - 1]).toEqual([8, 0, 9.5]);
  });

  it("lays a stripe just proud of both sides, rising forward only from its rise point", () => {
    const frame = cruiseFrame(triumph);
    const runs = hullStripe(frame, {
      from: -100,
      to: 120,
      z: deckZ("4") - 0.5,
      height: 0.4,
      color: 1,
      step: 6,
      rise: { fromX: 80, by: 2 },
    });
    expect(runs.filter((b) => b.c[1] > 0).length).toBe(
      runs.filter((b) => b.c[1] < 0).length
    );
    for (const b of runs) {
      expect(Math.abs(b.c[1])).toBeGreaterThan(edge(b.c[0]) - 1.5);
      if (b.c[0] < 80) expect(b.c[2]).toBeCloseTo(deckZ("4") - 0.5, 6);
    }
    const top = Math.max(...runs.map((b) => b.c[2]));
    expect(top).toBeGreaterThan(deckZ("4") + 1);
  });
});
