"use client";

import { useLayoutEffect, useRef } from "react";
import type { HouseId, Sort } from "@/lib/tattletale/types";
import { NIGHTS } from "@/lib/tattletale/nights";
import type { Save } from "@/lib/tattletale/save";
import { NO_MARKS } from "@/lib/tattletale/story";
import { HOUSE_WORDS, nightCue } from "@/lib/tattletale/voice/aboard";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { MARKS, PeekGlyph } from "./Glyphs";
import Houses from "./Houses";
import SnowName from "./SnowName";
import { DISPLAY, FOCUS, KEY, KEY_WORD, MAIN, SHADE, TEXT } from "./style";

interface TitleProps {
  save: Save;
  house: HouseId;
  onHouse: (id: HouseId) => void;
  onInside: () => void;
  night: number;
  onNight: (n: number) => void;
  onPlay: (sort: Sort) => void;
  /** What is left for the house: how much of each edge is taken. */
  onKept: (kept: { top: number; bottom: number; left: number }) => void;
}

/** One tap each, as Play is. */
const OTHER_WAYS = [
  { sort: "hiding", word: "Just hiding", Glyph: PeekGlyph },
] as const satisfies readonly { sort: Sort; word: string; Glyph: unknown }[];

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
  onInside,
  night,
  onNight,
  onPlay,
  onKept,
}: TitleProps) {
  const { marks } = save.houses[house];
  const page = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const houses = useRef<HTMLDivElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  const kept = useRef(onKept);
  useLayoutEffect(() => {
    kept.current = onKept;
  });
  useLayoutEffect(() => {
    const look = () => {
      const all = page.current!.getBoundingClientRect();
      const side = houses.current!.getBoundingClientRect();
      const low = rest.current!.getBoundingClientRect();
      // On a phone on its side the name is beside the roof and not over it.
      const isSide = side.top < low.top;
      kept.current({
        top: isSide ? 12 : name.current!.getBoundingClientRect().bottom,
        bottom: all.bottom - low.top,
        left: isSide ? side.right : 0,
      });
    };
    look();
    const size = new ResizeObserver(look);
    for (const o of [page, name, houses, rest]) size.observe(o.current!);
    return () => size.disconnect();
  }, []);
  return (
    <div
      ref={page}
      className={`pointer-events-none absolute inset-0 isolate flex flex-col justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        // safe-area-ok: the night comes up a little, for what is written on it
        className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-[linear-gradient(to_top,rgba(7,11,30,.78),rgba(7,11,30,.4)_55%,transparent)] max-sm:h-1/2 max-sm:bg-[linear-gradient(to_top,rgba(7,11,30,.98),rgba(7,11,30,.9)_28%,rgba(7,11,30,.55)_60%,transparent)]"
      />
      <div ref={name}>
        <SnowName
          isSnowy={HOUSE_WORDS[house].isSnowy}
          className={`text-center text-[clamp(3.5rem,13vmin,7rem)] max-sm:pt-9 leading-none short:-mt-1 short:text-left short:text-5xl ${DISPLAY}`}
        />
      </div>
      <div ref={rest} className="flex flex-col items-center gap-2 pb-1">
        <div
          ref={houses}
          // safe-area-ok: on a phone on its side it is under the name, as far in
          className="w-full pb-1 short:absolute short:top-[calc(4.25rem+env(safe-area-inset-top))] short:left-[max(1rem,env(safe-area-inset-left))] short:w-auto short:pb-0"
        >
          <Houses house={house} onHouse={onHouse} onInside={onInside} />
        </div>
        <p
          key={night}
          className={`tattle-say pb-1 text-center text-xl leading-snug text-balance text-[#fbf0d9] max-sm:min-h-13 max-sm:text-[1.0625rem] short:hidden ${TEXT} ${SHADE}`}
        >
          <span
            className={`mr-2.5 text-[1.75rem] leading-none text-[#ffdc98] max-sm:mr-2 max-sm:text-xl max-sm:leading-none ${DISPLAY}`}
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
          {/* The ways to play: the usual one, and a sign for each other. */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="play"
              onClick={() => onPlay("things")}
              className={MAIN}
            >
              Play
            </button>
            {OTHER_WAYS.map(({ sort, word, Glyph }) => (
              <button
                key={sort}
                type="button"
                data-testid={`play-${sort}`}
                onClick={() => onPlay(sort)}
                className={`pointer-events-auto w-20! ${KEY}`}
              >
                <Glyph className="size-7" />
                <span className={KEY_WORD}>{word}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
