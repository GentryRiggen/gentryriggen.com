import { cloudPuffs, PUFF_SHAPE } from "../flight/world/Clouds";

/** The median puff scale of the small white clouds before 0.3.0. */
const MEDIAN_BEFORE = 38.8;

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Each cloud (clump of puffs): its middle, and its flat base. */
function clumps() {
  const by = new Map<
    number,
    { x: number; z: number; n: number; base: number }
  >();
  for (const p of cloudPuffs()) {
    const c = by.get(p.clump) ?? { x: 0, z: 0, n: 0, base: p.base };
    c.x += p.x;
    c.z += p.z;
    c.n += 1;
    by.set(p.clump, c);
  }
  return [...by.values()].map((c) => ({
    out: Math.hypot(c.x / c.n, c.z / c.n),
    base: c.base,
  }));
}

describe("the clouds", () => {
  it("clouds are big", () => {
    const s = median(cloudPuffs().map((p) => p.s));
    expect(s).toBeGreaterThanOrEqual(MEDIAN_BEFORE * 1.6);
  });

  it("some clouds sit low near the horizon", () => {
    const low = clumps().filter((c) => c.out > 2500 && c.base < 260);
    expect(low.length).toBeGreaterThanOrEqual(6);
  });

  it("puts a few near the island at about the height you fly", () => {
    const near = clumps().filter(
      (c) => c.out < 1300 && c.base >= 150 && c.base <= 300
    );
    expect(near.length).toBeGreaterThanOrEqual(2);
  });

  it("keeps each cloud on its flat base (no puff's middle below it)", () => {
    for (const p of cloudPuffs()) {
      expect(p.y).toBeGreaterThan(p.base);
      expect(p.y + p.s * PUFF_SHAPE.y).toBeLessThanOrEqual(p.base + p.tall);
    }
  });

  it("stays a few hundred puffs (one instanced draw)", () => {
    expect(cloudPuffs().length).toBeLessThanOrEqual(500);
  });
});
