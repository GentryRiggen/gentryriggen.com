import { heightAt, waterAt } from "../../sim";
import {
  goOn,
  growAt,
  letItCome,
  newYears,
  bridgeOf,
  rewind,
  stepSession,
  undo,
  yearsHad,
} from "../../session";
import type { WantId } from "../../types";
import { Player } from "../../__tests__/player";
import { YEARS } from "../floods";
import { makeLand } from "../land";
import { newHad } from "../run";
import { SEEDS } from "../seeds";
import { THIRSTY } from "../wants";
import {
  SEED,
  open,
  years,
  DRY,
  DROWNED,
  sitOut,
  landOf,
  aside,
  river,
  had,
  put,
} from "../testing";

test("nothing comes until the lever is pulled, however long it takes", () => {
  const p = open().wait(3);
  expect(years(p)).toMatchObject({ stage: "build", year: 1, tries: 0 });
  p.letItCome().wait(0.1);
  expect(years(p)).toMatchObject({ stage: "flood", tries: 1 });
  expect(p.count("flood")).toBe(1);
  // Pulled once more, it is the same flood.
  p.letItCome().wait(0.1);
  expect(years(p).tries).toBe(1);
});

test("earth is paid for, comes back when dug up, and with an undo", () => {
  const p = open();
  const { cart } = years(p);
  expect(years(p).earthLeft).toBe(cart);
  p.stroke("pile", aside);
  const left = years(p).earthLeft;
  expect(left).toBeLessThan(cart - 5);
  p.undo();
  expect(years(p).earthLeft).toBeCloseTo(cart, 1);
  p.stroke("pile", aside).stroke("dig", aside);
  expect(years(p).earthLeft).toBeGreaterThan(left);
});

test("a dry town is shown to be dry, and the next year comes", () => {
  const p = sitOut(open(newHad(SEED), DRY));
  const { got, stage, homes } = years(p);
  expect(stage).toBe("seen");
  expect(got).toEqual({
    isDry: true,
    isAsked: false,
    isSpare: true,
    more: 0,
  });
  expect(p.events).toContainEqual({ kind: "seen", drops: 2 });

  expect(goOn(p.s)).toBe(true);
  const offers = years(p).offers!;
  expect(offers).toHaveLength(3);
  expect(new Set(offers.map((o) => o.boon)).size).toBe(3);
  expect(offers.map((o) => o.x)).toEqual(
    offers.map((o) => o.x).sort((a, b) => a - b)
  );
  // Always somebody who wants the river, and somebody who wants none of it.
  expect(offers.some((o) => o.want)).toBe(true);
  expect(offers.some((o) => o.thing && !o.want)).toBe(true);
  const lived = homes.length;
  const n = offers.findIndex((o) => o.thing && !o.want);
  const { boon, x, z } = offers[n];
  expect(growAt(p.s, n)).toBe(true);
  expect(years(p)).toMatchObject({ stage: "build", year: 2, past: [2] });
  expect(years(p).boons).toEqual([boon]);
  expect(years(p).homes).toHaveLength(lived + 1);
  expect(p.s.things.some((t) => t.x === x && t.z === z)).toBe(true);
});

test("called back halfway, and every swipe from before can be undone", () => {
  const p = open(newHad(SEED), DROWNED);
  const first = landOf(p.s);
  p.stroke("pile", aside).stroke("dig", [
    [10, 30],
    [20, 30],
  ]);
  p.letItCome().wait(2);
  expect(years(p).stage).toBe("flood");
  rewind(p.s);
  expect(undo(p.s)).toBe(true);
  expect(undo(p.s)).toBe(true);
  expect(undo(p.s)).toBe(false);
  expect(landOf(p.s)).toEqual(first);
});

describe("somebody who wants the river", () => {
  const withWant = (want: WantId): Player => {
    const land = makeLand(SEED);
    const plot = land.plots.findIndex((p) => p.high < 2);
    return open(
      {
        ...newHad(SEED),
        year: 2,
        past: [1],
        boons: ["cart"],
        grown: [{ plot, want }],
      },
      DRY
    );
  };

  it.each(THIRSTY)("%s: dry as it is built, and met once wet", (id) => {
    const p = withWant(id);
    const want = years(p).wants[1];
    expect(want).toMatchObject({ id, isNew: true, isMet: false });
    expect(waterAt(p.s.field, want.x, want.z)).toBe(0);
    p.letItCome().wait(1);
    expect(want.isMet).toBe(false);
    const { water, vx } = p.s.field;
    for (let n = 0; n < 60 * 5 && !want.isMet; n++) {
      water.fill(1);
      vx.fill(1.5);
      stepSession(p.s);
    }
    expect(want.isMet).toBe(true);
    expect(p.events.length).toBeGreaterThan(0);
    // The next flood begins with nothing done.
    rewind(p.s);
    p.letItCome().wait(0.1);
    expect(want.isMet).toBe(false);
  });
});

describe("the bridge", () => {
  it("goes wherever it is dragged, and steps over the river by itself", () => {
    const p = open(had);
    const was = bridgeOf(p.s)!;
    put(p, river(30) + 2, 30);
    const now = bridgeOf(p.s)!;
    expect(Math.abs(now.x - river(now.z))).toBeLessThan(2);
    expect(p.count("bridge-put")).toBe(1);
    expect(yearsHad(p.s)!.bridge).toMatchObject({ x: now.x, z: now.z });
    p.undo();
    expect(bridgeOf(p.s)).toMatchObject(was);
  });

  it("stands however deep it is dug out under it", () => {
    const p = open(had, DRY);
    put(p, river(30), 30);
    const up = () => p.s.things.find((t) => t.kind === "bridge")!;
    const { y } = up();
    for (let n = 0; n < 4; n++)
      p.stroke("dig", [
        [river(22), 22],
        [river(30), 30],
        [river(38), 38],
      ]);
    p.wait(2);
    expect(up().state).toBe("fixed");
    expect(Math.abs(up().y - y)).toBeLessThan(1);
  });

  it("can't be taken up while the flood runs", () => {
    const p = open(had);
    p.letItCome().wait(0.1);
    expect(bridgeOf(p.s)).toBeNull();
    put(p, 0, 0);
    expect(p.count("bridge-put")).toBe(0);
  });
});

describe.each(SEEDS.map(({ seed }) => seed))("valley %i", (seed) => {
  const land = makeLand(seed);
  it("has room for everybody, apart and above the river", () => {
    const { plots, pond } = land;
    expect(plots.length).toBeGreaterThanOrEqual(3 + YEARS - 1);
    plots.forEach((p, i) => {
      expect(p.high).toBeGreaterThan(1);
      expect(Math.hypot(p.x - pond.x, p.z - pond.z)).toBeGreaterThan(pond.r);
      for (const q of plots.slice(i + 1))
        expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(3.5);
    });
  });
  it("stands everything on dry ground", () => {
    const s = newYears(newHad(seed));
    for (const { x, z } of s.years!.homes) {
      expect(waterAt(s.field, x, z)).toBe(0);
      expect(heightAt(s.field, x, z)).toBeGreaterThan(land.floorAt(z));
    }
  });
});

it("never lets a flood come while they pick a place", () => {
  const p = sitOut(open(newHad(SEED), DRY));
  goOn(p.s);
  letItCome(p.s);
  expect(years(p).stage).toBe("grow");
  expect(rewind(p.s)).toBe(false);
});
