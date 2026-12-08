import { Texture, type Mesh } from "three";
import { empress } from "@/lib/shipwreck/ships/empress";
import { lusitania } from "@/lib/shipwreck/ships/lusitania";
import { funLiveries, type ShipSpec } from "@/lib/shipwreck/ships/types";
import { EMPRESS_BOAT_COUNT, empressRecipe } from "../empressRecipe";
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

const r = empressRecipe(empress);
const { hull, layout: L } = r;
const edge = (x: number) => hull.topHalfBreadth(x);

/** Inside the ship's plan outline (a little slack), keel to masthead. */
function withinHull(p: V3, slack = 0.15): boolean {
  const [x, y, z] = p;
  if (x < hull.xMin - slack || x > hull.xMax + slack) return false;
  if (Math.abs(y) > edge(x) + slack + 0.6) return false;
  return z >= -slack && z <= 50;
}

describe("Empress of Ireland recipe", () => {
  it("is what the model builds for her, in her Canadian Pacific colours", () => {
    expect(recipeFor(empress).spec).toBe(empress);
    expect(recipeFor(empress)).toBe(
      recipeFor(empress, "canadian-pacific-1914")
    );
    const p = recipeFor(empress).paint!;
    expect(p.name).toBe("EMPRESS OF IRELAND");
    // Buff funnels with black tops, a black hull with a red boot-top.
    expect(p.funnel).toBe(0xbb7f3a);
    expect(p.funnelTop).toBe(0x141416);
    expect(p.hull!.topsides).toBe(0x121315);
    expect((p.hull!.boot! >> 16) & 0xff).toBeGreaterThan(0x70);
    expect(p.hull!.boot! & 0xffff).toBeLessThan(0x4040);
    // Her name, not a logo: no emblem anywhere.
    expect(r.funnels.every((f) => !f.emblem)).toBe(true);
    expect(p.letters?.emblem).toBeUndefined();
  });

  it("takes the liners' fun paints over her own", () => {
    const fun = funLiveries(empress);
    expect(fun.length).toBeGreaterThan(0);
    for (const l of fun) {
      const fr = recipeFor(empress, l.id);
      expect(fr.paint!.funnel).toBe(l.fun!.paint.funnel);
      expect(fr.paint!.hull!.topsides).toBe(l.fun!.paint.topsides);
      expect(fr.paint!.name).toBe("EMPRESS OF IRELAND");
      // The same shape: a swap is colours only.
      expect(fr.boats).toBe(recipeFor(empress).boats);
    }
  });

  it("is her real length, 570 ft overall, within 1%", () => {
    const loa = 570 * 0.3048;
    expect(L.stemX - L.sternX).toBeGreaterThan(loa * 0.99);
    expect(L.stemX - L.sternX).toBeLessThan(loa * 1.01);
  });

  it("builds her tiers from her data's boxes and decks", () => {
    const [poop, house, prom, boat, fc] = empress.superstructure;
    const block = (id: string) => r.blocks!.find((b) => b.id === id)!;
    expect(block("forecastle").x0).toBe(fc.fromX);
    expect(block("poop").x1).toBe(poop.toX);
    expect(block("shelter-house").x0).toBe(house.fromX);
    expect(block("shelter-house").x1).toBe(house.toX);
    expect(block("lower-prom-over").x0).toBe(prom.fromX);
    expect(block("lower-prom-over").x1).toBe(prom.toX);
    expect(block("upper-prom-over").x0).toBe(boat.fromX);
    expect(block("upper-prom-over").x1).toBe(boat.toX);
    // Her decks, not the Lusitania's letters.
    for (const b of r.blocks!)
      expect(empress.decks.map((d) => d.name)).toContain(b.deck);
    // The black plating up to the lower promenade deck, white above.
    expect(block("shelter-house").wall).toBe("plating");
    expect(block("lower-prom-front").wall).toBe("white");
    for (const b of r.blocks ?? []) {
      expect(b.x0).toBeLessThan(b.x1);
      expect(b.x0).toBeGreaterThanOrEqual(hull.xMin);
      expect(b.x1).toBeLessThanOrEqual(hull.xMax);
    }
  });

  it("has two funnels from her data and two masts", () => {
    expect(r.funnels).toHaveLength(2);
    r.funnels.forEach((f, i) => {
      expect(f.x).toBe(empress.funnels[i].x);
      expect(f.baseZ).toBe(empress.funnels[i].baseZ);
      expect(f.topZ).toBe(empress.funnels[i].topZ);
      expect(f.x).toBeGreaterThan(L.boatDeckFrom);
      expect(f.x).toBeLessThan(L.boatDeckTo);
      expect(f.blackTop).toBeLessThan((f.topZ - f.baseZ) / 3);
    });
    expect(r.masts.map((m) => m.id)).toEqual(["fore", "main"]);
    const [fore, main] = r.masts;
    // In the wells: forward of the superstructure, abaft it.
    expect(fore.x).toBeGreaterThan(empress.superstructure[1].toX);
    expect(fore.x).toBeLessThan(empress.superstructure[4].fromX);
    expect(main.x).toBeLessThan(empress.superstructure[1].fromX);
    expect(main.x).toBeGreaterThan(empress.superstructure[0].toX);
  });

  it("has her sixteen steel boats, eight a side on the boat deck", () => {
    expect(r.boats).toHaveLength(EMPRESS_BOAT_COUNT);
    expect(r.boats.filter((b) => b.side === "port")).toHaveLength(8);
    expect(r.boats.filter((b) => b.side === "starboard")).toHaveLength(8);
    r.boats.forEach((b, i) => {
      expect(b.index).toBe(i);
      expect(b.kind).toBe("lifeboat");
      expect(Number(b.label) % 2).toBe(b.side === "starboard" ? 1 : 0);
      expect(Math.sign(b.y)).toBe(b.side === "port" ? 1 : -1);
      expect(Math.abs(b.y) + b.beam / 2).toBeLessThan(edge(b.x));
      expect(b.deckZ).toBeCloseTo(r.deckZ("Boat", b.x), 6);
      expect(b.z).toBeGreaterThan(b.deckZ);
      expect(b.z).toBeLessThan(b.deckZ + 1);
      expect(b.x - b.length / 2).toBeGreaterThanOrEqual(L.boatDeckFrom);
      expect(b.x + b.length / 2).toBeLessThanOrEqual(L.boatDeckTo);
    });
    // Two stowed davits each, feet at the deck edge.
    expect(r.davits).toHaveLength(32);
    for (const d of r.davits) {
      const b = r.boats[d.boat];
      expect(d.footY).toBe(b.edgeY);
      expect(d.headY).toBe(b.y);
    }
    // No two boats overlap.
    for (const a of r.boats)
      for (const b of r.boats)
        if (a !== b)
          expect(
            Math.abs(a.x - b.x) >= (a.length + b.length) / 2 ||
              Math.abs(a.y - b.y) >= (a.beam + b.beam) / 2
          ).toBe(true);
  });

  it("puts portholes along every row the sim floods through", () => {
    const portholes = r.lights.filter((l) => l.kind === "porthole");
    for (const row of empress.portholes ?? []) {
      const s = row.side === "port" ? 1 : -1;
      const mid = (row.fromX + row.toX) / 2;
      const rowZ = (x: number) =>
        row.followsSheer
          ? row.z + empress.sheerZ(x) - empress.sheerZ(mid)
          : row.z;
      const xs = portholes
        .filter(
          (l) =>
            Math.sign(l.p[1]) === s &&
            l.p[0] >= row.fromX - 0.1 &&
            l.p[0] <= row.toX + 0.1 &&
            Math.abs(l.p[2] - rowZ(l.p[0])) < 0.05
        )
        .map((l) => l.p[0])
        .sort((a, b) => a - b);
      expect(xs[0]).toBeLessThan(row.fromX + 4);
      expect(xs[xs.length - 1]).toBeGreaterThan(row.toX - 4);
      for (let i = 1; i < xs.length; i += 1)
        expect(xs[i] - xs[i - 1]).toBeLessThan(5);
    }
  });

  it("keeps every light and placement on the ship", () => {
    expect(
      r.lights.filter((l) => l.kind === "porthole").length
    ).toBeGreaterThan(400);
    expect(r.lights.filter((l) => l.kind === "window").length).toBeGreaterThan(
      200
    );
    for (const l of r.lights) {
      expect([l.p, withinHull(l.p)]).toEqual([l.p, true]);
      expect(l.deck).toBeGreaterThanOrEqual(0);
      expect(l.deck).toBeLessThan(empress.decks.length);
      expect(Math.hypot(...l.n)).toBeCloseTo(1, 6);
    }
    const points: V3[] = [
      ...r.vents.map((v) => v.p),
      ...(r.drums ?? []).map((v) => v.p),
      ...r.benches.map((v) => v.p),
      ...r.bollards.map((v) => v.p),
      ...r.capstans.map((v) => v.p),
      ...(r.boxes ?? []).map((b) => b.c),
      ...r.rails.flatMap((run) => run.points),
      ...r.wires.flatMap((w) => [w.a, w.b]),
      ...r.funnelGuys.flat().flatMap((w) => [w.a, w.b]),
      ...r.anchors.map((a) => a.p),
      ...r.davits.map((d): V3 => [d.x, d.footY, d.z]),
      ...(r.staffs ?? []).flatMap((s) => [s.foot, s.top]),
      ...r.masts.map((m): V3 => [m.x, 0, m.baseZ]),
    ];
    for (const p of points) expect([p, withinHull(p)]).toEqual([p, true]);
    for (const h of [
      ...r.houses,
      ...r.hatches.map((t) => ({ ...t, y0: -t.hw, y1: t.hw })),
    ])
      for (const x of [h.x0, h.x1])
        expect(Math.max(Math.abs(h.y0), Math.abs(h.y1))).toBeLessThan(edge(x));
    // Cowls clear of the funnel casings and the skylights.
    const roofHouses = r.houses.filter((h) => h.roof === "skylight");
    for (const v of r.vents) {
      for (const f of r.funnels)
        expect(Math.abs(v.p[0] - f.x) > 4.3 || Math.abs(v.p[1]) > 3.9).toBe(
          true
        );
      for (const h of roofHouses)
        expect(
          v.p[0] < h.x0 - 0.3 || v.p[0] > h.x1 + 0.3 || Math.abs(v.p[1]) > h.y1
        ).toBe(true);
    }
  });

  it("has twin screws and one rudder under her counter", () => {
    expect(r.propellers).toHaveLength(2);
    for (const p of r.propellers) {
      const [x, y, z] = p.hub;
      expect(z - p.radius).toBeGreaterThan(0);
      expect(z + p.radius).toBeLessThan(empress.draught);
      expect(Math.abs(y) - p.radius).toBeGreaterThan(hull.halfBreadth(x, z));
    }
    const xs = r.rudder.outline.map(([x]) => x);
    expect(Math.max(...xs)).toBeLessThan(-empress.lbp / 2);
    expect(Math.min(...xs)).toBeGreaterThan(L.sternX);
  });

  it("names her on both bows and the counter", () => {
    expect(r.names.filter((n) => n.where === "bow")).toHaveLength(2);
    expect(r.names.filter((n) => n.where === "stern")).toHaveLength(1);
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

  it("draws fewer triangles than the Lusitania, in as many meshes", () => {
    const hers = count(empress);
    const theirs = count(lusitania);
    console.log(
      `Empress ${hers.t} tris / ${hers.meshes} meshes; Lusitania ${theirs.t} / ${theirs.meshes}`
    );
    expect(hers.t).toBeLessThan(theirs.t);
    expect(hers.meshes).toBeLessThanOrEqual(theirs.meshes);
  });

  it("builds broken and at every tier", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const m = createTitanicModel(empress, { quality, breakX: 3.5 });
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      console.log(`Empress ${quality} broken ${m.handles.stats.triangles}`);
      m.dispose();
      const w = createTitanicModel(empress, { quality, breakX: null });
      console.log(`Empress ${quality} whole ${w.handles.stats.triangles}`);
      w.dispose();
    }
  });
});
