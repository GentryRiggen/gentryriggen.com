import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { HORN_IDS } from "@/lib/tides-out/cars";
import { SOUND_IDS } from "../effects";
import { another } from "../kit";
import { createTideSound } from "../tideSound";
import type { MotorKind, MotorState, SoundId } from "../types";
import { WORLD } from "../world";
import { listeningEngine, loudestOf, sameLuck } from "../testing/fixtures";

const NEW = Object.keys(WORLD) as SoundId[];
const TIMES = 3;

/** A sound by itself, from its start until it has died away. */
function hearing(id: SoundId, n: number) {
  const { ctx, engine, hear } = listeningEngine();
  const sound = createTideSound(() => engine);
  sound.play(id, n);
  const longest = ctx.sources.reduce((end, s) => Math.max(end, s.until), 0);
  const data = hear(longest + 0.1);
  return { data, longest, loud: loudestOf(data), left: ctx.nodes.length };
}

/** The loudest of several goes, so every version has its turn. */
function loudest(id: SoundId, n: number): number {
  let top = -Infinity;
  for (let go = 0; go < TIMES; go += 1)
    top = Math.max(top, hearing(id, n).loud);
  return top;
}

/** A world names its noises as plain words: one nobody made would throw. */
it("has every noise the worlds ask for", () => {
  const dir = join(process.cwd(), "lib/tides-out/lands");
  const asked = readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts") && !file.includes("__tests__"))
    .flatMap((file) => [
      ...readFileSync(join(dir, file), "utf8").matchAll(/noise\(\s*"([^"]+)"/g),
    ])
    .map((found) => found[1]);
  expect(asked.length).toBeGreaterThan(10);
  expect(asked.filter((id) => !SOUND_IDS.includes(id as SoundId))).toEqual([]);
});

describe("the open world's sounds", () => {
  beforeEach(() => void sameLuck(7));
  afterEach(() => jest.restoreAllMocks());

  it("has none louder than the loudest there already was", () => {
    let limit = -Infinity;
    for (const id of SOUND_IDS)
      if (id !== "honk" && !NEW.includes(id))
        limit = Math.max(limit, hearing(id, 0).loud);
    const heard = [
      ...HORN_IDS.map((name, n) => [name, loudest("honk", n)] as const),
      ...NEW.map((id) => [id, loudest(id, id === "smash" ? 1 : 0)] as const),
      ["boing at the top", loudest("boing", 6)] as const,
    ];
    expect(heard.filter(([, loud]) => loud > limit)).toEqual([]);
    // And none is fainter than a button's tap.
    const tap = hearing("tap", 0).loud;
    expect(heard.filter(([, loud]) => loud < tap)).toEqual([]);
  });

  it("clears up after itself, and a ride is under two seconds", () => {
    for (const id of NEW) {
      const { longest, left } = hearing(id, 1);
      expect([id, left]).toEqual([id, 3]);
      expect(longest).toBeLessThan(id === "whoosh" ? 2 : 3);
    }
  });

  it("starts and stops at nothing", () => {
    for (const id of NEW) {
      const { data } = hearing(id, 1);
      expect(Math.abs(data[0])).toBeLessThan(0.01);
      expect(Math.abs(data[data.length - 1])).toBeLessThan(0.01);
    }
  });

  it("knocks harder when hit harder", () => {
    expect(loudest("smash", 1)).toBeGreaterThan(loudest("smash", 0) + 3);
  });

  it("stays light with a whole toy box in the air", () => {
    const { ctx, engine } = listeningEngine();
    const sound = createTideSound(() => engine);
    for (let i = 0; i < 100; i += 1) sound.play("smash", 1);
    expect(ctx.sources.length).toBeLessThan(8);
  });

  it("never deals the same version twice running", () => {
    let last = -1;
    const seen = new Set<number>();
    for (let i = 0; i < 60; i += 1) {
      const next = another("a test", [0, 1, 2]);
      expect(next).not.toBe(last);
      last = next;
      seen.add(next);
    }
    expect(seen.size).toBe(3);
  });
});

describe("the motors", () => {
  const CARS: MotorKind[] = [
    "petrol",
    "big",
    "race",
    "electric",
    "putter",
    "space",
    "v8",
    "v12",
    "turbo",
    "diesel",
  ];
  const state = (car?: MotorKind): MotorState => ({
    car,
    pace: 0.8,
    slide: 0,
    isAir: false,
    isTurbo: false,
    engine: 2,
    ground: "sand",
  });
  beforeEach(() => void sameLuck(11));
  afterEach(() => jest.restoreAllMocks());

  /** The biggest step from one sample to the next. */
  const step = (data: Float32Array) => {
    let top = 0;
    for (let n = 1; n < data.length; n += 1)
      top = Math.max(top, Math.abs(data[n] - data[n - 1]));
    return top;
  };

  function driving() {
    const { ctx, engine, hear } = listeningEngine();
    const sound = createTideSound(() => engine);
    const go = (car: MotorKind | undefined, tenths: number) => {
      const parts: number[] = [];
      for (let i = 0; i < tenths; i += 1) {
        sound.motor(state(car));
        parts.push(...hear(0.1));
      }
      return Float32Array.from(parts);
    };
    return { ctx, go, sound };
  }

  it("each runs at about petrol's loudness", () => {
    const loud = CARS.map((car) => {
      const { go } = driving();
      go(car, 6);
      return loudestOf(go(car, 10));
    });
    for (const one of loud) expect(Math.abs(one - loud[0])).toBeLessThan(6);
  });

  it("is petrol unless told otherwise", () => {
    const { ctx, go } = driving();
    go(undefined, 2);
    const running = [...ctx.sources];
    go("petrol", 2);
    expect(ctx.sources).toEqual(running);
  });

  it("changes car while running with no click and nothing left behind", () => {
    const { ctx, go } = driving();
    for (let i = 0; i <= CARS.length; i += 1) {
      const from = CARS[i % CARS.length];
      const to = CARS[(i + 1) % CARS.length];
      const before = go(from, 12);
      const change = go(to, 6);
      const after = go(to, 6);
      const usual = step(before.subarray(before.length / 2)) + step(after);
      expect(step(change)).toBeLessThan(usual * 1.1);
      // One set of engine and the tyres.
      expect(ctx.sources.length).toBeLessThanOrEqual(7);
    }
  });

  it("goes quiet and clears away", () => {
    const { ctx, go, sound } = driving();
    for (const car of CARS) go(car, 1);
    sound.motor(null);
    ctx.hear(ctx.nodes[0], 1);
    expect(ctx.sources).toHaveLength(0);
    // The bus and the two faders.
    expect(ctx.nodes).toHaveLength(3);
  });
});
