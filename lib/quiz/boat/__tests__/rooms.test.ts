import type { Page } from "../../curriculum/pages";
import { QUESTIONS } from "../../curriculum";
import type { Level, Levels, SkillId } from "../../types";
import {
  grownBoat,
  kidBoat,
  placeOf,
  SKILL_IDS,
  type BoatInput,
  type Decided,
  type Went,
} from "../rooms";

const DAY = 86_400_000;
const START = Date.UTC(2030, 0, 1, 12);
const on = (day: number) => START + (day - 1) * DAY;
const date = (day: number) => `2030-01-${String(day).padStart(2, "0")}`;

const levels = (level: Level | null = 1) =>
  Object.fromEntries(SKILL_IDS.map((id) => [id, level])) as Levels;
const pageOf = (id: string): Page => ({
  about: `about ${id}`,
  page: `page ${id}`,
  doodle: "bang",
});
const went = (
  questionId: string,
  result: Decided,
  day: number | null,
  sentOn = day ?? 1
): Went => ({
  questionId,
  result,
  at: day === null ? null : on(day),
  sentAt: on(sentOn),
});
const NO_STEPS = Object.fromEntries(
  SKILL_IDS.map((id) => [id, []])
) as unknown as BoatInput["steps"];
const input = (change: Partial<BoatInput> = {}): BoatInput => ({
  went: [],
  checked: [],
  asked: [],
  mayShow: new Set(),
  levels: levels(),
  focus: [],
  naps: {},
  wanted: null,
  steps: NO_STEPS,
  approvedLast: null,
  up: null,
  hasAny: () => true,
  hasFresh: () => true,
  dayOf: (at) => new Date(at).toISOString().slice(0, 10),
  pageOf,
  ...change,
});
const A = "main-idea-1-001";
const B = "main-idea-1-002";
const HARD = "main-idea-5-001";
const room = (change: Partial<BoatInput>) =>
  kidBoat(input(change)).rooms["main-idea"];

it("finds the skill and level in every question's id, and in no other", () => {
  for (const { id, skill, level } of QUESTIONS) {
    expect(placeOf(id)).toEqual({ skill, level });
  }
  for (const id of ["", "set-ab12-3", "nothing-1-001", "constructor-1-001"]) {
    expect(placeOf(id)).toBeNull();
  }
});

describe("the ink in a room", () => {
  it("is none before it is asked, and a line from then on", () => {
    expect(room({})).toEqual({
      ink: "none",
      isTold: false,
      more: 0,
      mayAsk: true,
    });
    expect(room({ asked: [A] })).toEqual({
      ink: "line",
      isTold: false,
      more: 0,
      mayAsk: true,
    });
    expect(room({ went: [went(A, "not_yet", 1)] }).ink).toBe("line");
  });

  it("is full with right answers on two days, and not with ten on one", () => {
    const once = [went(A, "knew", 1), went(B, "knew", 1)];
    expect(room({ went: once })).toMatchObject({
      ink: "line",
      rightOn: date(1),
    });
    const twice = room({ went: [...once, went(B, "learned", 3)] });
    expect(twice.ink).toBe("full");
    expect(twice.rightOn).toBeUndefined();
    expect(room({ went: [went(A, "knew", 1), went(A, "knew", 2)] }).ink).toBe(
      "full"
    );
  });

  it("never counts a day nobody knows", () => {
    const unknown = [went(A, "knew", null, 1), went(B, "knew", null, 5)];
    expect(room({ went: unknown })).toMatchObject({ ink: "line" });
    expect(room({ went: [...unknown, went(A, "knew", 6)] }).ink).toBe("line");
  });

  it("never comes off, whatever comes after", () => {
    const results: Decided[] = ["knew", "learned", "not_yet"];
    const amount = { none: 0, line: 1, full: 2 };
    // Every way three questions may go on six days, one more each time.
    let seed = 7;
    const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let life = 0; life < 300; life += 1) {
      const past: Went[] = [];
      let [ink, more] = [0, 0];
      for (let day = 1; day <= 12; day += 1) {
        const at = pick(5) === 0 ? null : day;
        past.push(went([A, B, HARD][pick(3)], results[pick(3)], at, day));
        const now = room({ went: past });
        expect(amount[now.ink]).toBeGreaterThanOrEqual(ink);
        expect(now.more).toBeGreaterThanOrEqual(more);
        [ink, more] = [amount[now.ink], now.more];
      }
    }
  });

  it("gets something more for a harder grade, on two days as well", () => {
    const easy = [went(A, "knew", 1), went(B, "knew", 2)];
    expect(room({ went: [...easy, went(HARD, "knew", 3)] }).more).toBe(0);
    const both = [...easy, went(HARD, "knew", 3), went(HARD, "knew", 4)];
    expect(room({ went: both }).more).toBe(1);
    // Only the hard one: that is what is in the room, and nothing is added.
    expect(room({ went: both.slice(2) })).toMatchObject({
      ink: "full",
      more: 0,
    });
  });

  it("has their words by it once they explained, coloured or not", () => {
    const checked = [{ questionId: A, isExplained: true, at: on(2) }];
    expect(room({ checked })).toMatchObject({
      ink: "line",
      isTold: true,
      told: { about: `about ${A}`, day: date(2) },
    });
    expect(
      room({ checked: [{ ...checked[0], isExplained: false }] })
    ).toMatchObject({ ink: "line", isTold: false });
  });

  it("isn't touched by a set of a grown-up's", () => {
    const { rooms } = kidBoat(
      input({
        went: [went("set-1", "knew", 1), went("set-1", "knew", 2)],
        asked: ["set-1"],
        checked: [{ questionId: "set-1", isExplained: true, at: on(1) }],
      })
    );
    expect(Object.values(rooms).every(({ ink }) => ink === "none")).toBe(true);
  });
});

describe("then and now", () => {
  it("is about the very same question, on a later day", () => {
    const past = [went(A, "not_yet", 1), went(A, "knew", 3)];
    expect(room({ went: past })).toMatchObject({
      then: { about: `about ${A}`, day: date(1) },
      now: { about: `about ${A}`, day: date(3) },
    });
    // The same day it was only the lesson.
    const sameDay = [went(A, "not_yet", 1), went(A, "knew", 1)];
    expect(room({ went: sameDay }).then).toBeUndefined();
    // Another question says nothing about that one.
    const other = [went(A, "not_yet", 1), went(B, "knew", 3)];
    expect(room({ went: other })).toMatchObject({
      then: { about: `about ${A}` },
    });
    expect(room({ went: other }).now).toBeUndefined();
  });

  it("isn't said of one they have lost again", () => {
    const past = [
      went(A, "not_yet", 1),
      went(A, "knew", 3),
      went(A, "not_yet", 25),
      went(B, "knew", 26),
    ];
    const { ink, then, now } = room({ went: past });
    expect(ink).toBe("full");
    expect(then).toBeUndefined();
    expect(now?.about).toBe(`about ${B}`);
  });

  it("holds an answer only when nobody will ask it soon", () => {
    const past = [went(A, "knew", 1), went(A, "knew", 3)];
    expect(room({ went: past }).now?.page).toBeUndefined();
    expect(room({ went: past, mayShow: new Set([A]) }).now?.page).toBe(
      `page ${A}`
    );
    const stumped = room({
      went: [went(A, "not_yet", 1)],
      mayShow: new Set([A]),
    });
    expect(JSON.stringify(stumped)).not.toContain("page ");
  });
});

describe("which room is next", () => {
  const next = (change: Partial<BoatInput>) => kidBoat(input(change)).next;

  it("is what they work on, then what needs a day, then what is begun", () => {
    const past = [
      went("science-1-001", "not_yet", 1),
      went("inference-1-001", "knew", 2),
      went("vocabulary-1-001", "knew", 3),
    ];
    expect(next({})).toBe("word-reading");
    expect(next({ went: past.slice(0, 1) })).toBe("science");
    // The one longest ago, so that it is another day already.
    expect(next({ went: past })).toBe("inference");
    expect(next({ went: past, focus: ["fractions"] })).toBe("fractions");
  });

  it("is never one that is left out or inked in", () => {
    expect(next({ levels: { ...levels(null), science: 1 } })).toBe("science");
    expect(next({ levels: levels(null) })).toBeNull();
    const full = [went(A, "knew", 1), went(A, "knew", 2)];
    expect(next({ went: full, focus: ["main-idea"] })).not.toBe("main-idea");
    // Grade 1 has no question about it, so it would never come.
    const hasAny = (id: SkillId) => id !== "fractions";
    expect(next({ focus: ["fractions"], hasAny })).toBe("word-reading");
    expect(next({ hasAny: () => false })).toBeNull();
  });

  it("is never one with nothing new or due today, whatever they work on", () => {
    const past = [went("science-1-001", "knew", 1)];
    const hasFresh = (id: SkillId) => id !== "science" && id !== "fractions";
    const now = { went: past, focus: ["fractions" as const] };
    expect(next(now)).toBe("fractions");
    expect(next({ ...now, hasFresh })).toBe("word-reading");
    expect(next({ ...now, hasFresh: () => false })).toBeNull();
  });
});

describe("what a grown-up sees", () => {
  const skill = (change: Partial<BoatInput>) =>
    grownBoat(input(change)).skills["main-idea"];

  it("dates got it, still had it and explained it, or says not asked", () => {
    expect(skill({})).toMatchObject({
      got: { is: "not_asked" },
      still: { is: "not_asked" },
      told: { is: "not_asked" },
    });
    const past = [went(A, "not_yet", 1), went(A, "learned", 2)];
    expect(skill({ went: past.slice(0, 1) }).got).toEqual({ is: "not_yet" });
    expect(skill({ went: past })).toMatchObject({
      got: { is: "yes", day: date(2) },
      still: { is: "not_asked" },
    });
    expect(skill({ went: [...past, went(B, "not_yet", 4)] }).still).toEqual({
      is: "not_yet",
    });
    expect(
      skill({
        went: [...past, went(B, "knew", 5)],
        checked: [{ questionId: A, isExplained: false, at: null }],
      })
    ).toMatchObject({
      still: { is: "yes", day: date(5) },
      told: { is: "not_yet" },
    });
  });

  it("leaves a day out that nobody knows", () => {
    const { got, still } = skill({ went: [went(A, "knew", null)] });
    expect([got, still]).toEqual([{ is: "yes" }, { is: "not_asked" }]);
  });

  it("says where help is needed, and never from one answer", () => {
    const missed = (id: string, day: number) => went(id, "not_yet", day);
    const help = (past: Went[]) => grownBoat(input({ went: past })).help;
    expect(help([missed(A, 1)])).toEqual([]);
    const both = [missed(A, 1), missed(B, 2)];
    expect(help(both)).toEqual(["main-idea"]);
    const worse = [
      ...both,
      went(HARD, "knew", 2),
      missed("science-1-001", 1),
      missed("science-1-002", 2),
    ];
    expect(help(worse)).toEqual(["science", "main-idea"]);
    expect(
      grownBoat(
        input({
          went: both,
          levels: { ...levels(), "main-idea": null as Levels[SkillId] },
        })
      ).help
    ).toEqual([]);
  });

  it("says what is flying, with nothing missed and more than one day", () => {
    const flying = (past: Went[]) => grownBoat(input({ went: past })).flying;
    const good = [
      went(A, "knew", 1),
      went(B, "knew", 1),
      went(HARD, "knew", 1),
    ];
    expect(flying(good)).toEqual([]);
    expect(flying([...good, went(A, "knew", 2)])).toEqual(["main-idea"]);
    expect(flying([...good, went(A, "not_yet", 2)])).toEqual([]);
  });

  it("names what still stumps them, the newest first", () => {
    const past = [
      went(A, "not_yet", 1),
      went(B, "not_yet", 2),
      went(HARD, "not_yet", 1),
      went(HARD, "knew", 3),
    ];
    expect(skill({ went: past }).stumps).toEqual([`about ${B}`, `about ${A}`]);
  });
});

describe("naps, and what they ask for", () => {
  const resting = { "main-idea": { is: "resting" } } as const;
  const awake = { "main-idea": { is: "awake", until: on(9) } } as const;

  const nap = (change: Partial<BoatInput>) =>
    grownBoat(input(change)).skills["main-idea"].nap;

  it("says that a room rests, with its ink as it was", () => {
    const both = [went(A, "knew", 1), went(B, "knew", 2)];
    expect(room({ went: both, naps: resting })).toMatchObject({
      ink: "full",
      isResting: true,
    });
    // Woken up is just as before. That it ends one day is for the grown-up.
    expect(room({ naps: awake })).toEqual(room({}));
    expect(nap({ naps: awake })).toEqual(awake["main-idea"]);
    expect(nap({})).toBeUndefined();
  });

  it("never says that one that rests is next", () => {
    const one = { focus: ["main-idea" as const] };
    expect(kidBoat(input(one)).next).toBe("main-idea");
    expect(kidBoat(input({ ...one, naps: resting })).next).not.toBe(
      "main-idea"
    );
  });

  it("may be asked for whenever there is something to ask", () => {
    expect(room({ asked: [A] }).mayAsk).toBe(true);
    expect(room({ naps: resting }).mayAsk).toBeUndefined();
    expect(room({ hasAny: () => false }).mayAsk).toBeUndefined();
    expect(room({ hasFresh: () => false }).mayAsk).toBeUndefined();
    const out = { ...levels(), "main-idea": null } as Levels;
    expect(room({ levels: out }).mayAsk).toBeUndefined();
  });

  it("puts the one they asked for first, whatever they work on", () => {
    const boat = kidBoat(input({ wanted: "main-idea", focus: ["science"] }));
    expect(boat.next).toBe("main-idea");
    expect(boat.rooms["main-idea"]).toMatchObject({ isAsked: true });
    expect(boat.rooms["main-idea"].mayAsk).toBeUndefined();
  });

  it("promises nothing once they have had all there is for now", () => {
    const one = { wanted: "main-idea", hasFresh: () => false } as const;
    expect(room(one).isAsked).toBeUndefined();
    expect(kidBoat(input({ ...one, naps: resting })).next).not.toBe(
      "main-idea"
    );
  });

  it("tells of one that went up, and has no word for one that went down", () => {
    expect(kidBoat(input({ up: "science" })).up).toBe("science");
    expect("up" in kidBoat(input())).toBe(false);
  });
});
