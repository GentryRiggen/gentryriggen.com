/**
 * Does training teach, and is it fair? (Sims lane; even since 0.52.0.)
 * Every lesson, for every faction you may train as, played by bots:
 *
 * - their board fills at about the pace yours does: never a crowd before
 *   you have put down two;
 * - the first fight is hard and can be won;
 * - a sensible player wins the rematch at least 60% of the time with the
 *   answer, more than with any other card and well over the worst one;
 * - a whole run is short, and even the careless one gets through in the
 *   end, since each loss in a row shifts the odds (EASING).
 *
 * When one fails after a card or rule change, search for a new setup in
 * ../lessons.ts; don't loosen the numbers.
 */

import { FACTION_IDS } from "../../battle/factions";
import type { CardId, FactionId } from "../../battle/types";
import { nextDrillMatch, wreckage } from "../drills";
import { LESSONS } from "../lessons";
import {
  type DrillProgress,
  NO_DRILLS,
  afterFight,
  isGraduated,
  salvagedIn,
  withSalvage,
} from "../progress";
import {
  type BotKind,
  type TrainingResult,
  playDrills,
  playMatch,
} from "../testing/harness";

const GAMES = 400;
const CASES = FACTION_IDS.flatMap((faction) =>
  LESSONS.map((lesson, index) => ({ faction, index, name: lesson.name }))
);

const answersBefore = (faction: FactionId, index: number): CardId[][] =>
  LESSONS.slice(0, index).map((l) => [l.salvage[faction].answer]);

/** Their board against yours, at the end of each of the first rounds. */
const MAX_THEIRS = [2, 3.3, 4.1, 4.8];
const MAX_LEAD = [1, 1.8, 2.3, 2.6];

function isFair({ standing }: TrainingResult) {
  standing.forEach(({ yours, theirs }, i) => {
    expect(theirs).toBeLessThanOrEqual(MAX_THEIRS[i]);
    expect(theirs - yours).toBeLessThanOrEqual(MAX_LEAD[i]);
  });
}

describe.each(CASES)("$name as $faction", ({ faction, index }) => {
  const before = answersBefore(faction, index);
  const { answer } = LESSONS[index].salvage[faction];
  const rematch = (card: CardId, kind: BotKind) =>
    playDrills(
      index,
      faction,
      kind,
      { stage: "rematch", salvage: [...before, [card]] },
      GAMES
    );

  it("is a hard fight, and the answer turns it around", () => {
    const first = { salvage: before };
    const plain = playDrills(index, faction, "sensible", first, GAMES);
    expect(plain.wins).toBeGreaterThanOrEqual(0.35);
    expect(plain.wins).toBeLessThanOrEqual(0.75);
    isFair(plain);

    const right = rematch(answer, "sensible");
    expect(right.wins).toBeGreaterThanOrEqual(0.6);
    expect(right.rounds).toBeLessThanOrEqual(13);
    const others = wreckage(faction, before, index).filter(
      (id) => id !== answer
    );
    const wins = others.map((id) => rematch(id, "sensible").wins);
    expect(Math.min(...wins)).toBeLessThanOrEqual(right.wins - 0.2);
    // And nothing beside it does better.
    expect(Math.max(...wins)).toBeLessThan(right.wins);
  });

  it("its last fight can be won", () => {
    const fight = {
      stage: "twist" as const,
      salvage: [...before, [answer]],
    };
    const sensible = playDrills(index, faction, "sensible", fight, GAMES);
    expect(sensible.wins).toBeGreaterThanOrEqual(0.55);
    isFair(sensible);
  });
});

it("switching sides is a treat: good to be a ghost, still a fight", () => {
  const play = (kind: BotKind) =>
    playDrills(LESSONS.length - 1, "brass", kind, { stage: "switch" }, GAMES);
  const sensible = play("sensible");
  expect(sensible.wins).toBeGreaterThanOrEqual(0.75);
  expect(sensible.rounds).toBeLessThanOrEqual(12);
  expect(play("careless").wins).toBeLessThanOrEqual(0.65);
  isFair(sensible);
  expect(play("passive").wins).toBe(0);
});

describe.each(FACTION_IDS)("a whole training as %s", (faction) => {
  /** Plays training to its end, picking cards by `pick`. */
  function train(
    kind: BotKind,
    seed: number,
    pick: (cards: CardId[], had: readonly CardId[], index: number) => CardId
  ) {
    let p: DrillProgress = NO_DRILLS;
    let fights = 0;
    let rounds = 0;
    let longest = 0;
    while (!isGraduated(p) && fights < 200) {
      const end = playMatch(
        nextDrillMatch(seed * 1000 + fights, p, faction),
        kind
      );
      fights += 1;
      rounds += end.round;
      longest = Math.max(longest, p.losses + 1);
      p = afterFight(p, p.cleared, p.stage, end.winner === "player");
      if (p.isPicking) {
        const cards = wreckage(faction, p.salvage, p.cleared);
        p = withSalvage(p, pick(cards, salvagedIn(p, p.cleared), p.cleared));
      }
    }
    return { fights, rounds, longest, isDone: isGraduated(p) };
  }

  it("is short, and nobody is ever stuck", () => {
    const runs = Array.from({ length: 30 }, (_, i) =>
      train(
        "sensible",
        i + 1,
        (_c, _h, at) => LESSONS[at].salvage[faction].answer
      )
    );
    const mean = (of: (run: (typeof runs)[number]) => number) =>
      runs.reduce((sum, run) => sum + of(run), 0) / runs.length;
    expect(runs.every((run) => run.isDone)).toBe(true);
    // Three fights a lesson, switching sides and Graduation is 14: a few more on a bad day.
    expect(mean((run) => run.fights)).toBeLessThanOrEqual(20);
    expect(mean((run) => run.rounds)).toBeLessThanOrEqual(150);

    // The two who never learn, taking whatever they haven't got yet.
    for (const kind of ["careless", "simple"] as const) {
      for (let seed = 1; seed <= 15; seed += 1) {
        const run = train(
          kind,
          seed,
          (cards, had) => cards.find((id) => !had.includes(id)) ?? cards[0]
        );
        expect(run.isDone).toBe(true);
        expect(run.fights).toBeLessThanOrEqual(80);
        // And no one fight goes on and on.
        expect(run.longest).toBeLessThanOrEqual(10);
      }
    }
  });
});
