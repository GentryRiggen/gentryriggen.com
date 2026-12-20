import { NO_LOG } from "../battle/battleLog";
import { legalActions } from "../battle/engine";
import { IRON_LINE, RATTLE_RUSH } from "../deck/presets";
import { duelMatch } from "../duel/match";
import { HOUSE_PILOTS, houseFoe } from "../duel/house";
import { drillMatch } from "../drills/drills";
import { startMatch } from "../match";
import { canChangeDeck, rankedFoe, withMatchupDeck } from "../matchupDeck";
import { RANK, opponentFor, rankedAt } from "../ranked/ranks";
import { turnToRetry } from "../retry";
import { withAction } from "../telemetry/codec";
import type { SaveData } from "../save";
import { veteranSave } from "../testing/saves";

const SEED = 4242;

/** A veteran at the ranked matchup with slot 0 (Rattle Rush). */
function atRankedMatchup(save: SaveData = veteranSave()): SaveData {
  const { id, foe } = rankedFoe(save);
  return {
    ...save,
    selectedDeck: 0,
    match: startMatch(
      SEED,
      id,
      0,
      save.decks[0].cards,
      save.decks[0].faction,
      "ranked",
      foe
    ),
  };
}

describe("changing deck at the matchup (0.82.0)", () => {
  it("Practice: the same commander and seed, your new deck, now selected", () => {
    const save = veteranSave();
    const before: SaveData = {
      ...save,
      match: startMatch(SEED, "kessra", 0, RATTLE_RUSH.cards, "rattlers"),
    };
    const after = withMatchupDeck(before, 1)!;
    expect(after.selectedDeck).toBe(1);
    expect(after.match).toMatchObject({
      commander: "kessra",
      slot: 1,
      mode: "practice",
    });
    expect(after.match!.battle.seed).toBe(SEED);
    expect(after.match!.decks.player).toEqual([...IRON_LINE.cards]);
    expect(after.match!.battle.sides.player.faction).toBe("brass");
  });

  it("deals a fresh battle: no log carried over, its first turn noted", () => {
    const save = veteranSave();
    const dealt = startMatch(SEED, "kessra", 0, RATTLE_RUSH.cards, "rattlers");
    // A log from the old deal (nothing moved yet) must not follow the new one.
    const before: SaveData = { ...save, match: { ...dealt, log: NO_LOG } };
    const after = withMatchupDeck(before, 1)!.match!;
    expect(after.log).toBeUndefined();
    // Practice can go back to a turn: the new battle's first is noted.
    expect(after.turns).toEqual({ start: after.battle, worst: null, cost: 0 });
    // ...and a loss later finds it (no stale battle from the old deck).
    const lost = {
      ...after,
      battle: { ...after.battle, winner: "enemy" as const },
      turns: { ...after.turns!, worst: after.battle, cost: 3 },
    };
    expect(turnToRetry(lost)?.sides.player.faction).toBe("brass");

    // Ranked never keeps turns, nor a log.
    const ranked = withMatchupDeck(atRankedMatchup(), 1)!.match!;
    expect(ranked.turns).toBeUndefined();
    expect(ranked.log).toBeUndefined();
  });

  it("ranked: the new deck's ladder, and the opponent its rank meets", () => {
    const save = veteranSave();
    // Brass is at Captain: the bag's faction sends one of its two from
    // Captain up.
    const climbed: SaveData = {
      ...save,
      career: {
        ...save.career,
        ladders: { ...save.career.ladders, brass: rankedAt(RANK.captain) },
      },
    };
    const before = atRankedMatchup(climbed);
    const bagFaction = climbed.career.bag[0];
    expect(before.match!.ladder).toBe("rattlers");
    const after = withMatchupDeck(before, "brass")!;
    expect(after.selectedDeck).toBe("brass");
    expect(after.match).toMatchObject({
      mode: "ranked",
      ladder: "brass",
      slot: "brass",
      commander: opponentFor(bagFaction, RANK.captain, climbed.vs),
    });
    expect(after.match!.commander).not.toBe(before.match!.commander);
    expect(after.match!.battle.seed).toBe(SEED);
    // Exactly what Fight would have built with that deck selected.
    const { id, foe } = rankedFoe(after);
    expect(after.match!.commander).toBe(id);
    expect(after.match!.noise).toBe(foe.noise);
  });

  it("a duel: the same shared deck and seed, so the record stays tied", () => {
    const foe = houseFoe(HOUSE_PILOTS[0], RANK.corporal);
    const save = veteranSave();
    const before: SaveData = {
      ...save,
      match: duelMatch(SEED, 0, RATTLE_RUSH.cards, "rattlers", foe),
    };
    const after = withMatchupDeck(before, 1, foe)!;
    expect(after.match).toEqual(
      duelMatch(SEED, 1, IRON_LINE.cards, "brass", foe)
    );
    expect(after.selectedDeck).toBe(1);
  });

  it("never in training, once anyone has moved, or to a deck that can't play", () => {
    const save = veteranSave();
    const training: SaveData = {
      ...save,
      match: drillMatch(SEED, 0, "rattlers", { stage: "problem" }),
    };
    expect(canChangeDeck(training.match)).toBe(false);
    expect(withMatchupDeck(training, 1)).toBeNull();

    const ranked = atRankedMatchup();
    const begun: SaveData = {
      ...ranked,
      match: {
        ...ranked.match!,
        battle: { ...ranked.match!.battle, round: 2 },
      },
    };
    expect(canChangeDeck(begun.match)).toBe(false);
    expect(withMatchupDeck(begun, 1)).toBeNull();

    // An order played on the first turn leaves the board empty, but the
    // move is logged: the battle has started.
    const { battle } = ranked.match!;
    const ordered: SaveData = {
      ...ranked,
      match: {
        ...ranked.match!,
        log: { ...NO_LOG, acts: withAction("", legalActions(battle)[0]) },
      },
    };
    expect(ordered.match!.log!.acts).not.toBe("");
    expect(canChangeDeck(ordered.match)).toBe(false);
    expect(withMatchupDeck(ordered, 1)).toBeNull();

    const broken: SaveData = {
      ...ranked,
      decks: ranked.decks.map((d, i) =>
        i === 1 ? { ...d, cards: d.cards.slice(1) } : d
      ),
    };
    expect(withMatchupDeck(broken, 1)).toBeNull();
    expect(withMatchupDeck({ ...ranked, match: null }, 1)).toBeNull();
  });
});
