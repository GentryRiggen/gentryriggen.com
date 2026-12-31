import type { RoundState, RoundStore } from "@/lib/quiz/client/roundStore";
import Dunno from "../Dunno";
import Heading from "../Heading";
import { EarIcon, GoIcon } from "../icons";
import { GoButton } from "../ink/Buttons";
import Says from "../ink/Says";
import { DISPLAY, READING } from "../look";
import ReadWords from "../ReadWords";
import { useStray } from "../useStray";
import Page from "./Page";
import { wordOf } from "./wordOf";

/** Headings for the ones that explain something. The rest speak for themselves. */
const TITLES: Partial<Record<string, string>> = {
  hint: "Here’s a hint",
  lesson: "Let’s work it out",
  step_answer: "Here it is",
  explain_again: "Think of it this way",
  answer: "Here’s the answer",
};

/** What Dunno says about the last answer, when there is more to do about it. */
export default function Lead({
  state,
  round,
}: {
  state: RoundState;
  round: RoundStore;
}) {
  const { view, reading } = state;
  const isStray = useStray();
  const words = view.lead ?? "";
  const title = TITLES[view.feedback ?? ""];
  // The words would show what the next question asks them to listen for.
  const isHeardOnly = title !== undefined && view.ask?.quietChoices === true;
  // A hint is said, and an explanation is written out.
  const isOnPaper = title !== undefined && view.feedback !== "hint";
  const lead = <ReadWords text={words} word={wordOf(reading, "lead")} />;
  const size =
    words.length > 150
      ? "text-[1.4rem] sm:text-[1.9rem]"
      : "text-[1.6rem] sm:text-[2.3rem]";
  const inside = (
    <>
      {title && (
        <Heading
          as="h2"
          className={`${DISPLAY} mb-2 text-2xl font-semibold sm:mb-3 sm:text-4xl ${
            isOnPaper ? "text-dunno-soft" : ""
          }`}
        >
          {title}
        </Heading>
      )}
      {isHeardOnly ? (
        <p className="flex items-center gap-3">
          <EarIcon className="size-10 shrink-0" />
          <span className={`${READING} text-2xl`}>
            This one is for listening.
          </span>
        </p>
      ) : title ? (
        <p className={`${READING} leading-normal ${size}`}>{lead}</p>
      ) : (
        <Heading
          as="h2"
          className={`${DISPLAY} text-4xl leading-tight font-semibold sm:text-5xl`}
        >
          {lead}
        </Heading>
      )}
    </>
  );
  return (
    <Page
      buttons={
        <GoButton
          onClick={() => {
            if (!isStray()) round.goOn();
          }}
          className="min-w-60 sm:min-w-80"
        >
          Go on
          <GoIcon className="size-9 sm:size-11" />
        </GoButton>
      }
    >
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-5 pb-6 sm:gap-7">
        <Dunno
          pose={isOnPaper ? "write" : reading ? "talk" : "idle"}
          className="w-16 sm:w-24 dunno-low:sm:w-16"
        />
        <Says className="px-6 py-6 sm:px-10 sm:py-9">{inside}</Says>
      </div>
    </Page>
  );
}
