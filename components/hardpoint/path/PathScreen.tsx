"use client";

import type { ReactNode } from "react";
import type { Path } from "@/lib/hardpoint/path/path";
import { MUTED } from "../menu/look";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  PINNED_GLASS,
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
  /** What else it paid (0.80.0, the debrief), under the headline. */
  debrief?: ReactNode;
  /** Exactly what the title's Play does. */
  onNext: () => void;
  /** The next button's words: "Next battle", or a rematch after a loss. */
  nextLabel?: string;
  onBack: () => void;
  /** The marker has landed: an unlock card may show over the path. */
  onSettled?: () => void;
}

/**
 * The buttons on a phone held upright: sticky at the bottom and down over
 * the bottom padding (the safe area), which they pad back, on glass. A
 * landscape phone puts them top right instead.
 */
const PINNED_BAR = `${PINNED_GLASS} z-10 [@media(min-height:481px)]:sticky [@media(min-height:481px)]:-bottom-[max(0.75rem,env(safe-area-inset-bottom))] [@media(min-height:481px)]:pt-3 [@media(min-height:481px)]:pb-[max(0.75rem,env(safe-area-inset-bottom))]`;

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
  nextLabel = "Next battle",
  onBack,
  onSettled,
}: PathScreenProps) {
  const here = after.nodes[after.at];
  return (
    <main
      data-testid="hp-path"
      data-stretch={after.stretch}
      data-at={here?.id}
      className={`relative flex h-full w-full flex-col items-center gap-6 [@media(max-height:480px)]:justify-start [@media(max-height:480px)]:gap-0 overflow-x-hidden overflow-y-auto hp-big:gap-6 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {/* Auto margins, not justify-center: centred while it fits, and the top
          still scrolls into view when a long debrief makes it overflow. */}
      <div className="mt-auto pt-10 [@media(max-height:480px)]:mt-0 [@media(max-height:480px)]:pt-0 flex w-full flex-col items-center hp-big:pt-6">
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
      {/* Pinned to the bottom on smoked glass, edge to edge and down over
          the safe area, while the rest scrolls under it on a short phone. */}
      <div
        className={`${PINNED_BAR} mb-auto flex w-full max-w-md shrink-0 flex-col gap-3 [@media(max-height:480px)]:absolute [@media(max-height:480px)]:top-4 [@media(max-height:480px)]:right-4 [@media(max-height:480px)]:z-20 [@media(max-height:480px)]:w-40 [@media(max-height:480px)]:gap-2`}
      >
        <button
          type="button"
          data-testid="hp-path-next"
          onClick={onNext}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full text-[1.75rem] font-semibold hp-big:min-h-16 hp-big:text-3xl [@media(max-height:480px)]:min-h-12 [@media(max-height:480px)]:text-2xl`}
        >
          {nextLabel}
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
