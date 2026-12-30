import type { AskView } from "@/lib/quiz/api";
import type { RoundState, RoundStore } from "@/lib/quiz/client/roundStore";
import Dunno, { type Pose } from "../Dunno";
import Heading from "../Heading";
import { EarIcon, EyeIcon, MouthIcon, SpeakerIcon, SwapIcon } from "../icons";
import { QuietButton } from "../ink/Buttons";
import Drawn from "../ink/Drawn";
import Says from "../ink/Says";
import { Stairs } from "../ink/Scenery";
import StepTag from "../ink/StepTag";
import { DISPLAY, FOLLOWED, READING, resting } from "../look";
import Passage from "../Passage";
import QuizPicture from "../pictures/QuizPicture";
import ReadWords from "../ReadWords";
import { wordOf } from "./wordOf";

export interface AskedProps {
  ask: AskView;
  state: RoundState;
  round: RoundStore;
}

const ICON = "size-6 shrink-0 sm:size-7";

/** They read the passage themselves, so the question is the second step of it. */
const isInSteps = ({ ask, state }: Pick<AskedProps, "ask" | "state">) =>
  ask.passage !== undefined &&
  !ask.isReadAloud &&
  !state.view.readPassageToThem;

/** What there is to read, and who reads it. */
export function ToRead({ ask, state }: AskedProps) {
  const { view, reading } = state;
  if (!ask.passage) return null;
  const isListening =
    view.readPassageToThem && (reading !== null || !ask.isReadAloud);
  const tag = isInSteps({ ask, state }) ? (
    <StepTag step={1} is="done" icon={<EyeIcon className={ICON} />}>
      Read
    </StepTag>
  ) : isListening ? (
    <StepTag
      is={reading?.what === "say" ? "done" : "now"}
      icon={<SpeakerIcon className={ICON} />}
    >
      Listen
    </StepTag>
  ) : (
    <StepTag is="now" icon={<MouthIcon className={ICON} />}>
      Read it out loud
    </StepTag>
  );
  return (
    <Passage
      text={ask.passage}
      tag={tag}
      word={wordOf(reading, "passage")}
      isResting={reading?.what === "say"}
      className="shrink-0"
    />
  );
}

export function poseFor({ reading, mic }: RoundState): Pose {
  if (mic.at === "listening") return "listen";
  return reading ? "talk" : "idle";
}

/** Longer ones are smaller, so that a phone holds them too. */
function sizeOf(say: string, isAlone: boolean): string {
  if (isAlone) {
    return say.length > 110
      ? "text-[1.4rem] sm:text-[1.85rem] dunno-low:dunno-wide:text-[1.5rem]"
      : say.length > 60
        ? "text-[1.5rem] sm:text-[2rem] dunno-low:dunno-wide:text-[1.6rem]"
        : "text-[1.6rem] sm:text-[2.4rem] dunno-low:dunno-wide:text-[1.8rem]";
  }
  if (say.length > 110) {
    return "text-[1.2rem] sm:text-[1.6rem] dunno-wide:text-[1.4rem]";
  }
  return say.length > 60
    ? "text-[1.3rem] sm:text-[1.85rem] dunno-wide:text-[1.55rem]"
    : "text-[1.5rem] sm:text-[2.15rem] dunno-wide:text-[1.85rem]";
}

/** The question itself. He says it, and in a lesson he writes it down. */
export function Question({
  ask,
  state,
  round,
  isNarrow = false,
}: AskedProps & {
  /** Beside a long passage: then he stands by himself, under that. */
  isNarrow?: boolean;
}) {
  const { view, reading, wording, phase, isNewAsk } = state;
  const say = wording === 1 ? (ask.otherWay ?? ask.say) : ask.say;
  const isLesson = view.step !== undefined && !ask.passage;
  // He has gone over to where they answered: components/quiz/round/WaitArea.tsx.
  const isAway = phase === "checking";
  const isSaying = reading?.what === "say";
  const steps = isInSteps({ ask, state });
  const isAlone = !ask.passage && !ask.picture;
  const words = ask.quietChoices ? (
    <span className="flex min-h-14 items-center gap-3">
      <EarIcon
        className={`size-12 shrink-0 sm:size-14 ${isSaying ? "" : "opacity-70"}`}
      />
      <Heading className={`${DISPLAY} text-2xl font-bold sm:text-3xl`}>
        Listen for this one
      </Heading>
    </span>
  ) : (
    <Heading
      className={`${READING} leading-snug font-bold ${sizeOf(say, isAlone)} ${
        isNarrow || isLesson ? "dunno-short:text-[1.35rem]!" : ""
      }`}
    >
      <ReadWords text={say} word={wordOf(reading, "say")} />
    </Heading>
  );
  const picture = ask.picture && (
    <QuizPicture
      picture={ask.picture}
      label="A picture that goes with the question"
      className={`mx-auto block max-h-[24vh] w-full dunno-low:max-h-[19vh] dunno-short:max-h-[17vh] ${
        ask.picture.kind === "clock" ? "max-w-64" : "max-w-xl"
      }`}
    />
  );
  const tag =
    isNewAsk && !(steps && view.feedback !== "prove") ? (
      <StepTag
        is={isSaying ? "now" : "done"}
        hasTick={false}
        icon={<SpeakerIcon className={ICON} />}
      >
        New question
      </StepTag>
    ) : steps ? (
      <StepTag
        step={2}
        is={isSaying ? "now" : "done"}
        icon={<SpeakerIcon className={ICON} />}
      >
        Listen
      </StepTag>
    ) : null;
  const dunno = (pose: Pose, size: string) => (
    <Dunno
      pose={pose}
      className={`${size} ${isAway ? "invisible" : ""} ${
        isNarrow ? "dunno-wide:hidden" : ""
      }`}
    />
  );

  if (isLesson) {
    return (
      <div
        data-question
        className={`flex items-end gap-4 sm:gap-6 dunno-wide:mt-auto ${FOLLOWED} ${resting(reading?.what === "passage")}`}
      >
        {dunno("write", "hidden w-28 sm:block dunno-wide:w-32")}
        <div className="relative isolate mb-1 min-w-0 flex-1 px-5 py-5 text-dunno-ink sm:px-8 sm:py-6">
          <Drawn fill="fill-dunno-page" corner={18} />
          <div className="mb-2 flex items-end justify-between gap-4">
            <p
              className={`${DISPLAY} text-lg leading-tight font-extrabold text-dunno-soft sm:text-2xl`}
            >
              Let&rsquo;s work it out
            </p>
            <Stairs
              isOnPage
              step={view.step!}
              className="w-24 shrink-0 sm:w-36"
            />
          </div>
          <div className="flex flex-col gap-4 sm:gap-5 dunno-short:flex-row dunno-short:items-center">
            <div className="flex-1">{words}</div>
            {picture && <div className="flex-1">{picture}</div>}
          </div>
        </div>
      </div>
    );
  }
  return (
    <>
      {picture && (
        <div className="relative isolate shrink-0 px-5 py-5 sm:px-8 sm:py-7 dunno-wide:my-auto dunno-wide:py-5">
          <Drawn fill="fill-dunno-page" corner={18} />
          {picture}
        </div>
      )}
      <div
        data-question
        className={`flex items-end gap-5 sm:gap-8 dunno-wide:mt-auto ${FOLLOWED} ${resting(reading?.what === "passage")}`}
      >
        {dunno(
          poseFor(state),
          isAlone
            ? "w-20 sm:w-44 dunno-low:sm:w-28"
            : "w-16 sm:w-32 dunno-wide:w-28 dunno-low:sm:w-20"
        )}
        <Says
          dunnoIs="left"
          className={`mb-1 min-w-0 flex-1 px-5 pb-4 sm:mb-3 sm:px-8 sm:pb-6 dunno-wide:pb-4 ${
            tag
              ? "mt-4 pt-7 sm:pt-9 dunno-wide:mt-2 dunno-wide:pt-7"
              : "pt-4 sm:pt-6"
          }`}
        >
          {tag && (
            <span className="absolute -top-4 left-4 sm:-top-5 sm:left-6">
              {tag}
            </span>
          )}
          {words}
        </Says>
      </div>
      {ask.passage && view.step !== undefined && (
        <Stairs step={view.step} className="mx-auto w-28 sm:w-36" />
      )}
      <Hint ask={ask} state={state} round={round} />
    </>
  );
}

/** The hint stays there as long as its question does. */
function Hint({ ask, state, round }: AskedProps) {
  const { view, reading } = state;
  if (view.feedback !== "hint" || view.lead === undefined) return null;
  return (
    <button
      type="button"
      data-hint
      onClick={round.hearLead}
      className={`${FOLLOWED} ${READING} relative isolate flex min-h-16 w-full shrink-0 touch-manipulation items-center gap-4 px-5 py-3 text-left text-lg leading-snug text-dunno-ink sm:text-[1.35rem]`}
    >
      <Drawn fill="fill-dunno-page" line="dashed" pen={3} corner={18} />
      <SpeakerIcon className="size-8 shrink-0" />
      <span>
        {ask.quietChoices ? (
          "Hear the hint again"
        ) : (
          <ReadWords text={view.lead} word={wordOf(reading, "lead")} />
        )}
      </span>
    </button>
  );
}

/** Hearing it again, one way or another. */
export function HearIt({ ask, state, round }: AskedProps) {
  const { view, isFresh, phase } = state;
  const isWaiting = phase === "checking";
  // Opened again in a lesson. What was explained isn't said again by itself.
  const hasExplanation =
    !isFresh &&
    view.lead !== undefined &&
    (view.feedback === "lesson" || view.feedback === "explain_again");
  return (
    <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
      <QuietButton
        onClick={round.listen}
        disabled={isWaiting}
        aria-label="Hear it again"
      >
        <SpeakerIcon className="size-7" />
        Again
      </QuietButton>
      {ask.otherWay && (
        <QuietButton onClick={round.anotherWay} disabled={isWaiting}>
          <SwapIcon className="size-7" />
          Another way
        </QuietButton>
      )}
      {hasExplanation && (
        <QuietButton onClick={round.hearLead} disabled={isWaiting}>
          <EarIcon className="size-7" />
          Hear that again
        </QuietButton>
      )}
    </div>
  );
}
