import { newProgress, type Progress } from "../progress";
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
  ...newProgress(),
  earned: 100,
  stars: { "coral-race": 3 },
  secrets: ["sock"],
  look: { paint: "teal", driver: "crab", topper: "sock" },
};

beforeEach(() => localStorage.clear());

it("comes back as it was saved", () => {
  saveProgress(localStorage, played);
  expect(loadProgress(localStorage)).toEqual(played);
});

it("drops what it doesn't know", () => {
  const parsed = parseSave(
    JSON.stringify({
      earned: -5,
      stars: { "coral-race": 9, nope: 3 },
      secrets: ["sock", "gold"],
      look: { paint: "mud", topper: "crown" },
      sea: "trench",
    })
  )!;
  expect(parsed).toEqual({
    ...newProgress(),
    stars: { "coral-race": 3 },
    secrets: ["sock"],
  });
});

it("sets an unreadable save aside", () => {
  localStorage.setItem(SAVE_KEY, "{oops");
  expect(loadProgress(localStorage)).toEqual(newProgress());
  expect(localStorage.getItem(DAMAGED_KEY)).toBe("{oops");
});

it("joins another tab's save", () => {
  saveProgress(localStorage, played);
  const kept = saveProgress(localStorage, { ...newProgress(), flips: 2 });
  expect(kept.earned).toBe(100);
  expect(kept.flips).toBe(2);
});

it("never writes over a newer game's save", () => {
  const newer = '{"schema":99,"earned":5}';
  localStorage.setItem(SAVE_KEY, newer);
  saveProgress(localStorage, played);
  expect(localStorage.getItem(SAVE_KEY)).toBe(newer);
});

it("starts over", () => {
  saveProgress(localStorage, played);
  expect(clearProgress(localStorage)).toEqual(newProgress());
  expect(localStorage.getItem(SAVE_KEY)).toBe(saveText(newProgress()));
});
