import { CAR_IDS } from "../cars";
import { ALL_PIECES } from "../far/pieces";
import { LAND_IDS, LEVEL_IDS, landOf, LEVELS_IN } from "../lands";
import {
  flagsFor,
  hasCar,
  landFor,
  PRIZE_FLAGS,
  PRIZES,
  prizeWords,
} from "../lands/prizes";
import { EARNED_CARS, FREE_CARS, PRIZE_CARS } from "../looks";
import { newProgress } from "../progress";
import { parseSave, saveText } from "../save";

/** So many of each land's flags. */
const withFlags = (n: number, land = "") => ({
  ...newProgress(),
  lands: Object.fromEntries(
    LAND_IDS.filter((id) => !land || id === land).flatMap((id) =>
      LEVEL_IDS.filter((l) => landOf(l) === id)
        .slice(0, n)
        .map((l) => [l, { quick: false, gnome: false }])
    )
  ),
});

it("gives every land one car, and there are flags enough to win it", () => {
  expect(Object.values(PRIZES).sort()).toEqual([...PRIZE_CARS].sort());
  for (const land of LAND_IDS) {
    expect(landFor(PRIZES[land])).toBe(land);
    expect(LEVELS_IN[land]).toBeGreaterThanOrEqual(PRIZE_FLAGS);
  }
  expect(landFor("buggy")).toBeUndefined();
});

it("starts her with every free car, and no other", () => {
  expect(CAR_IDS.filter((id) => hasCar(newProgress(), id))).toEqual(FREE_CARS);
});

it.each(LAND_IDS)("wins the car of the %s with the last of its flags", (id) => {
  const almost = withFlags(PRIZE_FLAGS - 1, id);
  expect(flagsFor(almost, id)).toBe(PRIZE_FLAGS - 1);
  expect(hasCar(almost, PRIZES[id])).toBe(false);
  const done = withFlags(PRIZE_FLAGS, id);
  expect(PRIZE_CARS.filter((car) => hasCar(done, car))).toEqual([PRIZES[id]]);
});

it("answers for the cars to find as well", () => {
  const p = { ...newProgress(), pieces: { nugget: ALL_PIECES, chariot: 7 } };
  expect(EARNED_CARS.filter((id) => hasCar(p, id))).toEqual(["nugget"]);
});

it("lets a save drive only what its flags have won", () => {
  const at = (n: number) =>
    parseSave(saveText({ ...withFlags(n, "moon"), car: "stomper" }))!.car;
  expect(at(PRIZE_FLAGS)).toBe("stomper");
  expect(at(PRIZE_FLAGS - 1)).toBe("buggy");
  // From before there were prizes: six flags, and nothing else said.
  const { lands } = withFlags(6, "kitchen");
  const old = parseSave(JSON.stringify({ schema: 4, car: "taxi", lands }))!;
  expect(hasCar(old, "toastbird")).toBe(true);
});

it("says where it is, and whether that is awake", () => {
  expect(prizeWords("The Moon", true)).toMatch(/^The Moon! Win every flag/);
  expect(prizeWords("Goat Mountain", false)).toContain("asleep");
});
