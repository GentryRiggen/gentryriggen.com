import {
  DRIFT_MAX_MS,
  DRIFT_MIN_MS,
  WRECKAGE_COUNT,
  WRECKAGE_RISE_S,
  seedOf,
  shipDrift,
  wreckageAt,
  wreckagePieces,
  type WreckagePlace,
} from "../wreckageAfloat";

function place(): WreckagePlace {
  return { x: 0, z: 0, yaw: 0, rise: 0 };
}

describe("wreckagePieces", () => {
  it("counts by tier, fewer on lower tiers", () => {
    expect(WRECKAGE_COUNT.high).toBeGreaterThan(WRECKAGE_COUNT.medium);
    expect(WRECKAGE_COUNT.medium).toBeGreaterThan(WRECKAGE_COUNT.low);
    for (const tier of ["high", "medium", "low"] as const)
      expect(wreckagePieces(WRECKAGE_COUNT[tier], 7)).toHaveLength(
        WRECKAGE_COUNT[tier]
      );
  });

  it("is the same for a seed, and each tier is a prefix of the next", () => {
    const a = wreckagePieces(120, seedOf("titanic"));
    expect(wreckagePieces(120, seedOf("titanic"))).toEqual(a);
    expect(wreckagePieces(30, seedOf("titanic"))).toEqual(a.slice(0, 30));
    expect(wreckagePieces(120, seedOf("lusitania"))).not.toEqual(a);
  });

  it("has every kind, surfacing within the first minute", () => {
    const ps = wreckagePieces(120, seedOf("titanic"));
    for (const kind of ["plank", "chair", "crate", "buoy"])
      expect(ps.some((p) => p.kind === kind)).toBe(true);
    for (const p of ps) {
      expect(p.delay).toBeGreaterThanOrEqual(0);
      expect(p.delay).toBeLessThanOrEqual(WRECKAGE_RISE_S);
    }
    // Lifebuoys orange-red or white.
    for (const p of ps.filter((q) => q.kind === "buoy"))
      expect(p.r).toBeGreaterThan(0.8);
  });
});

describe("shipDrift", () => {
  it("is slow, fixed per ship, a little faster in wind", () => {
    const d = shipDrift("titanic");
    const speed = Math.hypot(d.x, d.z);
    expect(speed).toBeGreaterThanOrEqual(DRIFT_MIN_MS - 1e-9);
    expect(speed).toBeLessThanOrEqual(DRIFT_MAX_MS);
    expect(shipDrift("titanic")).toEqual(d);
    const windy = shipDrift("titanic", 50);
    expect(Math.hypot(windy.x, windy.z)).toBeGreaterThan(speed);
    expect(Math.hypot(windy.x, windy.z)).toBeLessThanOrEqual(DRIFT_MAX_MS);
  });
});

describe("wreckageAt", () => {
  const pieces = wreckagePieces(120, seedOf("titanic"));
  const drift = shipDrift("titanic");

  it("shows nothing before she goes or before a piece surfaces", () => {
    for (const p of pieces) {
      expect(wreckageAt(p, -1, drift, place())).toBe(false);
      expect(wreckageAt(p, p.delay - 0.01, drift, place())).toBe(false);
      expect(wreckageAt(p, p.delay, drift, place())).toBe(true);
    }
  });

  it("is the same for the same t (seek forward and back)", () => {
    const a = place();
    const b = place();
    wreckageAt(pieces[3], 200, drift, a);
    wreckageAt(pieces[3], 500, drift, place());
    wreckageAt(pieces[3], 200, drift, b);
    expect(b).toEqual(a);
  });

  it("pops up, then drifts slowly outward and downstream", () => {
    const still = { x: 0, z: 0 };
    for (const p of pieces) {
      const a = place();
      const b = place();
      wreckageAt(p, p.delay + 0.5, still, a);
      wreckageAt(p, p.delay + 600, still, b);
      expect(a.rise).toBeLessThan(1);
      expect(b.rise).toBe(1);
      // Outward without a current, never faster than a slow swim.
      const r0 = Math.hypot(a.x, a.z);
      const r1 = Math.hypot(b.x, b.z);
      expect(r1).toBeGreaterThan(r0);
      expect((r1 - r0) / 599.5).toBeLessThan(0.1);
    }
    // The current carries the whole field.
    const p = pieces[0];
    const c0 = place();
    const c1 = place();
    wreckageAt(p, 600, still, c0);
    wreckageAt(p, 600, drift, c1);
    expect(c1.x - c0.x).toBeCloseTo(drift.x * 600);
    expect(c1.z - c0.z).toBeCloseTo(drift.z * 600);
  });

  it("is still there long after (never sinks)", () => {
    for (const p of pieces) {
      const out = place();
      expect(wreckageAt(p, 3 * 3600, drift, out)).toBe(true);
      expect(out.rise).toBe(1);
    }
  });
});
