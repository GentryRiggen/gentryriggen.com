"use client";

import { PEOPLE_MODES, type PeopleMode } from "@/lib/shipwreck/people/mode";
import { FOCUS } from "./styles";

const WORDS: Record<PeopleMode, string> = {
  off: "Off",
  boats: "In the lifeboats",
  splash: "Lifeboats and splashes",
  everyone: "Everybody jumps",
};

interface PeopleChoiceProps {
  mode: PeopleMode;
  onMode: (mode: PeopleMode) => void;
}

/**
 * The grown-ups' "Show people" choice (1.78): the one control, in the title
 * screen's text for grown-ups and in the night's Help. It takes effect at
 * once, even in the middle of a run.
 */
export default function PeopleChoice({ mode, onMode }: PeopleChoiceProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Show people"
      data-testid="shipwreck-people-choice"
      className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-3xl border border-white/25 bg-slate-950/75 p-1 text-sm font-semibold text-slate-50"
    >
      <span className="px-3 py-1">Show people</span>
      <span className="flex flex-wrap justify-center gap-1">
        {PEOPLE_MODES.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={m === mode}
            data-testid={`shipwreck-people-${m}`}
            onClick={() => onMode(m)}
            className={`min-h-12 touch-manipulation rounded-full px-4 active:scale-95 motion-reduce:active:scale-100 ${
              m === mode
                ? "bg-sky-500 text-white"
                : "text-slate-200 hover:bg-white/10"
            } ${FOCUS}`}
          >
            {WORDS[m]}
          </button>
        ))}
      </span>
    </div>
  );
}
