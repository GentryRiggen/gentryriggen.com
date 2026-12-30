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
function Note({ children }: { children: string }) {
  return (
    <div className="dunno-hang relative isolate mx-auto w-[calc(100%-4rem)] max-w-xl origin-top px-6 pt-7 pb-6 text-dunno-ink sm:px-10 sm:pt-9 sm:pb-8 dunno-low:dunno-wide:pt-6 dunno-low:dunno-wide:pb-4">
      <LoosePeg fill="fill-dunno-body" className="-top-4 left-[14%]!" />
      <LoosePeg fill="fill-dunno-body" className="-top-4 left-[86%]!" />
      <Drawn fill="fill-dunno-sun" corner={12} wobble={3} />
      <h2
        className={`${DISPLAY} text-lg leading-tight font-extrabold sm:text-2xl`}
      >
        A note for you
      </h2>
      <p
        className={`${HAND} mt-2 leading-tight break-words ${
          children.length > 70
            ? "text-2xl sm:text-[2.1rem]"
            : "text-[1.75rem] sm:text-[2.6rem]"
        }`}
      >
        {shown(children)}
      </p>
    </div>
  );
}

/**
 * His line at home, between two pencils, with what they taught him on it, or
 * with a note from their grown-up. What isn't there yet is only dotted.
 */
export default function HungLine({
  drawings,
  note,
  className = "",
}: {
  drawings: Doodle[];
  note?: string;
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
      {note && (
        <div className="pt-12">
          <Note>{note}</Note>
        </div>
      )}
      {!note && (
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
