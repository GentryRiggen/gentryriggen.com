import type { RoundState, RoundStore } from "@/lib/quiz/client/roundStore";
import Dunno from "../Dunno";
import Heading from "../Heading";
import { EarIcon, GoIcon } from "../icons";
import { GoButton } from "../ink/Buttons";
import Drawn from "../ink/Drawn";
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

/** What he says about the last answer, when there is more to do about it. */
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
  // He says a hint, and writes out what he explains.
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
          className={`${DISPLAY} mb-2 text-2xl font-extrabold sm:mb-3 sm:text-4xl ${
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
          className={`${DISPLAY} text-4xl leading-tight font-extrabold sm:text-5xl`}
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
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col dunno-wide:flex-row dunno-wide:items-end dunno-wide:gap-10">
        {isOnPaper ? (
          <div className="dunno-grow relative isolate my-auto px-6 py-6 text-dunno-ink sm:px-10 sm:py-9 dunno-wide:order-2 dunno-wide:flex-1">
            <Drawn fill="fill-dunno-page" corner={20} />
            {inside}
          </div>
        ) : (
          <Says
            dunnoIs="below"
            wide="left"
            className="my-auto px-6 py-6 sm:px-10 sm:py-8 dunno-wide:order-2 dunno-wide:flex-1"
          >
            {inside}
          </Says>
        )}
        <Dunno
          pose={isOnPaper ? "write" : reading ? "talk" : "idle"}
          className="mt-10 ml-4 w-28 sm:w-44 dunno-wide:m-0 dunno-wide:w-44"
        />
      </div>
    </Page>
  );
}
