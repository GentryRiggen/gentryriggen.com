import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import { endingOf } from "@/lib/quiz/games/ledges/proud";
import type { Run } from "@/lib/quiz/games/ledges/run";
import Dunno from "../../Dunno";
import Heading from "../../Heading";
import { AgainIcon } from "../../icons";
import { GoButton, QuietButton } from "../../ink/Buttons";
import Says from "../../ink/Says";
import { Floor } from "../../ink/Scenery";
import { DISPLAY, EDGES, FLOOR, READING } from "../../look";
import { useStray } from "../../useStray";
import ClimbMap from "./ClimbMap";

interface ClimbEndProps {
  run: Run;
  onAgain: () => void;
  onLeave: () => void;
}

/** How high it was, and one true thing about it. Going again is one tap. */
export default function ClimbEnd({ run, onAgain, onLeave }: ClimbEndProps) {
  const isStray = useStray();
  const unlessStray = (go: () => void) => () => {
    if (!isStray()) go();
  };
  const { title, words, isBest } = endingOf(run);
  /** How high, as big as it goes: "14", and then "ledges up". */
  const [first, ...rest] = title.split(" ");
  return (
    <div
      className={`relative isolate flex h-full flex-col overflow-y-auto ${FLOOR} ${SAFE_TOP}`}
    >
      <div
        className={`mx-auto flex w-full max-w-5xl flex-1 items-stretch gap-4 pt-2 sm:gap-12 ${EDGES}`}
      >
        <ClimbMap run={run} className="w-[34%] max-w-80 shrink-0 sm:w-[38%]" />
        <div className="flex min-w-0 flex-1 flex-col justify-end gap-7 sm:gap-10 dunno-low:gap-6">
          <Says
            dunnoIs="below"
            className="px-5 py-5 sm:px-9 sm:py-8 dunno-low:sm:py-4"
          >
            <Heading
              className={`${DISPLAY} text-[2.1rem] leading-none font-extrabold sm:text-5xl dunno-low:sm:text-4xl`}
            >
              {rest.length > 0 ? (
                <>
                  <span className="block text-[5.5rem] leading-[0.85] tabular-nums sm:text-[9rem] dunno-low:sm:inline dunno-low:sm:text-6xl">
                    {first}
                  </span>{" "}
                  {rest.join(" ")}
                </>
              ) : (
                title
              )}
            </Heading>
            <p
              className={`${READING} mt-2 text-xl leading-snug sm:mt-4 sm:text-[1.9rem] dunno-low:sm:mt-2 dunno-low:sm:text-xl`}
            >
              {words}
            </p>
          </Says>
          <Dunno
            pose={isBest ? "cheer" : "up"}
            className="mb-1 w-28 sm:ml-6 sm:w-52 dunno-low:sm:ml-20 dunno-low:sm:w-24"
          />
        </div>
      </div>
      <Floor className={`pt-4 ${EDGES}`}>
        <div className="mx-auto flex max-w-4xl items-stretch justify-center gap-3 pb-1 sm:gap-5">
          <QuietButton
            onClick={unlessStray(onLeave)}
            className="shrink-0 px-4! sm:px-8!"
          >
            That’s enough
          </QuietButton>
          <GoButton
            onClick={unlessStray(onAgain)}
            className="flex-1 sm:max-w-md"
          >
            Again
            <AgainIcon className="size-9 shrink-0 sm:size-11" />
          </GoButton>
        </div>
      </Floor>
    </div>
  );
}
