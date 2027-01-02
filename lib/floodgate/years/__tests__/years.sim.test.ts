/** The flood years played through whole floods (the rest is years.test.ts). */
import { waterAt } from "../../sim";
import { N } from "../../grid";
import {
  clearYear,
  goOn,
  growAt,
  rewind,
  stepSession,
  yearsHad,
} from "../../session";
import type { SessionEvent } from "../../types";
import { YEARS } from "../floods";
import {
  canGoOn,
  folkIn,
  MOPS_AFTER,
  newHad,
  THANKS,
  type YearsHad,
} from "../run";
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
  const [pond] = years(p).wants;
  p.letItCome().wait(1);
  const pour = () => {
    for (let i = 0; i < N * N; i++) p.s.field.water[i] = 0;
    const events: SessionEvent[] = stepSession(p.s);
    return events;
  };
  pour();
  expect(pond).toMatchObject({ id: "pond", isMet: false, isNew: true });
  for (let n = 0; n < 90; n++) {
    p.s.field.water.fill(1);
    stepSession(p.s);
  }
  expect(waterAt(p.s.field, pond.x, pond.z)).toBeGreaterThan(0.5);
  expect(pond).toMatchObject({ part: 1, isMet: true });
  // And it brings somebody, for good.
  const folk = folkIn(years(p));
  p.waitFor(() => years(p).stage !== "flood", 60);
  for (const home of years(p).homes) home.isWet = false;
  years(p).got = { isDry: true, isAsked: true, isSpare: true, more: THANKS };
  goOn(p.s);
  expect(folkIn(years(p))).toBe(folk + THANKS);
});

it("the bridge is met by water going under it, and not where there is none", () => {
  const met = (x: number) => {
    const p = open(had);
    put(p, x, 30);
    sitOut(p);
    return years(p).wants.find((want) => want.id === "bridge")!.isMet;
  };
  expect(met(river(30))).toBe(true);
  expect(met(river(30) > 0 ? -50 : 50)).toBe(false);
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
