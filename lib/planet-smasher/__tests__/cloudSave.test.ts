import {
  type Bundle,
  bundleText,
  isSameGame,
  isUntouched,
  progressOf,
} from "@/lib/account/cloudGame";
import { adoptOnDevice } from "@/lib/account/deviceSave";
import { adoptKey } from "@/lib/account/keys";
import { PLANET_SMASHER_CLOUD } from "../cloudSave";
import { POP_H, POP_W, gridFromLuminance } from "../population";
import {
  PROGRESS_KEY,
  freshProgress,
  loadProgress,
  saveProgress,
  type Progress,
} from "../progress";
import { useGameStore } from "../store";

const grid = gridFromLuminance(new Array(POP_W * POP_H).fill(1), POP_W, POP_H);

const bundleOf = (p: Partial<Progress>): Bundle => ({
  [PROGRESS_KEY]: JSON.stringify({ ...freshProgress(), ...p }),
});

describe("PLANET_SMASHER_CLOUD", () => {
  it("bundles the one progress save", () => {
    expect(PLANET_SMASHER_CLOUD.slug).toBe("planet-smasher");
    expect(PLANET_SMASHER_CLOUD.keys).toEqual(["planet-smasher:progress:v1"]);
  });

  it("takes a save from before 1.3 and the same save loaded now for one game", () => {
    // 1.2 saves had no `owned`: loading fills it in from the points.
    const old = JSON.stringify({
      points: 5000,
      endingsSeen: ["shatter"],
      planetId: "earth",
      toolId: "asteroid",
      stats: { planetsEnded: 3 },
      trophies: [],
    });
    window.localStorage.setItem(PROGRESS_KEY, old);
    saveProgress(loadProgress());
    const migrated = window.localStorage.getItem(PROGRESS_KEY) ?? "";
    expect(migrated).not.toBe(old);
    expect(
      isSameGame(
        PLANET_SMASHER_CLOUD,
        { [PROGRESS_KEY]: old },
        { [PROGRESS_KEY]: migrated }
      )
    ).toBe(true);
    expect(
      isSameGame(
        PLANET_SMASHER_CLOUD,
        { [PROGRESS_KEY]: old },
        bundleOf({ points: 5001 })
      )
    ).toBe(false);
  });

  it("is untouched with no save or no stars yet", () => {
    expect(isUntouched(PLANET_SMASHER_CLOUD, {})).toBe(true);
    expect(isUntouched(PLANET_SMASHER_CLOUD, bundleOf({}))).toBe(true);
    expect(isUntouched(PLANET_SMASHER_CLOUD, bundleOf({ points: 12 }))).toBe(
      false
    );
  });

  it("puts the save with more stars further on", () => {
    const p = (points: number) =>
      progressOf(PLANET_SMASHER_CLOUD, bundleOf({ points }));
    expect(p(0)).toBe(0);
    expect(p(100)).toBeLessThan(p(2000));
  });

  it("is a small save", () => {
    const big = bundleOf({
      points: 1e9,
      endingsSeen: [
        "shatter",
        "molten",
        "frozen",
        "consumed",
        "swallowed",
        "vaporized",
        "collided",
      ],
      owned: loadProgress({
        getItem: () => JSON.stringify({ points: 1e9 }),
      }).owned,
    });
    expect(bundleText(PLANET_SMASHER_CLOUD, big).length).toBeLessThan(4000);
  });
});

describe("a game taken from the account", () => {
  beforeEach(() => window.localStorage.clear());

  it("is written before the progress is read", () => {
    const theirs = bundleOf({ points: 777 });
    adoptOnDevice(PLANET_SMASHER_CLOUD, theirs, Date.now());
    // The old page saved its own progress as it went.
    window.localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ ...freshProgress(), points: 5 })
    );

    useGameStore.getState().init(grid);

    expect(useGameStore.getState().progress.points).toBe(777);
    expect(window.localStorage.getItem(adoptKey("planet-smasher"))).toBeNull();
  });
});
