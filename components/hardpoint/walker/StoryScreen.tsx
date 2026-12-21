"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { filmAudio } from "../audio/filmAudio";
import { playSound, type SoundName } from "../audio/sound";
import { useBeats } from "../cinema/useBeats";
import { factionStyle, NEON_VAR } from "../faction/factionStyle";
import { DISPLAY, SAFE_INSETS } from "../styles";

/** A sound on the film's clock, in milliseconds from its start. */
export interface FilmCue {
  at: number;
  sound: SoundName;
}

interface StoryScreenProps {
  /** `hp-rebuilt`, `hp-trophy`: the ids of what is in it. */
  id: string;
  testId: string;
  faction: FactionId;
  /**
   * The painted film (0.75.0): pictures and CSS moving to their end state,
   * which is also what a tap or reduced motion shows at once.
   */
  film: ReactNode;
  /** How long it plays before the words come in by themselves. */
  filmMs: number;
  cues?: readonly FilmCue[];
  eyebrow: string;
  title: string;
  line: string;
  /** The buttons. */
  children: ReactNode;
  data?: Record<`data-${string}`, string>;
  /**
   * Said by the farmer as the words come in (0.91.0), if it was recorded,
   * through the opening's sound: it follows the film's speaker button.
   */
  said?: string;
}

/**
 * Something happened to your Walker: a painted film of it, and then the
 * words (0.57.0, painted since 0.75.0). Two beats (0.64.0): a tap plays the
 * film to its end and brings the words.
 */
export default function StoryScreen({
  id,
  testId,
  faction,
  film,
  filmMs,
  cues = [],
  eyebrow,
  title,
  line,
  children,
  data = {},
  said,
}: StoryScreenProps) {
  const isReduced = usePrefersReducedMotion();
  const scene = useRef<HTMLDivElement>(null);
  const beats = useBeats(
    [
      { id: "film", ms: isReduced ? 0 : filmMs },
      { id: "told", hasButtons: true },
    ],
    { root: scene }
  );
  const isFilm = beats.id === "film";
  const isWords = beats.has("told");
  const canTap = beats.isLive("told");
  // A tale never changes while it is told.
  const [told] = useState(cues);

  useEffect(() => {
    if (!isFilm || isReduced) return;
    const timers = told.map(({ at, sound }) =>
      window.setTimeout(() => playSound(sound), at)
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [isFilm, isReduced, told]);

  useEffect(() => {
    if (!said) return;
    filmAudio().preload([], [said], "farmer");
  }, [said]);

  useEffect(() => {
    if (!said || !isWords) return;
    filmAudio().narrate(said, 0, undefined, "farmer");
    return () => filmAudio().hush();
  }, [said, isWords]);

  return (
    <div
      ref={scene}
      onClick={beats.onClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-line`}
      data-testid={testId}
      data-beat-at={beats.id}
      {...data}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-black text-[#eef2f7] ${NEON_VAR[faction]} ${SAFE_INSETS}`}
    >
      <div className="flex h-full flex-col items-center justify-center gap-5 p-6 hp-big:gap-8 landscape:flex-row landscape:gap-[4vw]">
        <div
          aria-hidden="true"
          data-beat="film"
          data-testid="hp-story"
          className="relative aspect-[13/14] max-h-[62%] min-h-0 w-full max-w-[min(100%,58vh)] shrink landscape:h-full landscape:max-h-[92%] landscape:w-auto"
        >
          <div className="hp-film-in absolute inset-0">{film}</div>
        </div>
        <div
          data-beat="film"
          className={`w-full max-w-md text-center landscape:max-w-sm landscape:text-left ${
            isWords ? "hp-rebuilt-text" : "invisible"
          } ${canTap ? "" : "[&_button]:pointer-events-none"}`}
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
