"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import { SAFE_BOTTOM, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { AskView, KidColor, RoundView } from "@/lib/quiz/api";
import { NOTICES } from "@/lib/quiz/client/notes";
import {
  MIC_FAILURES,
  type Reading,
  type RoundState,
  type RoundStore,
} from "@/lib/quiz/client/roundStore";
import Choices from "./Choices";
import Dunno, { type Pose } from "./Dunno";
import Heading from "./Heading";
import {
  CloseIcon,
  EarIcon,
  KeyboardIcon,
  MicIcon,
  SpeakerIcon,
  SwapIcon,
} from "./icons";
import {
  BIG_BUTTON,
  DISPLAY,
  KID_FILL,
  QUIET_BUTTON,
  READING,
  resting,
  SLAB,
} from "./look";
import MicHelp from "./MicHelp";
import Passage from "./Passage";
import ReadWords from "./ReadWords";
import QuizPicture from "./pictures/QuizPicture";
import TalkButton from "./TalkButton";
import TypeBox from "./TypeBox";
import { DOUBLE_TAP_MS, useStray } from "./useStray";

interface RoundScreenProps {
  round: RoundStore;
  color: KidColor;
  onLeave: () => void;
  /** Something of the grown-up's is under it, at the bottom of the screen. */
  hasBarBelow?: boolean;
}

const EDGES =
  "px-[max(1.25rem,env(safe-area-inset-left))] sm:px-[max(2.5rem,env(safe-area-inset-left))]";

/** A row of dots. Where you are, never how you are doing. */
function Dots({
  total,
  index,
  color,
}: Pick<RoundView, "total" | "index"> & { color: KidColor }) {
  return (
    <div
      role="img"
      aria-label={`Question ${Math.min(index + 1, total)} of ${total}`}
      className="flex items-center gap-2.5"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`rounded-full border-[3px] border-dunno-ink ${
            i === index ? "size-6" : "size-4"
          } ${i <= index ? KID_FILL[color] : "bg-transparent"}`}
        />
      ))}
    </div>
  );
}

/** Headings for the ones that explain something. The rest speak for themselves. */
const LEAD_TITLES: Partial<Record<string, string>> = {
  hint: "Here’s a hint",
  lesson: "Let’s work it out",
  step_answer: "Here it is",
  explain_again: "Think of it this way",
  answer: "Here’s the answer",
};

/** The word being read, if it is one of these that are read. */
const wordOf = (reading: Reading | null, what: Reading["what"]) =>
  reading?.what === what ? reading.word : -1;

function Lead({ state, round }: { state: RoundState; round: RoundStore }) {
  const { view, reading } = state;
  const isStray = useStray();
  const title = LEAD_TITLES[view.feedback ?? ""];
  // The words would show what the next question asks them to listen for.
  const isHeardOnly = title !== undefined && view.ask?.quietChoices === true;
  const isGood = view.feedback === "yes" || view.feedback === "prove";
  const lead = (
    <ReadWords text={view.lead ?? ""} word={wordOf(reading, "lead")} />
  );
  return (
    <div
      className={`dunno-rise m-auto flex max-w-2xl flex-col items-center gap-7 py-8 text-center ${EDGES}`}
    >
      <Dunno
        pose={isGood ? "cheer" : reading ? "talk" : "idle"}
        className="w-44"
      />
      {title && (
        <Heading
          as="h2"
          className={`${DISPLAY} text-4xl font-extrabold text-dunno-ink`}
        >
          {title}
        </Heading>
      )}
      {isHeardOnly ? (
        <p className="flex items-center gap-3 text-dunno-ink">
          <EarIcon className="size-10" />
          <span className={`${READING} text-2xl`}>
            This one is for listening.
          </span>
        </p>
      ) : title ? (
        <p className={`${READING} text-[1.7rem] leading-normal text-dunno-ink`}>
          {lead}
        </p>
      ) : (
        <Heading
          as="h2"
          className={`${DISPLAY} text-5xl leading-tight font-extrabold text-dunno-ink`}
        >
          {lead}
        </Heading>
      )}
      <button
        type="button"
        onClick={() => {
          if (!isStray()) round.goOn();
        }}
        className={BIG_BUTTON}
      >
        Go on
      </button>
    </div>
  );
}

/** The answer is on its way. Something is alive on the screen at once. */
function Checking({ state, round }: { state: RoundState; round: RoundStore }) {
  const [isLong, setIsLong] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsLong(true), 7_000);
    return () => clearTimeout(timer);
  }, []);
  const { waitingFor } = state;
  const words =
    waitingFor === "internet"
      ? {
          title: "Waiting for the internet",
          detail:
            "I’ve still got your answer. Keep me open, and it will send itself.",
        }
      : waitingFor === "server"
        ? {
            title: "I lost my train of thought",
            detail: "I’ve still got your answer. I’m trying again.",
          }
        : {
            title: "Hmm…",
            detail: isLong
              ? "Still thinking. I want to get this one right."
              : "Let me think about that.",
          };
  return (
    <div
      role="status"
      className={`m-auto flex max-w-xl flex-col items-center gap-5 py-8 text-center ${EDGES}`}
    >
      <Dunno
        pose={waitingFor === "internet" ? "doze" : "think"}
        className="w-44"
      />
      <Heading
        as="h2"
        className={`${DISPLAY} text-4xl font-extrabold text-dunno-ink`}
      >
        {words.title}
      </Heading>
      <p className={`${READING} text-2xl text-dunno-ink`}>{words.detail}</p>
      {waitingFor && (
        <button type="button" onClick={round.tryNow} className={BIG_BUTTON}>
          Try now
        </button>
      )}
    </div>
  );
}

function poseFor({ reading, mic }: RoundState): Pose {
  if (mic.at === "listening") return "listen";
  return reading ? "talk" : "idle";
}

/** Whose turn it is to read, and how. */
function captionFor({ view, reading }: RoundState, ask: AskView): string {
  if (view.readPassageToThem && (reading || !ask.isReadAloud)) {
    return "Listen, and follow along.";
  }
  return ask.isReadAloud
    ? "Read this out loud to me."
    : "Read this in your head. Then answer the question.";
}

function Asked({
  ask,
  state,
  round,
}: {
  ask: AskView;
  state: RoundState;
  round: RoundStore;
}) {
  const { view, reading, wording } = state;
  const say = wording === 1 ? (ask.otherWay ?? ask.say) : ask.say;
  const pose = poseFor(state);
  const hasHint = view.feedback === "hint" && view.lead !== undefined;
  // Opened again in a lesson. What was explained isn't said again by itself.
  const hasExplanation =
    !state.isFresh &&
    view.lead !== undefined &&
    (view.feedback === "lesson" || view.feedback === "explain_again");
  const listen = (
    <button
      type="button"
      onClick={round.listen}
      aria-label="Hear it again"
      className={QUIET_BUTTON}
    >
      <SpeakerIcon className="size-7" />
      <span className="sm:hidden">Again</span>
      <span className="hidden sm:inline">Hear it again</span>
    </button>
  );
  const another = ask.otherWay && (
    <button type="button" onClick={round.anotherWay} className={QUIET_BUTTON}>
      <SwapIcon className="size-7" />
      Another way
    </button>
  );
  return (
    <div className="my-auto flex flex-col gap-4 py-2 sm:gap-5 sm:py-2">
      {ask.passage && (
        <Passage
          text={ask.passage}
          caption={captionFor(state, ask)}
          word={wordOf(reading, "passage")}
          isResting={reading?.what === "say"}
        />
      )}
      <div
        className={`flex items-start gap-4 sm:gap-5 ${EDGES} ${resting(reading?.what === "passage")}`}
      >
        <Dunno pose={pose} className="hidden w-24 sm:block" />
        <div className="min-w-0 flex-1">
          {(state.isNewAsk || (ask.passage && !ask.isReadAloud)) && (
            <p className="mb-2 w-fit rounded-full bg-dunno-ink px-4 py-1 text-lg font-bold text-white sm:text-xl">
              {state.isNewAsk ? "New question" : "The question"}
            </p>
          )}
          {ask.quietChoices ? (
            <div className="flex min-h-20 items-center gap-3 text-dunno-ink">
              <EarIcon
                className={`size-14 shrink-0 ${reading?.what === "say" ? "" : "opacity-70"}`}
              />
              <Heading className={`${DISPLAY} text-3xl font-bold`}>
                Listen for this one
              </Heading>
            </div>
          ) : (
            <Heading
              className={`${READING} leading-snug font-bold text-dunno-ink ${
                ask.passage
                  ? "text-[1.6rem] sm:text-[1.95rem]"
                  : "text-[1.7rem] sm:text-[2.3rem]"
              }`}
            >
              <ReadWords text={say} word={wordOf(reading, "say")} />
            </Heading>
          )}
          <div className="mt-3 flex flex-wrap gap-2 sm:mt-4 sm:gap-3">
            {listen}
            {another}
            {hasExplanation && (
              <button
                type="button"
                onClick={round.hearLead}
                className={QUIET_BUTTON}
              >
                <EarIcon className="size-7" />
                Hear that again
              </button>
            )}
          </div>
        </div>
      </div>
      {ask.picture && (
        <div className={EDGES}>
          <QuizPicture
            picture={ask.picture}
            label="A picture that goes with the question"
            className={`mx-auto block max-h-[34vh] w-full ${
              ask.picture.kind === "clock" ? "max-w-72" : "max-w-xl"
            }`}
          />
        </div>
      )}
      {hasHint && (
        <div className={EDGES}>
          <button
            type="button"
            onClick={round.hearLead}
            className={`${READING} flex w-full items-center gap-4 rounded-3xl border-[3px] border-dashed border-dunno-ink px-5 py-3 text-left text-xl leading-snug text-dunno-ink sm:text-[1.45rem]`}
          >
            <SpeakerIcon className="size-8 shrink-0" />
            <span>
              {ask.quietChoices ? (
                "Hear the hint again"
              ) : (
                <ReadWords
                  text={view.lead ?? ""}
                  word={wordOf(reading, "lead")}
                />
              )}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

function Answering({
  ask,
  state,
  round,
  prefersTyping,
  onPrefer,
}: {
  ask: AskView;
  state: RoundState;
  round: RoundStore;
  /** Kept from question to question, once they have asked for it. */
  prefersTyping: boolean;
  onPrefer: (typing: boolean) => void;
}) {
  const { view, mic, picked, notice, micFailures } = state;
  const touchedAt = useRef(0);
  const isRefused = mic.at === "refused";
  const needsAnotherWay =
    !ask.isTap &&
    (isRefused || view.offerTyping || micFailures >= MIC_FAILURES);
  const mayChoose = !ask.isTap && view.canType && !needsAnotherWay;
  const isTyping = mayChoose && prefersTyping;
  // Not on the next question: a keyboard would cover it while it is read.
  const [hasJustAsked, setHasJustAsked] = useState(false);
  // The buttons at the bottom move when another one joins them.
  const isStray = useStray(`${isRefused} ${needsAnotherWay} ${isTyping}`);
  const isStrayPress = useStray();
  const unlessStray = (go: () => void) => () => {
    if (!isStray()) go();
  };
  const isLabelled = ask.choices?.some((choice) => "label" in choice);
  return (
    <>
      <div className={`flex flex-col gap-4 pt-2 ${EDGES}`}>
        {notice && (
          <p
            role="status"
            className={`${READING} text-center text-xl font-bold text-dunno-ink`}
          >
            {NOTICES[notice]}
          </p>
        )}
        {ask.choices && (
          <Choices
            choices={ask.choices}
            picked={picked}
            onPick={(id) => unlessStray(() => round.pick(id))()}
          />
        )}
        {isRefused && <MicHelp why={mic.why} onTryAgain={round.retryMic} />}
        {needsAnotherWay && view.canType && (
          <TypeBox
            key={view.turn}
            onStart={round.startTyping}
            onSend={round.type}
          />
        )}
      </div>
      {/* However long the reading is, the buttons stay under the thumbs. */}
      <div
        className={`sticky bottom-0 flex flex-col gap-3 bg-dunno-paper pt-3 pb-1 ${EDGES}`}
      >
        {isTyping && (
          <TypeBox
            key={view.turn}
            isFocused={hasJustAsked}
            onStart={round.startTyping}
            onSend={round.type}
          />
        )}
        {!ask.isTap && !isRefused && !isTyping && (
          <TalkButton
            mic={mic}
            isReading={state.reading !== null}
            isReadAloud={ask.isReadAloud}
            level={round.level}
            onPress={() => {
              // Shorter: a real press must never seem to do nothing.
              if (!isStrayPress(DOUBLE_TAP_MS)) round.press();
            }}
            onLift={round.lift}
          />
        )}
        <div className="flex gap-3">
          {ask.isTap && (
            <button
              type="button"
              disabled={picked === null}
              onClick={unlessStray(round.confirm)}
              className={`${SLAB} min-h-20 flex-[1.3] rounded-[1.7rem] bg-dunno-ink px-3 text-2xl sm:min-h-24 sm:rounded-[2rem] sm:px-5 sm:text-[1.7rem] leading-tight font-bold text-white disabled:bg-dunno-shade disabled:text-dunno-soft`}
            >
              {picked !== null
                ? "That’s my answer"
                : isLabelled && !ask.quietChoices
                  ? "Tap one to hear it"
                  : "Pick one"}
            </button>
          )}
          {mayChoose && (
            <button
              type="button"
              disabled={mic.at === "listening" || mic.at === "finishing"}
              onClick={unlessStray(() => {
                if (!isTyping) round.startTyping();
                setHasJustAsked(true);
                onPrefer(!isTyping);
              })}
              className={`${SLAB} flex min-h-20 flex-1 items-center justify-center gap-3 rounded-[1.7rem] bg-dunno-shade px-3 text-2xl sm:min-h-24 sm:gap-4 sm:rounded-[2rem] sm:px-5 sm:text-[1.7rem] leading-tight font-bold text-dunno-ink disabled:opacity-40`}
            >
              {isTyping ? (
                <MicIcon className="size-9 shrink-0 sm:size-11" />
              ) : (
                <KeyboardIcon className="size-9 shrink-0 sm:size-11" />
              )}
              {isTyping ? "Talk instead" : "Type it"}
            </button>
          )}
          <button
            type="button"
            onPointerDown={() => {
              touchedAt.current = Date.now();
            }}
            onClick={({ detail }) => {
              if (isStray()) return;
              // VoiceOver and keyboards click with no finger: detail is 0.
              round.dontKnow(detail === 0 ? undefined : touchedAt.current);
            }}
            className={`${SLAB} flex min-h-20 flex-1 items-center justify-center gap-3 rounded-[1.7rem] bg-dunno-sun px-3 text-2xl sm:min-h-24 sm:gap-4 sm:rounded-[2rem] sm:px-5 sm:text-[1.7rem] leading-tight font-bold text-dunno-ink`}
          >
            <Dunno pose="shrug" className="w-9 sm:w-12" />I don&rsquo;t know
          </button>
        </div>
        {needsAnotherWay && (
          <button
            type="button"
            onClick={unlessStray(round.noMic)}
            className={`${QUIET_BUTTON} self-center`}
          >
            {view.canType
              ? "I can’t type this one. Next, please"
              : "Skip it. I’ll read it to my grown-up"}
          </button>
        )}
      </div>
    </>
  );
}

/** One question at a time, and one thing to do about it. */
export default function RoundScreen({
  round,
  color,
  onLeave,
  hasBarBelow = false,
}: RoundScreenProps) {
  const state = useSyncExternalStore(round.subscribe, round.get, round.get);
  const { view, phase } = state;
  const [prefersTyping, setPrefersTyping] = useState(false);
  useVisibilityPause({ onHidden: round.hidden, onVisible: round.visible });
  useEffect(() => {
    // iOS may freeze the page here without ever saying it was hidden.
    const leave = () => round.hidden();
    window.addEventListener("pagehide", leave);
    window.addEventListener("online", round.tryNow);
    return () => {
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("online", round.tryNow);
    };
  }, [round]);

  return (
    <div
      className={`flex h-full flex-col ${hasBarBelow ? "pb-3" : SAFE_BOTTOM} ${SAFE_TOP}`}
    >
      <header className={`flex shrink-0 items-center justify-between ${EDGES}`}>
        <Dots total={view.total} index={view.index} color={color} />
        <button
          type="button"
          onClick={onLeave}
          aria-label="Stop for now"
          className={`${SLAB} -mr-2 flex size-16 items-center justify-center rounded-full text-dunno-ink`}
        >
          <CloseIcon className="size-9" />
        </button>
      </header>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        {phase === "lead" && <Lead state={state} round={round} />}
        {phase === "checking" && <Checking state={state} round={round} />}
        {phase === "asking" && view.ask && (
          <div
            key={view.turn}
            className="dunno-rise flex flex-1 flex-col lg:grid lg:grid-cols-[1.2fr_1fr] lg:items-center"
          >
            <div className="flex flex-1 flex-col">
              <Asked ask={view.ask} state={state} round={round} />
            </div>
            <div className="contents lg:block lg:py-3">
              <Answering
                ask={view.ask}
                state={state}
                round={round}
                prefersTyping={prefersTyping}
                onPrefer={setPrefersTyping}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
