"use client";

import { useLayoutEffect, useRef } from "react";
import type { HouseId, Sort } from "@/lib/tattletale/types";
import { NIGHTS } from "@/lib/tattletale/nights";
import type { Save } from "@/lib/tattletale/save";
import { NO_MARKS } from "@/lib/tattletale/story";
import { HOUSE_WORDS, nightCue } from "@/lib/tattletale/voice/aboard";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { sidePicture } from "./fronts";
import { MARKS } from "./Glyphs";
import Lantern from "./Lantern";
import { DISPLAY, FOCUS, SHADE, TEXT } from "./style";

interface NightsProps {
  save: Save;
  house: HouseId;
  night: number;
  onNight: (n: number) => void;
  onPlay: (sort: Sort) => void;
  /** What is left for the house: how much of each edge is taken. */
  onKept: (kept: { top: number; bottom: number; left: number }) => void;
}

/** Two ways to hide, and neither is the lesser one. */
const WAYS = [
  { sort: "things", name: "Be a thing", picture: "thing" },
  { sort: "hiding", name: "Just hide", picture: "hiding" },
] as const satisfies readonly { sort: Sort; name: string; picture: string }[];

/** Over the lit house: six lanterns, a night each, and two ways to hide. */
export default function Nights({
  save,
  house,
  night,
  onNight,
  onPlay,
  onKept,
}: NightsProps) {
  const { marks } = save.houses[house];
  const page = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLHeadingElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  const kept = useRef(onKept);
  useLayoutEffect(() => {
    kept.current = onKept;
  });
  useLayoutEffect(() => {
    const look = () =>
      kept.current({
        top: name.current!.getBoundingClientRect().bottom,
        bottom:
          page.current!.getBoundingClientRect().bottom -
          rest.current!.getBoundingClientRect().top,
        left: 0,
      });
    look();
    const size = new ResizeObserver(look);
    for (const o of [page, name, rest]) size.observe(o.current!);
    return () => size.disconnect();
  }, []);
  return (
    <div
      ref={page}
      data-testid="nights"
      className={`tattle-in pointer-events-none absolute inset-0 isolate flex flex-col justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        // safe-area-ok: the night comes up a little, for what is written on it
        className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-[linear-gradient(to_top,rgba(7,11,30,.9),rgba(7,11,30,.5)_55%,transparent)]"
      />
      <h2
        ref={name}
        className={`text-center text-4xl leading-tight text-[#fff3d8] max-sm:text-3xl short:text-2xl ${DISPLAY} ${SHADE}`}
      >
        {HOUSE_WORDS[house].name}
      </h2>
      <div
        ref={rest}
        className="flex flex-col items-center gap-3 short:gap-1.5"
      >
        <p
          key={night}
          className={`tattle-say text-center text-2xl leading-snug text-balance text-[#fbf0d9] max-sm:min-h-12 max-sm:text-lg max-sm:leading-tight short:min-h-0 short:text-lg ${TEXT} ${SHADE}`}
        >
          {SCRIPT[nightCue(house, night)][0]}
        </p>
        <div className="flex w-full items-end justify-center gap-10 max-lg:gap-6 portrait:flex-col portrait:items-center portrait:gap-4">
          <div role="group" aria-label="Nights" className="flex flex-none">
            {NIGHTS.map((n) => {
              const had = marks[n] ?? NO_MARKS;
              const isOn = n === night;
              const won = MARKS.filter((m) => had[m.id]);
              return (
                <button
                  key={n}
                  type="button"
                  data-testid={`night-${n}`}
                  aria-label={`Night ${n}. ${SCRIPT[nightCue(house, n)][0]}${won
                    .map((m) => ` ${m.name}.`)
                    .join("")}`}
                  aria-pressed={isOn}
                  onClick={() => onNight(n)}
                  className={`pointer-events-auto flex w-[4.5rem] cursor-pointer touch-manipulation flex-col items-center gap-0.5 rounded-xl pt-1 transition-[scale] duration-100 active:scale-90 motion-reduce:transition-none sm:portrait:w-26 max-sm:w-[calc((100vw-2rem)/6)] short:w-13 ${FOCUS}`}
                >
                  <Lantern
                    lit={won.length}
                    isOn={isOn}
                    className="w-16 max-sm:w-13 sm:portrait:w-20 short:w-11"
                  />
                  <span
                    className={`text-4xl leading-none transition-colors duration-200 max-sm:text-3xl short:text-2xl ${isOn ? "text-[#ffdc98]" : "text-[#fbf0d9]/75"} ${DISPLAY} ${SHADE}`}
                  >
                    {n}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex w-full max-w-[29rem] gap-4 max-lg:gap-3 portrait:max-w-none">
            {WAYS.map(({ sort, name: word, picture }) => (
              <button
                key={sort}
                type="button"
                data-testid={`play-${sort}`}
                onClick={() => onPlay(sort)}
                className={`group pointer-events-auto relative flex h-36 flex-1 cursor-pointer touch-manipulation items-end justify-center overflow-hidden rounded-2xl shadow-[0_0_0_1px_rgba(251,240,217,.45),0_4px_16px_rgba(8,10,20,.5)] transition-[scale] duration-150 active:scale-[.97] motion-reduce:transition-none max-sm:h-30 sm:portrait:h-52 short:h-24 ${FOCUS}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- a static export: nothing to optimise */}
                <img
                  src={sidePicture(picture, "wide")}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 size-full object-cover transition-[filter] group-hover:brightness-110"
                />
                <span
                  // safe-area-ok: a shadow under the word
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-[linear-gradient(to_top,rgba(10,7,14,.88),rgba(10,7,14,.4)_45%,transparent)]"
                />
                <span
                  className={`relative pb-2 text-3xl leading-none whitespace-nowrap text-[#fff3d8] max-sm:text-2xl short:text-xl ${DISPLAY} ${SHADE}`}
                >
                  {word}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
