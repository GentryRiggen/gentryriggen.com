import { isKnown, learn, mend, newClimber, type Climber } from "../climber";
import { LADDER } from "../facts";
import { inkFor } from "../pace";
import { endingOf } from "../proud";
import { hop, runDry, startRun, type Run, type Slot } from "../run";
import {
  climbs,
  seeded,
  steady,
  tapsAnything,
  upTo,
  type Child,
} from "../testing/bot";

const average = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length;
const middle = (all: number[]) =>
  [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)];

/** Somebody who has been at it for a while. */
const climber = (change: Partial<Climber> = {}): Climber => ({
  ...newClimber(),
  isFound: true,
  rung: 2,
  pace: 2_000,
  asked: 60,
  facts: Object.fromEntries(
    [...LADDER[0].ids, ...LADDER[1].ids].map((id, i) => [
      id,
      { right: 3, ms: 2_000, firstMs: 2_500, at: i },
    ])
  ),
  ...change,
});

/** The next one right, or wrong. */
const play = (run: Run, isRight: boolean, random: () => number, ms = 1_500) =>
  hop(
    run,
    (isRight ? run.asked.slot : (run.asked.slot + 1) % 3) as Slot,
    ms,
    random
  );

describe("a climb", () => {
  it("goes up a ledge for a right one and down one for a wrong one", () => {
    const random = seeded(1);
    let run = startRun(climber(), random);
    // There is nowhere to fall to from the ground.
    run = play(run, false, random);
    expect([run.height, run.path]).toEqual([0, [1]]);
    const first = run.asked.slot;
    run = play(run, true, random);
    const second = run.asked.slot;
    run = play(run, true, random);
    expect([run.height, run.path]).toEqual([2, [1, first, second]]);
    run = play(run, false, random);
    expect([run.height, run.top, run.path]).toEqual([1, 2, [1, first]]);
  });

  it("brings a missed one back a few sums later, and then not again", () => {
    const random = seeded(2);
    let run = startRun(climber(), random);
    run = play(run, true, random);
    const { id } = run.asked.sum;
    run = play(run, false, random);
    const later: string[] = [];
    let backAt = -1;
    for (let i = 0; i < 12; i += 1) {
      later.push(run.asked.sum.id);
      if (run.asked.isBack && backAt < 0) {
        backAt = i;
        // No hurry with it.
        expect(run.asked.inkMs).toBeNull();
      }
      run = play(run, true, random);
    }
    expect(later[backAt]).toBe(id);
    expect(backAt).toBeGreaterThanOrEqual(3);
    expect(backAt).toBeLessThanOrEqual(5);
    expect(run.story.gotAfter?.id).toBe(id);
  });

  it("has a clock only on what they know, and never on the ground", () => {
    const random = seeded(3);
    let run = startRun(climber(), random);
    expect(run.asked.inkMs).toBeNull();
    let [timed, whole] = [0, 0];
    for (let i = 0; i < 60; i += 1) {
      const isIt = isKnown(run.climber, run.asked.sum.id);
      expect(run.asked.inkMs !== null).toBe(run.height > 0 && isIt);
      if (run.height > 0 && isIt) timed += 1;
      if (run.height > 0 && !isIt) whole += 1;
      // Up and down, to stay about where he is.
      run = { ...play(run, i % 3 !== 0, random), playedMs: 0, over: null };
    }
    expect(timed).toBeGreaterThan(20);
    expect(whole).toBeGreaterThan(5);
  });

  it("ends when the ink does, and the best is kept", () => {
    const random = seeded(4);
    let run = startRun(climber({ best: 2 }), random);
    while (run.top < 3 || run.asked.inkMs === null)
      run = play(run, true, random);
    const { id } = run.asked.sum;
    const before = run.climber.facts[id].ms!;
    const dry = runDry(run);
    expect(dry.over).toBe("dry");
    expect(dry.climber.best).toBe(dry.top);
    // More time for it next time, and it is still theirs.
    expect(dry.climber.facts[id].ms).toBeGreaterThan(before);
    expect(isKnown(dry.climber, id)).toBe(true);
    // A tap that comes too late changes nothing.
    expect(play(dry, true, random)).toBe(dry);
  });

  it("puts the right one in each place as often", () => {
    const places = climbs(steady(0.9, 2_000), 12, 5)
      .flatMap(({ path }) => path.slice(1))
      .reduce((all, slot) => ((all[slot] += 1), all), [0, 0, 0]);
    const total = places[0] + places[1] + places[2];
    for (const n of places) expect(n / total).toBeGreaterThan(0.26);
  });
});

describe("the ink", () => {
  const at = { height: 5, usual: 20, playedMs: 0 };
  const [id] = LADDER[0].ids;

  it("runs out sooner the higher he is", () => {
    const lasts = [1, 5, 10, 20].map((height) =>
      inkFor(climber(), id, { ...at, height })!
    );
    expect(lasts).toEqual([...lasts].sort((a, b) => b - a));
    expect(lasts[0]).toBeGreaterThan(5_000);
    expect(lasts[3]).toBeLessThan(2_000);
  });

  it("goes by how long this child takes", () => {
    const slow = climber({
      pace: 6_000,
      facts: { [id]: { right: 2, ms: 6_000, at: 0 } },
    });
    expect(inkFor(slow, id, at)).toBeGreaterThan(
      2 * inkFor(climber(), id, at)!
    );
    // And there is more when it has been going wrong.
    const muddled = climber({ recent: "0110101011" });
    expect(inkFor(muddled, id, at)).toBeGreaterThan(inkFor(climber(), id, at)!);
  });
});

describe("what they know", () => {
  it("is what they got right first time, twice", () => {
    const [id] = LADDER[2].ids;
    let it = climber();
    it = learn(it, id, true, 2_000);
    expect(isKnown(it, id)).toBe(false);
    it = learn(it, id, true, 2_000);
    expect(isKnown(it, id)).toBe(true);
    it = learn(it, id, false, 2_000);
    expect(isKnown(it, id)).toBe(false);
  });
});

describe("what was kept", () => {
  it("is taken as far as it makes sense", () => {
    for (const bad of [null, 3, "x", [], { facts: 4, hasSeen: null }]) {
      expect(mend(bad)).toEqual(newClimber());
    }
    const [id] = LADDER[0].ids;
    const it = mend({
      best: 12.4,
      rung: 99,
      isFound: true,
      pace: Number.NaN,
      recent: "10x",
      facts: {
        [id]: { right: 40, ms: -3, at: 2 },
        zoo: { right: 1 },
        __proto__: 1,
      },
    });
    expect(it).toMatchObject({ best: 12, rung: 12, recent: "" });
    expect(it.facts).toEqual({ [id]: { right: 9, ms: 400, at: 2 } });
    expect(mend(JSON.parse(JSON.stringify(climber())))).toEqual(climber());
  });
});

describe("the end", () => {
  const random = seeded(6);
  const end = (change: Partial<Run>, story: Partial<Run["story"]> = {}) => {
    const run = startRun(climber(), random);
    return endingOf({ ...run, ...change, story: { ...run.story, ...story } });
  };
  const sum = {
    id: "+7,8",
    rung: 2,
    a: 7,
    op: "+",
    b: 8,
    total: 15,
    answer: 15,
    isGap: false,
  } as const;

  it("says how high, and one true thing", () => {
    expect(end({ top: 14, line: 11 })).toMatchObject({
      title: "14 ledges up",
      words: "Past your line! It was at 11.",
      isBest: true,
    });
    const got = end({ top: 6, line: 11 }, { gotAfter: sum, hardest: sum });
    expect(got.words).toBe(
      "One got away from you, and then you got it: 7 + 8 = 15."
    );
    expect(got.aloud).toContain("7 plus 8 is 15");
    // Too many of these to have them all recorded.
    const big = end({ top: 6 }, { quickNow: { ...sum, id: "p7,8", a: 47 } });
    expect(big.words).toContain("47 + 8");
    expect(big.aloud).toBe(
      "6 ledges up. This one used to take you a while. Not today!"
    );
    expect(got.isBest).toBe(false);
    expect(end({ top: 1, line: 0 }).title).toBe("1 ledge up");
    expect(end({ top: 0, line: 0 }).words).toContain("They’ll come back");
  });

  it("never scolds, scores or compares, whatever happened", () => {
    const children: Child[] = [
      steady(0.6, 5_000),
      steady(0.95, 1_600),
      tapsAnything,
    ];
    for (const child of children) {
      for (const run of climbs(child, 25, 9)) {
        const { title, words, aloud, isBest } = endingOf(run);
        expect(`${title} ${words} ${aloud}`).not.toMatch(
          /try harder|point|coin|star\b|streak|%|percent|brother|sister|minute|\*|undefined|NaN|fail|wrong|lost/i
        );
        expect(isBest).toBe(run.line > 0 && run.top > run.line);
      }
    }
  });
});

/** Forty made-up children of each kind, with ten climbs each. */
const crowd = (child: Child) =>
  Array.from({ length: 40 }, (_, seed) => climbs(child, 10, seed + 1));

describe("whole climbs, played by bots", () => {
  const kinds: [string, Child, [number, number]][] = [
    ["60%, slow", steady(0.6, 5_500), [3, 9]],
    ["60%, quick", steady(0.6, 1_800), [5, 15]],
    ["85%, slow", steady(0.85, 5_500), [6, 12]],
    ["85%, quick", steady(0.85, 1_800), [12, 21]],
    ["95%, slow", steady(0.95, 5_500), [6, 12]],
    ["95%, quick", steady(0.95, 1_600), [16, 26]],
    ["about six", upTo(1, 4_000), [8, 15]],
    ["about nine", upTo(8, 2_600), [9, 17]],
  ];

  it.each(kinds)(
    "a child who is %s has a good climb",
    (_, child, [low, high]) => {
      const all = crowd(child)
        .map((runs) => runs.slice(1))
        .flat();
      const times = all.map(({ playedMs }) => playedMs / 1_000);
      expect(middle(times)).toBeGreaterThan(65);
      expect(middle(times)).toBeLessThan(120);
      expect(
        times.filter((s) => s > 40 && s < 135).length / all.length
      ).toBeGreaterThan(0.93);
      const height = middle(all.map(({ top }) => top));
      expect(height).toBeGreaterThanOrEqual(low);
      expect(height).toBeLessThanOrEqual(high);
    }
  );

  it("finds a child’s place at once, and settles near it", () => {
    for (const [rung, child] of [
      [1, upTo(1, 4_000)],
      [8, upTo(8, 2_600)],
    ] as const) {
      const all = crowd(child);
      const first = all.map(([run]) => run.climber);
      expect(first.every(({ isFound }) => isFound)).toBe(true);
      expect(
        Math.abs(middle(first.map((one) => one.rung)) - rung)
      ).toBeLessThanOrEqual(1);
      const last = all.map((runs) => runs[9].climber.rung);
      expect(
        last.filter((at) => Math.abs(at - rung) <= 2).length
      ).toBeGreaterThan(34);
    }
  });

  it("goes well about 85 times in a hundred, at any level", () => {
    for (const child of [upTo(1, 4_000), upTo(5, 3_000), upTo(8, 2_600)]) {
      const right = crowd(child)
        .flatMap((runs) => runs.slice(2))
        .filter(({ climber: { recent } }) => recent.length > 9)
        .map(
          ({ climber: { recent } }) =>
            recent.replace(/0/g, "").length / recent.length
        );
      expect(average(right)).toBeGreaterThan(0.8);
      expect(average(right)).toBeLessThan(0.93);
    }
  });

  it("is mostly ended by the ink, and a line is there to be passed", () => {
    const learner: Child = { ...upTo(8, 3_000), isLearning: true };
    const all = crowd(learner).map((runs) => runs.slice(1));
    const flat = all.flat();
    expect(
      flat.filter(({ over }) => over === "dry").length / flat.length
    ).toBeGreaterThan(0.85);
    const passed = all.map(
      (runs) => runs.filter((run) => run.top > run.line).length
    );
    expect(average(passed)).toBeGreaterThan(1.5);
  });

  it("gets nobody anywhere to tap at random", () => {
    const all = crowd(tapsAnything).flat();
    expect(average(all.map(({ top }) => top))).toBeLessThan(4.5);
    const low = all.filter(({ climber: { rung } }) => rung <= 2);
    expect(low.length / all.length).toBeGreaterThan(0.95);
    // It still ends.
    expect(all.every(({ over }) => over !== null)).toBe(true);
  });

  it("deals mostly what they know", () => {
    const random = seeded(12);
    let run = startRun(climber(), random);
    let known = 0;
    for (let i = 0; i < 200; i += 1) {
      if (isKnown(run.climber, run.asked.sum.id)) known += 1;
      run = { ...play(run, i % 8 !== 0, random), playedMs: 0, over: null };
    }
    expect(known / 200).toBeGreaterThan(0.6);
    expect(known / 200).toBeLessThan(0.9);
  });
});
