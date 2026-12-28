import {
  DUCK_EYE,
  DUCK_FLOOR_GREY,
  DUCK_STAMP_REACH,
  duckOutline,
  duckPath,
  duckStampPixels,
} from "../duck";
import { loadProgress } from "../progress";
import { angularDistance, dirToUv, uvToDir } from "../sphere";
import { isUnlocked } from "../unlocks";

const DUCK = { kind: "tool", id: "rubberDuck" } as const;

describe("duckPath", () => {
  // The default camera looks at u = 0.75 (+z).
  const view = { x: 0, y: 0, z: 1 };
  const tap = dirToUv(view);

  it("lands on the tap, then two or three more times", () => {
    const counts = new Set<number>();
    for (let seed = 0; seed < 60; seed++) {
      const path = duckPath(tap.u, tap.v, view, seed);
      counts.add(path.length);
      expect(path[0]).toMatchObject(tap);
    }
    expect([...counts].sort()).toEqual([3, 4]);
  });

  it("keeps the bounces in view, apart, and off the poles", () => {
    for (let seed = 0; seed < 60; seed++) {
      const dirs = duckPath(tap.u, tap.v, view, seed).map((p) =>
        uvToDir(p.u, p.v)
      );
      dirs.forEach((d, i) => {
        expect(d.z).toBeGreaterThan(0.4);
        expect(Math.abs(d.y)).toBeLessThan(0.85);
        for (const other of dirs.slice(0, i)) {
          expect(angularDistance(d, other)).toBeGreaterThan(0.5);
        }
      });
    }
  });

  it("stays finite from a tap at a pole", () => {
    for (const p of duckPath(0.5, 1, view, 3)) {
      expect(Number.isFinite(p.u) && Number.isFinite(p.v)).toBe(true);
    }
  });

  it("goes somewhere else each time", () => {
    const spots = new Set(
      [1, 2, 3, 4, 5].map((s) => duckPath(tap.u, tap.v, view, s)[1].u)
    );
    expect(spots.size).toBe(5);
  });
});

describe("the duck-shaped hole", () => {
  const size = 96;
  const px = duckStampPixels(size);
  const digAt = (x: number, y: number) => {
    const col = Math.floor((x / DUCK_STAMP_REACH / 2 + 0.5) * size);
    const row = Math.floor((0.5 - y / DUCK_STAMP_REACH / 2) * size);
    return px.dig[(row * size + col) * 4];
  };

  it("fits a circle of about one radius", () => {
    for (let a = 0; a < Math.PI * 2; a += 0.1) {
      expect(
        duckOutline(Math.cos(a) * 1.15, Math.sin(a) * 1.15)
      ).toBeGreaterThan(0);
    }
  });

  it("digs the body and head, and leaves the ground above the back", () => {
    expect(digAt(-0.1, -0.3)).toBeLessThan(DUCK_FLOOR_GREY + 25);
    expect(digAt(0.2, 0.45)).toBeLessThan(DUCK_FLOOR_GREY + 15);
    expect(digAt(-0.4, 0.6)).toBe(255);
    // The eye stands up out of the floor.
    expect(digAt(DUCK_EYE.x, DUCK_EYE.y)).toBeGreaterThan(200);
  });
});

describe("the duck's unlock", () => {
  it("is open to anyone who has finished a planet", () => {
    expect(isUnlocked(DUCK, 0)).toBe(false);
    // The ending bonus and the first-ending bonus alone.
    expect(isUnlocked(DUCK, 400)).toBe(true);
  });

  it("is owned as soon as an older save loads", () => {
    const save = JSON.stringify({ points: 900, owned: ["tool:monster"] });
    const { owned } = loadProgress({ getItem: () => save });
    expect(owned).toEqual(
      expect.arrayContaining(["tool:monster", "tool:rubberDuck"])
    );
  });
});
