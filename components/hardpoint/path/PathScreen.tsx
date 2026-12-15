"use client";

import type { ReactNode } from "react";
import type { Path } from "@/lib/hardpoint/path/path";
import TopExit from "../menu/TopExit";
import {
  AMBER_BUTTON,
  DISPLAY,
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
  /** Exactly what the title's Play does. */
  onNext: () => void;
  onBack: () => void;
  /** The marker has landed: an unlock card may show over the path. */
  onSettled?: () => void;
}

/**
 * The path between battles (0.25.0): after every drill or ranked battle,
 * what it did, then where you are, who's next and what opens up ahead.
 * Next battle plays on; Back goes to the title. Nothing on it asks for
 * attention: the marker's one move is the only motion.
 */
export default function PathScreen({
  before,
  after,
  isWin,
  headline,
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
      className={`relative flex h-full w-full flex-col items-center justify-center gap-6 overflow-x-hidden overflow-y-auto hp-big:gap-9 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <TopExit label="Back" testId="hp-path-back" onClick={onBack} />
      <div className="mt-10 flex w-full flex-col items-center hp-big:mt-6">
        {headline}
      </div>
      <section
        aria-label="Your path"
        className="relative w-full max-w-5xl border-y border-[#334155]/70 bg-[#0b0f14]/45 bg-[linear-gradient(rgba(125,211,252,.045)_1px,transparent_1px),linear-gradient(90deg,rgba(125,211,252,.045)_1px,transparent_1px)] bg-[size:24px_24px] py-2 hp-big:rounded-2xl hp-big:border-x hp-big:py-4"
      >
        <p
          className={`${DISPLAY} absolute top-2 left-3 text-[10px] font-bold tracking-[0.3em] text-[#7dd3fc]/50 uppercase hp-big:top-3 hp-big:left-5 hp-big:text-xs`}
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
      <button
        type="button"
        data-testid="hp-path-next"
        onClick={onNext}
        className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full max-w-xs shrink-0 text-xl font-bold hp-big:min-h-16 hp-big:max-w-md hp-big:text-2xl`}
      >
        Next battle
      </button>
    </main>
  );
}
