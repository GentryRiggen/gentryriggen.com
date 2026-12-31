import { lookOf } from "../looks";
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
  car: "bathtub",
  looks: { bathtub: { ...lookOf("bathtub"), a: "grape", size: 3 } },
  tune: { speed: 4, grip: 0, bounce: 3 },
  titanic: { round: 1, parts: ["wheel", "bell"] },
  lands: { "moon-2": { quick: true, gnome: false } },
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
      car: "hovercraft",
      looks: { hovercraft: {}, bus: { a: "mud", size: 7, horn: "moo" } },
      tune: { speed: 9, grip: 1 },
      lands: { "moon-1": { quick: 1 }, "moon-9": {}, "mars-1": {} },
    })
  )!;
  expect(parsed).toEqual({
    ...newProgress(),
    stars: { "coral-race": 3 },
    secrets: ["sock"],
    looks: { bus: { ...lookOf("bus"), horn: "moo" } },
    tune: { speed: 2, grip: 1, bounce: 2 },
    lands: { "moon-1": { quick: false, gnome: false } },
  });
});

it("keeps all of a save from the first game", () => {
  const was = {
    schema: 1,
    earned: 340,
    pieces: {},
    stars: { "coral-race": 2 },
    best: { "coral-race": 61.2 },
    parts: { engine: 4, tyres: 1 },
    secrets: ["sock", "bell"],
    seen: ["coral"],
    flips: 12,
    look: { paint: "teal", driver: "crab", topper: "bell" },
    sea: "wrecks",
  };
  expect(parseSave(JSON.stringify(was))).toEqual({
    earned: 340,
    pieces: {},
    stars: { "coral-race": 2 },
    best: { "coral-race": 61.2 },
    secrets: ["sock", "bell"],
    seen: ["coral"],
    flips: 12,
    car: "buggy",
    looks: {
      buggy: {
        ...lookOf("buggy"),
        a: "lagoon",
        b: "mango",
        who: "crab",
        roof: "bell",
      },
    },
    tune: { speed: 4, grip: 2, bounce: 2 },
    titanic: { round: 0, parts: [] },
    lands: {},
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
