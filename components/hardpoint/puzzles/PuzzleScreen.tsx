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
 * solved, and a battle in progress waits untouched.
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
  /** Each try starts the board afresh. */
  const [tries, setTries] = useState(0);
  const [initial] = useState(() => puzzleBattle(puzzle));

  const handleState = useCallback(
    (state: BattleState) => {
      onState?.(state);
      if (state.winner === "player") onSolved(id);
    },
    [id, onSolved, onState]
  );

  return (
    <Battle
      key={tries}
      initial={initial}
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
        onReset: () => setTries((n) => n + 1),
        onExit,
      }}
    />
  );
}
