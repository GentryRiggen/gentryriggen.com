import {
  Texture,
  type BufferAttribute,
  type InstancedMesh,
  type Mesh,
  type Object3D,
} from "three";
import { HERITAGE_WHEEL_AFT_X, heritage } from "@/lib/shipwreck/ships/heritage";
import { funLiveries } from "@/lib/shipwreck/ships/types";
import { GeoBuffer } from "../geoBuffer";
import {
  HERITAGE_NAVY,
  HERITAGE_RED,
  HERITAGE_TIERS,
  HERITAGE_WHITE,
  SLAB_FWD,
  WHEEL_R,
  WHEEL_RED,
  WHEEL_CLEAR,
  WHEEL_W,
  heritageRecipe,
  heritageWheelX,
} from "../heritageRecipe";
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

const r = heritageRecipe(heritage);
const { hull, layout: L } = r;
/** The wheel's axle and after edge (abaft her transom). */
const axleX = heritageWheelX(hull.xMin);
const wheelAft = axleX - WHEEL_R;
const deckZ = (name: string) => heritage.decks.find((d) => d.name === name)!.z;
const blockById = (id: string) => {
  const b = r.blocks!.find((x) => x.id === id);
  if (!b) throw new Error(`no block ${id}`);
  return b;
};

/** Inside her outline (her beam, the wheel and the landing stage), keel
 *  to the stacks' crowns. */
function onShip(p: V3): boolean {
  const [x, y, z] = p;
  if (x < wheelAft - 0.6 || x > hull.xMax + 5) return false;
  if (Math.abs(y) > heritage.beam / 2 + 0.25) return false;
  return z >= -1.2 && z <= 25;
}

describe("American Heritage recipe", () => {
  it("is what the model builds for her, in her 2026 colours", () => {
    expect(recipeFor(heritage).spec).toBe(heritage);
    expect(recipeFor(heritage)).toBe(recipeFor(heritage, "acl-2026"));
    const p = recipeFor(heritage).paint!;
    expect(p.name).toBe("AMERICAN HERITAGE");
    // A black hull, red-brown from the waterline down, black stacks.
    expect(p.hull!.topsides).toBe(0x1c1c1c);
    expect((p.hull!.bottom >> 16) & 0xff).toBeGreaterThan(0x50);
    expect(L.loadWaterline).toBe(heritage.draught);
    expect(L.bootTop).toBe(0);
    expect(p.funnel).toBe(0x1c1c1c);
    // White letters on her bows, gold on the red boards; no marks.
    expect(p.letters!.bow).toBe(HERITAGE_WHITE);
    expect(p.letters!.stern >> 16).toBeGreaterThan(0xc0);
    expect(p.letters!.emblem).toBeUndefined();
    expect(p.port).toBe("");
    expect(r.funnels.every((f) => !f.emblem)).toBe(true);
  });

  it("takes the riverboats' fun paints over her own, the same shape", () => {
    const fun = funLiveries(heritage);
    expect(fun.map((l) => l.id).every((id) => id.startsWith("fun-river"))).toBe(
      true
    );
    for (const l of fun) {
      const fr = recipeFor(heritage, l.id);
      expect(fr.paint!.funnel).toBe(l.fun!.paint.funnel);
      expect(fr.paint!.hull!.topsides).toBe(l.fun!.paint.topsides);
      expect(fr.paint!.name).toBe("AMERICAN HERITAGE");
      expect(fr.boats).toBe(recipeFor(heritage).boats);
      expect(fr.fretwork).toBe(recipeFor(heritage).fretwork);
    }
  });

  it("is her size: 86 m hull, 16 m beam, the wheel clear abaft her transom", () => {
    expect(L.sternX).toBeCloseTo(-heritage.lbp / 2, 6);
    expect(L.stemX).toBeCloseTo(hull.xMax, 6);
    let beam = 0;
    for (let x = hull.xMin; x <= hull.xMax; x += 0.5)
      beam = Math.max(beam, hull.topHalfBreadth(x));
    expect(2 * beam).toBeCloseTo(heritage.beam, 1);
    // The whole wheel stands abaft her transom (her photographs), its
    // after edge a few metres past her 90 m overall (the recipe's ruling).
    const buckets = r.boxes!.filter(
      (b) => b.size[1] === WHEEL_W && b.color === WHEEL_RED
    );
    const aft = Math.min(...buckets.map((b) => b.c[0] - b.size[0] / 2));
    const fwd = Math.max(...buckets.map((b) => b.c[0] + b.size[0] / 2));
    expect(aft).toBeGreaterThan(wheelAft - 0.05);
    expect(fwd).toBeLessThan(hull.xMin);
    expect(axleX + WHEEL_R).toBeCloseTo(hull.xMin - WHEEL_CLEAR, 6);
    expect(L.stemX - aft).toBeGreaterThan(heritage.loa);
    expect(L.stemX - aft).toBeLessThan(heritage.loa + 3.5);
    expect(aft).toBeLessThan(HERITAGE_WHEEL_AFT_X);
    // The drawn hull stops at her main deck (the house is drawn white).
    expect(hull.zTop(0)).toBeCloseTo(heritage.depth, 6);
  });

  it("puts her decks at her data's heights and her houses on her data's boxes", () => {
    for (const deck of HERITAGE_TIERS) {
      const slab = blockById(`slab-${deck}`);
      expect(r.deckZ(slab.deck, 0) + (slab.dz ?? 0) + slab.h).toBeCloseTo(
        deckZ(deck),
        6
      );
      expect(slab.halfWidth).toBe(heritage.beam / 2);
      expect(slab.x1).toBe(SLAB_FWD[deck]);
    }
    // Each front steps back over the foredeck.
    const fronts = HERITAGE_TIERS.map((d) => SLAB_FWD[d]);
    for (let i = 1; i < fronts.length; i += 1)
      expect(fronts[i]).toBeLessThan(fronts[i - 1]);
    const box = (id: string) =>
      heritage.superstructure.find((b) => b.id === id)!;
    for (const [id, deck] of [
      ["deck2", "Deck 2"],
      ["deck3", "Deck 3"],
      ["deck4", "Deck 4"],
      ["deck5", "Deck 5"],
    ] as const) {
      const h = blockById(`house-${deck}`);
      expect([h.x0, h.x1]).toEqual([box(id).fromX, box(id).toX]);
      expect(h.halfWidth).toBe(box(id).halfBreadthM);
      expect(r.deckZ(h.deck, 0)).toBeCloseTo(box(id).baseZ!, 6);
    }
    const pilot = blockById("pilothouse");
    expect(r.deckZ(pilot.deck, 0) + pilot.h).toBeCloseTo(
      box("pilothouse").topZ,
      6
    );
    const main = blockById("main-house");
    expect(r.deckZ(main.deck, 0)).toBeCloseTo(heritage.depth, 6);
    expect(main.x1).toBe(33);
  });

  it("stripes every deck's edge red and navy", () => {
    for (const deck of HERITAGE_TIERS) {
      expect(blockById(`stripe-red-${deck}`).wallColor).toBe(HERITAGE_RED);
      expect(blockById(`stripe-navy-${deck}`).wallColor).toBe(HERITAGE_NAVY);
    }
    // And her main deck's edge red (the hull's line under the sheer).
    expect(r.paint!.sheerLine).toBe(HERITAGE_RED);
  });

  it("has four balcony tiers of balustrade, posts and brackets under three", () => {
    const fret = r.fretwork!;
    for (const deck of HERITAGE_TIERS) {
      const z = deckZ(deck);
      for (const s of [1, -1]) {
        const bays = fret.bays.filter(
          (b) => b.a[2] === z && Math.sign(b.a[1] + b.b[1]) === s
        );
        // Her length's worth of bays a side.
        const len = bays.reduce(
          (a, b) => a + Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]),
          0
        );
        expect(len).toBeGreaterThan(70);
      }
    }
    // Posts under decks 2–5 (on the main deck and decks 2–4), none on 5.
    for (const deck of ["Main", "Deck 2", "Deck 3", "Deck 4"]) {
      const n = fret.posts.filter((p) => p.p[2] === deckZ(deck)).length;
      expect(n).toBeGreaterThan(40);
    }
    expect(fret.posts.some((p) => p.p[2] === deckZ("Deck 5"))).toBe(false);
    for (const p of fret.posts)
      expect(p.p[2] + p.h).toBeLessThanOrEqual(
        Math.max(...heritage.decks.map((d) => d.z))
      );
  });

  it("has her paddlewheel abaft her stern: buckets, flanges, arms and a hub", () => {
    const buckets = r.boxes!.filter(
      (b) => b.size[1] === WHEEL_W && b.color === WHEEL_RED
    );
    expect(buckets).toHaveLength(12);
    for (const b of buckets) {
      const d = Math.hypot(b.c[0] - axleX, b.c[2] - heritage.depth);
      expect(d).toBeLessThan(WHEEL_R);
      // Red, dipping into the river.
      expect(b.color >> 16).toBeGreaterThan(0x90);
    }
    expect(Math.min(...buckets.map((b) => b.c[2]))).toBeLessThan(
      heritage.draught
    );
    expect(Math.max(...buckets.map((b) => b.c[2]))).toBeLessThan(
      deckZ("Deck 2") - 0.35
    );
    // Rims: a tube round each flange, outer and inner.
    const rims = (r.slides ?? []).filter(
      (sl) =>
        sl.points.length > 20 &&
        Math.abs(sl.points[0][0] - (axleX + WHEEL_R)) < 0.01
    );
    expect(rims.length).toBeGreaterThanOrEqual(4);
    // Carried on an arm either side from her main deck out to the axle.
    const arms = r.boxes!.filter(
      (b) =>
        b.size[0] > 4 &&
        !b.pitch &&
        Math.abs(Math.abs(b.c[1]) - (WHEEL_W / 2 + 0.5)) < 0.01 &&
        Math.abs(b.c[2] - heritage.depth) < 0.2
    );
    expect(arms).toHaveLength(2);
    for (const a of arms) {
      expect(a.c[0] + a.size[0] / 2).toBeGreaterThan(hull.xMin + 1);
      expect(a.c[0] - a.size[0] / 2).toBeCloseTo(axleX, 6);
    }
  });

  it("has two stacks with crowns abaft the pilothouse, a radar mast and dome", () => {
    expect(r.funnels).toHaveLength(1);
    const [f] = r.funnels;
    expect(f.twinY).toBeGreaterThan(1);
    expect(f.x).toBe(heritage.funnels[0].x);
    expect(f.baseZ).toBe(heritage.funnels[0].baseZ);
    expect(f.topZ).toBe(heritage.funnels[0].topZ);
    const pilot = blockById("pilothouse");
    expect(f.x).toBeLessThan(pilot.x0);
    const leaves = r.boxes!.filter(
      (b) => b.c[2] > f.topZ && b.color < 0x303030
    );
    expect(leaves).toHaveLength(16);
    expect(r.radomes!.length).toBeGreaterThanOrEqual(1);
  });

  it("crowns the pilothouse with its red crest", () => {
    const pilot = blockById("pilothouse");
    const roof = r.deckZ(pilot.deck, 0) + pilot.h;
    const crest = r.boxes!.filter(
      (b) =>
        b.color === HERITAGE_RED &&
        b.c[0] > pilot.x0 &&
        b.c[0] < pilot.x1 + 1 &&
        b.c[2] > roof
    );
    expect(crest.length).toBeGreaterThan(30);
    expect(Math.max(...crest.map((b) => b.size[2]))).toBeGreaterThan(1);
  });

  it("names her in white on both bows and in gold on two red boards", () => {
    const bow = r.names.filter((n) => !n.uv);
    const boards = r.names.filter((n) => n.uv === NAME_STERN_UV);
    expect(bow.map((n) => n.side).sort()).toEqual(["port", "starboard"]);
    expect(boards.map((n) => n.side).sort()).toEqual(["port", "starboard"]);
    // The boards high up near the front, each on a red board.
    for (const n of boards) {
      expect(n.x).toBeGreaterThan(0);
      expect(n.z).toBeGreaterThan(deckZ("Deck 5"));
      expect(
        r.boxes!.some(
          (b) =>
            b.color === HERITAGE_RED &&
            Math.abs(b.c[0] - n.x) < 0.01 &&
            Math.abs(b.c[2] - n.z) < 0.01
        )
      ).toBe(true);
    }
    // White ones on her black bows, between her waterline and main deck.
    for (const n of bow) {
      expect(n.x).toBeGreaterThan(30);
      expect(n.z - n.height / 2).toBeGreaterThan(heritage.draught);
      expect(n.z + n.height / 2).toBeLessThan(heritage.depth);
    }
  });

  it("has the landing stage's boom, a skiff aft and life floats", () => {
    expect(r.masts.map((m) => m.x)).toEqual([39]);
    expect(r.boats).toHaveLength(1);
    expect(r.boats[0].x).toBeLessThan(-30);
    expect(r.boats[0].deckZ).toBe(deckZ("Deck 5"));
  });

  it("keeps every light, box and fitting on her", () => {
    const points: V3[] = [
      ...r.lights.map((l) => l.p),
      ...(r.boxes ?? []).map((b) => b.c),
      ...r.fretwork!.posts.map((p) => p.p),
      ...r.fretwork!.bays.flatMap((b) => [b.a, b.b]),
      ...(r.slides ?? []).flatMap((s) => s.points),
      ...r.benches.map((b) => b.p),
      ...r.bollards.map((b) => b.p),
      ...(r.staffs ?? []).flatMap((s) => [s.foot, s.top]),
    ];
    for (const p of points) expect([p, onShip(p)]).toEqual([p, true]);
    for (const l of r.lights) {
      expect(l.deck).toBeGreaterThanOrEqual(0);
      expect(l.deck).toBeLessThan(heritage.decks.length);
      expect(Math.hypot(...l.n)).toBeCloseTo(1, 6);
    }
    expect(r.lights.length).toBeGreaterThan(200);
  });
});

describe("her model", () => {
  const build = (quality: ModelQuality, breakX: number | null = null) => {
    const m = createTitanicModel(heritage, { quality, breakX });
    const counts: Record<string, number> = {};
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if (!(o as Mesh).isMesh) return;
      meshes += 1;
      const inst = o as InstancedMesh;
      if (inst.isInstancedMesh)
        counts[o.name] = (counts[o.name] ?? 0) + inst.count;
    });
    const t = m.handles.stats.triangles;
    return { m, t, meshes, counts };
  };

  it("stays in budget at every quality, the gingerbread fewer lower down", () => {
    // Triangle budgets (the Empress's scene is about 199k at high).
    const budget: Record<ModelQuality, number> = {
      high: 150_000,
      medium: 95_000,
      low: 60_000,
    };
    const seen: Record<string, { t: number; posts: number; bays: number }> = {};
    for (const q of ["high", "medium", "low"] as const) {
      const { m, t, meshes, counts } = build(q);
      seen[q] = {
        t,
        posts: counts["fret-posts"] ?? 0,
        bays: counts["fret-bays"] ?? 0,
      };
      expect(t).toBeLessThan(budget[q]);
      expect(meshes).toBeLessThanOrEqual(14);
      m.dispose();
    }
    expect(seen.high.posts).toBeGreaterThan(200);
    expect(seen.low.posts).toBeLessThan(seen.high.posts * 0.6);
    expect(seen.low.bays).toBe(seen.high.bays);
    expect(seen.medium.t).toBeLessThan(seen.high.t);
    expect(seen.low.t).toBeLessThan(seen.medium.t);
  });

  it("builds broken (a crossover) at every tier, the gingerbread split", () => {
    for (const q of ["high", "medium", "low"] as const) {
      const whole = build(q);
      const broken = build(q, -4.3);
      expect(broken.t).toBeGreaterThan(0);
      // Every post and bay lands in one half or the other.
      expect(broken.counts["fret-bays"]).toBe(whole.counts["fret-bays"]);
      expect(broken.counts["fret-posts"]).toBe(whole.counts["fret-posts"]);
      whole.m.dispose();
      broken.m.dispose();
    }
  });

  it("repaints live with no new geometry", () => {
    const { m } = build("medium");
    const h = m.handles;
    expect(h.livery).toBe("acl-2026");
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
    for (const l of funLiveries(heritage)) h.setLivery(l.id);
    const made = jest.spyOn(GeoBuffer.prototype, "toGeometry");
    for (const l of funLiveries(heritage)) h.setLivery(l.id);
    h.setLivery("acl-2026");
    expect(made).not.toHaveBeenCalled();
    made.mockRestore();
    expect(colours(h.root)).toEqual(before);
    m.dispose();
  });
});
