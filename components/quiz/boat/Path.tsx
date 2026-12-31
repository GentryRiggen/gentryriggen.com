import type { Day, PathStep } from "@/lib/quiz/boat/view";
import { GoIcon, TickIcon } from "../icons";
import Panel from "../ink/Panel";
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
 * where it goes. It goes down.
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
          className={`${DISPLAY} mb-2 text-xl leading-tight font-semibold sm:text-[1.6rem]`}
        >
          You can
        </h3>
      )}
      <ol className="relative isolate flex flex-col gap-2 dunno-low:gap-1">
        <span
          aria-hidden="true"
          className="absolute top-6 bottom-6 left-[1.6rem] -z-20 w-[3px] rounded-full bg-dunno-shade"
        />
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
        isNext ? "my-1 py-2.5 text-dunno-ink" : "py-1.5 text-dunno-ink"
      }`}
    >
      {isNext && <Panel fill="bg-dunno-sun" line="none" round="m" />}
      <span
        className={`relative isolate ml-2 flex size-10 shrink-0 items-center justify-center ${
          is === "done" ? "text-dunno-on" : ""
        }`}
      >
        <Panel
          round="full"
          fill={
            is === "done"
              ? "bg-dunno-body"
              : isNext
                ? "bg-dunno-page"
                : "bg-dunno-paper"
          }
          line={
            is === "done" || isNext ? "none" : is === "got" ? "soft" : "dashed"
          }
        />
        {isBehind(step) && <TickIcon className="size-7" />}
        {isNext && <GoIcon className="size-6" />}
      </span>
      <span
        className={`${READING} min-w-0 text-lg leading-tight sm:text-[1.35rem]`}
      >
        {over && (
          <span className={`${DISPLAY} block text-[0.8em] font-semibold`}>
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
