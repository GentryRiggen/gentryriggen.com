import type { Level, Levels, SkillId } from "../../types";
import {
  afterRound,
  firstPaces,
  napOf,
  newsOf,
  restingOf,
  setByHand,
  SKILL_IDS,
  wake,
  type CountIn,
  type Decided,
  type LevelState,
} from "../rules";

const DAY = 24 * 60 * 60 * 1000;
const START = Date.UTC(2030, 0, 1, 18);
const READING: SkillId[] = [
  "word-reading",
  "read-aloud",
  "key-details",
  "main-idea",
  "vocabulary",
  "inference",
];
const plenty: CountIn = () => 9;

const levelsOf = (level: Level | null, own: Partial<Levels> = {}): Levels => ({
  ...(Object.fromEntries(SKILL_IDS.map((id) => [id, level])) as Levels),
  ...own,
});

/** Counting began long ago, and no level was chosen lately. */
const stateOf = (
  levels: Levels,
  own: Partial<LevelState> = {}
): LevelState => ({
  levels,
  paces: Object.fromEntries(
    SKILL_IDS.map((id) => [
      id,
      {
        ...firstPaces(levelsOf(1), START - 90 * DAY)[id]!,
        answers: 9,
        grades: [1, 2, 3],
      },
    ])
  ),
  moves: [],
  focus: [],
  ...own,
});

type Went = Partial<Record<SkillId, Decided | Decided[]>>;

const roundOn = (n: number, went: Went) => ({
  id: `round-${n}`,
  createdAt: START + n * DAY,
  day: new Date(START + n * DAY).toISOString().slice(0, 10),
  results: Object.entries(went).flatMap(([skill, results]) =>
    [results].flat().map((result) => ({
      skill: skill as SkillId,
      grade: 1,
      result: result as Decided,
    }))
  ),
});

/** A round a day, each approved an hour after it. */
const play = (
  state: LevelState,
  days: Went[],
  countIn = plenty,
  first = 0
): LevelState =>
  days.reduce(
    (now, went, i) =>
      afterRound(
        now,
        roundOn(first + i, went),
        START + (first + i) * DAY + DAY / 24,
        countIn
      ),
    state
  );

const K = "knew";
const L = "learned";
const N = "not_yet";
const days = (...results: (Decided | Decided[])[]): Went[] =>
  results.map((one) => ({ "main-idea": one }));
const mainIdea = (state: LevelState) => state.levels["main-idea"];

describe("up within a grade", () => {
  const at1 = stateOf(levelsOf(1));

  it("goes up after two days in a row of knowing it", () => {
    expect(mainIdea(play(at1, days(K)))).toBe(1);
    const after = play(at1, days(K, K));
    expect(mainIdea(after)).toBe(2);
    expect(after.moves).toEqual([
      {
        skill: "main-idea",
        from: 1,
        to: 2,
        at: START + DAY + DAY / 24,
        by: "rule",
        days: ["2030-01-01", "2030-01-02"],
      },
    ]);
  });

  it("wants two different days, not two answers", () => {
    expect(mainIdea(play(at1, days([K, K])))).toBe(1);
  });

  it.each([
    ["learned doesn't count", [L, L, L]],
    ["learned is not knowing it", [K, L]],
    ["a not yet begins it again", [K, N, K]],
    ["a day with both is not one", [K, [K, N]]],
  ] as [string, (Decided | Decided[])[]][])("%s", (_, results) => {
    expect(mainIdea(play(at1, days(...results)))).toBe(1);
  });

  it("counts from the last move on", () => {
    expect(mainIdea(play(stateOf(levelsOf(3)), days(K, K, K)))).toBe(4);
  });
});

describe("up into the next grade", () => {
  const at2 = stateOf(levelsOf(2));

  it("wants three days", () => {
    expect(mainIdea(play(at2, days(K, K)))).toBe(2);
    expect(mainIdea(play(at2, days(K, K, K)))).toBe(3);
  });

  it("and no not yet in the last four", () => {
    expect(mainIdea(play(at2, days(N, K, K, K)))).toBe(2);
    expect(mainIdea(play(at2, days(N, K, K, K, K)))).toBe(3);
  });

  it("wants three questions there", () => {
    const few: CountIn = (_, grade) => (grade === 2 ? 2 : 9);
    expect(mainIdea(play(at2, days(K, K, K, K), few))).toBe(2);
    const enough: CountIn = (_, grade) => (grade === 2 ? 3 : 9);
    expect(mainIdea(play(at2, days(K, K, K), enough))).toBe(3);
  });

  it("stops at the last level", () => {
    expect(mainIdea(play(stateOf(levelsOf(6)), days(K, K, K, K)))).toBe(6);
  });
});

describe("down", () => {
  const at4 = stateOf(levelsOf(4));

  it("goes down after two days in a row of nothing but not yet", () => {
    expect(mainIdea(play(at4, days(N)))).toBe(4);
    expect(mainIdea(play(at4, days(N, L, N)))).toBe(4);
    expect(mainIdea(play(at4, days(N, [N, L])))).toBe(4);
    const after = play(at4, days(N, N));
    expect(mainIdea(after)).toBe(3);
    expect(after.moves[0]).toMatchObject({ from: 4, to: 3, by: "rule" });
  });

  it("never goes below the first", () => {
    const after = play(stateOf(levelsOf(1)), days(N, N, N, N));
    expect(mainIdea(after)).toBe(1);
    expect(after.moves).toEqual([]);
  });

  it("then stays there for four weeks before it goes up", () => {
    const fallen = play(at4, days(N, N));
    const soon = play(fallen, days(K, K, K), plenty, 5);
    expect(mainIdea(soon)).toBe(3);
    // What they did meanwhile counts.
    expect(mainIdea(play(soon, days(K), plenty, 30))).toBe(4);
  });

  it("doesn't go into a grade with nothing to ask", () => {
    const none: CountIn = (_, grade) => (grade === 1 ? 0 : 9);
    expect(mainIdea(play(stateOf(levelsOf(3)), days(N, N, N), none))).toBe(3);
  });
});

describe("the pace", () => {
  const all = (result: Decided): Went =>
    Object.fromEntries(SKILL_IDS.map((id) => [id, result]));

  it("moves a skill once a round, and two skills up", () => {
    const after = play(stateOf(levelsOf(1)), [all(K), all(K)]);
    expect(after.moves).toHaveLength(2);
    expect(after.moves.every(({ from, to }) => from === 1 && to === 2)).toBe(
      true
    );
    // The others go with the next ones.
    expect(play(after, [all(K)], plenty, 2).moves).toHaveLength(4);
  });

  it("takes the lowest first", () => {
    const levels = levelsOf(null, {
      "main-idea": 3,
      vocabulary: 1,
      science: 1,
    });
    const after = play(stateOf(levels), [all(K), all(K)]);
    expect(after.moves.map(({ skill }) => skill).sort()).toEqual([
      "science",
      "vocabulary",
    ]);
  });

  it("doesn't hold back one that goes down", () => {
    const after = play(stateOf(levelsOf(3)), [all(N), all(N)]);
    expect(after.moves).toHaveLength(SKILL_IDS.length);
  });
});

describe("what a grown-up sets", () => {
  it("wins, and begins the count again", () => {
    const once = play(stateOf(levelsOf(3, { "main-idea": 1 })), days(K));
    const set = setByHand(once, { "main-idea": 3 }, START + 0.5 * DAY);
    expect(mainIdea(set)).toBe(3);
    expect(set.moves).toEqual([
      {
        skill: "main-idea",
        from: 1,
        to: 3,
        at: START + 0.5 * DAY,
        by: "grown_up",
      },
    ]);
    expect(mainIdea(play(set, days(K), plenty, 1))).toBe(3);
    expect(mainIdea(play(set, days(K, K), plenty, 1))).toBe(4);
  });

  it("doesn't go down for two weeks", () => {
    const set = setByHand(stateOf(levelsOf(1)), { "main-idea": 4 }, START);
    const early = play(set, days(N, N, N), plenty, 1);
    expect(mainIdea(early)).toBe(4);
    expect(mainIdea(play(early, days(N), plenty, 15))).toBe(3);
  });

  it("may go up at once after an undo, from new answers only", () => {
    const fallen = play(stateOf(levelsOf(4)), days(N, N));
    const back = setByHand(fallen, { "main-idea": 4 }, START + 1.5 * DAY);
    expect(mainIdea(back)).toBe(4);
    expect(back.paces["main-idea"]).toMatchObject({
      went: [],
      isSettling: false,
    });
  });

  it("changes nothing when it is the same", () => {
    const state = stateOf(levelsOf(1));
    const same = setByHand(state, { "main-idea": 1 }, START);
    expect(same.moves).toEqual([]);
    expect(same.paces).toEqual(state.paces);
  });

  it("never moves or wakes one that is left out", () => {
    const out = stateOf(levelsOf(5, { "main-idea": null }));
    const after = play(out, days(K, K, K));
    expect(mainIdea(after)).toBeNull();
    expect(after.moves).toEqual([]);
    expect(wake(out, "main-idea", true, START, plenty)).toBeNull();
    expect(napOf(out, "main-idea", START, plenty)).toBeNull();
  });
});

describe("the same round again, and rounds from before", () => {
  it("counts a round once", () => {
    const state = stateOf(levelsOf(1));
    const once = play(state, days(K));
    expect(play(once, days(K))).toEqual(once);
    const twice = play(once, days(K), plenty, 1);
    expect(twice.moves).toHaveLength(1);
    // The one that moved it, approved again.
    expect(play(twice, days(K), plenty, 1)).toEqual(twice);
  });

  it("begins at the first approval, and never looks back", () => {
    const old = stateOf(levelsOf(1), { paces: {} });
    // Three rounds nobody had approved yet, all approved on day 3.
    const now = START + 3 * DAY;
    const after = [0, 1, 2].reduce(
      (state, n) => afterRound(state, roundOn(n, days(K)[0]), now, plenty),
      old
    );
    expect(after.moves).toEqual([]);
    expect(after.paces["main-idea"]).toMatchObject({ since: now, went: [] });
    expect(mainIdea(play(after, days(K, K), plenty, 4))).toBe(2);
  });

  it("goes by the days they played, whatever the order of approval", () => {
    const state = stateOf(levelsOf(4));
    const now = START + 9 * DAY;
    const [first, second, third] = [N, K, N].map((result, n) =>
      roundOn(n, days(result as Decided)[0])
    );
    const after = [first, third, second].reduce(
      (one, round) => afterRound(one, round, now, plenty),
      state
    );
    // Not yet on the 1st and the 3rd, in a row until the 2nd is approved.
    expect(after.moves.map(({ to }) => to)).toEqual([3]);
    const inOrder = [first, second, third].reduce(
      (one, round) => afterRound(one, round, now, plenty),
      state
    );
    expect(inOrder.moves).toEqual([]);
  });
});

describe("resting", () => {
  const ahead = levelsOf(1, { "main-idea": 3 });

  it("rests two levels above the lowest", () => {
    expect(restingOf(stateOf(ahead), START, plenty)).toEqual(["main-idea"]);
    const close = stateOf(levelsOf(1, { "main-idea": 2 }));
    expect(restingOf(close, START, plenty)).toEqual([]);
  });

  it("looks at one subject at a time", () => {
    const levels = levelsOf(1);
    READING.forEach((id) => (levels[id] = 5));
    expect(restingOf(stateOf(levels), START, plenty)).toEqual([]);
  });

  it("wants three answers about the lowest first", () => {
    const state = stateOf(levelsOf(3, { "main-idea": 1 }));
    expect(restingOf(state, START, plenty)).not.toEqual([]);
    const pace = { ...state.paces["main-idea"]!, answers: 2 };
    const paces = { ...state.paces, "main-idea": pace };
    expect(restingOf({ ...state, paces }, START, plenty)).toEqual([]);
  });

  it("waits for a question of its own grade, so that one can fall due", () => {
    const state = stateOf(ahead);
    const pace = { ...state.paces["main-idea"]!, grades: [1] };
    const early = { ...state, paces: { ...state.paces, "main-idea": pace } };
    expect(restingOf(early, START, plenty)).toEqual([]);
    const ask = (grade: number, now = early) =>
      afterRound(
        now,
        {
          ...roundOn(0, {}),
          results: [{ skill: "main-idea", grade, result: "learned" }],
        },
        START + DAY / 24,
        plenty
      );
    expect(restingOf(ask(1), START + DAY, plenty)).toEqual([]);
    expect(restingOf(ask(2), START + DAY, plenty)).toEqual(["main-idea"]);
    // What they have had stays so, whatever level it goes to.
    const { paces } = setByHand(ask(2), { "main-idea": 5 }, START + DAY);
    expect(paces["main-idea"]!.grades).toEqual([1, 2]);
  });

  it("doesn't wait for one that has nothing to go up to", () => {
    const state = stateOf(levelsOf(4, { "main-idea": 2 }));
    const thin: CountIn = (id, grade) =>
      id === "main-idea" && grade === 2 ? 2 : 9;
    expect(restingOf(state, START, plenty)).not.toEqual([]);
    expect(restingOf(state, START, thin)).toEqual([]);
  });

  it("keeps two of a subject awake", () => {
    const state = stateOf(levelsOf(5, { "main-idea": 1 }));
    const resting = restingOf(state, START, plenty);
    expect(resting.filter((id) => READING.includes(id))).toHaveLength(
      READING.length - 2
    );
    const world = stateOf(levelsOf(null, { science: 6, "places-people": 1 }));
    expect(restingOf(world, START, plenty)).toEqual([]);
  });

  it("never rests one they are working on", () => {
    const state = stateOf(ahead, { focus: ["main-idea"] });
    expect(restingOf(state, START, plenty)).toEqual([]);
  });

  it("doesn't go up while it rests, and does when it is up again", () => {
    const state = stateOf(ahead);
    const slept = play(state, days(K, K));
    expect(mainIdea(slept)).toBe(3);
    const paces = wake(slept, "main-idea", true, START + 2 * DAY, plenty)!;
    expect(mainIdea(play({ ...slept, paces }, days(K), plenty, 3))).toBe(4);
  });

  it("stays awake for two weeks, or until somebody lets it rest", () => {
    const state = stateOf(ahead);
    expect(napOf(state, "main-idea", START, plenty)).toEqual({ is: "resting" });
    const up = {
      ...state,
      paces: wake(state, "main-idea", true, START, plenty)!,
    };
    const until = START + 14 * DAY;
    expect(napOf(up, "main-idea", START, plenty)).toEqual({
      is: "awake",
      until,
    });
    expect(restingOf(up, until - 1, plenty)).toEqual([]);
    expect(restingOf(up, until, plenty)).toEqual(["main-idea"]);
    const paces = wake(up, "main-idea", false, START + DAY, plenty)!;
    expect(restingOf({ ...up, paces }, START + DAY, plenty)).toEqual([
      "main-idea",
    ]);
  });

  it("wakes only one that rests", () => {
    const state = stateOf(ahead);
    expect(wake(state, "vocabulary", true, START, plenty)).toBeNull();
    expect(wake(state, "main-idea", false, START, plenty)).toBeNull();
  });
});

describe("what is news to the child", () => {
  const up = play(stateOf(levelsOf(1)), days(K, K));

  it("is the newest one up, until their next round is begun", () => {
    expect(newsOf(up, START + DAY)).toBe("main-idea");
    expect(newsOf(up, START + 2 * DAY)).toBeNull();
  });

  it("is never one down, or one that was put back", () => {
    const down = play(stateOf(levelsOf(3)), days(N, N));
    expect(down.moves).toHaveLength(1);
    expect(newsOf(down, 0)).toBeNull();
    const back = setByHand(up, { "main-idea": 1 }, START + 2 * DAY);
    expect(newsOf(back, 0)).toBeNull();
    // Nor a grown-up's choice, that they know of themselves.
    const set = setByHand(stateOf(levelsOf(1)), { "main-idea": 3 }, START);
    expect(newsOf(set, 0)).toBeNull();
  });
});
