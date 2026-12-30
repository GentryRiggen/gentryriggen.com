import type { ChoiceView } from "@/lib/quiz/api";
import { TickIcon } from "./icons";
import Drawn from "./ink/Drawn";
import { READING, shown, SLAB } from "./look";
import QuizPicture from "./pictures/QuizPicture";

interface ChoicesProps {
  choices: ChoiceView[];
  picked: string | null;
  onPick: (id: string) => void;
}

/** How wide a word is, in letters: an m or a w takes the room of more. */
const widthOf = (word: string) =>
  word.length + 0.65 * (word.match(/[mw]/gi)?.length ?? 0);

/** Wider than this, a word doesn't fit beside another, on a small phone. */
const WIDE = 7.2;
/** Up to this, it fits there in the biggest letters. */
const NARROW = 4.7;

const LETTERS = ["A", "B", "C", "D"];

/**
 * Three or four big things to tap. Tapping only picks: nothing is sent yet. The
 * picked one is pink, as all that is theirs, and never the yellow of "I don't
 * know". It has a thicker line and a tick too.
 */
export default function Choices({ choices, picked, onPick }: ChoicesProps) {
  const longest = Math.max(
    ...choices.map((choice) => ("label" in choice ? choice.label.length : 0))
  );
  const isList = longest > 14;
  // A word is never cut, and never broken in two: they have to read it.
  const widest = Math.max(
    ...choices.flatMap((choice) =>
      "label" in choice ? choice.label.split(" ").map(widthOf) : [0]
    )
  );
  const isWide = widest > WIDE;
  const text = isList
    ? "text-xl leading-snug text-left sm:text-[1.6rem]"
    : longest > 6 || isWide
      ? "text-[1.7rem] leading-tight text-center sm:text-3xl"
      : widest > NARROW
        ? "text-[1.7rem] text-center min-[360px]:text-[2.1rem] sm:text-[2.4rem]"
        : "text-[2.6rem] text-center sm:text-5xl";
  return (
    <div
      role="group"
      data-choices
      aria-label="Answers to choose from"
      className={`grid scroll-mb-[calc(var(--band)+0.75rem)] dunno-wide:scroll-mb-2 ${
        !isList
          ? `gap-3 sm:gap-4 dunno-short:gap-2 ${
              isWide
                ? "grid-cols-1 sm:grid-cols-2 dunno-wide:grid-cols-1"
                : "grid-cols-2"
            }`
          : `grid-cols-1 gap-2.5 sm:gap-3.5 dunno-short:gap-2 ${
              longest > 36 ? "" : "sm:grid-cols-2 dunno-wide:grid-cols-1"
            }`
      }`}
    >
      {choices.map((choice, place) => {
        const isPicked = choice.id === picked;
        return (
          <button
            key={choice.id}
            type="button"
            aria-pressed={isPicked}
            onClick={() => onPick(choice.id)}
            className={`${SLAB} relative isolate flex items-center ${
              isList
                ? "min-h-16 py-2.5 pr-14 pl-5 sm:min-h-[4.6rem] sm:pl-7"
                : `justify-center p-3 sm:p-4 ${
                    isWide
                      ? "min-h-18 sm:min-h-32 dunno-wide:min-h-18"
                      : "min-h-24 sm:min-h-32"
                  }`
            }`}
          >
            <Drawn
              fill={isPicked ? "fill-dunno-ear" : "fill-dunno-page"}
              pen={isPicked ? 6.5 : 3.5}
              corner={20}
            />
            {"picture" in choice ? (
              <QuizPicture
                picture={choice.picture}
                label={`Picture ${LETTERS[place] ?? place + 1}`}
                className="mx-auto max-h-[17vh] w-full max-w-52 sm:max-h-[21vh] dunno-short:max-h-[18vh]"
              />
            ) : (
              <span
                className={`${READING} w-full font-bold text-dunno-ink ${text}`}
              >
                {shown(choice.label)}
              </span>
            )}
            {isPicked && (
              <span className="absolute -top-2 -right-1 flex size-11 items-center justify-center rounded-full bg-dunno-ink text-dunno-page">
                <TickIcon className="size-6" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
