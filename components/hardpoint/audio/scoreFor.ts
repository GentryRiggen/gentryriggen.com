import type { FactionId } from "@/lib/hardpoint/battle/types";
import { matchCommander, type Match } from "@/lib/hardpoint/match";
import { damageLevel } from "../battle/walkerDamage";
import type { ScoreSetting } from "./conductor";

interface ScoreOptions {
  /** The commander is arriving: the matchup before Fight. */
  isArrival?: boolean;
}

/**
 * What the score plays: the hangar off the board, in your key; a fight in
 * the opponent's, harder as either Walker breaks, with a heart under it if
 * yours is the one going. A decided fight holds (`outcome`) until its end
 * screen cues the result.
 */
export function scoreFor(
  match: Match | null,
  own: FactionId,
  { isArrival = false }: ScoreOptions = {}
): ScoreSetting {
  if (!match) return { mood: "menu", faction: own, own };
  const { player, enemy } = match.battle.sides;
  const yours = damageLevel(player.walker, player.walkerMax);
  const theirs = damageLevel(enemy.walker, enemy.walkerMax);
  const worst = Math.max(yours, theirs);
  const { winner } = match.battle;
  return {
    mood: worst === 3 ? "desperate" : worst === 2 ? "burning" : "battle",
    faction: matchCommander(match).faction,
    own,
    isArrival: isArrival && !winner,
    outcome: winner ? (winner === "player" ? "won" : "lost") : null,
    edge: yours > theirs ? "you" : theirs > yours ? "them" : null,
  };
}
