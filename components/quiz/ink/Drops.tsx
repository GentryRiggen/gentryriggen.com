import type { Part } from "@/lib/quiz/api";
import { DISPLAY } from "../look";

/** A drop of ink, a little uneven, as he drew it. */
const DROP =
  "M20 3 C24 11 34 17 34 26 C34 33 28 38 20 38 C12 38 6 33 6 26 C6 17 16 11 20 3 Z";

/**
 * How far they are through this one question, as a hard one takes a few
 * answers: a drop of their ink for each they have given, and an empty one for
 * each to come. What is filled never empties again.
 */
export default function Drops({ done, left }: Part) {
  const total = done + left;
  return (
    <div
      role="img"
      aria-label={`Step ${done + 1} of ${total} of this question`}
      data-drops={`${done}/${total}`}
      className={`${DISPLAY} flex items-center gap-1 text-dunno-line sm:gap-1.5`}
    >
      {Array.from({ length: total }, (_, i) => (
        <svg
          key={i < done ? `done ${i}` : i}
          viewBox="0 0 40 41"
          aria-hidden="true"
          className={`size-6 overflow-visible sm:size-8 dunno-short:size-6 ${
            i === done - 1 ? "dunno-drop" : ""
          }`}
        >
          <path
            d={DROP}
            strokeWidth={i < done ? 4 : 4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={i > done ? "0.5 9.4" : undefined}
            className={`stroke-dunno-line ${
              i < done
                ? "fill-dunno-body"
                : i === done
                  ? "fill-dunno-sun"
                  : "fill-none"
            }`}
          />
        </svg>
      ))}
      <span className="ml-1.5 text-base leading-none font-extrabold whitespace-nowrap sm:ml-2.5 sm:text-xl">
        {left === 1 ? "Nearly there" : `${left} to go`}
      </span>
    </div>
  );
}
