"use client";

import type { HouseId, Sort } from "@/lib/tattletale/types";
import { NIGHTS } from "@/lib/tattletale/nights";
import { HOUSE_IDS } from "@/lib/tattletale/house";
import type { Save } from "@/lib/tattletale/save";
import { NO_MARKS } from "@/lib/tattletale/story";
import { HOUSE_WORDS, nightCue } from "@/lib/tattletale/voice/aboard";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { MARKS } from "./Glyphs";
import SnowName from "./SnowName";
import { DISPLAY, FOCUS, MAIN, QUIET, SHADE, TEXT } from "./style";

interface TitleProps {
  save: Save;
  house: HouseId;
  onHouse: (id: HouseId) => void;
  night: number;
  onNight: (n: number) => void;
  onPlay: (sort: Sort) => void;
}

/** A night's share of the wire, and how it hangs. */
const EACH = 52;
const WIDE = EACH * NIGHTS.length;
const hang = (x: number) => 15 - 10 * (x / (WIDE / 2) - 1) ** 2;
const WIRE = `M-46-13Q-20 3 0 ${hang(0)}Q${WIDE / 2} ${2 * hang(WIDE / 2) - hang(0)} ${WIDE} ${hang(0)}Q${WIDE + 20} 3 ${WIDE + 46}-13`;

/** Over the lit house: its name, six nights on a string of lights, and Play. */
export default function Title({
  save,
  house,
  onHouse,
  night,
  onNight,
  onPlay,
}: TitleProps) {
  const { marks } = save.houses[house];
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <SnowName
        isSnowy={HOUSE_WORDS[house].isSnowy}
        className={`text-center text-[clamp(3.5rem,13vmin,7rem)] max-sm:pt-9 leading-none short:-mt-1 short:text-left short:text-5xl ${DISPLAY}`}
      />
      <div className="flex flex-col items-center gap-2 pb-1">
        {/* Where to, as so many words: a third house is one more of them. */}
        <div
          role="group"
          aria-label="Houses"
          // safe-area-ok: on a phone on its side it is under the name, as far in
          className="flex flex-wrap justify-center gap-x-6 short:absolute short:top-[calc(3.75rem+env(safe-area-inset-top))] short:left-[max(1.25rem,env(safe-area-inset-left))] short:flex-col short:items-start"
        >
          {HOUSE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              data-testid={`house-${id}`}
              aria-pressed={id === house}
              onClick={() => onHouse(id)}
              className={`pointer-events-auto relative min-h-11 cursor-pointer touch-manipulation px-1 text-lg leading-none transition-colors duration-200 motion-reduce:transition-none short:min-h-9 short:text-base ${id === house ? "text-[#ffdc98]" : "text-[#fbf0d9]/75 hover:text-[#fbf0d9]"} ${TEXT} ${SHADE} ${FOCUS}`}
            >
              {HOUSE_WORDS[id].name}
              <span
                aria-hidden="true"
                // safe-area-ok: a thread of light under the one you are at
                className={`absolute inset-x-1 bottom-1.5 h-px origin-center rounded-full bg-[#ffd27a] shadow-[0_0_6px_1px_rgba(255,190,90,.8)] transition-[scale,opacity] duration-300 motion-reduce:transition-none ${id === house ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"}`}
              />
            </button>
          ))}
        </div>
        <p
          key={night}
          className={`tattle-say pb-1 text-center text-xl leading-snug text-balance text-[#fbf0d9] short:hidden ${TEXT} ${SHADE}`}
        >
          <span
            className={`mr-2.5 text-[1.75rem] leading-none text-[#ffdc98] max-sm:mr-0 max-sm:block max-sm:pb-1 ${DISPLAY}`}
          >
            Night {night}
          </span>
          {SCRIPT[nightCue(house, night)][0]}
        </p>
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-12 short:flex-row short:gap-10">
          <div
            className="relative flex items-end"
            role="group"
            aria-label="Nights"
          >
            {NIGHTS.map((n) => {
              const had = marks[n] ?? NO_MARKS;
              const isOn = n === night;
              return (
                <button
                  key={n}
                  type="button"
                  data-testid={`night-${n}`}
                  aria-label={`Night ${n}. ${SCRIPT[nightCue(house, n)][0]}${MARKS.filter(
                    (m) => had[m.id]
                  )
                    .map((m) => ` ${m.name}.`)
                    .join("")}`}
                  aria-pressed={isOn}
                  onClick={() => onNight(n)}
                  className={`pointer-events-auto flex h-17 w-13 cursor-pointer touch-manipulation items-end justify-center pb-7.5 transition-[scale] duration-100 active:scale-90 motion-reduce:transition-none short:h-15 ${FOCUS}`}
                >
                  <span
                    className={`origin-bottom text-[1.75rem] leading-none transition-[scale,color] duration-200 motion-reduce:transition-none ${isOn ? "scale-150 text-[#ffdc98]" : "text-[#fbf0d9]/75 hover:text-[#fbf0d9]"} ${DISPLAY} ${SHADE}`}
                  >
                    {n}
                  </span>
                </button>
              );
            })}
            <svg
              viewBox={`0 0 ${WIDE} 28`}
              aria-hidden="true"
              // safe-area-ok: the wire the nights hang on, inside what is padded
              className="absolute inset-x-0 bottom-0 h-7 w-full overflow-visible"
            >
              <path
                d={WIRE}
                fill="none"
                stroke="#0a0f24"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {NIGHTS.flatMap((n, i) =>
                MARKS.map(({ id }, k) => {
                  const x = (i + 0.5) * EACH + (k - 1) * 13;
                  return (
                    <g
                      key={`${n}${id}`}
                      transform={`translate(${x} ${hang(x)})`}
                    >
                      <rect
                        x="-1.6"
                        y="-.6"
                        width="3.2"
                        height="3.4"
                        rx=".8"
                        fill="#0a0f24"
                      />
                      <path
                        d="M-1.6 2.600c-1.4 1-2 2.2-2 3.500a3.6 3.6 0 0 0 7.2 0c0-1.3-.6-2.5-2-3.500Z"
                        className={
                          marks[n]?.[id]
                            ? "fill-[#ffd27a] drop-shadow-[0_0_5px_rgba(255,190,90,1)]"
                            : "fill-[#c9d6f5]/35 stroke-[#dfe8ff]/60 stroke-[.7]"
                        }
                      />
                    </g>
                  );
                })
              )}
            </svg>
          </div>
          <div className="flex items-center gap-1">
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
    </div>
  );
}
