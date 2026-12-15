import type { FactionId } from "@/lib/hardpoint/battle/types";
import { matchCommander, type Match } from "@/lib/hardpoint/match";
import { damageLevel } from "../battle/walkerDamage";
import type { ScoreSetting } from "./scorePlayer";

/**
 * What the score plays: calm in the menus and once a battle is decided,
 * driving in a fight, harder as either Walker breaks. A fight is in the
 * opponent's key.
 */
export function scoreFor(match: Match | null, own: FactionId): ScoreSetting {
  if (!match || match.battle.winner) return { mood: "menu", faction: own };
  const { player, enemy } = match.battle.sides;
  const worst = Math.max(
    damageLevel(player.walker, player.walkerMax),
    damageLevel(enemy.walker, enemy.walkerMax)
  );
  return {
    mood: worst === 3 ? "desperate" : worst === 2 ? "burning" : "battle",
    faction: matchCommander(match).faction,
  };
}
