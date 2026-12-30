import { leftOf, planSet } from "../planSet";
import { nextSeen, type Seen } from "../plan";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 100 * DAY;
const IDS = ["a", "b", "c", "d", "e", "f", "g"];
const asked = (seen: Seen[], ids = IDS) =>
  planSet(ids, seen, NOW).map(({ questionId }) => questionId);

it("asks five at most, in the order they were written", () => {
  expect(asked([])).toEqual(["a", "b", "c", "d", "e"]);
  expect(asked([], ["a", "b"])).toEqual(["a", "b"]);
  expect(asked([], [])).toEqual([]);
});

it("asks what is due, then what is new, then the rest", () => {
  const seen = [
    nextSeen("a", "knew", 0, NOW - DAY),
    nextSeen("b", "learned", 0, NOW - 3 * DAY),
    nextSeen("c", "not_yet", 1, NOW - 4 * DAY),
    nextSeen("d", "knew", 0, NOW - 2 * DAY),
  ];
  // c fell due before b, and d was longer ago than a.
  expect(asked(seen, ["a", "b", "c", "d", "e"])).toEqual([
    "c",
    "b",
    "e",
    "d",
    "a",
  ]);
  expect(asked(seen)).toEqual(["c", "b", "e", "f", "g"]);
  // Each in the wording it wasn't asked in last time.
  expect(planSet(["a", "c", "e"], seen, NOW).map((i) => i.wording)).toEqual([
    0, 0, 1,
  ]);
});

it("takes no more than learned from what comes again too soon", () => {
  const seen = [
    nextSeen("a", "not_yet", 0, NOW - 60_000),
    nextSeen("b", "learned", 0, NOW - 60_000),
    nextSeen("c", "knew", 0, NOW - 60_000),
    nextSeen("d", "not_yet", 0, NOW - 4 * DAY),
  ];
  const items = planSet(["a", "b", "c", "d", "e"], seen, NOW);
  const isRedo = Object.fromEntries(
    items.map((item) => [item.questionId, item.isRedo])
  );
  // What was known at once can only be known still.
  expect(isRedo).toEqual({ a: true, b: true, c: false, d: false, e: false });
});

it("counts what is new or due, by the newest there is to go by", () => {
  expect(leftOf(IDS, [], NOW)).toBe(7);
  const old = nextSeen("a", "not_yet", 0, NOW - 9 * DAY);
  expect(leftOf(["a"], [old], NOW)).toBe(1);
  const newer = nextSeen("a", "knew", 0, NOW - DAY);
  expect(leftOf(["a"], [newer, old], NOW)).toBe(0);
  // Nobody has listened to it yet, so asking again helps nobody.
  const waits: Seen = { ...newer, result: "needs_parent", dueAt: Infinity };
  expect(leftOf(["a", "b"], [waits], NOW)).toBe(1);
});

it("counts what was done before a grown-up gave it again", () => {
  const seen = [
    nextSeen("a", "knew", 0, NOW - DAY),
    nextSeen("b", "knew", 0, NOW - 60_000),
  ];
  expect(leftOf(["a", "b"], seen, NOW)).toBe(0);
  expect(leftOf(["a", "b"], seen, NOW, NOW - 2 * DAY)).toBe(0);
  // b is done again since.
  expect(leftOf(["a", "b"], seen, NOW, NOW - 120_000)).toBe(1);
  expect(leftOf(["a", "b"], seen, NOW, NOW)).toBe(2);
  expect(asked(seen, ["b", "a"])).toEqual(["a", "b"]);
});
