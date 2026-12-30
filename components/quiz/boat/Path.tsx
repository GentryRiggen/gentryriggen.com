import type { Day, PathStep } from "@/lib/quiz/boat/view";
import { GoIcon, TickIcon } from "../icons";
import Drawn from "../ink/Drawn";
import { DISPLAY, READING, shown } from "../look";
import { dayWords } from "./words";

const isBehind = ({ is }: PathStep) => is === "done" || is === "got";

/** What stands over a step that is still to come. */
const AHEAD = { next: "Next", later: "After that", far: "One day" } as const;

/** The way through a room, for those who can't read it. */
export function pathAloud(path: readonly PathStep[]): string[] {
  const behind = path.filter(isBehind);
  return [
    ...(behind.length > 0
      ? ["Look what you can do.", ...behind.map(({ can }) => `${can}.`)]
      : []),
    ...path.flatMap(({ is, can }) =>
      is === "done" || is === "got" ? [] : [`${AHEAD[is]}.`, `${can}.`]
    ),
  ];
}

/**
 * One thing they can do after the other: what they have got, where they are and
 * where it goes. It goes down, like a rope from deck to deck.
 */
export default function Path({
  path,
  today,
}: {
  path: readonly PathStep[];
  today: Day;
}) {
  const behind = path.filter(isBehind);
  return (
    <div className="relative isolate">
      {behind.length > 0 && (
        <h3
          className={`${DISPLAY} mb-2 text-xl leading-tight font-extrabold sm:text-[1.6rem]`}
        >
          You can
        </h3>
      )}
      <ol className="relative isolate flex flex-col gap-2 dunno-low:gap-1">
        <Rope />
        {path.map((step) => (
          <Row key={step.can} step={step} today={today} />
        ))}
      </ol>
    </div>
  );
}

function Row({ step, today }: { step: PathStep; today: Day }) {
  const { can, is, day } = step;
  const over = is === "done" || is === "got" ? null : AHEAD[is];
  const isNext = is === "next";
  return (
    <li
      data-step={is}
      className={`relative isolate flex min-h-13 items-center gap-3 pr-3 sm:gap-4 ${
        isNext ? "my-1 py-2.5 text-dunno-ink" : "py-1.5 text-dunno-line"
      }`}
    >
      {isNext && <Drawn fill="fill-dunno-sun" corner={16} />}
      <span
        className={`relative isolate ml-2 flex size-10 shrink-0 items-center justify-center ${
          is === "done" ? "text-dunno-on" : ""
        }`}
      >
        <Drawn
          pen={3.5}
          corner={20}
          wobble={1.2}
          fill={
            is === "done"
              ? "fill-dunno-body"
              : isNext
                ? "fill-dunno-page"
                : "fill-dunno-paper"
          }
          line={is === "later" || is === "far" ? "dotted" : "whole"}
        />
        {isBehind(step) && <TickIcon className="size-7" />}
        {isNext && <GoIcon className="size-6" />}
      </span>
      <span
        className={`${READING} min-w-0 text-lg leading-tight sm:text-[1.35rem]`}
      >
        {over && (
          <span className={`${DISPLAY} block text-[0.8em] font-extrabold`}>
            {over}
          </span>
        )}
        <span className={isNext ? "font-bold" : ""}>{shown(can)}</span>
        {day && (
          <span className="block text-[0.78em]">
            {dayWords(day, today).title}
          </span>
        )}
      </span>
    </li>
  );
}

function Rope() {
  return (
    <svg
      viewBox="0 0 10 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute top-4 bottom-4 left-5 -z-20 h-[calc(100%-2rem)] w-4 overflow-visible"
    >
      <path
        d="M5 0 Q0 25 5 50 T5 100"
        vectorEffect="non-scaling-stroke"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="2 11"
        className="fill-none stroke-dunno-line"
      />
    </svg>
  );
}
