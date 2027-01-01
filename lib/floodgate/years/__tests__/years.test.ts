import { heightAt, waterAt } from "../../sim";
import { N } from "../../grid";
import {
  clearYear,
  dawn,
  goOn,
  growAt,
  letItCome,
  newYears,
  rewind,
  stepSession,
  undo,
  yearsHad,
} from "../../session";
import type { Session, SessionEvent } from "../../types";
import { Player } from "../../__tests__/player";
import { YEARS } from "../floods";
import { makeLand } from "../land";
import { canGoOn, MOPS_AFTER, newHad, type YearsHad } from "../run";
import { SEEDS } from "../seeds";

const SEED = SEEDS[0].seed;

const open = (had: YearsHad = newHad(SEED), size?: number): Player => {
  const s = newYears(had, size);
  dawn(s);
  return new Player(s).wait(0.1);
};
const years = (p: Player) => p.s.years!;
/** Nothing comes down at all, or far too much does. */
const DRY = 0.01;
const DROWNED = 40;
/** To the end of the flood. */
const sitOut = (p: Player) => {
  p.letItCome();
  p.waitFor(() => years(p).stage !== "flood", 60);
  return p;
};
const landOf = (s: Session) => s.field.ground.slice();
const aside = [
  [-20, 30],
  [-12, 30],
] as const;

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
  expect(got).toEqual({ isDry: true, isAsked: false, isSpare: true });
  expect(p.events).toContainEqual({ kind: "seen", drops: 2 });

  expect(goOn(p.s)).toBe(true);
  const offers = years(p).offers!;
  expect(offers).toHaveLength(3);
  expect(new Set(offers.map((o) => o.boon)).size).toBe(3);
  expect(offers.map((o) => o.x)).toEqual(
    offers.map((o) => o.x).sort((a, b) => a - b)
  );
  const lived = homes.length;
  const { boon, x, z } = offers[1];
  expect(growAt(p.s, 1)).toBe(true);
  expect(years(p)).toMatchObject({ stage: "build", year: 2, past: [2] });
  expect(years(p).boons).toEqual([boon]);
  expect(years(p).homes).toHaveLength(lived + 1);
  expect(p.s.things.some((t) => t.x === x && t.z === z)).toBe(true);
  // The dearer it is to keep them dry, the more of them come.
  const byRisk = [...offers].sort((a, b) => a.risk - b.risk);
  for (let i = 1; i < byRisk.length; i++)
    if (byRisk[i].risk > byRisk[i - 1].risk)
      expect(byRisk[i].folk).toBeGreaterThan(byRisk[i - 1].folk);
});

test("a wet town goes back to just before the lever, as often as it likes", () => {
  const p = open(newHad(SEED), DROWNED);
  p.stroke("pile", aside);
  const land = landOf(p.s);
  const things = p.s.things.map((t) => t.state);
  const { earthLeft, cart } = years(p);

  for (let n = 1; n <= MOPS_AFTER; n++) {
    expect(canGoOn(years(p))).toBe(false);
    sitOut(p);
    expect(years(p).got!.isDry).toBe(false);
    expect(p.count("home-wet")).toBeGreaterThan(0);
    expect(canGoOn(years(p))).toBe(n === MOPS_AFTER);
    if (n === MOPS_AFTER) break;
    expect(rewind(p.s)).toBe(true);
    expect(years(p).stage).toBe("build");
    expect(landOf(p.s)).toEqual(land);
    expect(p.s.things.map((t) => t.state)).toEqual(things);
    expect(p.s.field.water.every((deep) => deep === 0)).toBe(true);
    // They help: a bit more earth each time.
    expect(years(p).earthLeft).toBeCloseTo(earthLeft + 0.15 * n * cart, 1);
  }
  // Mopped up: on they go, with no drops for it.
  expect(goOn(p.s)).toBe(true);
  expect(years(p).past).toEqual([0]);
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

test("the whole year can begin again", () => {
  const p = open(newHad(SEED), DROWNED);
  const first = landOf(p.s);
  p.stroke("pile", aside);
  sitOut(p);
  expect(clearYear(p.s)).toBe(true);
  expect(landOf(p.s)).toEqual(first);
  expect(years(p)).toMatchObject({ stage: "build", year: 1 });
  expect(years(p).earthLeft).toBeCloseTo(years(p).cart * 1.15, 1);
});

test("the pond fills for whoever leads the water there", () => {
  const p = open(newHad(SEED), DRY);
  const { at } = years(p).ask;
  p.letItCome().wait(1);
  const pour = () => {
    for (let i = 0; i < N * N; i++) p.s.field.water[i] = 0;
    const events: SessionEvent[] = stepSession(p.s);
    return events;
  };
  pour();
  expect(years(p).part).toBeLessThan(1);
  expect(years(p).ask.kind).toBe("fill");
  for (let n = 0; n < 90; n++) {
    p.s.field.water.fill(1);
    stepSession(p.s);
  }
  expect(waterAt(p.s.field, at.x, at.z)).toBeGreaterThan(0.5);
  expect(years(p).part).toBe(1);
});

test("six years, and the town is done; taken up again, it is the same", () => {
  let p = open(newHad(SEED), DRY);
  for (let year = 1; year <= YEARS; year++) {
    expect(years(p).year).toBe(year);
    sitOut(p);
    expect(goOn(p.s)).toBe(true);
    if (year === YEARS) break;
    const was = years(p).offers;
    growAt(p.s, 2);
    const had = JSON.parse(JSON.stringify(yearsHad(p.s))) as YearsHad;
    const again = open(had, DRY);
    expect(years(again)).toEqual(years(p));
    expect(was).not.toBeNull();
    p = again;
  }
  expect(years(p).stage).toBe("end");
  p.wait(0.1);
  const over = p.events.find((e) => e.kind === "years-over");
  expect(over).toMatchObject({ kind: "years-over" });
  expect(years(p).past).toHaveLength(YEARS);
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
