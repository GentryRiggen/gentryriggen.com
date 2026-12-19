import { renderHook, waitFor } from "@testing-library/react";
import { type Bundle, isSameGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { adoptOnDevice } from "@/lib/account/deviceSave";
import { useGame } from "@/components/ever-onward/game/useGame";
import { EVER_ONWARD_CLOUD } from "../cloudSave";
import { newUniverseSave } from "../engine/prestige";
import { LEGACY_SAVE_KEY, SAVE_KEY, newSave } from "../engine/save";
import type { SaveData, UniverseSave } from "../engine/types";
import { lightUniverse } from "../universes/light";
import { EVER_ONWARD_VERSION } from "../version";

jest.mock("@/components/ever-onward/audio/everOnwardSynth", () => ({
  everOnwardSynth: { tap: jest.fn(), buy: jest.fn() },
}));

const game = EVER_ONWARD_CLOUD;
const bundleOf = (save: object): Bundle => ({
  [SAVE_KEY]: JSON.stringify(save),
});

function light(patch: Partial<UniverseSave> = {}, phase = 0): UniverseSave {
  const universe = newUniverseSave(lightUniverse);
  return {
    ...universe,
    ...patch,
    run: { ...universe.run, phase, ...patch.run },
  };
}

const saveWith = (universe: UniverseSave): SaveData => ({
  ...newSave(),
  seenIntro: true,
  universes: { light: universe },
});
const progress = (save: SaveData) => game.progressOf!(bundleOf(save));

describe("EVER_ONWARD_CLOUD", () => {
  it("bundles only the save key, at this build", () => {
    expect(game.slug).toBe("ever-onward");
    expect(game.keys).toEqual(["ever-onward:save"]);
    expect(game.keys).not.toContain(LEGACY_SAVE_KEY);
    expect(game.build).toBe(buildOf(EVER_ONWARD_VERSION));
  });

  it("treats a save and the one the game loads from it as the same game", () => {
    const save = saveWith(light({ completions: 1 }));
    // What loading drops by itself: a field it doesn't know, an unreadable
    // universe, the order of the keys.
    const raw = {
      seenIntro: true,
      universes: { ...save.universes, broken: { run: "?" } },
      version: 1,
      stray: 1,
    };
    expect(isSameGame(game, bundleOf(raw), bundleOf(save))).toBe(true);
    const more = saveWith(light({ completions: 2 }));
    expect(isSameGame(game, bundleOf(save), bundleOf(more))).toBe(false);
  });

  it("can't read a save the game can't read", () => {
    expect(game.normalize!({ [SAVE_KEY]: "{not json" })).toBeNull();
    expect(game.normalize!({ [SAVE_KEY]: '{"version":"x"}' })).toBeNull();
  });

  it("is untouched with no save, a new one, or a universe only opened", () => {
    expect(game.isUntouched!({})).toBe(true);
    expect(game.isUntouched!(bundleOf(newSave()))).toBe(true);
    expect(game.isUntouched!(bundleOf(saveWith(light())))).toBe(true);
    const played = saveWith(light({ run: { ...light().run, taps: 3 } }));
    expect(game.isUntouched!(bundleOf(played))).toBe(false);
    expect(game.isUntouched!({ [SAVE_KEY]: "{broken" })).toBe(false);
  });

  it("orders progress by finished runs, then map, upgrades and phase", () => {
    const fresh = progress(saveWith(light()));
    const phase2 = progress(saveWith(light({}, 2)));
    const upgraded = progress(
      saveWith(light({ prestigeUpgrades: { spark: 1 } }, 0))
    );
    const done = progress(saveWith(light({ completions: 1 })));
    const mapped = progress(
      saveWith(
        light({
          map: { at: "1,0", visited: ["0,0", "1,0"], found: [], off: [] },
        })
      )
    );
    expect(fresh).toBe(0);
    expect(phase2).toBeGreaterThan(fresh);
    expect(upgraded).toBeGreaterThan(phase2);
    expect(mapped).toBeGreaterThan(upgraded);
    expect(done).toBeGreaterThan(mapped);
    expect(game.progressOf!({ [SAVE_KEY]: "{broken" })).toBe(0);
  });

  it("doesn't join two games", () => {
    expect(game.merge).toBeUndefined();
  });

  it("knows a newer build's save", () => {
    expect(game.isNewer!(bundleOf({ ...newSave(), version: 2 }))).toBe(true);
    expect(game.isNewer!(bundleOf(newSave()))).toBe(false);
    expect(game.isNewer!({})).toBe(false);
    expect(game.isNewer!({ [SAVE_KEY]: "{broken" })).toBe(false);
  });
});

describe("loading the game", () => {
  beforeEach(() => window.localStorage.clear());

  it("writes a game just taken from the account before reading the save", async () => {
    const old = saveWith(light());
    const taken = saveWith(light({ completions: 3 }));
    adoptOnDevice(game, bundleOf(taken), Date.now());
    // The page being replaced saved its own as it went.
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(old));
    const { result } = renderHook(() => useGame());
    await waitFor(() => expect(result.current.save).not.toBeNull());
    expect(result.current.save?.universes.light.completions).toBe(3);
  });
});
