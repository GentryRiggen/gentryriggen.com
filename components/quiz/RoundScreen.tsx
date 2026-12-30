"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { RoundStore } from "@/lib/quiz/client/roundStore";
import { CloseIcon } from "./icons";
import { QuietButton } from "./ink/Buttons";
import Drops from "./ink/Drops";
import Line from "./ink/Line";
import { EDGES, FLOOR } from "./look";
import Asking from "./round/Asking";
import GotIt from "./round/GotIt";
import Lead from "./round/Lead";
import PutRight from "./round/PutRight";
import ReadFirst from "./round/ReadFirst";

interface RoundScreenProps {
  round: RoundStore;
  onLeave: () => void;
}

/** One question at a time, and one thing to do about it. */
export default function RoundScreen({ round, onLeave }: RoundScreenProps) {
  const state = useSyncExternalStore(round.subscribe, round.get, round.get);
  const { view, phase, reading } = state;
  const { ask, feedback, check } = view;
  const [prefersTyping, setPrefersTyping] = useState(false);
  useVisibilityPause({ onHidden: round.hidden, onVisible: round.visible });
  useEffect(() => {
    // iOS may freeze the page here without ever saying it was hidden.
    const leave = () => round.hidden();
    window.addEventListener("pagehide", leave);
    window.addEventListener("online", round.tryNow);
    return () => {
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("online", round.tryNow);
    };
  }, [round]);
  const isRight = feedback === "yes" || feedback === "prove";
  const end = check?.end;
  /** His own work has the last place on the line, after all the questions. */
  const total = view.total + (end ? 1 : 0);
  const isHisTurn = check !== undefined && (phase !== "lead" || !!end);

  return (
    <div
      className={`relative isolate flex h-full flex-col ${FLOOR} ${SAFE_TOP} ${
        isHisTurn ? "dunno-his bg-dunno-paper" : ""
      }`}
    >
      <header className="relative h-20 shrink-0 sm:h-26 dunno-low:sm:h-22 dunno-short:h-26!">
        {/* Until its sheet is up there, it is still the one before. */}
        <Line
          total={total}
          hisOwn={check && total - 1}
          index={state.finished ?? view.index}
          line={view.line}
        />
        <QuietButton
          onClick={onLeave}
          aria-label="Stop for now"
          className="absolute! top-0 right-[max(1rem,env(safe-area-inset-right))] size-16 px-0!"
        >
          <CloseIcon className="size-8" />
        </QuietButton>
      </header>
      {view.part && view.part.done > 0 && state.finished === null && (
        // Up beside the sheets where the screen is wide, as it is short of height.
        <div
          className={`flex shrink-0 pt-3 ${EDGES} ${
            total > 5
              ? ""
              : "dunno-wide:h-0 dunno-wide:items-end dunno-wide:justify-end dunno-wide:pt-0 dunno-wide:pb-3 dunno-short:pb-4"
          }`}
        >
          <Drops {...view.part} />
        </div>
      )}
      <main className="flex min-h-0 flex-1 flex-col">
        {phase === "lead" &&
          (check && end ? (
            <PutRight check={{ ...check, end }} state={state} round={round} />
          ) : isRight ? (
            <GotIt state={state} round={round} />
          ) : (
            <Lead state={state} round={round} />
          ))}
        {phase === "passage" && ask?.passage && (
          <ReadFirst
            key={view.turn}
            passage={ask.passage}
            reading={reading}
            round={round}
          />
        )}
        {(phase === "asking" || phase === "checking") && ask && (
          <Asking
            key={view.turn}
            ask={ask}
            state={state}
            round={round}
            prefersTyping={prefersTyping}
            onPrefer={setPrefersTyping}
          />
        )}
      </main>
    </div>
  );
}
