"use client";

import type { Sort } from "@/lib/tattletale/types";
import { NIGHTS } from "@/lib/tattletale/nights";
import type { Save } from "@/lib/tattletale/save";
import { NO_MARKS } from "@/lib/tattletale/story";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import type { HouseCue } from "@/lib/tattletale/voice/script";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { MARKS } from "./Glyphs";
import { DISPLAY, FOCUS, MAIN, QUIET, SHADE } from "./style";

interface TitleProps {
  save: Save;
  night: number;
  onNight: (n: number) => void;
  onPlay: (sort: Sort) => void;
}

/** Over the lit house: its name, six nights, and Play. */
export default function Title({ save, night, onNight, onPlay }: TitleProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <p
        aria-hidden="true"
        className={`pt-1 text-center text-[clamp(3.25rem,13vmin,7rem)] leading-none text-[#fbf0d9] short:text-left short:text-5xl ${DISPLAY} ${SHADE}`}
      >
        Tattletale
      </p>
      <div className="flex flex-col items-center gap-4 pb-1 sm:flex-row sm:justify-center sm:gap-8 short:flex-row short:justify-center short:gap-5">
        <div className="flex items-end gap-1" role="group" aria-label="Nights">
          <span
            aria-hidden="true"
            className={`hidden pr-3 pb-6 text-2xl text-[#fbf0d9] sm:block ${DISPLAY} ${SHADE}`}
          >
            Night
          </span>
          {NIGHTS.map(({ n }) => {
            const had = save.marks[n] ?? NO_MARKS;
            const isOn = n === night;
            return (
              <button
                key={n}
                type="button"
                data-testid={`night-${n}`}
                aria-label={`Night ${n}. ${SCRIPT[`night-${n}` as HouseCue][0]}${MARKS.filter(
                  (m) => had[m.id]
                )
                  .map((m) => ` ${m.name}.`)
                  .join("")}`}
                aria-pressed={isOn}
                onClick={() => onNight(n)}
                className={`pointer-events-auto flex min-h-16 w-13 cursor-pointer touch-manipulation flex-col items-center justify-end transition-opacity ${isOn ? "opacity-100" : "opacity-60 hover:opacity-100"} ${FOCUS}`}
              >
                <span
                  className={`leading-none text-[#fbf0d9] ${isOn ? "text-5xl short:text-4xl" : "text-3xl short:text-2xl"} ${DISPLAY} ${SHADE}`}
                >
                  {n}
                </span>
                <span className="flex h-6 items-center gap-0.5">
                  {MARKS.map(({ id, Glyph }) =>
                    had[id] ? (
                      <Glyph
                        key={id}
                        className="size-4 text-[#ffcf7a] drop-shadow-[0_0_2px_rgba(8,10,20,.9)]"
                      />
                    ) : (
                      <span
                        key={id}
                        className="mx-1 size-1 rounded-full bg-[#fbf0d9]/60"
                      />
                    )
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center">
          <button
            type="button"
            data-testid="play"
            onClick={() => onPlay("things")}
            className={MAIN}
          >
            Play
          </button>
          <button
            type="button"
            data-testid="play-hiding"
            onClick={() => onPlay("hiding")}
            className={QUIET}
          >
            Just hiding
          </button>
        </div>
      </div>
    </div>
  );
}
