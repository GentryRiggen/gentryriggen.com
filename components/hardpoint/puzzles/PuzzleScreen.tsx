"use client";

import { useCallback, useRef, useState } from "react";
import type { Action, BattleState } from "@/lib/hardpoint/battle/types";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import { puzzleBattle, puzzleById } from "@/lib/hardpoint/puzzles/puzzles";
import type { PaintId } from "../art/art";
import Battle from "../battle/Battle";
import type { Equipped } from "@/lib/hardpoint/tree/tree";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import HintSheet from "./HintSheet";

/** What the line under the board says around a Hint's moves. */
const NOTES = {
  first: "The first move. Carry on from here.",
  whole: "The solution, move by move. Tap to stop.",
  yours: "Now you do it.",
} as const;

interface Demo {
  moves: readonly Action[];
  onDone: () => void;
}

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
 * solved, and a battle in progress waits untouched. Undo (0.89.0) takes
 * back one move at a time; Start over all of them. Hint (0.93.0), asked
 * for a tap at a time: the nudge, then the first move played from the
 * start, then the whole solution, after which the board starts again and
 * the player does it (watching never counts as solving).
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
   * (0.89.0): Undo goes back one and the board starts again from there.
   * The engine's states are plain data, so going back is exact.
   */
  const [history, setHistory] = useState<readonly BattleState[]>(() => [start]);
  /** The board in play: a new one after Start over or Undo. */
  const [board, setBoard] = useState({ key: 0, from: start });
  /** How far the Hint has gone: nothing, the nudge, the first move. */
  const [hintStep, setHintStep] = useState<0 | 1 | 2>(0);
  const [isHintOpen, setIsHintOpen] = useState(false);
  /** A Hint's moves playing on the board, and the line under it. */
  const [demo, setDemo] = useState<Demo | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** The whole solution is playing: nothing it reaches is kept. */
  const isWatching = useRef(false);
  const isDemo = useRef(false);

  const handleState = useCallback(
    (state: BattleState) => {
      onState?.(state);
      if (isWatching.current) return;
      setHistory((was) => {
        if (was[was.length - 1] === state) return was;
        // The player's own move: the Hint's line has said its piece.
        if (!isDemo.current) setNote(null);
        return [...was, state];
      });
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
    setNote(null);
  }, [start]);

  /** From the start, the Hint's moves played by the board itself. */
  const showMoves = useCallback(
    (moves: readonly Action[], isWhole: boolean) => {
      setIsHintOpen(false);
      isDemo.current = true;
      isWatching.current = isWhole;
      setHistory([start]);
      setBoard((b) => ({ key: b.key + 1, from: start }));
      setNote(isWhole ? NOTES.whole : NOTES.first);
      setDemo({
        moves,
        onDone: () => {
          isDemo.current = false;
          setDemo(null);
          if (!isWhole) return;
          // Watched, not solved: back to the start for the player.
          isWatching.current = false;
          setHistory([start]);
          setBoard((b) => ({ key: b.key + 1, from: start }));
          setNote(NOTES.yours);
        },
      });
    },
    [start]
  );

  const handleFirst = useCallback(() => {
    setHintStep(2);
    showMoves(puzzle.solution.slice(0, 1), false);
  }, [puzzle.solution, showMoves]);

  const handleWhole = useCallback(
    () => showMoves(puzzle.solution, true),
    [puzzle.solution, showMoves]
  );

  /** A tap while the whole solution plays stops it, back at the start. */
  const handleStop = useCallback(() => {
    if (!isWatching.current) return;
    isDemo.current = false;
    isWatching.current = false;
    setDemo(null);
    setHistory([start]);
    setBoard((b) => ({ key: b.key + 1, from: start }));
    setNote(NOTES.yours);
  }, [start]);

  return (
    <>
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
          onHint: () => {
            setHintStep((step) => (step === 0 ? 1 : step));
            setIsHintOpen(true);
          },
          note,
          demo,
        }}
      />
      {demo && (
        // An empty layer that only catches taps while a Hint plays.
        <div
          data-testid="hp-hint-playing"
          aria-hidden="true"
          onClick={handleStop}
          // safe-area-ok: nothing on it to hide under a notch
          className="fixed inset-0 z-[60]"
        />
      )}
      {isHintOpen && (
        <HintSheet
          hint={puzzle.hint}
          next={hintStep < 2 ? "first" : "whole"}
          onFirst={handleFirst}
          onWhole={handleWhole}
          onClose={() => setIsHintOpen(false)}
        />
      )}
    </>
  );
}
