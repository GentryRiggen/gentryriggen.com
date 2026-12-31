import {
  addFind,
  holdBest,
  newProgress,
  wakeGoal,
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
    last: "moon",
  };
  expect(parseSave(JSON.stringify(raw))).toEqual({
    goals: { creek: ["mill"] },
    finds: ["trex", "anchor"],
    held: { creek: 2 },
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
  here = holdBest(addFind(here, "whale"), "canyon", 2);
  expect(saveProgress(localStorage, here)).toEqual({
    goals: { creek: ["fountain", "mill", "pond"] },
    finds: ["trex", "anchor", "whale"],
    held: { canyon: 4 },
    last: "creek",
  });
});

it("gives back the same progress when there is no news", () => {
  expect(wakeGoal(played, "creek", "mill")).toBe(played);
  expect(addFind(played, "trex")).toBe(played);
  expect(holdBest(played, "canyon", 4)).toBe(played);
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
