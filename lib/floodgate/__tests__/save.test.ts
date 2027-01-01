import {
  addFind,
  finishTown,
  grantWish,
  newProgress,
  wakeGoal,
  wonDare,
  type Progress,
} from "../progress";
import {
  clearProgress,
  DAMAGED_KEY,
  loadProgress,
  parseSave,
  SAVE_KEY,
  saveProgress,
  saveText,
} from "../save";

const played: Progress = {
  goals: { creek: ["fountain", "mill"] },
  finds: ["trex", "anchor"],
  held: { canyon: 4 },
  dares: { "creek-1": 3, "beach-6": 5 },
  wishes: ["creek-kite"],
  towns: { 14: { folk: 62, drops: 12 } },
  last: "canyon",
};

beforeEach(() => localStorage.clear());

it("comes back as it was saved", () => {
  saveProgress(localStorage, played);
  expect(loadProgress(localStorage)).toEqual(played);
});

it("drops what it doesn't know, and keeps the rest", () => {
  const raw = {
    goals: { creek: ["mill", "mill", 7, "NO!"], moon: ["x"], beach: "moat" },
    finds: ["anchor", "gold", "trex"],
    held: { creek: 2.8, canyon: -1, beach: "3" },
    dares: { "creek-1": 0, "creek-2": -1, "creek-7": 2, "beach-6": "4" },
    wishes: ["creek-kite", 4, "creek-kite", "Oh no!", "beach-duck"],
    towns: {
      14: { folk: 50, drops: 9 },
      x: { folk: 1, drops: 1 },
      12: { folk: "9", drops: 2 },
      11: 4,
    },
    last: "moon",
  };
  expect(parseSave(JSON.stringify(raw))).toEqual({
    goals: { creek: ["mill"] },
    finds: ["trex", "anchor"],
    held: { creek: 2 },
    dares: { "creek-1": 0 },
    wishes: ["beach-duck", "creek-kite"],
    towns: { 14: { folk: 50, drops: 9 } },
    last: "creek",
  });
});

it("sets an unreadable save aside", () => {
  localStorage.setItem(SAVE_KEY, "{oops");
  expect(loadProgress(localStorage)).toEqual(newProgress());
  expect(localStorage.getItem(DAMAGED_KEY)).toBe("{oops");
});

it("joins another tab's save, and never makes it less", () => {
  saveProgress(localStorage, played);
  let here = wakeGoal(newProgress(), "creek", "pond");
  here = finishTown(addFind(here, "whale"), 14, { folk: 70, drops: 11 });
  here = finishTown(here, 12, { folk: 40, drops: 8 });
  here = wonDare(wonDare(here, "creek-1", 4), "beach-6", 2);
  here = grantWish(here, "beach-moat");
  expect(saveProgress(localStorage, here)).toEqual({
    goals: { creek: ["fountain", "mill", "pond"] },
    finds: ["trex", "anchor", "whale"],
    held: { canyon: 4 },
    // The fewer swipes win.
    dares: { "creek-1": 3, "beach-6": 2 },
    wishes: ["beach-moat", "creek-kite"],
    // The more drops win, whoever lives there.
    towns: { 12: { folk: 40, drops: 8 }, 14: { folk: 62, drops: 12 } },
    last: "creek",
  });
});

it("gives back the same progress when there is no news", () => {
  expect(wakeGoal(played, "creek", "mill")).toBe(played);
  expect(addFind(played, "trex")).toBe(played);
  expect(finishTown(played, 14, { folk: 62, drops: 12 })).toBe(played);
  expect(wonDare(played, "creek-1", 3)).toBe(played);
  expect(grantWish(played, "creek-kite")).toBe(played);
});

it("never writes over a newer game's save", () => {
  const newer = '{"schema":99,"finds":["trex"]}';
  localStorage.setItem(SAVE_KEY, newer);
  saveProgress(localStorage, played);
  expect(localStorage.getItem(SAVE_KEY)).toBe(newer);
});

it("starts over", () => {
  saveProgress(localStorage, played);
  expect(clearProgress(localStorage)).toEqual(newProgress());
  expect(localStorage.getItem(SAVE_KEY)).toBe(saveText(newProgress()));
});
