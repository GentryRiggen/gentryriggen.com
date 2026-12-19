import {
  type Bundle,
  isSameGame,
  isUntouched,
  progressOf,
} from "@/lib/account/cloudGame";
import { adoptOnDevice, takenBundle } from "@/lib/account/deviceSave";
import { AUTH_STORAGE_KEY } from "@/lib/leaderboard/auth";
import {
  PLANE_BUILDER_CLOUD,
  resetPlaneBuilderAdoptedForTests,
} from "../cloudSave";
import { newProgress, startSeason, type Progress } from "../economy/progress";
import { SAVE_KEY, loadProgress } from "../persist/local";
import { SAVE_VERSION } from "../persist/schema";

const save = (progress: Progress, version: number = SAVE_VERSION) =>
  JSON.stringify({ version, progress });
const bundleOf = (progress: Progress, auth?: string): Bundle => ({
  [SAVE_KEY]: save(progress),
  ...(auth === undefined ? {} : { [AUTH_STORAGE_KEY]: auth }),
});
const auth = (uid: string) => JSON.stringify({ uid, refreshToken: "r" });

const played = (patch: (p: Progress) => void): Progress => {
  const p = newProgress();
  patch(p);
  return p;
};

beforeEach(() => {
  localStorage.clear();
  resetPlaneBuilderAdoptedForTests();
});

describe("PLANE_BUILDER_CLOUD keys", () => {
  it("bundles the save and the leaderboard's account", () => {
    expect(PLANE_BUILDER_CLOUD.keys).toEqual([SAVE_KEY, AUTH_STORAGE_KEY]);
  });
});

describe("taking the account's game", () => {
  const flown = played((p) => {
    p.lifetimeDistance = 500;
  });

  it("keeps this device's board account, which Ship Builder shares", () => {
    const taken = takenBundle(
      PLANE_BUILDER_CLOUD,
      bundleOf(flown, auth("other-device")),
      bundleOf(newProgress(), auth("this-device")),
      true
    );
    expect(taken[AUTH_STORAGE_KEY]).toBe(auth("this-device"));
    expect(taken[SAVE_KEY]).toBe(save(flown));
  });

  it("brings the account's board account to a device with none", () => {
    const taken = takenBundle(
      PLANE_BUILDER_CLOUD,
      bundleOf(flown, auth("other-device")),
      bundleOf(newProgress()),
      true
    );
    expect(taken[AUTH_STORAGE_KEY]).toBe(auth("other-device"));
  });
});

describe("normalize", () => {
  it("takes a v4 save and the same save migrated to v5 as the same game", () => {
    const p = played((x) => {
      x.lifetimeDistance = 1234;
      x.levels.meadow.finished = true;
    });
    const v4: Partial<Progress> = { ...p };
    delete v4.season;
    const old: Bundle = { [SAVE_KEY]: save(v4 as Progress, 4) };
    expect(isSameGame(PLANE_BUILDER_CLOUD, old, bundleOf(p))).toBe(true);
  });

  it("ignores the leaderboard's account", () => {
    const p = played((x) => (x.lifetimeDistance = 10));
    expect(
      isSameGame(
        PLANE_BUILDER_CLOUD,
        bundleOf(p, auth("a")),
        bundleOf(p, auth("b"))
      )
    ).toBe(true);
    expect(isSameGame(PLANE_BUILDER_CLOUD, bundleOf(p), bundleOf(p))).toBe(
      true
    );
  });

  it("sees a flight as a change", () => {
    const before = played((x) => (x.lifetimeDistance = 10));
    const after = played((x) => (x.lifetimeDistance = 20));
    expect(
      isSameGame(PLANE_BUILDER_CLOUD, bundleOf(before), bundleOf(after))
    ).toBe(false);
  });

  it("can't read a damaged save", () => {
    expect(PLANE_BUILDER_CLOUD.normalize?.({ [SAVE_KEY]: "{oops" })).toBe(null);
  });
});

describe("isUntouched", () => {
  it("is true for no save, a fresh save, or only the board's season", () => {
    expect(isUntouched(PLANE_BUILDER_CLOUD, {})).toBe(true);
    expect(isUntouched(PLANE_BUILDER_CLOUD, bundleOf(newProgress()))).toBe(
      true
    );
    expect(
      isUntouched(
        PLANE_BUILDER_CLOUD,
        bundleOf(startSeason(newProgress(), 3), auth("a"))
      )
    ).toBe(true);
  });

  it("is true for a save from before the 1.2 rebalance (it starts fresh)", () => {
    expect(
      isUntouched(PLANE_BUILDER_CLOUD, { [SAVE_KEY]: save(newProgress(), 1) })
    ).toBe(true);
  });

  it("is false once the player has flown, or the save can't be read", () => {
    expect(
      isUntouched(
        PLANE_BUILDER_CLOUD,
        bundleOf(played((x) => (x.lifetimeDistance = 5)))
      )
    ).toBe(false);
    expect(isUntouched(PLANE_BUILDER_CLOUD, { [SAVE_KEY]: "{oops" })).toBe(
      false
    );
  });
});

describe("progressOf", () => {
  it("ranks prestige above distance", () => {
    const fresh = bundleOf(newProgress());
    const far = bundleOf(played((x) => (x.lifetimeDistance = 900_000)));
    const prestiged = bundleOf(
      played((x) => {
        x.prestige.level = 1;
        x.lifetimeDistance = 10;
      })
    );
    const more = bundleOf(
      played((x) => {
        x.prestige.level = 1;
        x.lifetimeDistance = 11;
      })
    );
    const order = [fresh, far, prestiged, more].map((b) =>
      progressOf(PLANE_BUILDER_CLOUD, b)
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(order.length);
  });

  it("is not moved by the leaderboard's account", () => {
    const p = played((x) => (x.lifetimeDistance = 10));
    expect(progressOf(PLANE_BUILDER_CLOUD, bundleOf(p, auth("a")))).toBe(
      progressOf(PLANE_BUILDER_CLOUD, bundleOf(p))
    );
  });
});

describe("isNewer", () => {
  it("spots a save from a newer build", () => {
    expect(PLANE_BUILDER_CLOUD.isNewer?.(bundleOf(newProgress()))).toBe(false);
    expect(
      PLANE_BUILDER_CLOUD.isNewer?.({
        [SAVE_KEY]: save(newProgress(), SAVE_VERSION + 1),
      })
    ).toBe(true);
  });
});

describe("a game taken from the account", () => {
  it("is written before loadProgress reads, over what the old page saved", () => {
    const theirs = played((x) => (x.lifetimeDistance = 777));
    expect(
      adoptOnDevice(
        PLANE_BUILDER_CLOUD,
        bundleOf(theirs, auth("theirs")),
        Date.now()
      )
    ).toBe(true);
    // The old page saves its own progress as it unloads.
    localStorage.setItem(SAVE_KEY, save(newProgress()));
    localStorage.setItem(AUTH_STORAGE_KEY, auth("mine"));

    expect(loadProgress().progress.lifetimeDistance).toBe(777);
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe(auth("theirs"));
  });

  it("is written once a page, never over what is played later", () => {
    loadProgress();
    adoptOnDevice(
      PLANE_BUILDER_CLOUD,
      bundleOf(played((x) => (x.lifetimeDistance = 777))),
      Date.now()
    );
    localStorage.setItem(SAVE_KEY, save(newProgress()));
    expect(loadProgress().progress.lifetimeDistance).toBe(0);
  });
});
