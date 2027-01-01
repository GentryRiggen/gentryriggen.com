import { N, worldOf } from "../grid";
import { forgetAllLand, loadLand, saveLand } from "../land";
import { underOf } from "../sim";
import { STUFF, type Field, type Stuff } from "../types";

/** A valley's ground with hills, and `lift` higher all over. */
function land(lift = 0): Field {
  const list = () => new Float32Array(N * N);
  const field: Field = {
    ground: list(),
    first: list(),
    bed: list().fill(-12),
    hard: list().fill(0.4),
    stuff: new Uint8Array(N * N).fill(STUFF.grass),
    water: list(),
    lava: list(),
    silt: list(),
    vx: list(),
    vz: list(),
    damp: list(),
    green: list(),
  };
  for (let i = 0; i < N * N; i += 1) {
    const x = worldOf(i % N);
    const z = worldOf(Math.floor(i / N));
    field.first[i] = Math.sin(x / 9) * 3 + Math.cos(z / 13) * 4 + lift;
    field.ground[i] = field.first[i];
  }
  return field;
}

const put = (f: Field, i: number, by: number, stuff: Stuff, hard: number) => {
  f.ground[i] = Math.max(f.bed[i], f.ground[i] + by);
  f.stuff[i] = stuff;
  f.hard[i] = hard;
};

const keys = () => Object.keys(localStorage).sort();

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

it("comes back as it was left, water aside", () => {
  const f = land();
  put(f, 500, -3.2, STUFF.earth, 0.3);
  put(f, 501, 2.75, STUFF.heap, 0.1);
  put(f, 9000, 0, STUFF.stone, 1);
  f.water[500] = 2;
  saveLand("creek", f);
  const back = land();
  loadLand("creek")!(back);
  for (let i = 0; i < N * N; i += 1) {
    if (Math.abs(back.ground[i] - f.ground[i]) > 1 / 64)
      throw new Error(`cell ${i}: ${back.ground[i]}, was ${f.ground[i]}`);
  }
  expect(back.stuff).toEqual(f.stuff);
  expect(back.hard[501]).toBeCloseTo(0.1, 1);
  expect(back.hard[9000]).toBe(1);
  expect(back.water[500]).toBe(0);
  expect(loadLand("beach")).toBeNull();
});

it("keeps the sea's top where it was over dug or raised ground", () => {
  const f = land();
  put(f, 40, -1, STUFF.sand, 0.2);
  put(f, 41, 3, STUFF.heap, 0.2);
  saveLand("beach", f);
  const back = land();
  back.water[40] = 1;
  back.water[41] = 1;
  loadLand("beach")!(back);
  expect(back.water[40]).toBeCloseTo(2, 1);
  expect(back.water[41]).toBe(0);
});

it("a whole valley dug up is well under 200 KB", () => {
  const f = land();
  for (let i = 0; i < N * N; i += 1) {
    const x = i % N;
    const z = Math.floor(i / N);
    // Holes and heaps everywhere, and every cell a little rough.
    const by = Math.sin(x / 5) * Math.cos(z / 4) * 5 + ((i * 7919) % 13) / 40;
    put(f, i, by, by > 0 ? STUFF.heap : STUFF.earth, 0.2 + (z % 7) / 20);
  }
  saveLand("canyon", f);
  const text = localStorage.getItem(keys()[0])!;
  expect(text.length).toBeLessThan(200_000);
  const back = land();
  loadLand("canyon")!(back);
  expect(back.ground[12345]).toBeCloseTo(f.ground[12345], 1);
});

it("drops the land of a valley that has another shape since", () => {
  const f = land();
  put(f, 500, -3, STUFF.earth, 0.3);
  saveLand("volcano", f);
  const back = land(1);
  loadLand("volcano")!(back);
  expect(back.ground[500]).toBe(back.first[500]);
  expect(keys()).toEqual([]);
});

it("drops rubbish calmly", () => {
  for (const text of [
    "{oops",
    "7",
    '{"stamp":1}',
    '{"rise":"%%","stuff":""}',
  ]) {
    localStorage.setItem("floodgate:land:v1:creek", text);
    expect(loadLand("creek")).toBeNull();
  }
});

it("keeps nothing of a valley that is as it was", () => {
  const f = land();
  put(f, 5, 1, STUFF.heap, 0.1);
  saveLand("creek", f);
  expect(keys()).toHaveLength(1);
  saveLand("creek", land());
  expect(keys()).toEqual([]);
});

it("forgets the oldest land when storage is full, and never throws", () => {
  const f = land();
  put(f, 500, -3, STUFF.earth, 0.3);
  const now = jest.spyOn(Date, "now");
  now.mockReturnValue(1000);
  saveLand("canyon", f);
  now.mockReturnValue(500);
  saveLand("creek", f);
  const real = Storage.prototype.setItem;
  const set = jest.spyOn(Storage.prototype, "setItem");
  set.mockImplementation(function (this: Storage, key, value) {
    if (this.length >= 2) throw new Error("full");
    real.call(this, key, value);
  });
  saveLand("beach", f);
  expect(keys()).toEqual([
    "floodgate:land:v1:beach",
    "floodgate:land:v1:canyon",
  ]);
  set.mockImplementation(() => {
    throw new Error("refused");
  });
  expect(() => saveLand("volcano", f)).not.toThrow();
  forgetAllLand();
  expect(keys()).toEqual([]);
});

it("keeps how finely it was cut, so the walls still stand", () => {
  const f = land();
  put(f, 500, -3, STUFF.sand, 0.2);
  put(f, 501, -3, STUFF.sand, 0.2);
  underOf(f).dug[500] = 8;
  underOf(f).dug[501] = 1;
  saveLand("creek", f);
  const back = land();
  loadLand("creek")!(back);
  expect(underOf(back).dug[500]).toBe(8);
  expect(underOf(back).dug[501]).toBe(0);
});
