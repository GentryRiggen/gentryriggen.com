import type { ReactNode } from "react";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { factionStyle, NEON_VAR } from "../faction/factionStyle";
import { DISPLAY, SAFE_INSETS } from "../styles";
import type { useStory } from "./useStory";

interface StoryScreenProps {
  /** `hp-rebuilt`, `hp-trophy`: the ids of what is in it. */
  id: string;
  testId: string;
  faction: FactionId;
  story: ReturnType<typeof useStory>;
  /** While the 3D loads. */
  wait: ReactNode;
  /** In place of it, where there is none. */
  fallback: ReactNode;
  eyebrow: string;
  title: string;
  line: string;
  /** The buttons. */
  children: ReactNode;
  data?: Record<`data-${string}`, string>;
}

/**
 * Something happened to your Walker: a scene of it, and then the words
 * (0.57.0). Without 3D, or with less motion asked for, its pictures.
 */
export default function StoryScreen({
  id,
  testId,
  faction,
  story,
  wait,
  fallback,
  eyebrow,
  title,
  line,
  children,
  data = {},
}: StoryScreenProps) {
  const { ref, isLive, isLost, isTold } = story;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-line`}
      data-testid={testId}
      {...data}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-black text-[#eef2f7] ${NEON_VAR[faction]} ${SAFE_INSETS}`}
    >
      <div className="flex h-full flex-col items-center justify-center gap-5 p-6 hp-big:gap-8 landscape:flex-row landscape:gap-[4vw]">
        <div
          aria-hidden="true"
          data-testid="hp-story"
          data-live={isLive}
          className="relative aspect-[13/14] max-h-[62%] min-h-0 w-full max-w-[min(100%,58vh)] shrink landscape:h-full landscape:max-h-[92%] landscape:w-auto"
        >
          {isLost ? fallback : !isLive && wait}
          {!isLost && (
            <canvas
              ref={ref}
              className={`absolute inset-0 h-full w-full ${isLive ? "" : "opacity-0"}`}
            />
          )}
        </div>
        <div
          className={`w-full max-w-md text-center landscape:max-w-sm landscape:text-left ${
            isTold ? "hp-rebuilt-text" : "invisible"
          } ${isLost ? "hp-rebuilt-late" : ""}`}
        >
          <p
            className={`text-sm font-medium hp-big:text-lg ${factionStyle(faction).text}`}
          >
            {eyebrow}
          </p>
          <h2
            id={`${id}-title`}
            className={`${DISPLAY} text-6xl leading-[0.88] font-bold hp-big:text-8xl`}
          >
            {title}
          </h2>
          <p
            id={`${id}-line`}
            className="mt-3 text-base leading-snug text-balance text-[#dfe6f2] hp-big:text-xl"
          >
            {line}
          </p>
          {children}
        </div>
      </div>
    </div>
  );
}
