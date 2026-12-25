"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Side } from "@/lib/hardpoint/battle/types";
import {
  canPlayOn,
  nextTurn,
  placeWords,
  previousTurn,
  type Watch,
} from "@/lib/hardpoint/watch/watch";
import { hushLine } from "../audio/commanderVoice";
import Battle, { type BattleProps, type WatchControls } from "../battle/Battle";
import useHardpointLayout from "../useHardpointLayout";
import { DISPLAY, GHOST_BUTTON, HANGAR_BG } from "../styles";
import WatchBar, { Foot, Words } from "./WatchBar";

/** Whose battle it was and how both sides look, as the battle had it. */
export type WatchBoard = Pick<
  BattleProps,
  | "enemyName"
  | "commander"
  | "pilot"
  | "isQuickEnemy"
  | "colours"
  | "look"
  | "paint"
  | "ownStage"
  | "ownName"
  | "marks"
  | "hasTells"
>;

interface WatchScreenProps {
  watch: Watch;
  board: WatchBoard;
  /** Back to the result. */
  onClose: () => void;
}

/** Played on from a position: whose end it came to, once it has. */
interface Sandbox {
  winner: Side | null;
}

const noop = () => undefined;

/**
 * A finished battle, watched back from its result (0.98.0): stepped by move
 * and by turn, both sides, showing only what you could see at the time. A
 * step forward plays on the board in its own beats; any other jump sets
 * the board there. From your own turns it can be played on against the same
 * opponent: that counts for nothing and is kept nowhere, and leaving it is
 * back here at the same place.
 */
export default function WatchScreen({
  watch,
  board,
  onClose,
}: WatchScreenProps) {
  const { positions, steps } = watch;
  const last = positions.length - 1;
  const [at, setAt] = useState(0);
  /** The board: a new one after any jump, from where it jumped to. */
  const [set, setSet] = useState({ key: 0, from: 0 });
  const [sandbox, setSandbox] = useState<Sandbox | null>(null);
  const controls = useRef<WatchControls | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const layout = useHardpointLayout();
  const isRoomy = layout === "tall" || layout === "wide";

  const jump = useCallback((to: number) => {
    setAt(to);
    setSet((s) => ({ key: s.key + 1, from: to }));
  }, []);

  const handleNext = useCallback(() => {
    if (at >= last || !controls.current) return;
    controls.current.play(steps[at]);
    setAt(at + 1);
  }, [at, last, steps]);

  const handlePrevious = useCallback(() => {
    if (at > 0) jump(at - 1);
  }, [at, jump]);

  const startSandbox = useCallback(() => {
    setSandbox({ winner: null });
    setSet((s) => ({ key: s.key + 1, from: at }));
  }, [at]);

  const leaveSandbox = useCallback(() => {
    setSandbox(null);
    jump(at);
  }, [at, jump]);

  const handleEnd = useCallback((winner: Side) => setSandbox({ winner }), []);

  // Whoever was talking on the result stops; the way back finds its button.
  useEffect(() => {
    hushLine();
    const opener = document.activeElement;
    root.current?.focus();
    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  // Its keys, and nobody else's: the result under it has its own.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Tab") return;
      event.stopImmediatePropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        if (sandbox) leaveSandbox();
        else onClose();
      } else if (!sandbox && event.key === "ArrowRight") handleNext();
      else if (!sandbox && event.key === "ArrowLeft") handlePrevious();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [handleNext, handlePrevious, leaveSandbox, onClose, sandbox]);

  const place = positions[at];
  const from = positions[set.from];
  const words = placeWords(place);

  const playOn = (
    <button
      type="button"
      data-testid="hp-watch-play-on"
      aria-label="Play on from here"
      disabled={!canPlayOn(place)}
      onClick={(event) => {
        event.stopPropagation();
        startSandbox();
      }}
      className={`${GHOST_BUTTON} ${DISPLAY} shrink-0 bg-[#0a1017]/60 leading-none disabled:border-white/10 disabled:text-[#a9b4c2]/50 ${
        isRoomy ? "h-[5.5rem] w-44 text-[30px]" : "h-14 w-[6.5rem] text-[22px]"
      }`}
    >
      Play on
    </button>
  );

  const sandboxBar = sandbox && (
    <Foot>
      <Words
        isLeft
        top={
          sandbox.winner === null
            ? `Playing on from round ${place.battle.round}`
            : sandbox.winner === "player"
              ? "Their Walker went down"
              : "Your Walker went down"
        }
        under="Nothing here counts"
      />
      <SandboxButton testId="hp-sandbox-again" onTap={startSandbox}>
        Start over
      </SandboxButton>
      <SandboxButton testId="hp-sandbox-back" onTap={leaveSandbox}>
        Back
      </SandboxButton>
    </Foot>
  );

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="Watch it back"
      tabIndex={-1}
      data-testid="hp-watch"
      data-at={at}
      data-sandbox={sandbox ? "true" : undefined}
      // safe-area-ok: the battle inside pads its own edges
      className={`fixed inset-0 isolate z-50 focus:outline-none ${HANGAR_BG}`}
    >
      <Battle
        {...board}
        key={set.key}
        initial={from.battle}
        isChatterOn={false}
        doneLabel=""
        onDone={noop}
        watch={
          sandbox
            ? {
                isLooking: false,
                chain: from.chain,
                bar: sandboxBar,
                exitLabel: "Back to the replay",
                onExit: leaveSandbox,
                onEnd: handleEnd,
              }
            : {
                isLooking: true,
                controls,
                chain: from.chain,
                action: playOn,
                bar: (
                  <WatchBar
                    {...words}
                    isStart={at === 0}
                    isEnd={at === last}
                    onPreviousTurn={() => jump(previousTurn(watch, at))}
                    onPrevious={handlePrevious}
                    onNext={handleNext}
                    onNextTurn={() => jump(nextTurn(watch, at))}
                  />
                ),
                exitLabel: "Back to the result",
                onExit: onClose,
              }
        }
      />
    </div>
  );
}

interface SandboxButtonProps {
  testId: string;
  onTap: () => void;
  children: string;
}

function SandboxButton({ testId, onTap, children }: SandboxButtonProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onTap}
      className={`${GHOST_BUTTON} ${DISPLAY} h-11 shrink-0 bg-[#0a1017]/60 px-3 text-lg leading-none hp-big:h-14 hp-big:px-5 hp-big:text-2xl`}
    >
      {children}
    </button>
  );
}
