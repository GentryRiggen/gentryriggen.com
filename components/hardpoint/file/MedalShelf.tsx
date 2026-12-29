"use client";

import { useState } from "react";
import type { ServiceFile } from "@/lib/hardpoint/file/file";
import {
  MEDALS,
  MEDAL_IDS,
  type MedalId,
  hasMedal,
  medalsOf,
} from "@/lib/hardpoint/file/medals";
import { FOCUS, HEADING, MUTED, TEXT_BUTTON } from "../menu/look";
import { DISPLAY } from "../styles";
import Medal from "./Medal";
import MedalCard from "./MedalCard";

interface MedalShelfProps {
  file: ServiceFile;
}

/**
 * The medals on your file (0.102.0), hardest first; the ones you don't have
 * are a tap away, as blanks. A tap turns one over: what it is for, and how
 * far along you are.
 */
export default function MedalShelf({ file }: MedalShelfProps) {
  const [open, setOpen] = useState<MedalId | null>(null);
  const [isAll, setIsAll] = useState(false);
  const earned = medalsOf(file);
  const missing = MEDAL_IDS.filter((id) => !hasMedal(file, id));
  const shown = isAll ? [...earned, ...missing] : earned;
  return (
    <section aria-labelledby="hp-file-medals" className="md:col-span-2">
      <h3
        id="hp-file-medals"
        className={`${HEADING} flex items-baseline justify-between text-2xl md:text-3xl`}
      >
        Medals
        <span
          data-testid="hp-file-medal-count"
          className="text-xl tabular-nums md:text-2xl"
        >
          {earned.length}
          <span className={MUTED}>/{MEDAL_IDS.length}</span>
        </span>
      </h3>
      {shown.length === 0 ? (
        <p className={`mt-2 text-base ${MUTED}`}>None yet.</p>
      ) : (
        <ul className="mt-2 grid grid-cols-4 gap-x-1.5 gap-y-3 md:grid-cols-9 md:gap-x-3 md:gap-y-5">
          {shown.map((id) => {
            const isEarned = hasMedal(file, id);
            return (
              <li key={id} className="min-w-0">
                <button
                  type="button"
                  data-testid={`hp-medal-open-${id}`}
                  data-earned={isEarned}
                  aria-label={`${MEDALS[id].name}${isEarned ? "" : ", not earned yet"}`}
                  onClick={() => setOpen(id)}
                  className={`flex w-full touch-manipulation flex-col items-center gap-1 rounded-[4px] active:bg-white/10 ${FOCUS}`}
                >
                  <Medal
                    id={id}
                    isBlank={!isEarned}
                    className="w-full max-w-[5.5rem]"
                  />
                  <span
                    className={`${DISPLAY} line-clamp-2 min-h-[2.1em] text-center text-[.95rem] leading-[1.05] font-semibold md:text-lg ${isEarned ? "" : MUTED}`}
                  >
                    {MEDALS[id].name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {missing.length > 0 && (
        <button
          type="button"
          data-testid="hp-medals-all"
          aria-expanded={isAll}
          onClick={() => setIsAll(!isAll)}
          className={`${TEXT_BUTTON} -ml-2 min-h-11 px-2 text-base md:text-lg`}
        >
          {isAll
            ? "Only the ones I have"
            : `Show the ${missing.length} I don't have`}
        </button>
      )}
      {open && (
        <MedalCard
          id={open}
          isBlank={!hasMedal(file, open)}
          note={
            !hasMedal(file, open) && MEDALS[open].of > 1
              ? `You have ${MEDALS[open].have(file)} of ${MEDALS[open].of}.`
              : undefined
          }
          returnTo={`hp-medal-open-${open}`}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}
