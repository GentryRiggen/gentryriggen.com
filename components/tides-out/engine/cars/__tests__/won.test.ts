import { Box3, Color, Group, Mesh, type BufferGeometry } from "three";
import { PRIZE_CARS } from "@/lib/tides-out/looks";
import type { Motion } from "../kinds";
import { CAR_SPECS, PAINT } from "../index";
import { PRIZE_SPECS } from "../won";

const paints = Object.values(PAINT).map((x) => new Color(x));
const STILL: Motion = { t: 0, beat: 0, going: 0, isAir: false, isOn: false };

function isSound(g: BufferGeometry): void {
  expect(
    Object.keys(g.attributes)
      .filter((n) => n !== "shine")
      .sort()
  ).toEqual(["color", "normal", "position"]);
  for (const a of Object.values(g.attributes))
    expect(a.array.every(Number.isFinite)).toBe(true);
}
const trisOf = (g?: BufferGeometry) => (g?.index?.count ?? 0) / 3;

it("has a model for every car there is to win", () => {
  expect(Object.keys(PRIZE_SPECS).sort()).toEqual([...PRIZE_CARS].sort());
  for (const id of PRIZE_CARS) expect(CAR_SPECS[id]).toBe(PRIZE_SPECS[id]);
});

describe.each(PRIZE_CARS)("the %s", (id) => {
  const spec = PRIZE_SPECS[id];
  const { body, glow, lamps, glass } = spec.build();
  const movers = (spec.movers ?? []).map((m) => ({ m, model: m.build() }));
  /** The whole of it, everything that moves where it is at the time. */
  const boxAt = (now: Motion): Box3 => {
    const all = new Group();
    all.add(new Mesh(body));
    for (const { m, model } of movers) {
      const hinge = new Group();
      hinge.position.set(...m.at);
      const moved = new Group();
      hinge.add(moved);
      for (const g of [model.body, model.glow]) if (g) moved.add(new Mesh(g));
      m.move(moved, now);
      all.add(hinge);
    }
    return new Box3().setFromObject(all, true);
  };

  it("is sound, the right size and not too heavy", () => {
    expect(spec.id).toBe(id);
    for (const g of [body, glow, lamps]) if (g) isSound(g);
    const pane = glass?.getAttribute("position").array ?? [0];
    expect(pane.every(Number.isFinite)).toBe(true);
    expect(trisOf(body)).toBeLessThanOrEqual(11000);
    const moving = movers.reduce(
      (n, { model }) => n + trisOf(model.body) + trisOf(model.glow),
      0
    );
    expect(trisOf(body) + trisOf(glow) + moving).toBeLessThanOrEqual(17500);
    const { min, max } = boxAt(STILL);
    expect(max.x - min.x).toBeGreaterThan(8.5);
    expect(max.x - min.x).toBeLessThanOrEqual(13.5);
    expect(max.z - min.z).toBeGreaterThan(5.5);
    // Wings and legs may reach out further than a wheel.
    expect(max.z - min.z).toBeLessThanOrEqual(12.5);
  });

  it("moves soundly, wherever it is in a stride", () => {
    for (const { model } of movers) {
      expect(model.body ?? model.glow).toBeDefined();
      for (const g of [model.body, model.glow]) if (g) isSound(g);
    }
    for (const now of [
      STILL,
      ...[0, 0.3, 0.6, 0.9].flatMap((beat) => [
        { t: 3 + beat, beat, going: 1, isAir: false, isOn: false },
        { t: 9 + beat, beat, going: 0.4, isAir: true, isOn: true },
      ]),
    ]) {
      const { min, max } = boxAt(now);
      for (const v of [min.x, min.y, min.z, max.x, max.y, max.z])
        expect(Number.isFinite(v)).toBe(true);
      const { up, pitch, roll } = spec.gait?.(now) ?? {
        up: 0,
        pitch: 0,
        roll: 0,
      };
      expect(Math.abs(pitch) + Math.abs(roll)).toBeLessThan(0.6);
      // Nothing goes through the ground by more than it can hide.
      if (!now.isAir) expect(min.y + up).toBeGreaterThan(-0.8);
    }
  });

  it("wears its paint exactly, or not at all", () => {
    const worn = paints.map(() => 0);
    let nearMisses = 0;
    for (const g of [
      body,
      ...movers.flatMap(({ model }) => model.body ?? []),
    ]) {
      const c = g.getAttribute("color");
      for (let i = 0; i < c.count; i += 1)
        paints.forEach((p, k) => {
          const d =
            Math.abs(c.getX(i) - p.r) +
            Math.abs(c.getY(i) - p.g) +
            Math.abs(c.getZ(i) - p.b);
          if (d < 1e-6) worn[k] += 1;
          else if (d < 0.25) nearMisses += 1;
        });
    }
    expect(nearMisses).toBe(0);
    expect(worn[0]).toBeGreaterThan(200);
    expect(worn[1]).toBeGreaterThan(100);
  });

  it("has somewhere to put a driver, a topper, a back and a nose", () => {
    const { min, max } = boxAt(STILL);
    for (const [x, y, z] of [spec.seat.at, spec.roof, spec.back, spec.nose]) {
      expect(x).toBeGreaterThanOrEqual(min.x);
      expect(x).toBeLessThanOrEqual(max.x);
      expect(y).toBeGreaterThan(min.y);
      expect(y).toBeLessThanOrEqual(max.y + 0.5);
      expect(Math.abs(z)).toBeLessThan(max.z);
    }
    expect(spec.back[0]).toBeLessThan(spec.nose[0]);
  });
});
