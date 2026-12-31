import { HALF, indexAt, N } from "../../grid";
import { STUFF, type Field, type Sea, type Source } from "../../types";
import {
  blast,
  brush,
  createField,
  levelAt,
  putBack,
  Water,
  waterAt,
  type WaterEvent,
} from "..";

type Shape = Parameters<typeof createField>[0];

const total = (list: Float32Array): number => {
  let sum = 0;
  for (const v of list) sum += v;
  return sum * 0.25;
};
const isSound = (field: Field): boolean =>
  [field.ground, field.water, field.lava, field.silt, field.vx, field.vz].every(
    (list) => list.every((v) => Number.isFinite(v))
  ) &&
  [field.water, field.lava, field.silt].every((list) =>
    list.every((v) => v >= 0)
  );

function run(
  water: Water,
  gate: number,
  seconds: number,
  from = 0
): WaterEvent[] {
  const events: WaterEvent[] = [];
  for (let s = 0; s < seconds * 60; s++) {
    water.step(gate, from + s / 60);
    events.push(...water.events);
  }
  return events;
}

/** A bowl with a rim, so nothing gets out. */
const bowl: Shape = (x, z) => ({
  ground: Math.min(12, (x * x + z * z) / 150),
  bed: -8,
  hard: 1,
  stuff: STUFF.rock,
});
/** A valley that falls to the south with a stream bed down its middle. */
const valley: Shape = (x, z) => {
  const side = Math.max(0, Math.abs(x) - 3.5);
  return {
    ground: 8 - z * 0.1 + Math.min(9, side * 0.7),
    bed: -8,
    hard: side < 1 ? 0.42 : 0.6,
    stuff: side < 1 ? STUFF.sand : STUFF.grass,
  };
};
const river: Source = { kind: "water", x: 0, z: -56, r: 3, rate: 45 };

/** Strokes across the stream, there and back. */
function dam(field: Field, water: Water, tool: "pile" | "stone"): void {
  for (let s = 0; s < 120; s++) {
    const along = s < 60 ? s / 60 : 2 - s / 60;
    brush(field, tool, along * 18 - 9, 0, 3, 1 / 60);
    water.touched(along * 18 - 9, 0, 3);
    water.step(0, s / 60);
  }
}
const lowestInDam = (field: Field): number => {
  let least = Infinity;
  for (let x = -4; x <= 4; x += 0.5) {
    let top = -Infinity;
    for (let z = -3; z <= 3; z += 0.5)
      top = Math.max(top, field.ground[indexAt(x, z)]);
    least = Math.min(least, top);
  }
  return least;
};

describe("water", () => {
  it("keeps every drop, and a lake goes level and calm", () => {
    const field = createField(bowl, null);
    const water = new Water(field, [], null);
    for (let z = -20; z < 0; z += 0.5)
      for (let x = -20; x < 0; x += 0.5) field.water[indexAt(x, z)] = 6;
    water.touched(-10, -10, 12);
    const before = total(field.water);
    run(water, 0, 5);
    const soon = total(field.water);
    expect(soon).toBeLessThanOrEqual(before * 1.0001);
    // A little soaks in along the shore.
    expect(soon).toBeGreaterThan(before * 0.97);
    run(water, 0, 40, 5);
    const levels = [-9, 0, 9].flatMap((x) =>
      [-9, 0, 9].map((z) => levelAt(field, x, z))
    );
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThan(0.06);
    expect(Math.max(...field.vx.map(Math.abs))).toBeLessThan(0.5);
    expect(isSound(field)).toBe(true);
  });

  it("comes down the valley, pours off its end, and dries when shut", () => {
    const field = createField(valley, null);
    const water = new Water(field, [river], null);
    run(water, 1, 7);
    expect(waterAt(field, 0, 0)).toBeGreaterThan(0.1);
    expect(waterAt(field, 0, 62)).toBe(0);
    run(water, 1, 8, 7);
    expect(waterAt(field, 0, 62)).toBeGreaterThan(0.1);
    run(water, 1, 15, 15);
    const full = total(field.water);
    // As much goes off the end as comes in.
    run(water, 1, 10, 30);
    expect(Math.abs(total(field.water) - full)).toBeLessThan(full * 0.05);
    run(water, 0, 40, 40);
    expect(total(field.water)).toBeLessThan(full * 0.05);
  });

  it("stays in its bed, and says nothing of a burst", () => {
    const field = createField(valley, null);
    const water = new Water(field, [river], null);
    const events = run(water, 1, 70);
    let deepest = 0;
    field.ground.forEach((g, i) => {
      deepest = Math.max(deepest, field.first[i] - g);
    });
    expect(deepest).toBeLessThan(1.5);
    expect(waterAt(field, 14, 20)).toBe(0);
    expect(events).toEqual([]);
  });
});

describe("dams", () => {
  it("cuts through an earth dam once it runs over, and says so once", () => {
    const field = createField(valley, null);
    const water = new Water(field, [river], null);
    dam(field, water, "pile");
    const built = lowestInDam(field);
    expect(built).toBeGreaterThan(9.3);
    run(water, 1, 8, 2);
    expect(lowestInDam(field)).toBeGreaterThan(built - 0.2);
    const events = run(water, 1, 32, 10);
    expect(lowestInDam(field)).toBeLessThan(built - 1);
    expect(events.map((e) => e.kind)).toEqual(["burst"]);
    expect(Math.abs(events[0].x)).toBeLessThan(10);
    expect(Math.abs(events[0].z)).toBeLessThan(8);
  });

  it("doesn't get through a stone one", () => {
    const field = createField(valley, null);
    const water = new Water(field, [river], null);
    dam(field, water, "stone");
    const built = lowestInDam(field);
    const events = run(water, 1, 35, 2);
    expect(lowestInDam(field)).toBeGreaterThan(built - 0.15);
    expect(levelAt(field, 0, -8)).toBeGreaterThan(built);
    expect(events).toEqual([]);
  });

  it("goes when it is blasted", () => {
    const field = createField(valley, null);
    const water = new Water(field, [river], null);
    dam(field, water, "stone");
    run(water, 1, 15, 2);
    const held = levelAt(field, 0, -8);
    blast(field, 0, 0, 6);
    run(water, 1, 8, 17);
    expect(levelAt(field, 0, -8)).toBeLessThan(held - 0.7);
  });
});

describe("lava, sea and green", () => {
  const sea: Sea = {
    level: 0,
    sides: ["south"],
    wave: { height: 0.8, every: 6 },
  };
  const shore: Shape = (_x, z) => ({
    ground: 2 - z * 0.12,
    bed: -10,
    hard: 0.3,
    stuff: STUFF.sand,
  });

  it("makes land where lava runs into the sea", () => {
    const field = createField(shore, sea);
    const lava: Source = { kind: "lava", x: 0, z: 10, r: 3, rate: 30 };
    const water = new Water(field, [lava], sea);
    const events = run(water, 1, 28);
    let land = 0;
    field.ground.forEach((g, i) => {
      if (field.first[i] < -0.2 && g > 0) {
        land++;
        expect(field.stuff[i]).toBe(STUFF.basalt);
      }
    });
    expect(land).toBeGreaterThan(60);
    const steam = events.filter((e) => e.kind === "steam").length;
    expect(steam).toBeGreaterThan(5);
    expect(steam).toBeLessThan(28 * 5);
  });

  it("sends a wave up the beach that falls back again", () => {
    const field = createField(shore, sea);
    const water = new Water(field, [], sea);
    let highest = -Infinity;
    let waves = 0;
    for (let s = 0; s < 20 * 60; s++) {
      water.step(0, s / 60);
      waves += water.events.filter((e) => e.kind === "wave").length;
      for (let z = 10; z < 20; z += 0.5)
        if (waterAt(field, 0, z) > 0.05)
          highest = Math.max(highest, 2 - z * 0.12);
    }
    expect(waves).toBeGreaterThanOrEqual(3);
    expect(highest).toBeGreaterThan(0.2);
    expect(highest).toBeLessThan(2);
    expect(Math.abs(levelAt(field, 0, 50))).toBeLessThan(0.6);
  });

  it("turns the ground beside a river green, and rock never", () => {
    const field = createField(
      (x, z) =>
        x < -8 ? { ...valley(x, z), stuff: STUFF.rock } : valley(x, z),
      null
    );
    const water = new Water(field, [river], null);
    run(water, 1, 28);
    expect(field.green[indexAt(7, 0)]).toBeGreaterThan(0.8);
    expect(field.green[indexAt(-9, 0)]).toBe(0);
    expect(field.green[indexAt(50, 0)]).toBe(0);
    putBack(field);
    expect(total(field.green) + total(field.water)).toBe(0);
    expect(field.ground).toEqual(field.first);
  });
});

it("stays sound whatever is done to it", () => {
  const sea: Sea = {
    level: 0,
    sides: ["south", "east"],
    wave: { height: 1, every: 5 },
  };
  const field = createField(valley, sea);
  const water = new Water(
    field,
    [river, { kind: "lava", x: 10, z: 10, r: 2, rate: 30 }],
    sea
  );
  let seed = 7;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tools = ["dig", "pile", "stone"] as const;
  for (let s = 0; s < 450; s++) {
    const x = (dice() * 2 - 1) * HALF;
    const z = (dice() * 2 - 1) * HALF;
    brush(field, tools[Math.floor(dice() * 3)], x, z, 1 + dice() * 5, 0.1);
    if (s % 15 === 0) blast(field, z, x, 3 + dice() * 6);
    water.touched(x, z, 6);
    water.step(dice() * 3, s / 60);
  }
  expect(isSound(field)).toBe(true);
  expect(field.ground.every((g, i) => g >= field.bed[i] - 1e-4)).toBe(true);
  expect(Math.max(...field.water)).toBeLessThan(40);
  expect(field.ground).toHaveLength(N * N);
});
