"use client";

import type { ReactNode } from "react";
import type { Path } from "@/lib/hardpoint/path/path";
import { MUTED } from "../menu/look";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import PathStrip from "./PathStrip";

interface PathScreenProps {
  /** Where you stood before the battle (null: no slide). */
  before: Path | null;
  after: Path;
  isWin: boolean;
  /** What the battle did, above the path (a drill's line, a ranked result). */
  headline?: ReactNode;
  /** What else it paid (0.77.0, the debrief), under the headline. */
  debrief?: ReactNode;
  /** Exactly what the title's Play does. */
  onNext: () => void;
  onBack: () => void;
  /** The marker has landed: an unlock card may show over the path. */
  onSettled?: () => void;
}

/**
 * The path between battles (0.25.0): after every drill or ranked battle,
 * what it did, then where you are, who's next and what opens up ahead.
 * Next battle plays on; Main menu, as big
 * a button, goes to the title. Nothing on it asks for
 * attention: the marker's one move is the only motion.
 */
export default function PathScreen({
  before,
  after,
  isWin,
  headline,
  debrief,
  onNext,
  onBack,
  onSettled,
}: PathScreenProps) {
  const here = after.nodes[after.at];
  return (
    <main
      data-testid="hp-path"
      data-stretch={after.stretch}
      data-at={here?.id}
      className={`relative flex h-full w-full flex-col items-center justify-center gap-6 [@media(max-height:480px)]:justify-start [@media(max-height:480px)]:gap-0 overflow-x-hidden overflow-y-auto hp-big:gap-6 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="mt-10 [@media(max-height:480px)]:mt-0 flex w-full flex-col items-center hp-big:mt-6">
        {headline}
        {debrief && (
          <div className="mt-4 w-full max-w-md [@media(max-height:480px)]:mt-2">
            {debrief}
          </div>
        )}
      </div>
      <section
        aria-label="Your path"
        className="relative -mx-4 w-[calc(100%+2rem)] max-w-6xl py-2 [@media(max-height:480px)]:mt-2 [@media(max-height:480px)]:py-0 hp-big:py-4"
      >
        <p
          className={`absolute top-2 left-4 text-xs hp-big:top-3 hp-big:left-5 hp-big:text-sm ${MUTED}`}
        >
          {after.stretch === "training" ? "Training" : "Ladder"}
        </p>
        <PathStrip
          before={before}
          after={after}
          isWin={isWin}
          onSettled={onSettled}
        />
      </section>
      <div className="flex w-full max-w-md shrink-0 flex-col gap-3 [@media(max-height:480px)]:absolute [@media(max-height:480px)]:top-4 [@media(max-height:480px)]:right-4 [@media(max-height:480px)]:z-20 [@media(max-height:480px)]:w-40 [@media(max-height:480px)]:gap-2">
        <button
          type="button"
          data-testid="hp-path-next"
          onClick={onNext}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full text-[1.75rem] font-semibold hp-big:min-h-16 hp-big:text-3xl [@media(max-height:480px)]:min-h-12 [@media(max-height:480px)]:text-2xl`}
        >
          Next battle
        </button>
        <button
          type="button"
          data-testid="hp-path-back"
          onClick={onBack}
          className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 w-full bg-[#0a1017]/60 backdrop-blur-sm text-[1.75rem] hp-big:min-h-16 hp-big:text-3xl [@media(max-height:480px)]:min-h-12 [@media(max-height:480px)]:text-2xl`}
        >
          Main menu
        </button>
      </div>
    </main>
  );
}
