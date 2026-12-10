import {
  Texture,
  type BufferAttribute,
  type Material,
  type Mesh,
  type Object3D,
} from "three";
import { cruiseFun } from "@/lib/shipwreck/ships/funPaints";
import {
  AQUADOME,
  ICON_BOATS,
  ICON_DECKS,
  ICON_MAX_BEAM,
  ICON_OVERHANG_M,
  ICON_SUPERSTRUCTURE,
  icon,
  iconBox,
} from "@/lib/shipwreck/ships/icon";
import { legend } from "@/lib/shipwreck/ships/legend";
import { poseidon } from "@/lib/shipwreck/ships/poseidon";
import { funLiveries, realLiveries } from "@/lib/shipwreck/ships/types";
import { GeoBuffer } from "../geoBuffer";
import {
  ICON_ARCH_COLOR,
  ICON_BALCONY_DECKS,
  ICON_CLASS_LOOKS,
  ICON_PAINT,
  ICON_POOL,
  ICON_SLIDE_COLORS,
  LEGEND_SLIDE_COLORS,
  iconClassLook,
  iconRecipe,
} from "../iconRecipe";
import { NAME_EMBLEM_UV } from "../nameLayout";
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

const r = iconRecipe(icon);
const { hull } = r;
const edge = (x: number) => hull.topHalfBreadth(x);
const deckZ = (name: string) => ICON_DECKS.find((d) => d.name === name)!.z;
/** Her widest (over her balconies) plus a metre either side: nothing of
 *  hers reaches past it. */
const HALF_LIMIT = ICON_MAX_BEAM / 2 + 1;
/** The funnel's top (her data) and the masthead: nothing stands higher. */
const TOP = 90;

/** Whether her boxes hold the tier's whole length and height. */
function inBoxes(x0: number, x1: number, zb: number, zt: number): boolean {
  for (let x = x0; x <= x1; x += Math.min(1, x1 - x0)) {
    const held = ICON_SUPERSTRUCTURE.some(
      (b) =>
        x >= b.fromX - 0.01 &&
        x <= b.toX + 0.01 &&
        zb >= (b.baseZ ?? icon.depth) - 0.31 &&
        zt <= b.topZ + 0.01
    );
    if (!held) return false;
    if (x1 - x0 <= 0) break;
  }
  return true;
}

/** Every point of hers that is not her hull or a tier. */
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
    // Davits stowed (swung out over the side to lower a boat is a pose).
    ...r.davits.map((d): V3 => [d.x, d.footY, d.z]),
    ...r.boats.map((b): V3 => [b.x, b.y + (Math.sign(b.y) * b.beam) / 2, b.z]),
    ...r.masts.map((m): V3 => [m.x, 0, m.baseZ]),
    ...r.radomes!.map((d) => d.p),
    ...r.canisters!.map((c) => c.c),
    ...r.slides!.flatMap((s) => s.points),
  ];
}

describe("the Icon of the Seas's recipe", () => {
  it("is what the model builds for her, in her own colours by default", () => {
    expect(recipeFor(icon).spec).toBe(icon);
    expect(recipeFor(icon, "icon")).toBe(recipeFor(icon));
    expect(recipeFor(icon).ballrooms).toHaveLength(1);
    expect(realLiveries(icon).map((l) => l.id)).toEqual(["icon"]);
    expect(r.paint).toEqual(ICON_PAINT);
    expect(r.paint!.name).toBe("ICON OF THE SEAS");
    expect(r.paint!.funnel).toBe(icon.funnelPaint!.funnel);
    expect(r.paint!.funnelTop).toBe(icon.funnelPaint!.top);
    // Her navy boot-top rises into the wave at her bow (her own paint).
    const sweep = r.paint!.hull!.sweep!;
    expect(sweep.fromX).toBeGreaterThan(0);
    expect(sweep.toX).toBeGreaterThanOrEqual(hull.xMax - 1);
    expect(r.layout.loadWaterline + r.layout.bootTop + sweep.rise).toBeLessThan(
      icon.depth
    );
  });

  it("puts every tier inside her superstructure boxes", () => {
    for (const b of r.blocks!) {
      expect(b.x0).toBeLessThan(b.x1);
      expect(b.x0).toBeGreaterThanOrEqual(hull.xMin);
      expect(b.x1).toBeLessThanOrEqual(hull.xMax);
      // Her hull's plating carried up at the bow, and the deck on it.
      if (b.wall === "plating" || b.id === "foredeck") continue;
      const zb = deckZ(b.deck) + (b.dz ?? 0);
      expect([b.id, inBoxes(b.x0, b.x1, zb, zb + b.h)]).toEqual([b.id, true]);
    }
  });

  it("has no part wider than her widest and a metre either side, or below her keel", () => {
    for (const p of partPoints()) {
      const ok =
        p[0] >= hull.xMin - 0.5 &&
        p[0] <= hull.xMax + 0.5 &&
        Math.abs(p[1]) <= HALF_LIMIT &&
        p[2] >= -0.2 &&
        p[2] <= TOP;
      expect([p, ok]).toEqual([p, true]);
    }
    // Tiers too (a fixed half-width, or her deck edge and the overhang).
    for (const b of r.blocks!) {
      if (b.halfWidth !== undefined)
        expect(b.halfWidth).toBeLessThanOrEqual(HALF_LIMIT);
      expect(b.inset ?? 0).toBeGreaterThanOrEqual(-ICON_OVERHANG_M);
    }
  });

  it("is broad, not tall: her upper works overhang her hull from deck 8 up", () => {
    // 48.5 m at the waterline, about 65 m over her balconies [CM].
    expect(ICON_MAX_BEAM).toBeGreaterThan(63);
    expect(ICON_MAX_BEAM).toBeLessThan(67);
    const over = r.blocks!.filter((b) => (b.inset ?? 0) < 0);
    expect(over.map((b) => b.deck)).toContain("8");
    for (const b of over) expect(Number(b.deck)).toBeGreaterThanOrEqual(8);
    // Nothing under deck 8 stands outboard of her hull.
    for (const b of r.blocks!)
      if (Number(b.deck) < 8 && b.wall !== "plating")
        expect(b.inset ?? 0).toBeGreaterThanOrEqual(0);
    // Her height over the water (to her top deck's roof) is no more than
    // her widest: broad and massive, not a tower.
    expect(deckZ("20") + 2.85 - icon.draught).toBeLessThan(ICON_MAX_BEAM);
    // The sim's boxes from deck 8 up carry the overhang.
    expect(iconBox("upper").overhangM).toBe(ICON_OVERHANG_M);
  });

  it("has the AquaDome on the bridge block forward: wide and low, about her full breadth, over AQUADOME", () => {
    const [d] = r.ballrooms!;
    const fore = d.fore ?? d.radius;
    const aft = d.aft ?? d.radius;
    // In plan inside the AquaDome's box: x within its range, not wider.
    expect(d.x - aft).toBeGreaterThanOrEqual(AQUADOME.fromX);
    expect(d.x + fore).toBeLessThanOrEqual(AQUADOME.toX);
    expect(d.radius).toBeLessThanOrEqual(AQUADOME.halfBreadthM);
    // About 50 m across [CH], wider than it is tall from its floor.
    expect(2 * d.radius).toBeGreaterThanOrEqual(50);
    expect(d.drumH + 0.5 + d.domeH).toBeLessThan(d.radius);
    // Drop-shaped: longer aft than forward of its widest point.
    expect(aft).toBeGreaterThan(fore);
    // On the bridge block's roof (deck 13), its crown about deck 18 and
    // under her funnels' tops.
    expect(d.z).toBe(deckZ("13"));
    const crown = d.z + d.drumH + 0.5 + d.domeH;
    expect(crown).toBeGreaterThan(deckZ("18"));
    expect(crown).toBeLessThan(icon.funnels[0].topZ);
    // Ribbed and faceted: many panes, lit at night (one instanced mesh).
    expect(d.rows * d.cols).toBeGreaterThanOrEqual(150);
    const panes = r.lights.filter(
      (l) =>
        l.p[0] > AQUADOME.fromX &&
        l.p[0] < AQUADOME.toX &&
        l.p[2] > d.z + d.drumH + 0.4
    );
    expect(panes.length).toBeGreaterThanOrEqual(d.cols * (d.rows - 1));
    // Its floor: a tier's roof under it from end to end (the open deck
    // over the balconies, the bridge's), no gap.
    for (let x = d.x - aft + 0.5; x <= d.x + fore - 0.5; x += 1) {
      const under = r.blocks!.some(
        (b) =>
          b.x0 <= x &&
          b.x1 >= x &&
          Math.abs(deckZ(b.deck) + (b.dz ?? 0) + b.h - d.z) < 0.05
      );
      expect([x, under]).toEqual([x, true]);
    }
  });

  it("has the water park aft of x = −100: bright slide tubes and a tall open frame", () => {
    // The stern's white arch is drawn as a tube too: not a slide.
    const slides = r.slides!.filter((s) => s.color !== ICON_ARCH_COLOR);
    expect(slides.length).toBeGreaterThanOrEqual(4);
    const park = iconBox("waterpark");
    for (const s of slides)
      for (const p of s.points) {
        expect(p[0]).toBeLessThan(-100);
        expect(p[0]).toBeGreaterThanOrEqual(park.fromX - 0.5);
        expect(p[2]).toBeGreaterThanOrEqual(park.baseZ! - 0.01);
        expect(p[2]).toBeLessThanOrEqual(park.topZ + 0.5);
      }
    // Pink, green, blue, purple, orange and yellow tubes.
    const colors = new Set(slides.map((s) => s.color));
    for (const c of Object.values(ICON_SLIDE_COLORS))
      expect(colors.has(c)).toBe(true);
    // The frame (Thrill Island, Crown's Edge): its legs and decks, aft.
    const frame = r.boxes!.filter((b) => b.c[2] > park.baseZ! && b.c[0] < -100);
    expect(frame.length).toBeGreaterThanOrEqual(8);
    const tall = Math.max(...frame.map((b) => b.c[2] + b.size[2] / 2));
    expect(tall).toBeGreaterThan(deckZ("19"));
  });

  it("has pools on her open top deck amidships and two funnels side by side at her data's place", () => {
    const pools = r.boxes!.filter(
      (b) => b.color === ICON_POOL && Math.abs(b.c[0]) < 80
    );
    expect(pools.length).toBeGreaterThanOrEqual(2);
    for (const p of pools) expect(p.c[2]).toBeGreaterThan(iconBox("top").topZ);
    // One funnel recipe drawn as a pair (one mesh), ringed with glass.
    expect(r.funnels).toHaveLength(1);
    const [f] = r.funnels;
    const d = icon.funnels[0];
    expect([f.x, f.baseZ, f.topZ]).toEqual([d.x, d.baseZ, d.topZ]);
    expect(f.twinY).toBeGreaterThan(f.semiB);
    expect(f.stripes!.length).toBeGreaterThanOrEqual(3);
    expect(f.emblem).toBeUndefined();
    expect(f.wing).toBeUndefined();
  });

  it("has two balcony towers at her stern, the canyon open between them, a white arch across it", () => {
    const towers = r.blocks!.find((b) => b.id === "stern-towers")!;
    expect(towers.strip).toBeGreaterThan(10);
    const [arch] = r.slides!.filter((s) => s.color === ICON_ARCH_COLOR);
    const ys = arch.points.map((p) => p[1]);
    expect(Math.min(...ys)).toBeLessThan(-15);
    expect(Math.max(...ys)).toBeGreaterThan(15);
    for (const p of arch.points) expect(p[0]).toBeLessThan(towers.x0);
  });

  it("has her data's 36 boats, 18 a side under their davits, on deck 5", () => {
    expect(r.boats).toHaveLength(36);
    r.boats.forEach((b, i) => {
      const d = ICON_BOATS[i];
      expect([b.index, b.side, b.x]).toEqual([d.index, d.side, d.x]);
      expect(Math.sign(b.y)).toBe(b.side === "port" ? 1 : -1);
      expect(Math.abs(b.y) + b.beam / 2).toBeLessThan(edge(b.x));
      expect(b.deckZ).toBeCloseTo(deckZ("5"), 6);
    });
    expect(r.boats.filter((b) => b.side === "port")).toHaveLength(18);
    expect(r.davits).toHaveLength(72);
  });

  it("has three pods under her stern, clear of the keel line and inside her hull's run", () => {
    expect(r.propellers).toHaveLength(3);
    for (const q of r.propellers) {
      const [x, , z] = q.hub;
      expect(z - q.radius).toBeGreaterThan(0);
      expect(hull.zBottom(x)).toBeGreaterThan(z + q.radius);
    }
    // A pod body each, closed at both ends; no rudders (pods steer).
    expect(r.bossings).toHaveLength(3);
    for (const b of r.bossings) expect(b.nose).toBe(true);
    expect(r.rudder.ys).toEqual([]);
  });

  it("has balcony rows over most of her length, window rows on every deck below", () => {
    expect(ICON_BALCONY_DECKS[0]).toBe("8");
    expect(ICON_BALCONY_DECKS).toHaveLength(8);
    const on = (
      s: number,
      deck: string,
      f: (h: number) => boolean = () => true
    ) =>
      r.lights.filter(
        (l) =>
          Math.abs(l.n[1]) > 0.7 &&
          Math.sign(l.p[1]) === s &&
          l.p[2] > deckZ(deck) &&
          l.p[2] < deckZ(deck) + 2.85 &&
          f(l.h)
      );
    for (const s of [1, -1]) {
      for (const deck of ICON_BALCONY_DECKS) {
        // A door a cabin along most of her 365 m (and down the canyon).
        expect(on(s, deck, (h) => h >= 1.8).length).toBeGreaterThan(65);
        const glass = r.boxes!.filter(
          (b) =>
            b.color === ICON_PAINT_GLASS &&
            Math.sign(b.c[1]) === s &&
            b.c[2] > deckZ(deck) &&
            b.c[2] < deckZ(deck) + 1.5
        );
        expect(glass.reduce((sum, b) => sum + b.size[0], 0)).toBeGreaterThan(
          210
        );
      }
      for (const deck of ["2", "3", "4", "5", "6", "7"])
        expect(on(s, deck).length).toBeGreaterThan(40);
    }
    const lit = r.lights.filter((l) => l.emergency);
    expect(lit.length).toBeGreaterThan(30);
    expect(lit.length / r.lights.length).toBeLessThan(0.15);
  });

  it("names her ICON OF THE SEAS in big letters on both bows and the stern, the crown and anchor on her sides and stern", () => {
    const named = r.names.filter((n) => !n.uv || n.uv !== NAME_EMBLEM_UV);
    expect(named.map((n) => [n.where, n.side])).toEqual([
      ["bow", "port"],
      ["bow", "starboard"],
      ["stern", "aft"],
    ]);
    const sweep = r.paint!.hull!.sweep!;
    for (const n of named) {
      // On her side under deck 5 (the bow's plating, the flush tiers).
      expect(n.z + n.height / 2).toBeLessThan(deckZ("5"));
      // Above the navy line at her bow.
      expect(n.z - n.height / 2).toBeGreaterThan(
        r.layout.loadWaterline + r.layout.bootTop + sweep.rise
      );
    }
    // Big: the bow's boards at least 10 m tall and 60 m long.
    for (const n of named.filter((n) => n.where === "bow")) {
      expect(n.height).toBeGreaterThanOrEqual(10);
      expect(n.width).toBeGreaterThanOrEqual(60);
    }
    const emblems = r.names.filter((n) => n.uv === NAME_EMBLEM_UV);
    expect(emblems.map((n) => n.side).sort()).toEqual([
      "aft",
      "port",
      "starboard",
    ]);
    for (const n of emblems) expect(n.height).toBeGreaterThanOrEqual(8);
    expect(r.paint!.letters!.emblem).toBeDefined();
  });
});

/** Her balcony glass (the recipe's colour, read from a box). */
const ICON_PAINT_GLASS = 0x3c6f8f;

describe("her paint box", () => {
  it("is her own paint then every cruise fun paint, each a paint of its own", () => {
    expect(funLiveries(icon).map((l) => l.id)).toEqual(
      cruiseFun().map((l) => l.id)
    );
    for (const fun of funLiveries(icon)) {
      const fr = recipeFor(icon, fun.id);
      expect(fr).not.toBe(r);
      expect(fr.paint!.hull!.topsides).toBe(fun.fun!.paint.topsides);
      expect(fr.paint!.funnel).toBe(fun.fun!.paint.funnel);
      // Her wave is her own paint's alone; the shape is the same.
      expect(fr.paint!.hull!.sweep).toBeUndefined();
      expect(fr.boats).toEqual(r.boats);
      expect(fr.ballrooms).toEqual(r.ballrooms);
    }
  });

  it("repaints live with no new geometry, the wave off in a fun paint and back", () => {
    const m = createTitanicModel(icon, { quality: "medium", breakX: null });
    const h = m.handles;
    expect(h.livery).toBe("icon");
    const sweepOf = (): number[] => {
      let v: number[] | null = null;
      h.root.traverse((o) => {
        const mat = (o as Mesh).material as Material | undefined;
        const u = mat?.userData?.hullUniforms?.uSweep;
        if (u) v = [...(u.value as number[])];
      });
      return v!;
    };
    expect(sweepOf()[2]).toBeGreaterThan(0);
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
    for (const l of funLiveries(icon)) h.setLivery(l.id);
    const made = jest.spyOn(GeoBuffer.prototype, "toGeometry");
    for (const l of funLiveries(icon)) {
      h.setLivery(l.id);
      expect(sweepOf()[2]).toBe(0);
    }
    h.setLivery("icon");
    expect(made).not.toHaveBeenCalled();
    made.mockRestore();
    expect(colours(h.root)).toEqual(before);
    expect(sweepOf()[2]).toBeGreaterThan(0);
    m.dispose();
  });
});

describe("her model's budget", () => {
  const triangles = (spec: typeof icon) => {
    const m = createTitanicModel(spec, { quality: "high", breakX: null });
    const t = m.handles.stats.triangles;
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if ((o as Mesh).isMesh) meshes += 1;
    });
    m.dispose();
    return { t, meshes };
  };

  it("builds at high under the Poseidon's triangles × 1.6, ≤ 100 meshes", () => {
    const hers = triangles(icon);
    const theirs = triangles(poseidon);
    expect(hers.t).toBeLessThan(theirs.t * 1.6);
    expect(hers.meshes).toBeLessThanOrEqual(100);
  });

  it("builds broken where a wreck's story breaks her, and at every tier", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const m = createTitanicModel(icon, { quality, breakX: -20 });
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      m.dispose();
    }
  });
});

describe("her sister the Legend of the Seas's look (spec R4)", () => {
  const lr = iconRecipe(legend);
  const slideColors = (x: typeof r) =>
    x.slides!.filter((s) => s.color !== ICON_ARCH_COLOR).map((s) => s.color);

  it("is what the model builds for her: the Icon's recipe, her own look", () => {
    expect(recipeFor(legend).spec).toBe(legend);
    expect(recipeFor(legend, "legend")).toBe(recipeFor(legend));
    expect(realLiveries(legend).map((l) => l.id)).toEqual(["legend"]);
    expect(iconClassLook("legend")).toBe(ICON_CLASS_LOOKS.legend);
    expect(iconClassLook("icon")).toBe(ICON_CLASS_LOOKS.icon);
    expect(iconClassLook("titanic")).toBe(ICON_CLASS_LOOKS.icon);
  });

  it("carries her own name in the Icon's letters, wave and funnel", () => {
    expect(lr.paint!.name).toBe("LEGEND OF THE SEAS");
    expect(r.paint!.name).toBe("ICON OF THE SEAS");
    const { name: _a, ...hers } = lr.paint!;
    const { name: _b, ...icons } = r.paint!;
    void _a;
    void _b;
    expect(hers).toEqual(icons);
    expect(lr.names).toEqual(r.names);
  });

  it("paints her slides in her own palette and warms the AquaDome's glass", () => {
    const hers = slideColors(lr);
    const icons = slideColors(r);
    expect(hers).toHaveLength(icons.length);
    expect(hers).not.toEqual(icons);
    for (const c of Object.values(LEGEND_SLIDE_COLORS))
      expect(hers).toContain(c);
    expect(lr.ballrooms![0].glass).not.toBe(r.ballrooms![0].glass);
    // Warmer: more red in it than the Icon's lilac-blue.
    expect(lr.ballrooms![0].glass >> 16).toBeGreaterThan(
      r.ballrooms![0].glass >> 16
    );
  });

  it("is the Icon's shape: the same parts, so no new draw calls", () => {
    expect(lr.blocks).toEqual(r.blocks);
    expect(lr.boats).toEqual(r.boats);
    expect(lr.funnels).toEqual(r.funnels);
    // The same panes; only the AquaDome's night colours are hers (R1).
    const panes = (x: typeof r) =>
      x.lights.map((l) => ({ ...l, tint: undefined }));
    expect(panes(lr)).toEqual(panes(r));
    expect(lr.boxes!.length).toBe(r.boxes!.length);
    expect(lr.slides!.map((s) => s.points)).toEqual(
      r.slides!.map((s) => s.points)
    );
    const meshes = (spec: typeof icon) => {
      const m = createTitanicModel(spec, { quality: "high", breakX: null });
      let n = 0;
      m.handles.root.traverseVisible((o) => {
        if ((o as Mesh).isMesh) n += 1;
      });
      const t = m.handles.stats.triangles;
      m.dispose();
      return { n, t };
    };
    expect(meshes(legend)).toEqual(meshes(icon));
  });
});
