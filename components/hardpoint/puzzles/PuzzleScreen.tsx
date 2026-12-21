"use client";

import { useCallback, useState } from "react";
import type { BattleState } from "@/lib/hardpoint/battle/types";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import { puzzleBattle, puzzleById } from "@/lib/hardpoint/puzzles/puzzles";
import type { PaintId } from "../art/art";
import Battle from "../battle/Battle";
import type { Equipped } from "@/lib/hardpoint/tree/tree";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";

interface PuzzleScreenProps {
  id: string;
  /** Your cards' looks, as in any battle of that faction. */
  colours: Equipped;
  look: string;
  paint: PaintId | null;
  stage: WalkerStageId;
  /** What you call your Walker. */
  ownName?: string;
  /** Their Walker is down: it counts from this moment. */
  onSolved: (id: string) => void;
  /** Back to the map, solved or not. */
  onExit: () => void;
  /** Every new state (the test hooks). */
  onState?: (state: BattleState) => void;
}

/**
 * One puzzle (0.34.0): the battle screen on a fixed board, with no turn
 * after yours. It isn't a match: nothing about it is saved but that it was
 * solved, and a battle in progress waits untouched. Undo (0.88.0) takes
 * back one move at a time; Start over all of them.
 */
export default function PuzzleScreen({
  id,
  colours,
  look,
  paint,
  stage,
  ownName,
  onSolved,
  onExit,
  onState,
}: PuzzleScreenProps) {
  const puzzle = puzzleById(id);
  const commander = commanderById(puzzle.commander);
  const [start] = useState(() => puzzleBattle(puzzle));
  /**
   * Every position this try has been through, the one on the board last
   * (0.88.0): Undo goes back one and the board starts again from there.
   * The engine's states are plain data, so going back is exact.
   */
  const [history, setHistory] = useState<readonly BattleState[]>(() => [start]);
  /** The board in play: a new one after Start over or Undo. */
  const [board, setBoard] = useState({ key: 0, from: start });

  const handleState = useCallback(
    (state: BattleState) => {
      onState?.(state);
      setHistory((was) =>
        was[was.length - 1] === state ? was : [...was, state]
      );
      if (state.winner === "player") onSolved(id);
    },
    [id, onSolved, onState]
  );

  const handleUndo = useCallback(() => {
    if (history.length < 2) return;
    const back = history.slice(0, -1);
    setHistory(back);
    setBoard((b) => ({ key: b.key + 1, from: back[back.length - 1] }));
  }, [history]);

  const handleReset = useCallback(() => {
    setHistory([start]);
    setBoard((b) => ({ key: b.key + 1, from: start }));
  }, [start]);

  return (
    <Battle
      key={board.key}
      initial={board.from}
      enemyName={commander.name}
      commander={commander}
      // The board keeps the room: they talk once their Walker is down.
      isChatterOn={false}
      colours={colours}
      look={look}
      paint={paint}
      ownStage={stage}
      ownName={ownName}
      doneLabel="Back to the map"
      onDone={onExit}
      onState={handleState}
      puzzle={{
        name: puzzle.name,
        onReset: handleReset,
        onUndo: handleUndo,
        hasMoves: history.length > 1,
        onExit,
      }}
    />
  );
}
