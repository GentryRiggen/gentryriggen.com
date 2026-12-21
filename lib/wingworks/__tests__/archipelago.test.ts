import { ISLANDS, WORLD } from "../world/archipelago";
import type { Runway, World } from "../world/world";

// ------------------------------------------------ the 0.1 home, verbatim
const smooth01 = (t: number): number => {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
};
function shoreR01(theta: number): number {
  const point = Math.exp(-(((theta - 2.4) / 0.28) ** 2));
  return (
    690 +
    70 * Math.sin(2 * theta + 1) +
    45 * Math.sin(3 * theta + 2.2) +
    25 * Math.sin(5 * theta) +
    230 * point
  );
}
const BUMPS01 = [
  { x: -200, z: -350, s: 170, h: 135 },
  { x: -380, z: -250, s: 110, h: 60 },
  { x: -40, z: 220, s: 150, h: 16 },
  { x: -300, z: 260, s: 120, h: 22 },
  { x: 120, z: -260, s: 110, h: 12 },
];
const ZONES01 = [
  { cx: 135, cz: 52, halfL: 25, halfW: 20, y: 5 },
  { cx: 330, cz: 0, halfL: 225, halfW: 15, y: 5 },
];
function height01(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const d = shoreR01(Math.atan2(z, x)) - dist;
  let h = 8 * (2 * smooth01((d + 120) / 240) - 1);
  for (const b of BUMPS01) {
    const dx = x - b.x;
    const dz = z - b.z;
    h += b.h * Math.exp(-(dx * dx + dz * dz) / (b.s * b.s));
  }
  for (const zn of ZONES01) {
    // Both zones run along +x (heading 0).
    const ex = Math.max(Math.abs(x - zn.cx) - zn.halfL, 0);
    const ez = Math.max(Math.abs(z - zn.cz) - zn.halfW, 0);
    const dd = Math.hypot(ex, ez);
    if (dd < 40) h += (zn.y - h) * smooth01(1 - dd / 40);
  }
  return h;
}
const SPAWN01 = {
  runway: "home",
  pos: { x: 330 - 225 + 15, y: 5, z: 0 },
  heading: 0,
};
// ------------------------------------------------------------------------

const H = (x: number, z: number) => WORLD.heightAt(x, z);
const runway = (id: string): Runway => WORLD.runways.find((r) => r.id === id)!;

/** The point `u` along a runway and `v` across it. */
function at(r: Runway, u: number, v = 0): { x: number; z: number } {
  const c = Math.cos(r.heading);
  const s = Math.sin(r.heading);
  return { x: r.centre.x + u * c - v * s, z: r.centre.z + u * s + v * c };
}

/**
 * The highest the terrain comes above a 5% line rising along (dx, dz) from
 * `back` metres behind (x0, z0) at height y, measured out to 1500 m from
 * (x0, z0) (negative: always below it).
 */
function overSlope(
  x0: number,
  z0: number,
  y: number,
  dx: number,
  dz: number,
  back = 0
): number {
  let worst = -Infinity;
  for (let s = 0; s <= 1500; s += 5)
    worst = Math.max(
      worst,
      H(x0 + dx * s, z0 + dz * s) - (y + 0.05 * (s + back))
    );
  return worst;
}

/**
 * The flight's glide path meets the runway this far past the threshold
 * (flight.ts AIM_IN), so a 5% glide slope crosses the threshold 6 m up
 * (the flight's own 4 degree path crosses it at 8.4 m).
 */
const AIM_IN = 120;

/** The ridge runway's end that faces home. */
function homeFacingEnd(r: Runway): 1 | -1 {
  const a = at(r, r.length / 2);
  const b = at(r, -r.length / 2);
  return Math.hypot(a.x, a.z) < Math.hypot(b.x, b.z) ? 1 : -1;
}

describe("the archipelago", () => {
  it("home is unchanged", () => {
    let n = 0;
    for (let x = -1100; x <= 1100; x += 110)
      for (let z = -1100; z <= 1100; z += 110) {
        if (Math.hypot(x, z) > 1100) continue;
        n++;
        expect(Math.abs(H(x, z) - height01(x, z))).toBeLessThanOrEqual(1e-9);
      }
    expect(n).toBeGreaterThanOrEqual(200);
    expect(WORLD.spawn).toEqual(SPAWN01);
  });

  it("every runway is flat", () => {
    expect(WORLD.runways).toHaveLength(4);
    for (const r of WORLD.runways)
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++) {
          const p = at(
            r,
            (i / 4 - 0.5) * r.length * 0.999,
            (j / 4 - 0.5) * r.width * 0.999
          );
          expect(Math.abs(H(p.x, p.z) - r.centre.y)).toBeLessThanOrEqual(1e-6);
        }
  });

  it("has open sea between islands", () => {
    for (let i = 0; i < ISLANDS.length; i++)
      for (let j = i + 1; j < ISLANDS.length; j++) {
        const a = ISLANDS[i].centre;
        const b = ISLANDS[j].centre;
        expect(H((a.x + b.x) / 2, (a.z + b.z) / 2)).toBeLessThanOrEqual(-2);
      }
  });

  it("has clear approaches (bar the ridge runway's end facing home)", () => {
    const blocked: string[] = [];
    for (const r of WORLD.runways)
      for (const end of [1, -1] as const) {
        if (r.id === "ridge" && end === homeFacingEnd(r)) continue;
        const t = at(r, (end * r.length) / 2);
        const dx = end * Math.cos(r.heading);
        const dz = end * Math.sin(r.heading);
        const over = overSlope(
          t.x,
          t.z,
          r.centre.y,
          dx,
          dz,
          r.id === "home" ? AIM_IN : 0
        );
        if (over > 1e-6) blocked.push(`${r.id} ${end}: ${over.toFixed(2)} m`);
      }
    expect(blocked).toEqual([]);
  });

  it("puts the ridge in the way from home", () => {
    const home = runway("home").centre;
    const ridge = runway("ridge").centre;
    let peak = -Infinity;
    for (let t = 0; t <= 1; t += 0.001)
      peak = Math.max(
        peak,
        H(home.x + (ridge.x - home.x) * t, home.z + (ridge.z - home.z) * t)
      );
    expect(peak).toBeGreaterThanOrEqual(150);
    expect(peak).toBeLessThanOrEqual(220);
  });

  it("has an airport on every island, each with a clear climb-out", () => {
    expect(WORLD.airports).toHaveLength(4);
    const ids = WORLD.airports.map((a) => a.id);
    expect(new Set(ids).size).toBe(4);
    expect([...ids].sort()).toEqual(["home", "orchard", "palm", "ridge"]);
    const blocked: string[] = [];
    for (const a of WORLD.airports) {
      const r = runway(a.runway);
      expect(r).toBeDefined();
      // Lined up 15 m in from the end, facing along takeoffDir (startOn).
      const p = at(r, -a.takeoffDir * (r.length / 2 - 15));
      const dx = a.takeoffDir * Math.cos(r.heading);
      const dz = a.takeoffDir * Math.sin(r.heading);
      const over = overSlope(p.x, p.z, r.centre.y, dx, dz);
      if (over > 1e-6) blocked.push(`${a.id}: ${over.toFixed(2)} m`);
    }
    expect(blocked).toEqual([]);
    // Home's delivery starts where every flight always has.
    const home = WORLD.airports.find((a) => a.id === "home")!;
    const hr = runway(home.runway);
    const start = at(hr, -home.takeoffDir * (hr.length / 2 - 15));
    expect(start.x).toBeCloseTo(WORLD.spawn.pos.x, 9);
    expect(start.z).toBeCloseTo(WORLD.spawn.pos.z, 9);
  });

  it("has one of each landmark to find, each on or by its island", () => {
    for (const kind of ["lighthouse", "wreck", "windmill", "waterfall"]) {
      const found = WORLD.landmarks.filter((l) => l.kind === kind);
      expect(found).toHaveLength(1);
    }
    const ids = WORLD.landmarks.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    const wreck = WORLD.landmarks.find((l) => l.kind === "wreck")!;
    // In the shallows: under water, but not deep.
    expect(wreck.pos.y).toBeLessThan(0);
    expect(wreck.pos.y).toBeGreaterThan(-4);
    const fall = WORLD.landmarks.find((l) => l.kind === "waterfall")!;
    expect(fall.pos.y).toBeGreaterThan(80);
  });

  it("keeps every island's trees and rocks on land and off its runway", () => {
    for (const l of WORLD.landmarks) {
      if (l.kind !== "tree" && l.kind !== "rock") continue;
      expect(l.pos.y).toBeGreaterThan(0.5);
      for (const r of WORLD.runways) {
        const c = Math.cos(r.heading);
        const s = Math.sin(r.heading);
        const dx = l.pos.x - r.centre.x;
        const dz = l.pos.z - r.centre.z;
        const u = dx * c + dz * s;
        const v = -dx * s + dz * c;
        expect(Math.abs(u) <= r.length / 2 + 300 && Math.abs(v) < 30).toBe(
          false
        );
      }
    }
    for (const d of ISLANDS)
      expect(
        WORLD.landmarks.filter(
          (l) =>
            l.kind === "tree" &&
            Math.hypot(l.pos.x - d.centre.x, l.pos.z - d.centre.z) < 1200
        ).length
      ).toBeGreaterThan(20);
  });

  it("is continuous across the archipelago", () => {
    for (const d of ISLANDS) {
      const { x: cx, z: cz } = d.centre;
      const lines: [number, number, number, number][] = [
        [cx - 1200, cz, cx + 1200, cz],
        [cx, cz - 1200, cx, cz + 1200],
      ];
      for (const [x0, z0, x1, z1] of lines) {
        const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0));
        let prev = H(x0, z0);
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          const h = H(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
          expect(Math.abs(h - prev)).toBeLessThanOrEqual(3);
          prev = h;
        }
      }
    }
  });

  it("is the same archipelago every time it loads", () => {
    const load = (): World => {
      let w: World | undefined;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        w = (require("../world/archipelago") as { WORLD: World }).WORLD;
      });
      return w!;
    };
    const a = load();
    const b = load();
    expect(a).not.toBe(b);
    expect(a.landmarks.length).toBeGreaterThan(0);
    expect(a.landmarks).toEqual(b.landmarks);
  });
});
