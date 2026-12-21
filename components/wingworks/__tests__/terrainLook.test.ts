import { Color, SRGBColorSpace } from "three";
import { HOME } from "@/lib/wingworks/world/home";
import { landColour, seaColour } from "../flight/terrain";
import { headland, scatterRocks, scatterTrees } from "../flight/world/scatter";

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
