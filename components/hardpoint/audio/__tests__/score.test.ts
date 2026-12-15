import { FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import { drillMatch } from "@/lib/hardpoint/drills/drills";
import { barOf, LOOP_BARS, type ScoreMood, STEPS } from "../score";
import { scoreFor } from "../scoreFor";

const MOODS: readonly ScoreMood[] = ["menu", "battle", "burning", "desperate"];

describe("the score", () => {
  it("keeps every note inside its bar and in a range speakers can play", () => {
    for (const faction of FACTION_IDS)
      for (const mood of MOODS)
        for (let bar = 0; bar < LOOP_BARS; bar += 1)
          for (const note of barOf(bar, mood, faction)) {
            expect(note.at).toBeGreaterThanOrEqual(0);
            expect(note.at + note.length).toBeLessThanOrEqual(STEPS + 2);
            if (note.freq > 0) {
              expect(note.freq).toBeGreaterThan(40);
              expect(note.freq).toBeLessThan(1600);
            }
          }
  });

  it("gains instruments as a battle gets worse, and loops", () => {
    const sizes = MOODS.slice(1).map(
      (mood) => new Set(barOf(0, mood, "brass").map((n) => n.instrument)).size
    );
    expect(sizes).toEqual([4, 7, 8]);
    expect(barOf(LOOP_BARS, "burning", "quiet")).toEqual(
      barOf(0, "burning", "quiet")
    );
  });
});

describe("scoreFor", () => {
  const match = drillMatch(1, 0, "brass");
  const hurt = (walker: number) => ({
    ...match,
    battle: {
      ...match.battle,
      sides: {
        ...match.battle.sides,
        player: { ...match.battle.sides.player, walker, walkerMax: 20 },
        enemy: { ...match.battle.sides.enemy, walker: 20, walkerMax: 20 },
      },
    },
  });

  it("is calm off the board and once it is decided", () => {
    expect(scoreFor(null, "quiet")).toEqual({ mood: "menu", faction: "quiet" });
    const won = { ...match, battle: { ...match.battle, winner: "player" } };
    expect(scoreFor(won as typeof match, "brass").mood).toBe("menu");
  });

  it("rises with the worst Walker", () => {
    expect([20, 8, 3].map((n) => scoreFor(hurt(n), "brass").mood)).toEqual([
      "battle",
      "burning",
      "desperate",
    ]);
  });
});
