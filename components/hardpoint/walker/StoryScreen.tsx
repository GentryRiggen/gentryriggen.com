"use client";

import { type ReactNode, useEffect, useRef } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import BeatBar from "../cinema/BeatBar";
import { useBeats } from "../cinema/useBeats";
import { useTapGuard } from "../cinema/useTapGuard";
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

/** The pictures' own film: the old one, a flash, the new one, the words. */
const PICTURES_MS = 1750;
/** How long the 3D usually takes to get to the words. */
const FILM_ABOUT_MS = 3500;

/**
 * Something happened to your Walker: a scene of it, and then the words
 * (0.57.0). Without 3D, or with less motion asked for, its pictures. Two
 * beats (0.64.0): a tap plays the film on to the words.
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
  const { ref, isLive, isLost, isTold, reveal } = story;
  const isReduced = usePrefersReducedMotion();
  const scene = useRef<HTMLDivElement>(null);
  const beats = useBeats(
    [
      isLost
        ? { id: "film", ms: isReduced ? 0 : PICTURES_MS }
        : { id: "film", about: FILM_ABOUT_MS },
      { id: "told" },
    ],
    { root: scene }
  );
  const { done } = beats;
  const isCut = beats.isCut("film");
  const isWords = isTold || beats.has("told");
  const canTap = useTapGuard(isWords);

  useEffect(() => {
    if (isTold && !isLost) done("film");
  }, [done, isLost, isTold]);

  useEffect(() => {
    if (isCut) reveal();
  }, [isCut, reveal]);

  return (
    <div
      ref={scene}
      onClick={beats.onClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-line`}
      data-testid={testId}
      {...data}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-black text-[#eef2f7] ${NEON_VAR[faction]} ${SAFE_INSETS}`}
    >
      <BeatBar beats={beats.bar} />
      <div className="flex h-full flex-col items-center justify-center gap-5 p-6 hp-big:gap-8 landscape:flex-row landscape:gap-[4vw]">
        <div
          aria-hidden="true"
          data-beat="film"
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
          data-beat="film"
          className={`w-full max-w-md text-center landscape:max-w-sm landscape:text-left ${
            isWords ? "hp-rebuilt-text" : "invisible"
          } ${isLost ? "hp-rebuilt-late" : ""} ${canTap ? "" : "[&_button]:pointer-events-none"}`}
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
