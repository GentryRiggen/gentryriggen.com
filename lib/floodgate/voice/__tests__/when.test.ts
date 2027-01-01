import type { Session, SessionEvent } from "../../types";
import { TOWNS } from "../../towns";
import { VALLEYS } from "../../valleys";
import { type Cue, LINE_IDS } from "../lines";
import { createTeller, type Once } from "../when";

/** A game with a clock of its own; only what the teller looks at is real. */
function game(knows: readonly Once[] = []) {
  let ms = 100_000;
  const said: { cue: Cue; at: number }[] = [];
  const known = new Set<Once>(knows);
  const teller = createTeller(
    (cue) => said.push({ cue, at: ms }),
    { has: (w) => known.has(w), add: (w) => known.add(w) },
    () => ms
  );
  const s = {
    valley: { id: "creek" },
    mode: "play",
    t: 0,
    gate: 0,
    tank: 0,
    goals: [
      { goal: { id: "mill" }, isDone: false },
      { goal: { id: "pond" }, isDone: false },
      { goal: { id: "sawmill" }, isDone: false },
    ],
    finds: [],
  } as unknown as Session & {
    goals: { goal: object; isDone: boolean }[];
  };
  return {
    teller,
    s,
    said,
    cues: () => said.map((one) => one.cue),
    hear: (e: object) => teller.hear(e as SessionEvent, s),
    pass(seconds: number) {
      for (let i = 0; i < seconds * 10; i += 1) {
        ms += 100;
        s.t += 0.1;
        teller.beat(s);
      }
    },
  };
}
const ALL: readonly Once[] = [
  "gate",
  "flood",
  "lava",
  "tank",
  "rock",
  "dig",
  "pile",
];

test("a first player is told about the gate, then about digging", () => {
  const g = game();
  g.teller.open("creek", "play");
  g.pass(6);
  expect(g.cues()).toEqual(["hello-creek", "first-gate"]);
  g.pass(6);
  g.teller.gate(1);
  g.pass(6);
  expect(g.cues().slice(2)).toEqual(["first-dig"]);
});

test("nobody speaks over a surge; then there is one word about it", () => {
  const g = game(ALL);
  g.pass(30);
  g.hear({ kind: "surge", size: 1 });
  g.hear({ kind: "burst", size: 1 });
  g.hear({ kind: "over-the-edge", thing: "piano" });
  const from = g.said.length;
  g.pass(4.5);
  expect(g.said).toHaveLength(from);
  g.pass(8);
  expect(g.said.length).toBe(from + 1);
});

test("a busy flood gets a few remarks a minute, not one for everything", () => {
  const g = game(ALL);
  g.s.gate = 2;
  for (let i = 0; i < 60; i += 1) {
    g.hear({ kind: "burst", size: 0.9 });
    g.hear({ kind: "over-the-edge", thing: i % 2 ? "duck" : "shed" });
    g.hear({ kind: "too-hard" });
    g.hear({ kind: "undone" });
    g.pass(1);
  }
  expect(g.said.length).toBeGreaterThan(0);
  expect(g.said.length).toBeLessThanOrEqual(4);
});

test("a find and a place that wakes are always said, after their tune", () => {
  const g = game(ALL);
  g.hear({ kind: "burst", size: 1 });
  (g.s.goals[0] as { isDone: boolean }).isDone = true;
  g.hear({ kind: "goal", goal: g.s.goals[0].goal });
  g.pass(0.5);
  expect(g.cues()).toEqual([]);
  g.pass(1);
  g.hear({ kind: "find", find: { id: "pot" } });
  g.pass(3);
  expect(g.cues()).toEqual(["woke-creek-mill", "find-pot"]);
});

test("a dare is asked, and a word follows the drops", () => {
  const g = game(ALL);
  g.teller.open("creek", "dare", "creek-1");
  g.pass(10);
  g.hear({ kind: "dare-won", swipes: 1, drops: 3 });
  g.pass(3);
  expect(g.cues()).toEqual(["dare-creek-1", "three"]);
});

test("every place has a line for what it wants, and one for when it wakes", () => {
  for (const valley of Object.values(VALLEYS))
    for (const { id } of valley.goals)
      for (const cue of [`wants-${valley.id}-${id}`, `woke-${valley.id}-${id}`])
        expect(LINE_IDS).toContain(cue);
});

test("coming closer is told once, when a swipe is taken back", () => {
  const g = game(ALL);
  const undone = () => {
    g.hear({ kind: "undone" });
    g.pass(30);
  };
  undone();
  undone();
  expect(g.cues().filter((c) => c === "first-close")).toHaveLength(1);
  // Who has already worked from close by isn't told at all.
  const knows = game(ALL);
  knows.hear({ kind: "dug", x: 0, z: 0, size: 0.5 });
  knows.hear({ kind: "undone" });
  knows.pass(30);
  expect(knows.cues()).not.toContain("first-close");
});

test("the depths are explained the first time", () => {
  const g = game(ALL);
  g.teller.depths();
  g.pass(20);
  g.teller.depths();
  g.pass(5);
  expect(g.cues().filter((c) => c === "how-depths")).toHaveLength(1);
});

test("a milestone has its word after the one for what brought it", () => {
  const g = game(ALL);
  (g.s.goals[0] as { isDone: boolean }).isDone = true;
  g.hear({ kind: "goal", goal: g.s.goals[0].goal });
  g.hear({ kind: "rank", rank: 1 });
  g.pass(3);
  expect(g.cues()).toEqual(["woke-creek-mill"]);
  g.pass(2);
  expect(g.cues()).toEqual(["woke-creek-mill", "rank-1"]);
});

test.each([
  ["before", ["rank", "awake"]],
  ["after", ["awake", "rank"]],
])("a rank told %s the whole valley wakes is said last", (_, order) => {
  const g = game(ALL);
  for (const one of g.s.goals) (one as { isDone: boolean }).isDone = true;
  for (const kind of order) g.hear({ kind, rank: 2 });
  g.pass(8);
  expect(g.cues()).toEqual(["awake-creek", "rank-2"]);
});

test("a wish waits for a quiet moment, and is not asked for once granted", () => {
  const wish = { id: "creek-duck" };
  const g = game(ALL);
  g.hear({ kind: "find", find: { id: "pot" } });
  g.hear({ kind: "wish", wish });
  g.pass(5);
  expect(g.cues()).toEqual(["find-pot"]);
  g.pass(8);
  expect(g.cues()).toEqual(["find-pot", "wish-creek-duck"]);
  g.hear({ kind: "wish", wish });
  g.hear({ kind: "granted", wish });
  g.pass(20);
  expect(g.cues().slice(2)).toEqual(["granted"]);
});

test("every wish of every town is recorded in its own words", () => {
  for (const town of Object.values(TOWNS))
    for (const { id } of town.wishes) expect(LINE_IDS).toContain(`wish-${id}`);
});
