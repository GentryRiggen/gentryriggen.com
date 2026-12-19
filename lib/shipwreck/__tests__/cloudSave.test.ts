import { renderHook } from "@testing-library/react";
import { type Bundle, isSameGame } from "@/lib/account/cloudGame";
import { MAX_DATA, buildOf } from "@/lib/account/cloudSave";
import { adoptOnDevice } from "@/lib/account/deviceSave";
import { SHIPWRECK_CLOUD } from "../cloudSave";
import {
  MAX_CHALLENGE_STARS,
  MAX_FOUND_PER_SHIP,
  MAX_STICKERS,
  SAVE_KEY,
  SAVE_SHIP_IDS,
  type ShipwreckSave,
  emptySave,
  foundOf,
  starsOf,
  stickersOf,
} from "../save";
import { resetSaveStore, useShipwreckSave } from "../useSave";
import { SHIPWRECK_VERSION } from "../version";

const game = SHIPWRECK_CLOUD;
const bundleOf = (save: object): Bundle => ({
  [SAVE_KEY]: JSON.stringify(save),
});
const play = (patch: Partial<ShipwreckSave>): ShipwreckSave => ({
  ...emptySave(),
  ...patch,
});
const progress = (save: object) => game.progressOf!(bundleOf(save));
const saveIn = (bundle: Bundle): ShipwreckSave =>
  JSON.parse(bundle[SAVE_KEY]) as ShipwreckSave;

describe("SHIPWRECK_CLOUD", () => {
  it("bundles only the save key, at this build", () => {
    expect(game.slug).toBe("shipwreck");
    expect(game.keys).toEqual(["shipwreck:v1"]);
    expect(game.build).toBe(buildOf(SHIPWRECK_VERSION));
  });

  it("treats an older save and the v4 the game loads it as the same game", () => {
    const v1 = {
      v: 1,
      settings: { sound: false, speed: 30, camera: "orbit" },
      seen: { realNight: true, endings: ["sank"], walked: true },
      lastWhatIf: ["br6"],
      liveryByShip: { titanic: "white-star-1912" },
    };
    const v4 = {
      ...v1,
      v: 4,
      settings: { sound: true, speed: 30, camera: "orbit" },
    };
    expect(isSameGame(game, bundleOf(v1), bundleOf(v4))).toBe(true);
    // A real change is not the same game.
    const more = { ...v4, seen: { ...v4.seen, endings: ["sank", "floated"] } };
    expect(isSameGame(game, bundleOf(v4), bundleOf(more))).toBe(false);
  });

  it("can't read a save the game can't read", () => {
    expect(game.normalize!({ [SAVE_KEY]: "{not json" })).toBeNull();
    expect(game.normalize!({ [SAVE_KEY]: '{"v":0}' })).toBeNull();
  });

  it("is untouched with no save or a fresh one, touched once played", () => {
    expect(game.isUntouched!({})).toBe(true);
    expect(game.isUntouched!(bundleOf(emptySave()))).toBe(true);
    // Only device settings changed: nothing anyone would miss.
    expect(
      game.isUntouched!(
        bundleOf(
          play({ settings: { sound: false, speed: 30, camera: "orbit" } })
        )
      )
    ).toBe(true);
    expect(game.isUntouched!(bundleOf(play({ sunk: ["titanic"] })))).toBe(
      false
    );
    expect(
      game.isUntouched!(
        bundleOf(play({ liveryByShip: { titanic: "white-star-1912" } }))
      )
    ).toBe(false);
    expect(game.isUntouched!({ [SAVE_KEY]: "{broken" })).toBe(false);
  });

  it("counts ships sunk, finds, stars, stickers and endings as progress", () => {
    expect(progress(emptySave())).toBe(0);
    const one = play({ sunk: ["titanic"] });
    const two = play({
      sunk: ["titanic", "lusitania"],
      found: { titanic: ["telemotor"] },
    });
    const three = {
      ...two,
      stars: { "empress-fast": 2 as const },
      seen: { realNight: false, endings: ["sank" as const] },
    };
    expect(progress(one)).toBeGreaterThan(0);
    expect(progress(two)).toBeGreaterThan(progress(one));
    expect(progress(three)).toBeGreaterThan(progress(two));
    expect(game.progressOf!({ [SAVE_KEY]: "{broken" })).toBe(0);
  });

  it("joins two played games, keeping everything from both", () => {
    const mine = play({
      seen: { realNight: true, endings: ["sank"], walked: true },
      sunk: ["titanic"],
      found: { titanic: ["telemotor"] },
      stars: { "empress-fast": 1 },
      stickers: ["titanic:story"],
      liveryByShip: { titanic: "white-star-1912" },
      settings: { sound: false, speed: 30, camera: "orbit" },
    });
    const theirs = play({
      seen: { realNight: false, endings: ["floated"], rammed: true },
      sunk: ["lusitania"],
      found: { titanic: ["anchors"], lusitania: ["foremast"] },
      stars: { "empress-fast": 3 },
      stickers: ["lusitania:story"],
      liveryByShip: { titanic: "other-paint", lusitania: "cunard-1907" },
    });
    const merged = game.merge!(bundleOf(mine), bundleOf(theirs));
    expect(merged).not.toBeNull();
    const out = saveIn(merged!);
    expect(out.v).toBe(4);
    expect(new Set(out.sunk)).toEqual(new Set(["titanic", "lusitania"]));
    expect(new Set(foundOf(out, "titanic"))).toEqual(
      new Set(["telemotor", "anchors"])
    );
    expect(foundOf(out, "lusitania")).toEqual(["foremast"]);
    expect(starsOf(out, "empress-fast")).toBe(3);
    expect(stickersOf(out)).toEqual(
      expect.arrayContaining(["titanic:story", "lusitania:story"])
    );
    expect(new Set(out.seen.endings)).toEqual(new Set(["sank", "floated"]));
    expect(out.seen).toMatchObject({
      realNight: true,
      walked: true,
      rammed: true,
    });
    // Where both chose, this device's choice; the other's for the rest.
    expect(out.liveryByShip).toEqual({
      titanic: "white-star-1912",
      lusitania: "cunard-1907",
    });
    expect(out.settings.sound).toBe(false);
    // Progress never goes down in a join.
    expect(game.progressOf!(merged!)).toBeGreaterThanOrEqual(
      Math.max(progress(mine), progress(theirs))
    );
  });

  it("won't join with a save it can't read or a newer build's", () => {
    const mine = bundleOf(play({ sunk: ["titanic"] }));
    expect(game.merge!(mine, { [SAVE_KEY]: "{broken" })).toBeNull();
    expect(
      game.merge!(mine, bundleOf({ ...play({ sunk: ["vasa"] }), v: 5 }))
    ).toBeNull();
    expect(game.merge!(mine, {})).toBeNull();
  });

  it("knows a newer build's save", () => {
    expect(game.isNewer!(bundleOf({ ...emptySave(), v: 5 }))).toBe(true);
    expect(game.isNewer!(bundleOf(emptySave()))).toBe(false);
    expect(game.isNewer!(bundleOf({ ...emptySave(), v: 1 }))).toBe(false);
    expect(game.isNewer!({})).toBe(false);
    expect(game.isNewer!({ [SAVE_KEY]: "{broken" })).toBe(false);
  });

  it("stays under the account's size cap even when full", () => {
    const found: Partial<Record<string, string[]>> = {};
    for (const ship of SAVE_SHIP_IDS)
      found[ship] = Array.from(
        { length: MAX_FOUND_PER_SHIP },
        (_, i) => `find-${"x".repeat(40)}-${i}`
      );
    const stars: Record<string, 3> = {};
    for (let i = 0; i < MAX_CHALLENGE_STARS; i += 1)
      stars[`challenge-${"x".repeat(30)}-${i}`] = 3;
    const full = {
      ...emptySave(),
      found,
      stars,
      stickers: Array.from(
        { length: MAX_STICKERS },
        (_, i) => `${"s".repeat(26)}${i}:${"k".repeat(28)}`
      ),
      sunk: Array.from({ length: MAX_STICKERS }, (_, i) => `ship-${i}`),
    };
    expect(JSON.stringify(full).length).toBeLessThan(MAX_DATA / 2);
  });
});

describe("loading the game", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetSaveStore();
  });

  it("writes a game just taken from the account before reading the save", () => {
    const old = play({ sunk: ["titanic"] });
    const taken = play({ sunk: ["titanic", "lusitania", "vasa"] });
    // The page being replaced saved its own as it went.
    adoptOnDevice(game, bundleOf(taken), Date.now());
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(old));
    const { result } = renderHook(() => useShipwreckSave());
    expect(result.current.save.sunk).toEqual(["titanic", "lusitania", "vasa"]);
  });
});
