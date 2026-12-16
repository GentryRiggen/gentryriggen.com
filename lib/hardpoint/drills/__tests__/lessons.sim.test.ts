/**
 * Does training teach? (0.49.0, sims lane.) Every lesson, for every faction
 * you may train as, played by bots:
 *
 * - a careless player loses the first fight and the rematch at least 60% of
 *   the time, even with the answer bolted on;
 * - a sensible one wins the rematch at least 65% of the time with it, and
 *   at least 25 points less with the wrong card;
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
import { type BotKind, playDrills, playMatch } from "../testing/harness";

const GAMES = 400;
const CASES = FACTION_IDS.flatMap((faction) =>
  LESSONS.map((lesson, index) => ({ faction, index, name: lesson.name }))
);

const answersBefore = (faction: FactionId, index: number): CardId[][] =>
  LESSONS.slice(0, index).map((l) => [l.salvage[faction].answer]);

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

  it("beats the careless, and the answer turns it around", () => {
    const first = { salvage: before };
    const careless = playDrills(index, faction, "careless", first, GAMES);
    expect(careless.wins).toBeLessThanOrEqual(0.4);
    expect(rematch(answer, "careless").wins).toBeLessThanOrEqual(0.4);

    const right = rematch(answer, "sensible");
    expect(right.wins).toBeGreaterThanOrEqual(0.65);
    expect(right.rounds).toBeLessThanOrEqual(12);
    const others = wreckage(faction, before, index).filter(
      (id) => id !== answer
    );
    const wins = others.map((id) => rematch(id, "sensible").wins);
    expect(Math.min(...wins)).toBeLessThanOrEqual(right.wins - 0.25);
    // And nothing beside it does better.
    expect(Math.max(...wins)).toBeLessThan(right.wins);
  });

  it("its last fight can be won, and not by being careless", () => {
    const fight = {
      stage: "twist" as const,
      salvage: [...before, [answer]],
    };
    const sensible = playDrills(index, faction, "sensible", fight, GAMES);
    expect(sensible.wins).toBeGreaterThanOrEqual(0.5);
    expect(
      playDrills(index, faction, "careless", fight, GAMES).wins
    ).toBeLessThanOrEqual(0.45);
  });
});

it("switching sides is a treat: good to be a ghost, still a fight", () => {
  const play = (kind: BotKind) =>
    playDrills(LESSONS.length - 1, "brass", kind, { stage: "switch" }, GAMES);
  const sensible = play("sensible");
  expect(sensible.wins).toBeGreaterThanOrEqual(0.75);
  expect(sensible.rounds).toBeLessThanOrEqual(12);
  expect(play("careless").wins).toBeLessThanOrEqual(0.6);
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
