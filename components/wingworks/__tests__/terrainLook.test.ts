import { Color, SRGBColorSpace } from "three";
import { ISLANDS, islandReach, WORLD } from "@/lib/wingworks/world/archipelago";
import { HOME } from "@/lib/wingworks/world/home";
import type { IslandDef } from "@/lib/wingworks/world/island";
import { landColour, landGeometry, seaColour } from "../flight/terrain";
import {
  headland,
  inOrchard,
  scatterRocks,
  scatterTrees,
} from "../flight/world/scatter";

/** Where the land meets the sea along the ray at angle `a` (bisected). */
function shoreAt(a: number): { x: number; z: number } {
  const c = Math.cos(a);
  const s = Math.sin(a);
  let r = 1150;
  while (HOME.heightAt(r * c, r * s) <= 0) r -= 10;
  let lo = r;
  let hi = r + 10;
  for (let k = 0; k < 30; k++) {
    const mid = (lo + hi) / 2;
    if (HOME.heightAt(mid * c, mid * s) > 0) lo = mid;
    else hi = mid;
  }
  return { x: lo * c, z: lo * s };
}

/** A point `inland` metres in from the shore along the same ray. */
function inFrom(p: { x: number; z: number }, inland: number) {
  const r = Math.hypot(p.x, p.z);
  const k = (r - inland) / r;
  return { x: p.x * k, z: p.z * k };
}

const shore = Array.from({ length: 360 }, (_, i) =>
  shoreAt((i / 360) * Math.PI * 2)
);

function hsl(c: Color) {
  return c.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);
}

const lighthouse = HOME.landmarks.find((l) => l.kind === "lighthouse")!;

describe("the island's coast", () => {
  it("the lighthouse stands on a headland", () => {
    expect(headland(lighthouse.pos.x, lighthouse.pos.z)).toBeGreaterThan(0.5);
  });

  it("most of the coast is beach", () => {
    const rocky = shore.filter((p) => headland(p.x, p.z) > 0.5).length;
    expect(rocky / shore.length).toBeGreaterThanOrEqual(0.15);
    expect(rocky / shore.length).toBeLessThanOrEqual(0.4);
  });

  it("is beach well inland of a headland", () => {
    const deep = { x: lighthouse.pos.x * 0.6, z: lighthouse.pos.z * 0.6 };
    expect(headland(deep.x, deep.z)).toBe(0);
  });

  it("a beach is sand and a headland's shore is rock", () => {
    const beach = shore.reduce((a, b) =>
      headland(b.x, b.z) < headland(a.x, a.z) ? b : a
    );
    const b = inFrom(beach, 8);
    const sand = hsl(landColour(1.5, 0.02, b.x, b.z, new Color()));
    const sc = landColour(1.5, 0.02, b.x, b.z, new Color());
    expect(sc.r).toBeGreaterThan(sc.g);
    expect(sc.g).toBeGreaterThan(sc.b);
    expect(sand.l).toBeGreaterThan(0.6);

    const point = shore.reduce((a, b) =>
      Math.hypot(b.x - lighthouse.pos.x, b.z - lighthouse.pos.z) <
      Math.hypot(a.x - lighthouse.pos.x, a.z - lighthouse.pos.z)
        ? b
        : a
    );
    const p = inFrom(point, 8);
    const rock = hsl(landColour(1.5, 0.02, p.x, p.z, new Color()));
    expect(rock.s).toBeLessThan(0.3);
  });
});

describe("the island's decorations", () => {
  it("rocks crowd the headlands", () => {
    const near = scatterRocks(HOME).filter(
      (r) => Math.hypot(r.x - lighthouse.pos.x, r.z - lighthouse.pos.z) < 120
    );
    expect(near.length).toBeGreaterThanOrEqual(12);
  });

  it("palms line the beaches", () => {
    const { palm } = scatterTrees(HOME);
    expect(palm.length).toBeGreaterThan(0);
    const low = palm.filter((p) => HOME.heightAt(p.x, p.z) < 6).length;
    expect(low / palm.length).toBeGreaterThanOrEqual(0.6);
  });
});

describe("the sea", () => {
  it("shallow water is glowing turquoise", () => {
    const c = seaColour(0.2, new Color());
    expect(c.g).toBeGreaterThan(c.r);
    expect(c.b).toBeGreaterThan(c.r);
    expect(hsl(c).l).toBeGreaterThan(0.6);
    // Rich, as if lit from below, not a pale wash.
    expect(hsl(c).s).toBeGreaterThan(0.7);
  });

  it("deep water is deep blue", () => {
    const c = seaColour(10, new Color());
    expect(c.b).toBeGreaterThan(c.g);
    expect(c.g).toBeGreaterThan(c.r);
    expect(hsl(c).l).toBeLessThan(0.45);
  });
});

describe("every island", () => {
  /** Shore points round an island, from its centre out. */
  function shoreOf(def: IslandDef) {
    const { half } = islandReach(def);
    return Array.from({ length: 180 }, (_, i) => {
      const a = (i / 180) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      let lo = half;
      const h = (r: number) =>
        WORLD.heightAt(def.centre.x + r * c, def.centre.z + r * s);
      while (h(lo) <= 0) lo -= 5;
      let hi = lo + 5;
      for (let k = 0; k < 24; k++) {
        const mid = (lo + hi) / 2;
        if (h(mid) > 0) lo = mid;
        else hi = mid;
      }
      // 8 m inland of the waterline.
      return {
        x: def.centre.x + (lo - 8) * c,
        z: def.centre.z + (lo - 8) * s,
      };
    });
  }

  it.each(ISLANDS.map((d) => [d.id, d] as const))(
    "%s has land, a sandy beach and rocks",
    (_, def) => {
      const land = landGeometry(WORLD, islandReach(def));
      expect(land.getAttribute("position").count).toBeGreaterThan(3000);
      land.dispose();

      const shore = shoreOf(def);
      const colour = (p: { x: number; z: number }) =>
        landColour(1.5, 0.02, p.x, p.z, new Color());
      const beach = shore.filter((p) => headland(p.x, p.z) < 0.1);
      expect(beach.length / shore.length).toBeGreaterThan(0.4);
      const sand = colour(beach[0]);
      expect(sand.r).toBeGreaterThan(sand.g);
      expect(sand.g).toBeGreaterThan(sand.b);
      expect(hsl(sand).l).toBeGreaterThan(0.6);

      const rocky = shore.filter((p) => headland(p.x, p.z) > 0.9);
      expect(rocky.length).toBeGreaterThan(0);
      expect(hsl(colour(rocky[0])).s).toBeLessThan(0.3);
    }
  );

  it.each(ISLANDS.map((d) => [d.id, d] as const))(
    "%s has no headland on its runway",
    (_, def) => {
      const r = def.runway;
      for (let u = -0.5; u <= 0.5; u += 0.05)
        for (const v of [-0.5, 0, 0.5]) {
          const x =
            r.centre.x +
            u * r.length * Math.cos(r.heading) -
            v * r.width * Math.sin(r.heading);
          const z =
            r.centre.z +
            u * r.length * Math.sin(r.heading) +
            v * r.width * Math.cos(r.heading);
          expect(headland(x, z)).toBe(0);
        }
    }
  );

  it("Palm Key's reef by the wreck is rock, and the wreck clear of boulders", () => {
    const wreck = WORLD.landmarks.find((l) => l.kind === "wreck")!;
    const palm = ISLANDS.find((d) => d.id === "palm")!;
    const reef = shoreOf(palm).reduce((a, b) =>
      Math.hypot(b.x - wreck.pos.x, b.z - wreck.pos.z) <
      Math.hypot(a.x - wreck.pos.x, a.z - wreck.pos.z)
        ? b
        : a
    );
    expect(headland(reef.x, reef.z)).toBeGreaterThan(0.9);
    const near = scatterRocks(WORLD, "palm").filter(
      (r) => Math.hypot(r.x - wreck.pos.x, r.z - wreck.pos.z) < 20
    );
    expect(near).toEqual([]);
  });

  it("Palm Key is mostly palms, Orchard Isle has its rows, Ridge its pines", () => {
    const palm = scatterTrees(WORLD, "palm");
    expect(palm.palm.length).toBeGreaterThan(
      2 * (palm.round.length + palm.pine.length)
    );
    const orchard = scatterTrees(WORLD, "orchard");
    const rows = orchard.round.filter((t) => inOrchard(t.x, t.z) === 1);
    expect(rows.length).toBeGreaterThan(60);
    expect(scatterTrees(WORLD, "ridge").pine.length).toBeGreaterThan(40);
  });
});
