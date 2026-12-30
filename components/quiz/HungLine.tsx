import type { ReactNode } from "react";
import type { Recap, RoundView } from "@/lib/quiz/api";
import type { Doodle } from "@/lib/quiz/doodles";
import Drawing from "./ink/Drawing";
import Drawn from "./ink/Drawn";
import { LoosePeg, Post } from "./ink/Scenery";
import { DISPLAY, HAND, shown } from "./look";

const SHEETS = 3;

/** The last few things he drew, from the round before. */
export function drawingsOf(view: RoundView | null): Doodle[] {
  const known: Recap["known"] = view?.recap?.known ?? [];
  const drawn = known.length
    ? known.map(({ doodle }) => doodle)
    : (view?.line ?? []).flatMap((one) =>
        one?.is === "known" ? [one.doodle] : []
      );
  return [...new Set(drawn)].slice(-SHEETS);
}

/** How low the line hangs where each of them is. */
const HANGS = [
  "mt-[14px] -rotate-2",
  "mt-[25px] rotate-1",
  "mt-[14px] rotate-2",
];

/** What their grown-up wrote, pinned up for them. He reads it out. */
function Note({
  children,
  isShort,
}: {
  children: string;
  /** Something else hangs under it. */
  isShort: boolean;
}) {
  return (
    <div
      className={`dunno-hang relative isolate mx-auto max-w-xl origin-top text-dunno-ink ${
        isShort
          ? "w-[calc(100%-3.5rem)] px-5 pt-5 pb-3 sm:px-8 sm:pt-7 sm:pb-5 dunno-low:sm:pt-5 dunno-low:sm:pb-3"
          : "w-[calc(100%-4rem)] px-6 pt-7 pb-6 sm:px-10 sm:pt-9 sm:pb-8 dunno-low:dunno-wide:pt-6 dunno-low:dunno-wide:pb-4"
      }`}
    >
      <LoosePeg fill="fill-dunno-body" className="-top-4 left-[14%]!" />
      <LoosePeg fill="fill-dunno-body" className="-top-4 left-[86%]!" />
      <Drawn fill="fill-dunno-sun" corner={12} wobble={3} />
      <h2
        className={`${DISPLAY} text-lg leading-tight font-extrabold sm:text-2xl`}
      >
        A note for you
      </h2>
      <p
        className={`${HAND} leading-tight break-words ${
          isShort
            ? "mt-1 text-[1.4rem] sm:text-[1.85rem]"
            : children.length > 70
              ? "mt-2 text-2xl sm:text-[2.1rem]"
              : "mt-2 text-[1.75rem] sm:text-[2.6rem]"
        }`}
      >
        {shown(children)}
      </p>
    </div>
  );
}

/**
 * His line at home, between two pencils, with what they taught him on it, or
 * with what their grown-up has for them. What isn't there yet is only dotted.
 */
export default function HungLine({
  drawings,
  note,
  cards,
  className = "",
}: {
  drawings: Doodle[];
  note?: string;
  /** Under the note, when there are both. */
  cards?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Post fill="bg-dunno-sun" className="left-0" />
      <Post fill="bg-dunno-number" className="right-0" />
      <svg
        viewBox="0 0 100 28"
        aria-hidden="true"
        preserveAspectRatio="none"
        className="absolute inset-x-3 top-8 h-7 w-[calc(100%-1.5rem)] overflow-visible"
      >
        <path
          d="M0 0 Q50 52 100 0"
          vectorEffect="non-scaling-stroke"
          strokeWidth="4"
          className="fill-none stroke-dunno-line"
        />
      </svg>
      {(note || cards) && (
        <div className="flex flex-col gap-6 pt-12">
          {note && <Note isShort={Boolean(cards)}>{note}</Note>}
          {cards}
        </div>
      )}
      {!note && !cards && (
        <div
          aria-hidden="true"
          className="absolute inset-x-9 top-8 flex justify-around gap-3 sm:gap-6"
        >
          {Array.from({ length: SHEETS }, (_, i) => {
            const doodle = drawings[i];
            return (
              <span key={i} className={`w-full max-w-44 ${HANGS[i]}`}>
                <span className="dunno-hang relative isolate flex aspect-[5/6] w-full origin-top items-center justify-center">
                  <LoosePeg fill="fill-dunno-body" className="-top-4" />
                  <Drawn
                    fill={doodle ? "fill-dunno-page" : "fill-dunno-paper"}
                    line={doodle ? "whole" : "dashed"}
                    corner={12}
                  />
                  <Drawing
                    of={doodle ?? "ask"}
                    as={doodle ? "known" : "drying"}
                    pen={doodle ? 5 : 7}
                    className="w-[58%]"
                  />
                </span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
