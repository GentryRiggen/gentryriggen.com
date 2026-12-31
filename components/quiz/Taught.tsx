import type { ReactNode } from "react";
import type { Recap, RoundView } from "@/lib/quiz/api";
import type { Doodle } from "@/lib/quiz/doodles";
import Drawing from "./ink/Drawing";
import Panel from "./ink/Panel";
import { DISPLAY, shown } from "./look";

const MOST = 3;

/** The last few things they taught Dunno, from the round before. */
export function drawingsOf(view: RoundView | null): Doodle[] {
  const known: Recap["known"] = view?.recap?.known ?? [];
  const drawn = known.length
    ? known.map(({ doodle }) => doodle)
    : (view?.line ?? []).flatMap((one) =>
        one?.is === "known" ? [one.doodle] : []
      );
  return [...new Set(drawn)].slice(-MOST);
}

/** What their grown-up wrote for them. Dunno reads it out. */
function Note({
  children,
  isShort,
}: {
  children: string;
  /** Something else comes under it. */
  isShort: boolean;
}) {
  return (
    <div
      className={`relative isolate px-5 text-dunno-ink sm:px-8 ${
        isShort ? "py-4 sm:py-5 dunno-low:sm:py-4" : "py-5 sm:py-8"
      }`}
    >
      <Panel fill="bg-dunno-sun" line="none" />
      <h2 className={`${DISPLAY} text-base font-medium sm:text-xl`}>
        A note for you
      </h2>
      <p
        className={`${DISPLAY} mt-1 leading-snug font-semibold break-words ${
          isShort
            ? "text-xl sm:text-2xl"
            : children.length > 70
              ? "text-xl sm:text-[1.8rem]"
              : "text-2xl sm:text-[2.2rem]"
        }`}
      >
        {shown(children)}
      </p>
    </div>
  );
}

/**
 * Beside the one thing to do at home: what their grown-up has for them, or else
 * the pictures of what they taught Dunno the last time.
 */
export default function Taught({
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
  if (note || cards) {
    return (
      <div className={`flex flex-col gap-4 sm:gap-5 ${className}`}>
        {note && <Note isShort={Boolean(cards)}>{note}</Note>}
        {cards}
      </div>
    );
  }
  if (drawings.length === 0) return null;
  return (
    <div
      aria-hidden="true"
      className={`grid grid-cols-3 content-center gap-3 sm:gap-5 ${className}`}
    >
      {drawings.map((doodle) => (
        <span
          key={doodle}
          className="relative isolate flex aspect-square items-center justify-center"
        >
          <Panel />
          <Drawing of={doodle} pen={4} className="w-[56%]" />
        </span>
      ))}
    </div>
  );
}
