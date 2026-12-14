import { FACTION_IDS } from "../../battle/factions";
import { STARTER_BY_FACTION } from "../../deck/presets";
import {
  DRILLS,
  DRILL_COUNT,
  DRILL_RULES,
  drillMatch,
  drillTitle,
} from "../drills";
import { emptySave, withFirstFaction } from "../../save";
import { GRADUATION_SCRAP, finishDrill } from "../finish";
import { DRILL_LINES, drillLine } from "../leaderLines";
import {
  NO_DRILLS,
  isGraduated,
  isTrainingOver,
  nextDrill,
  withDrillWon,
} from "../progress";
import { passiveBot, playDrill, sensibleBot } from "../testing/harness";

const SCRIPTED = DRILLS.map((d, i) => i).filter((i) => DRILLS[i].script);

describe("the Proving Grounds", () => {
  it("has six drills, Graduation last", () => {
    expect(DRILL_COUNT).toBe(6);
    expect(DRILLS[5].id).toBe("graduation");
    expect(drillTitle(1)).toBe("Drill 2: Open Door");
  });

  it.each(SCRIPTED)("drill %i is a short scripted fight", (index) => {
    for (const faction of FACTION_IDS) {
      const { battle, decks } = drillMatch(3, index, faction);
      expect(battle.sides.enemy.walkerMax).toBe(DRILL_RULES.enemyWalker);
      expect(battle.sides.enemy.faction).toBeNull();
      expect(battle.sides.player.faction).toBe(faction);
      // Dealt in the scripted order, whatever the seed.
      const dealt = [
        ...battle.sides.enemy.hand.map((c) => c.unit),
        ...battle.sides.enemy.deck.map((c) => c.unit),
      ];
      expect(dealt).toEqual(decks.enemy);
      expect(
        drillMatch(99, index, faction).battle.sides.player.hand.map(
          (c) => c.unit
        )
      ).toEqual(battle.sides.player.hand.map((c) => c.unit));
    }
  });

  it.each(SCRIPTED)(
    "a sensible player wins drill %i, every faction",
    (index) => {
      for (const faction of FACTION_IDS) {
        expect(playDrill(index, faction, sensibleBot).winner).toBe("player");
      }
    }
  );

  it.each(SCRIPTED)("doing nothing loses drill %i", (index) => {
    for (const faction of FACTION_IDS) {
      expect(playDrill(index, faction, passiveBot).winner).toBe("enemy");
    }
  });

  it("Graduation is your starter against your nemesis's lieutenant", () => {
    const match = drillMatch(5, 5, "brass");
    expect(match.mode).toBe("drill");
    expect(match.drill).toBe(5);
    // Overwatch counters Brass: Colonel Harrow.
    expect(match.commander).toBe("harrow");
    expect(match.decks.player).toEqual([...STARTER_BY_FACTION.brass.cards]);
    // Cut to a Recruit's par, C1: the same as Overwatch's starter.
    expect([...match.decks.enemy].sort()).toEqual(
      [...STARTER_BY_FACTION.overwatch.cards].sort()
    );
    expect(match.battle.sides.enemy.walkerMax).toBe(
      DRILL_RULES.graduationWalker
    );
  });

  it("a sensible player graduates within a few tries", () => {
    for (const faction of FACTION_IDS) {
      let wins = 0;
      for (let seed = 1; seed <= 20; seed += 1) {
        if (playDrill(5, faction, sensibleBot, seed).winner === "player") {
          wins += 1;
        }
      }
      // At least half: three tries win about nine times in ten.
      expect(wins).toBeGreaterThanOrEqual(10);
    }
  });

  it("taunts and leader lines are short, and never say what to do", () => {
    for (const drill of DRILLS.filter((d) => d.taunt)) {
      expect(drill.taunt.length).toBeLessThanOrEqual(60);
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

describe("drill progress", () => {
  it("opens the drills in order and ends at Graduation", () => {
    let p = NO_DRILLS;
    expect(nextDrill(p)).toBe(0);
    p = withDrillWon(p, 0);
    expect(nextDrill(p)).toBe(1);
    // Replaying an old drill changes nothing.
    expect(withDrillWon(p, 0)).toEqual(p);
    for (let i = 1; i < DRILL_COUNT; i += 1) p = withDrillWon(p, i);
    expect(isGraduated(p)).toBe(true);
    expect(isTrainingOver(p)).toBe(true);
    expect(nextDrill(p)).toBe(DRILL_COUNT - 1);
  });

  it("skipping ends training without graduating", () => {
    const p = { ...NO_DRILLS, skipped: true };
    expect(isTrainingOver(p)).toBe(true);
    expect(isGraduated(p)).toBe(false);
  });
});

describe("finishing a drill", () => {
  const trainee = (cleared: number, index: number) => ({
    ...withFirstFaction(emptySave(), "brass", () => 0.1),
    drills: { cleared, skipped: false },
    match: drillMatch(1, index, "brass"),
  });

  it("a win opens the next drill and counts nowhere else", () => {
    const save = trainee(0, 0);
    const { save: after, isGraduation, scrap } = finishDrill(save, true);
    expect(after.drills.cleared).toBe(1);
    expect(after.match).toBeNull();
    expect(after.stats).toEqual(save.stats);
    expect(after.career).toEqual(save.career);
    expect(after.trees).toEqual(save.trees);
    expect([isGraduation, scrap]).toEqual([false, 0]);
  });

  it("a loss changes nothing but the battle", () => {
    const after = finishDrill(trainee(2, 2), false).save;
    expect(after.drills.cleared).toBe(2);
    expect(after.match).toBeNull();
  });

  it("the first Graduation pays your first Scrap, once", () => {
    const first = finishDrill(trainee(5, 5), true);
    expect(first.isGraduation).toBe(true);
    expect(first.save.trees.brass.scrap).toBe(GRADUATION_SCRAP);
    expect(first.save.drills.cleared).toBe(DRILL_COUNT);
    const again = finishDrill(
      { ...first.save, match: drillMatch(2, 5, "brass") },
      true
    );
    expect(again.scrap).toBe(0);
    expect(again.save.trees.brass.scrap).toBe(GRADUATION_SCRAP);
  });
});
