import { HANGAR_POS, HOME } from "../world/home";
import { onRunway, runwayFrame } from "../world/world";

const rw = HOME.runways[0];

describe("home world", () => {
  it("is flat over the whole runway", () => {
    for (let u = -rw.length / 2; u <= rw.length / 2; u += 5) {
      for (const v of [-rw.width / 2, 0, rw.width / 2]) {
        const h = HOME.heightAt(rw.centre.x + u, rw.centre.z + v);
        expect(Math.abs(h - rw.centre.y)).toBeLessThanOrEqual(0.05);
      }
    }
  });

  it("is open sea far out", () => {
    for (let a = 0; a < Math.PI * 2; a += 0.3)
      expect(
        HOME.heightAt(2500 * Math.cos(a), 2500 * Math.sin(a))
      ).toBeLessThanOrEqual(-2);
  });

  it("has a hill of at least 120 m", () => {
    let peak = -Infinity;
    for (let x = -800; x <= 800; x += 10)
      for (let z = -800; z <= 800; z += 10)
        peak = Math.max(peak, HOME.heightAt(x, z));
    expect(peak).toBeGreaterThanOrEqual(120);
  });

  it("finds the runway only on it", () => {
    expect(onRunway(HOME, rw.centre.x, rw.centre.z)?.id).toBe("home");
    expect(onRunway(HOME, rw.centre.x, rw.centre.z + 100)).toBeNull();
  });

  it("spawns on the runway at its west end, heading +x", () => {
    expect(onRunway(HOME, HOME.spawn.pos.x, HOME.spawn.pos.z)).not.toBeNull();
    expect(HOME.spawn.pos.x).toBeLessThan(rw.centre.x - rw.length / 2 + 40);
    expect(HOME.spawn.heading).toBe(0);
  });

  it("puts every landmark on land, off the runway and its corridor", () => {
    expect(HOME.landmarks.length).toBeGreaterThan(60);
    const kinds = new Set(HOME.landmarks.map((l) => l.kind));
    for (const k of ["lighthouse", "windsock", "tower", "tree", "rock"])
      expect(kinds.has(k as never)).toBe(true);
    for (const l of HOME.landmarks) {
      expect(l.pos.y).toBeGreaterThan(0.5);
      expect(onRunway(HOME, l.pos.x, l.pos.z)).toBeNull();
      const { u, v } = runwayFrame(rw, l.pos.x, l.pos.z);
      const inCorridor = Math.abs(u) <= rw.length / 2 + 300 && Math.abs(v) < 30;
      expect(inCorridor).toBe(false);
      expect(
        Math.hypot(l.pos.x - HANGAR_POS.x, l.pos.z - HANGAR_POS.z)
      ).toBeGreaterThan(30);
    }
  });

  it("is continuous: no jump over 3 m between samples 1 m apart", () => {
    const lines: [number, number, number, number][] = [
      [-900, 0, 900, 0],
      [0, -900, 0, 900],
      [-800, -800, 800, 800],
      [-800, 800, 800, -800],
      [-900, -350, 900, -350],
      [100, -400, 560, 120],
    ];
    for (const [x0, z0, x1, z1] of lines) {
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0));
      let prev = HOME.heightAt(x0, z0);
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const h = HOME.heightAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
        expect(Math.abs(h - prev)).toBeLessThanOrEqual(3);
        prev = h;
      }
    }
  });

  it("is the same island every time it loads", () => {
    const load = (): typeof HOME => {
      let w: typeof HOME | undefined;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        w = (require("../world/home") as { HOME: typeof HOME }).HOME;
      });
      return w!;
    };
    const a = load();
    const b = load();
    expect(a).not.toBe(b);
    for (let x = -900; x <= 900; x += 137)
      for (let z = -900; z <= 900; z += 151)
        expect(a.heightAt(x, z)).toBe(b.heightAt(x, z));
    expect(a.landmarks.length).toBeGreaterThan(0);
    expect(a.landmarks).toEqual(b.landmarks);
  });
});
