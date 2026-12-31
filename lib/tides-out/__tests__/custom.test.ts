import { CAR_IDS } from "../cars";
import {
  flipKit,
  KIT_IDS,
  PLATE_IDS,
  PLATES,
  RIM_IDS,
  RIMS,
  shopMix,
  shopOf,
  STOCK_SHOP,
} from "../custom";
import { cleanLook, crazyLook, lookOf, mixLook, statsFor } from "../looks";
import { dice } from "../math";
import {
  buildsOf,
  joinProgress,
  keepBuild,
  newProgress,
  type Progress,
} from "../progress";
import { parseSave, saveText } from "../save";

const TUNE = { speed: 2, grip: 2, bounce: 2 };

it("leaves a car nobody has touched as it came", () => {
  for (const car of CAR_IDS) {
    const own = lookOf(car);
    expect(cleanLook({ ...own }, car)).toEqual(own);
    // A look from before there was a shop.
    expect(cleanLook({ a: "mint" }, car)).toEqual({ ...own, a: "mint" });
  }
});

it("keeps what the shop put on, and drops what it never sold", () => {
  const look = {
    ...lookOf("police"),
    rim: "mesh" as const,
    ride: 0,
    kit: ["skirts", "splitter", "wings of gold"],
    number: 42,
    neon: "aqua" as const,
    plate: "gnome" as const,
  };
  const clean = cleanLook(look, "police");
  expect(clean).toMatchObject({
    rim: "mesh",
    ride: 0,
    kit: ["splitter", "skirts"],
    number: 42,
    neon: "aqua",
    plate: "gnome",
  });
  const bad = cleanLook(
    { ...look, rim: "square", ride: 9, number: 100, kit: "all", plate: "HI" },
    "police"
  );
  expect(shopOf(bad)).toMatchObject({ ...STOCK_SHOP, neon: "aqua" });
});

it("puts a part on and takes it off again", () => {
  const on = flipKit({}, "scoop");
  expect(on).toEqual(["scoop"]);
  expect(flipKit({ kit: on }, "scoop")).toEqual([]);
});

it("mixes only what a save can hold", () => {
  const roll = dice(0.37);
  for (let i = 0; i < 200; i += 1) {
    const mix = mixLook(roll, lookOf("racer"));
    expect(cleanLook(mix, "racer")).toEqual(
      cleanLook(JSON.parse(JSON.stringify(mix)), "racer")
    );
    expect(shopOf(cleanLook(mix, "racer"))).toEqual(shopOf(mix));
    expect(mix.rim).not.toBe("none");
    // Her own driver and horn stay.
    expect(mix.horn).toBe("laser");
    const crazy = crazyLook(roll);
    expect(shopOf(cleanLook(crazy, "racer"))).toEqual(shopOf(crazy));
  }
});

it("never makes a car much better or worse to drive", () => {
  const roll = dice(0.61);
  const own = statsFor("buggy", lookOf("buggy"), TUNE);
  for (let i = 0; i < 100; i += 1) {
    const now = statsFor(
      "buggy",
      { ...lookOf("buggy"), ...shopMix(roll), wheelSize: 1 },
      TUNE
    );
    for (const key of ["top", "grip", "spring"] as const) {
      expect(now[key] / own[key]).toBeGreaterThan(0.85);
      expect(now[key] / own[key]).toBeLessThan(1.2);
    }
  }
});

it("has a name for everything", () => {
  for (const id of RIM_IDS) expect(RIMS[id]).toBeTruthy();
  for (const id of PLATE_IDS)
    expect(PLATES[id]).toMatch(/^[A-Z0-9 ]{2,7}$|^None$/);
  expect(new Set(KIT_IDS).size).toBe(KIT_IDS.length);
});

it("keeps builds, car by car, and joins two devices' without losing one", () => {
  const start = newProgress();
  expect(parseSave(saveText(start))).toEqual(start);
  const mint: Progress = {
    ...start,
    looks: { buggy: { ...lookOf("buggy"), a: "mint", rim: "dish" } },
  };
  const here = keepBuild(mint, 1);
  expect(buildsOf(here, "buggy").map(Boolean)).toEqual([
    false,
    true,
    false,
    false,
  ]);
  expect(parseSave(saveText(here))).toEqual(here);
  const there = keepBuild({ ...start, car: "buggy" }, 3);
  const both = joinProgress(here, there);
  expect(buildsOf(both, "buggy").map(Boolean)).toEqual([
    false,
    true,
    false,
    true,
  ]);
  expect(joinProgress(start, here).builds).toEqual(here.builds);
});
