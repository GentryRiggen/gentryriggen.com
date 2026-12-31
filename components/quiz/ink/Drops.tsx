import type { Part } from "@/lib/quiz/api";
import { DISPLAY } from "../look";

/**
 * How far they are through this one question, as a hard one takes a few
 * answers: a bar for each they have given, and an empty one for each to come.
 * What is filled never empties again.
 */
export default function Drops({ done, left }: Part) {
  const total = done + left;
  return (
    <div
      role="img"
      aria-label={`Step ${done + 1} of ${total} of this question`}
      data-drops={`${done}/${total}`}
      className={`${DISPLAY} flex items-center gap-1.5 text-dunno-ink sm:gap-2`}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i < done ? `done ${i}` : i}
          className={`h-2.5 w-7 rounded-full sm:h-3 sm:w-11 ${
            i < done
              ? "bg-dunno-body"
              : i === done
                ? "bg-dunno-sun"
                : "bg-dunno-shade"
          } ${i === done - 1 ? "dunno-drop" : ""}`}
        />
      ))}
      <span className="ml-1.5 text-base leading-none font-medium whitespace-nowrap sm:ml-2 sm:text-lg">
        {left === 1 ? "Nearly there" : `${left} to go`}
      </span>
    </div>
  );
}
