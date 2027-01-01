import { dawn, newYears, yearsHad } from "../../session";
import { forgetYears, keepYears, parseHad, readYears } from "../keep";
import { newHad, type YearsHad } from "../run";
import { nextSeed, SEEDS, sizeOf } from "../seeds";

const [{ seed }] = SEEDS;
const third: YearsHad = {
  seed,
  year: 3,
  past: [3, 0],
  boons: ["cart", "cart"],
  grown: [
    { plot: 4, thing: "bakery" },
    { plot: 1, thing: "school" },
  ],
  now: { earthLeft: 120.5, landLeft: 40, tries: 2, wet: 1 },
};
const read = (had: unknown) => parseHad(JSON.stringify(had));

it("comes back as it was kept", () => {
  expect(read(third)).toEqual(third);
  expect(read(newHad(seed))).toEqual(newHad(seed));
});

it("keeps what they want, who came of it, and where the bridge is", () => {
  const had: YearsHad = {
    ...third,
    grown: [
      { plot: 4, want: "wheel" },
      { plot: -1, want: "bridge" },
    ],
    thanks: 6,
    bridge: { x: 3.5, z: 20, yaw: 1 },
  };
  expect(read(had)).toEqual(had);
  const rest: Partial<YearsHad> = { ...had };
  delete (rest as { bridge?: unknown }).bridge;
  expect(read({ ...had, bridge: { x: 900, z: 1, yaw: 0 } })).toEqual(rest);
});

it("begins the year again when only that can't be read", () => {
  const rest: Partial<YearsHad> = { ...third };
  delete (rest as { now?: unknown }).now;
  expect(read({ ...third, now: { earthLeft: "9" } })).toEqual(rest);
});

it.each([
  ["nothing", null],
  ["no game", 7],
  ["a valley there isn't", { ...third, seed: 99999 }],
  ["a year there isn't", { ...third, year: 7 }],
  ["a year too few", { ...third, past: [3] }],
  ["somebody nobody knows", { ...third, grown: [third.grown[0], { plot: 1 }] }],
])("is no game: %s", (_, raw) => expect(read(raw)).toBeNull());

it("drops what can't be parsed", () => expect(parseHad("{oops")).toBeNull());

it("leaves a town to the tab that had it last", () => {
  const KEY = "floodgate:years:v1";
  forgetYears();
  const s = newYears(newHad(seed));
  dawn(s);
  const keep = () => keepYears(yearsHad(s)!, s.field, true);
  keep();
  expect(readYears()).toEqual(yearsHad(s));
  keep();

  const theirs = JSON.stringify(third);
  localStorage.setItem(KEY, theirs);
  keep();
  expect(localStorage.getItem(KEY)).toBe(theirs);
  // Looked at again, it is this tab's to go on with.
  expect(readYears()).toEqual(third);
  keep();
  expect(readYears()).toEqual(yearsHad(s));
});

it("gives every valley a turn before one comes back", () => {
  const done: string[] = [];
  let last: number | null = null;
  for (let i = 0; i < SEEDS.length; i++) {
    last = nextSeed(done, last, () => 0);
    done.push(String(last));
    expect(sizeOf(last)).toBe(SEEDS[i].size);
  }
  expect(new Set(done).size).toBe(SEEDS.length);
  for (const dice of [0, 0.5, 0.999])
    expect(nextSeed(done, last, () => dice)).not.toBe(last);
});
