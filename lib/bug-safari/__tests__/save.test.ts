import { meet, newProgress } from "../progress";
import {
  DAMAGED_KEY,
  NAME_KEY,
  OLD_SAVE_KEY,
  SAVE_KEY,
  cleanName,
  loadProgress,
  parseSave,
  saveProgress,
} from "../save";

beforeEach(() => localStorage.clear());

it("starts new, saves and loads the same", () => {
  expect(loadProgress(localStorage)).toEqual(newProgress());
  const p = { ...meet(newProgress(), "snail").progress, name: "Sam" };
  saveProgress(localStorage, p);
  expect(loadProgress(localStorage)).toEqual(p);
});

it("joins what another tab saved", () => {
  saveProgress(localStorage, meet(newProgress(), "snail").progress);
  const joined = saveProgress(
    localStorage,
    meet(newProgress(), "cicada").progress
  );
  expect(joined.met).toEqual({ snail: 1, cicada: 1 });
});

it("drops what it doesn't know and keeps the rest", () => {
  const p = parseSave(
    JSON.stringify({
      met: { snail: 2, unicorn: 4, cicada: "x", ladybug: -1 },
      raised: "lots",
      seenPlaces: ["moon", "pond"],
      name: 7,
    })
  );
  expect(p).toEqual({
    ...newProgress(),
    met: { snail: 2 },
    seenPlaces: ["meadow", "pond"],
  });
});

it("sets a damaged save aside", () => {
  localStorage.setItem(SAVE_KEY, "{oops");
  expect(loadProgress(localStorage)).toEqual(newProgress());
  expect(localStorage.getItem(DAMAGED_KEY)).toBe("{oops");
});

it("survives storage that throws", () => {
  const broken = {
    getItem: () => {
      throw new Error("no");
    },
    setItem: () => {
      throw new Error("no");
    },
    removeItem: () => {
      throw new Error("no");
    },
  };
  expect(loadProgress(broken)).toEqual(newProgress());
  expect(saveProgress(broken, newProgress())).toEqual(newProgress());
});

it("tidies a typed name", () => {
  expect(cleanName("  Sam   the  Explorer of bugs ")).toBe("Sam the Explor");
});

it("never puts the typed name in the save", () => {
  saveProgress(localStorage, { ...newProgress(), name: "Sam" });
  expect(localStorage.getItem(SAVE_KEY)).not.toContain("Sam");
  expect(localStorage.getItem(NAME_KEY)).toBe("Sam");
});

it("moves a 1.0 save over, its name to its own key", () => {
  localStorage.setItem(
    OLD_SAVE_KEY,
    JSON.stringify({ schema: 1, name: "Sam", met: { snail: 2 }, raised: 3 })
  );
  const p = loadProgress(localStorage);
  expect(p).toEqual({
    ...newProgress(),
    name: "Sam",
    met: { snail: 2 },
    raised: 3,
  });
  expect(loadProgress(localStorage)).toEqual(p);
  expect(localStorage.getItem(OLD_SAVE_KEY)).toBeNull();
  expect(localStorage.getItem(SAVE_KEY)).not.toContain("Sam");
});

it("an old page never writes over a newer game's save", () => {
  const newer = '{"schema":99,"met":{"snail":1},"wings":true}';
  localStorage.setItem(SAVE_KEY, newer);
  const p = saveProgress(
    localStorage,
    meet(loadProgress(localStorage), "cicada").progress
  );
  expect(p.met).toEqual({ snail: 1, cicada: 1 });
  expect(localStorage.getItem(SAVE_KEY)).toBe(newer);
});
