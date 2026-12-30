import type { ChoiceView } from "@/lib/quiz/api";
import { TickIcon } from "./icons";
import { READING, shown, SLAB } from "./look";
import QuizPicture from "./pictures/QuizPicture";

interface ChoicesProps {
  choices: ChoiceView[];
  picked: string | null;
  onPick: (id: string) => void;
}

const LETTERS = ["A", "B", "C", "D"];

/**
 * Three or four big things to tap. Tapping only picks: nothing is sent yet. The
 * picked one is never the yellow of "I don't know".
 */
export default function Choices({ choices, picked, onPick }: ChoicesProps) {
  const longest = Math.max(
    ...choices.map((choice) => ("label" in choice ? choice.label.length : 0))
  );
  const isList = longest > 14;
  const text = isList
    ? "text-xl leading-snug text-left sm:text-[1.6rem]"
    : longest > 6
      ? "text-3xl text-center"
      : "text-5xl text-center";
  return (
    <div
      role="group"
      aria-label="Answers to choose from"
      className={`grid ${isList ? "grid-cols-1 gap-2.5" : "grid-cols-2 gap-3"}`}
    >
      {choices.map((choice, place) => {
        const isPicked = choice.id === picked;
        return (
          <button
            key={choice.id}
            type="button"
            aria-pressed={isPicked}
            onClick={() => onPick(choice.id)}
            className={`${SLAB} relative flex items-center rounded-[1.6rem] border-[5px] ${
              isPicked
                ? "border-dunno-ink bg-dunno-ear"
                : "border-transparent bg-dunno-page"
            } ${
              isList
                ? "min-h-16 py-2 pr-14 sm:min-h-[4.3rem] pl-5"
                : "min-h-24 justify-center p-3 sm:min-h-32 sm:p-4"
            }`}
          >
            {"picture" in choice ? (
              <QuizPicture
                picture={choice.picture}
                label={`Picture ${LETTERS[place] ?? place + 1}`}
                className="max-h-[17vh] w-full sm:max-h-[23vh] max-w-52"
              />
            ) : (
              <span
                className={`${READING} w-full font-bold text-dunno-ink ${text}`}
              >
                {shown(choice.label)}
              </span>
            )}
            {isPicked && (
              <span className="absolute -top-2 -right-2 flex size-11 items-center justify-center rounded-full bg-dunno-ink text-white">
                <TickIcon className="size-6" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
