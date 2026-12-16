import { cardDef, isInPool } from "../../battle/cards";
import { apply } from "../../battle/engine";
import { FACTION_IDS } from "../../battle/factions";
import type { CardId, FactionId } from "../../battle/types";
import { STARTER_BY_FACTION } from "../../deck/presets";
import { emptySave, parseMatch, withFirstFaction } from "../../save";
import {
  DRILL_COUNT,
  DRILL_IDS,
  EASING,
  LESSON_COUNT,
  drillMatch,
  drillTitle,
  easedDeck,
  easedHulls,
  fightTitle,
  nextDrillMatch,
  trainingDeck,
  wornFight,
  wreckage,
} from "../drills";
import { GRADUATION_SCRAP, finishDrill } from "../finish";
import { DRILL_LINES, drillLine } from "../leaderLines";
import { LESSONS, PLAIN_DECK, SWITCHED } from "../lessons";
import {
  type DrillProgress,
  NO_DRILLS,
  STAGES,
  afterFight,
  isGraduated,
  isTrainingOver,
  nextDrill,
  stagesOf,
  withSalvage,
} from "../progress";
import { playDrills } from "../testing/harness";

const LESSON_INDEXES = LESSONS.map((_, i) => i);

/** Every way through the wreckages before lesson `index`. */
function histories(faction: FactionId, index: number): CardId[][][] {
  if (index === 0) return [[]];
  return histories(faction, index - 1).flatMap((before) => {
    const cards = wreckage(faction, before, index - 1);
    const picks = cards.flatMap((a) => [
      [a],
      ...cards.filter((b) => b !== a).map((b) => [b, a]),
    ]);
    // All three, if you lost twice.
    return [...picks, [...cards]].map((pick) => [...before, pick]);
  });
}

describe("the lessons", () => {
  it("are four, then Graduation", () => {
    expect(LESSON_COUNT).toBe(4);
    expect(DRILL_COUNT).toBe(5);
    expect(DRILL_IDS[DRILL_COUNT - 1]).toBe("graduation");
    expect(drillTitle(1)).toBe("Lesson 2: The Wall");
    expect(fightTitle(1, "problem")).toBe("Lesson 2: The Wall");
    expect(fightTitle(1, "twist")).toBe("The Wall: new plan");
    expect(drillTitle(4)).toBe("Graduation");
    expect(fightTitle(4)).toBe("Graduation");
  });

  it.each(FACTION_IDS)("%s may play every card it is given or offered", (f) => {
    const answers = LESSONS.map((l) => l.salvage[f].answer);
    expect(new Set(answers).size).toBe(LESSON_COUNT);
    for (const id of PLAIN_DECK[f]) {
      expect(isInPool(id, f)).toBe(true);
      // You start without any of the answers.
      expect(answers).not.toContain(id);
    }
    for (const { salvage } of LESSONS) {
      const { answer, others } = salvage[f];
      for (const id of [answer, ...others]) expect(isInPool(id, f)).toBe(true);
      // A later lesson's answer is never a spare in this one.
      for (const id of others) expect(answers).not.toContain(id);
    }
  });

  it.each(FACTION_IDS)(
    "%s finds three different cards in every wreckage, whatever it took before",
    (f) => {
      for (const index of LESSON_INDEXES) {
        for (const salvage of histories(f, index)) {
          const cards = wreckage(f, salvage, index);
          expect(new Set(cards).size).toBe(3);
          expect(cards).toContain(LESSONS[index].salvage[f].answer);
          for (const id of cards) expect(salvage.flat()).not.toContain(id);
          // The same three after another lost rematch.
          expect(wreckage(f, [...salvage, [cards[0]]], index)).toEqual(cards);
        }
      }
    }
  );

  it("the answer isn't always in the same place", () => {
    const places = FACTION_IDS.flatMap((f) =>
      LESSON_INDEXES.map((i) =>
        wreckage(f, [], i).indexOf(LESSONS[i].salvage[f].answer)
      )
    );
    expect(new Set(places)).toEqual(new Set([0, 1, 2]));
  });

  it("your deck grows by what you pull out, and no pick is lost", () => {
    const plain = PLAIN_DECK.brass.length;
    const deck = trainingDeck("brass", [["flare", "mortar"], ["barrage"]], 1);
    expect(deck).toHaveLength(plain + 5);
    const count = (id: CardId) => deck.filter((c) => c === id).length;
    expect([count("flare"), count("mortar"), count("barrage")]).toEqual([
      1, 2, 2,
    ]);
  });

  it("a rematch has the bolted card in the first hand, its twin in the next", () => {
    for (const f of FACTION_IDS) {
      for (let seed = 1; seed <= 20; seed += 1) {
        const { answer } = LESSONS[1].salvage[f];
        const { battle } = drillMatch(seed, 1, f, {
          stage: "rematch",
          salvage: [["flare"], [answer]],
        });
        const { hand, deck } = battle.sides.player;
        expect(hand.map((c) => c.unit)).toContain(answer);
        expect(
          [...hand, ...deck.slice(0, 4)].filter((c) => c.unit === answer)
        ).toHaveLength(2);
      }
    }
  });

  it("Graduation is your whole starter against your nemesis's lieutenant", () => {
    const match = drillMatch(5, LESSON_COUNT, "brass");
    expect(match).toMatchObject({ mode: "drill", drill: LESSON_COUNT });
    // Overwatch counters Brass: Colonel Harrow.
    expect(match.commander).toBe("harrow");
    expect([...match.decks.player].sort()).toEqual(
      [...STARTER_BY_FACTION.brass.cards].sort()
    );
    expect(match.decks.enemy.every((id) => isInPool(id, "overwatch"))).toBe(
      true
    );
  });

  it("both sides start even: no mechs standing, the same cards and power", () => {
    for (const f of FACTION_IDS) {
      for (let index = 0; index < DRILL_COUNT; index += 1) {
        const stages = index < LESSON_COUNT ? stagesOf(index) : [undefined];
        for (const stage of stages) {
          const { battle } = drillMatch(3, index, f, { stage });
          const { player, enemy } = battle.sides;
          expect([...player.board, ...enemy.board].some(Boolean)).toBe(false);
          expect(enemy.hand).toHaveLength(player.hand.length);
          const theirs = apply(battle, { type: "end" }).state.sides.enemy;
          expect(theirs.maxPower).toBe(player.maxPower);
          // It lasts through a reload, when you close the game on turn one.
          const saved = parseMatch(
            JSON.parse(JSON.stringify(drillMatch(3, index, f, { stage })))
          );
          expect(saved?.battle).toEqual(battle);
        }
      }
    }
  });

  it("your first hand spends all of your first turn's power on mechs", () => {
    for (const f of FACTION_IDS) {
      for (let seed = 1; seed <= 30; seed += 1) {
        const { hand } = drillMatch(seed, 0, f).battle.sides.player;
        const costs = hand
          .map((c) => cardDef(c.unit))
          .filter((def) => def.kind === "mech")
          .map((def) => def.cost);
        const ones = costs.filter((cost) => cost === 1).length;
        expect(costs.includes(2) || ones >= 2).toBe(true);
      }
    }
  });

  it("doing nothing never wins", () => {
    for (const f of FACTION_IDS) {
      for (const index of LESSON_INDEXES) {
        const salvage = LESSONS.map((l) => [l.salvage[f].answer]);
        for (const stage of STAGES) {
          const fight = { stage, salvage };
          expect(playDrills(index, f, "passive", fight, 3).wins).toBe(0);
        }
      }
      expect(playDrills(LESSON_COUNT, f, "passive", {}, 3).wins).toBe(0);
    }
  });

  it("taunts and leader lines are short, and never say what to do", () => {
    const telling =
      /\b(attack|flare|scan|lane \d|guard|bombard|should|try|use|play)\b/i;
    expect(SWITCHED.taunt).not.toMatch(telling);
    expect(SWITCHED.taunt.length).toBeLessThanOrEqual(60);
    for (const { taunts } of LESSONS) {
      expect(new Set(Object.values(taunts)).size).toBe(STAGES.length - 1);
      for (const taunt of Object.values(taunts)) {
        expect(taunt.length).toBeLessThanOrEqual(60);
        expect(taunt).not.toMatch(telling);
      }
    }
    for (const faction of FACTION_IDS) {
      const lines = DRILL_LINES[faction];
      expect(lines.before).toHaveLength(DRILL_COUNT);
      for (const line of [...lines.before, lines.graduated]) {
        expect(line.length).toBeLessThanOrEqual(60);
        expect(line).not.toMatch(/\b(attack|flare|lane|guard|bombard)\b/i);
      }
      expect(drillLine(faction, DRILL_COUNT)).toBe(lines.graduated);
    }
  });
});

describe("going through a lesson", () => {
  const lose = (p: DrillProgress) => afterFight(p, p.cleared, p.stage, false);
  const win = (p: DrillProgress) => afterFight(p, p.cleared, p.stage, true);

  it("lose, salvage, rematch, twist, next lesson", () => {
    let p = lose(NO_DRILLS);
    expect(p).toMatchObject({ cleared: 0, stage: "rematch", isPicking: true });
    // Nothing happens until you have picked.
    expect(win(p)).toBe(p);
    p = withSalvage(p, "flare");
    expect(p).toMatchObject({ isPicking: false, salvage: [["flare"]] });
    expect(withSalvage(p, "mortar")).toBe(p);
    p = lose(p);
    expect(p).toMatchObject({ stage: "rematch", isPicking: true, losses: 1 });
    p = withSalvage(p, "mortar");
    expect(p.salvage).toEqual([["flare", "mortar"]]);
    p = win(p);
    expect(p).toMatchObject({ stage: "twist", isPicking: false, losses: 0 });
    p = lose(p);
    expect(p).toMatchObject({ stage: "twist", isPicking: false, losses: 1 });
    p = win(p);
    expect(p).toMatchObject({ cleared: 1, stage: "problem", losses: 0 });
    expect(p.salvage).toEqual([["flare", "mortar"]]);
  });

  it("winning the first fight goes on to the twist, with a card", () => {
    const p = win(NO_DRILLS);
    expect(p).toMatchObject({ stage: "twist", isPicking: true });
  });

  it("ends at Graduation, as often as it takes", () => {
    let p: DrillProgress = { ...NO_DRILLS, cleared: LESSON_COUNT };
    p = lose(lose(p));
    expect(p).toMatchObject({ cleared: LESSON_COUNT, losses: 2 });
    p = win(p);
    expect(isGraduated(p)).toBe(true);
    expect(isTrainingOver(p)).toBe(true);
    expect(nextDrill(p)).toBe(DRILL_COUNT - 1);
  });

  it("another fight than the next one changes nothing", () => {
    const p = { ...NO_DRILLS, cleared: 2 };
    expect(afterFight(p, 0, "problem", true)).toBe(p);
    expect(afterFight(p, 2, "twist", true)).toBe(p);
  });

  it("skipping ends training without graduating", () => {
    const p = { ...NO_DRILLS, skipped: true };
    expect(isTrainingOver(p)).toBe(true);
    expect(isGraduated(p)).toBe(false);
  });

  it("from the second loss in a row, the odds shift your way", () => {
    const fight = { yourHull: 10, theirHull: 9 };
    const whole = { yours: 10, theirs: 9 };
    expect(easedHulls(fight, 0)).toEqual(whole);
    expect(easedHulls(fight, 1)).toEqual(whole);
    expect(easedHulls(fight, 2)).toEqual({ yours: 13, theirs: 7 });
    expect(easedHulls(fight, 50)).toEqual({
      yours: 10 + EASING.maxPlate,
      theirs: EASING.minHull,
    });
    const p: DrillProgress = { ...NO_DRILLS, stage: "twist", losses: 2 };
    const { player, enemy } = nextDrillMatch(1, p, "quiet").battle.sides;
    expect(wornFight(p, "quiet")).toEqual({
      yours: player.walker,
      theirs: enemy.walker,
      cards: null,
    });
    expect(wornFight({ ...p, losses: 1 }, "quiet")).toBeNull();
  });
});

describe("a fight that keeps beating you", () => {
  it("runs out of mechs after the second loss, the commonest first", () => {
    const deck = ["brawler", "militia", "militia", "militia", "scout"] as const;
    expect(easedDeck({ deck }, 2)).toEqual(deck);
    expect(easedDeck({ deck }, 3)).toEqual(["militia", "scout"]);
    expect(easedDeck({ deck }, 9)).toHaveLength(EASING.minCards);
  });

  it("is said on the path, and is what you then fight", () => {
    const p: DrillProgress = { ...NO_DRILLS, stage: "twist", losses: 30 };
    expect(wornFight(p, "brass")?.cards).toBe(EASING.minCards);
    const match = nextDrillMatch(1, p, "brass");
    expect(match.decks.enemy).toHaveLength(EASING.minCards);
    // And it survives a reload.
    const saved = parseMatch(JSON.parse(JSON.stringify(match)));
    expect(saved?.battle).toEqual(match.battle);
  });
});

describe("switching sides", () => {
  const last = LESSONS.length - 1;

  it("comes after the last lesson's twist, and only there", () => {
    const won = afterFight(
      { ...NO_DRILLS, cleared: last, stage: "twist", losses: 2 },
      last,
      "twist",
      true
    );
    expect(won).toMatchObject({ cleared: last, stage: "switch", losses: 0 });
    expect(afterFight(won, last, "switch", false)).toMatchObject({
      stage: "switch",
      losses: 1,
    });
    expect(afterFight(won, last, "switch", true)).toMatchObject({
      cleared: LESSONS.length,
      stage: "problem",
    });
    expect(
      afterFight({ ...NO_DRILLS, stage: "twist" }, 0, "twist", true)
    ).toMatchObject({ cleared: 1, stage: "problem" });
  });

  it("puts you in the ghosts' seat, whoever you train as", () => {
    const { battle, decks } = drillMatch(1, last, "brass", { stage: "switch" });
    expect(battle.sides.player.faction).toBe("quiet");
    expect(battle.sides.enemy.faction).toBeNull();
    expect([...decks.player].sort()).toEqual([...SWITCHED.yours].sort());
  });
});

describe("finishing a fight", () => {
  const trainee = (drills: Partial<DrillProgress>) => {
    const progress = { ...NO_DRILLS, ...drills };
    return {
      ...withFirstFaction(emptySave(), "brass", () => 0.1),
      drills: progress,
      match: nextDrillMatch(1, progress, "brass"),
    };
  };

  it("moves you along and counts nowhere else", () => {
    const save = trainee({ stage: "twist", salvage: [["mortar"]] });
    const { save: after, isGraduation, scrap } = finishDrill(save, true);
    expect(after.drills.cleared).toBe(1);
    expect(after.match).toBeNull();
    expect(after.stats).toEqual(save.stats);
    expect(after.career).toEqual(save.career);
    expect(after.trees).toEqual(save.trees);
    expect([isGraduation, scrap]).toEqual([false, 0]);
  });

  it("the first Graduation pays your first Scrap, once", () => {
    const first = finishDrill(trainee({ cleared: LESSON_COUNT }), true);
    expect(first.isGraduation).toBe(true);
    expect(first.save.trees.brass.scrap).toBe(GRADUATION_SCRAP);
    expect(first.save.drills.cleared).toBe(DRILL_COUNT);
    const again = finishDrill(
      { ...first.save, match: drillMatch(2, LESSON_COUNT, "brass") },
      true
    );
    expect(again.scrap).toBe(0);
    expect(again.save.trees.brass.scrap).toBe(GRADUATION_SCRAP);
  });
});
