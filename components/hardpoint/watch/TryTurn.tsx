"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { newChain } from "@/lib/hardpoint/battle/chain";
import type { Action, BattleState, Side } from "@/lib/hardpoint/battle/types";
import { hintLine, nextHint } from "@/lib/hardpoint/puzzles/hints";
import { positionKey } from "@/lib/hardpoint/puzzles/position";
import type { HadIt } from "@/lib/hardpoint/watch/hadIt";
import type { WatchPosition } from "@/lib/hardpoint/watch/watch";
import Battle, { type WatchControls } from "../battle/Battle";
import { BarButton, Foot, Words } from "./WatchBar";
import type { WatchBoard } from "./WatchScreen";

interface TryTurnProps {
  had: HadIt;
  /** The start of that turn. */
  from: WatchPosition;
  board: WatchBoard;
  /** To the replay, at that turn. */
  onLeave: () => void;
}

/** How a go at it ended: who went down, or the turn did. */
type Outcome = Side | "ended";

const noop = () => undefined;

/**
 * The turn you had (0.99.0), to play for yourself: that turn of the battle
 * and nothing after it, on the board as it was. It is over when a Walker is
 * down or you end the turn. Undo takes back a move, Start over all of them,
 * and Show me, only if asked, plays the winning line one move a tap from
 * wherever you are on it. Nothing about it counts or is kept.
 */
export default function TryTurn({ had, from, board, onLeave }: TryTurnProps) {
  const start = from.battle;
  const line = useMemo(() => hintLine(start, had.line), [had.line, start]);
  /** Every position this go has been through, the one on the board last. */
  const [history, setHistory] = useState<readonly BattleState[]>([start]);
  /** The board: a new one after going back. */
  const [set, setSet] = useState({ key: 0, from: start });
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  /** How many of the line's moves Show me has got to. */
  const [shown, setShown] = useState(0);
  const controls = useRef<WatchControls | null>(null);
  /** Show me's move, for the board it is about to be played on. */
  const waiting = useRef<Action | null>(null);

  const total = had.line.length;
  const now = history[history.length - 1];
  const next = useMemo(() => {
    // Anywhere on the line: on from there. Off it: from where it left off.
    const here = nextHint(line, had.line, 0, now);
    return here && !here.isReset
      ? here
      : nextHint(line, had.line, Math.min(shown, total - 1), now);
  }, [had.line, line, now, shown, total]);

  const putBack = useCallback((states: readonly BattleState[]) => {
    setHistory(states);
    setSet((s) => ({ key: s.key + 1, from: states[states.length - 1] }));
    setOutcome(null);
  }, []);

  const handleState = useCallback((state: BattleState) => {
    setHistory((was) =>
      was[was.length - 1] === state ? was : [...was, state]
    );
  }, []);

  const handleUndo = () => {
    // The end of the turn took nothing back with it.
    if (outcome === "ended") setOutcome(null);
    else if (history.length > 1) putBack(history.slice(0, -1));
  };

  const handleReset = () => {
    setShown(0);
    putBack([start]);
  };

  const show = useCallback((move: Action) => {
    controls.current?.play([move]);
  }, []);

  const handleShow = () => {
    if (!next) return;
    if (next.isReset || outcome) {
      waiting.current = next.move;
      putBack(line.slice(0, next.at + 1));
    } else {
      show(next.move);
    }
    setShown(next.step);
  };

  // The board it goes back to is there now: the move plays on it.
  useEffect(() => {
    const move = waiting.current;
    waiting.current = null;
    if (move) show(move);
  }, [set.key, show]);

  /** The board as Show me's last move left it, until you make your own. */
  const isShown = shown > 0 && positionKey(now) === positionKey(line[shown]);
  const hull = now.sides.enemy.walker;
  const words =
    outcome === "player"
      ? { top: "Walker down", under: "Nothing here counts" }
      : outcome === "enemy"
        ? { top: "You're down", under: "Nothing here counts" }
        : outcome === "ended"
          ? { top: "Turn over", under: `Their Walker: ${hull} hull` }
          : {
              top: `Round ${had.round}`,
              under: isShown ? `Move ${shown} of ${total}` : "One turn to win",
            };

  return (
    <Battle
      {...board}
      key={set.key}
      initial={set.from}
      isChatterOn={false}
      doneLabel=""
      onDone={noop}
      onState={handleState}
      watch={{
        isLooking: outcome !== null,
        controls,
        chain: set.from === start ? from.chain : newChain("player"),
        exitLabel: "Back to the replay",
        onExit: onLeave,
        onEnd: setOutcome,
        onEndTurn: () => setOutcome("ended"),
        bar: (
          <Foot>
            <Words isLeft {...words} />
            <BarButton
              testId="hp-try-undo"
              isDisabled={history.length < 2 && outcome === null}
              onTap={handleUndo}
            >
              Undo
            </BarButton>
            <BarButton
              testId="hp-try-reset"
              isDisabled={history.length < 2 && outcome === null}
              onTap={handleReset}
            >
              Start over
            </BarButton>
            <BarButton
              testId="hp-try-show"
              isDisabled={outcome === "player"}
              onTap={handleShow}
            >
              Show me
            </BarButton>
          </Foot>
        ),
      }}
    />
  );
}
