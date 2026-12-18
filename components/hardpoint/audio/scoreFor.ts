import type { BattleState, FactionId } from "@/lib/hardpoint/battle/types";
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
  return {
    ...scoreForBoard(match.battle, matchCommander(match).faction, own),
    isArrival: isArrival && !match.battle.winner,
  };
}

/**
 * A puzzle (0.65.3): a fight on its own board, in its foe's key. It follows
 * the board as a battle does, so a solved one holds, plays its result and
 * the hangar, and a fresh try (or the next puzzle) starts the fight again.
 * `board` null: its first board isn't up yet.
 */
export function scoreForPuzzle(
  board: BattleState | null,
  foe: FactionId,
  own: FactionId
): ScoreSetting {
  if (!board) return { mood: "battle", faction: foe, own, outcome: null };
  return scoreForBoard(board, foe, own);
}

/** A fight: harder as either Walker breaks, held once it is decided. */
function scoreForBoard(
  battle: BattleState,
  key: FactionId,
  own: FactionId
): ScoreSetting {
  const { player, enemy } = battle.sides;
  const yours = damageLevel(player.walker, player.walkerMax);
  const theirs = damageLevel(enemy.walker, enemy.walkerMax);
  const worst = Math.max(yours, theirs);
  const { winner } = battle;
  return {
    mood: worst === 3 ? "desperate" : worst === 2 ? "burning" : "battle",
    faction: key,
    own,
    isArrival: false,
    outcome: winner ? (winner === "player" ? "won" : "lost") : null,
    edge: yours > theirs ? "you" : theirs > yours ? "them" : null,
  };
}

/**
 * Whether the music would hear no difference between two boards: the same
 * damage on both Walkers and the same winner. Saves the game redrawing on
 * every move of a puzzle.
 */
export function sameScoreBoard(a: BattleState | null, b: BattleState): boolean {
  if (!a) return false;
  const levels = (s: BattleState) => [
    damageLevel(s.sides.player.walker, s.sides.player.walkerMax),
    damageLevel(s.sides.enemy.walker, s.sides.enemy.walkerMax),
  ];
  const [ay, at] = levels(a);
  const [by, bt] = levels(b);
  return ay === by && at === bt && a.winner === b.winner;
}
