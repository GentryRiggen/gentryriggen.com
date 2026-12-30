"use client";

import { useEffect, useRef, useState } from "react";
import { NOTICES } from "@/lib/quiz/client/notes";
import { MIC_FAILURES } from "@/lib/quiz/client/roundStore";
import Choices from "../Choices";
import Dunno from "../Dunno";
import { KeyboardIcon, MicIcon, MouthIcon, TapIcon } from "../icons";
import { GoButton, QuietButton } from "../ink/Buttons";
import { Ground } from "../ink/Scenery";
import StepTag from "../ink/StepTag";
import { EDGES, READING } from "../look";
import MicHelp from "../MicHelp";
import { LONG_PASSAGE } from "../Passage";
import TalkButton from "../TalkButton";
import TypeBox from "../TypeBox";
import { DOUBLE_TAP_MS, useStray } from "../useStray";
import type { AskedProps } from "./Asked";
import WaitArea from "./WaitArea";

interface AnsweringProps extends AskedProps {
  /** Kept from question to question, once they have asked for it. */
  prefersTyping: boolean;
  onPrefer: (typing: boolean) => void;
}

/** What came back unheard. It takes over the focus from what was just there. */
function Notice({ children }: { children: string }) {
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (document.activeElement === document.body) {
      line.current?.focus({ preventScroll: true });
    }
  }, []);
  return (
    <p
      ref={line}
      tabIndex={-1}
      role="status"
      className={`${READING} text-center text-xl font-bold text-dunno-line outline-none`}
    >
      {children}
    </p>
  );
}

/**
 * Where they answer: tell him, tap one or type it, and always "I don't know".
 * It stays where it is while the answer is worked on, unseen, under the wait:
 * so nothing on the screen moves, and nothing else can be sent.
 */
export default function Answering({
  ask,
  state,
  round,
  prefersTyping,
  onPrefer,
}: AnsweringProps) {
  const { view, mic, picked, notice, micFailures, phase, reading } = state;
  const isWaiting = phase === "checking";
  const touchedAt = useRef(0);
  const isRefused = mic.at === "refused";
  const needsAnotherWay =
    !ask.isTap &&
    (isRefused || view.offerTyping || micFailures >= MIC_FAILURES);
  const mayChoose = !ask.isTap && view.canType && !needsAnotherWay;
  const isTyping = mayChoose && prefersTyping;
  const hasTalk = !ask.isTap && !isRefused && !isTyping;
  // Not on the next question: a keyboard would cover it while it is read.
  const [hasJustAsked, setHasJustAsked] = useState(false);
  // The buttons at the bottom move when another one joins them.
  const isStray = useStray(
    `${isRefused} ${needsAnotherWay} ${isTyping} ${isWaiting}`
  );
  const isStrayPress = useStray();
  const unlessStray = (go: () => void) => () => {
    if (!isStray()) go();
  };
  const isLabelled = ask.choices?.some((choice) => "label" in choice);
  const isTheirTurn = reading === null || reading.what === "choice";
  const isThird =
    ask.passage !== undefined && !ask.isReadAloud && !view.readPassageToThem;
  const tag = isThird && (
    <StepTag
      step={3}
      is={isTheirTurn ? "now" : "done"}
      hasTick={false}
      icon={
        ask.isTap ? (
          <TapIcon className="size-6 sm:size-7" />
        ) : (
          <MouthIcon className="size-6 sm:size-7" />
        )
      }
    >
      {ask.isTap ? "You pick" : "You talk"}
    </StepTag>
  );
  const unseen = isWaiting
    ? { className: "invisible", "aria-hidden": true, inert: true }
    : { className: "" };
  const type = (how: { isFocused?: boolean; isLow?: boolean }) => (
    <TypeBox
      key={view.turn}
      {...how}
      onStart={round.startTyping}
      onSend={round.type}
    />
  );

  return (
    <div className="contents dunno-wide:relative dunno-wide:flex dunno-wide:min-h-0 dunno-wide:flex-1 dunno-wide:flex-col">
      {(notice || ask.choices || needsAnotherWay) && (
        <div
          {...unseen}
          className={`flex shrink-0 flex-col gap-4 pt-1 pb-5 ${EDGES} ${unseen.className} ${
            hasTalk
              ? ""
              : `dunno-wide:flex-1 dunno-wide:pt-6 dunno-wide:pr-9 ${WIDE_SCROLLS}`
          }`}
        >
          {notice && <Notice>{NOTICES[notice]}</Notice>}
          {ask.choices && (
            <div className="relative dunno-wide:my-auto">
              {tag && <span className="mb-3 block">{tag}</span>}
              <Choices
                choices={ask.choices}
                picked={picked}
                onPick={(id) => unlessStray(() => round.pick(id))()}
              />
            </div>
          )}
          {/* What a child can do now, and under it what a grown-up can. */}
          {needsAnotherWay && view.canType && (
            <div className="h-32 shrink-0 pb-3">{type({ isLow: true })}</div>
          )}
          {isRefused && <MicHelp why={mic.why} onTryAgain={round.retryMic} />}
          {needsAnotherWay && (
            <QuietButton
              onClick={unlessStray(round.noMic)}
              className="self-center py-2"
            >
              {view.canType
                ? "I can’t type this one. Next, please"
                : "Skip it. I’ll read it to my grown-up"}
            </QuietButton>
          )}
        </div>
      )}
      {/* However long the reading is, the buttons stay under the thumbs. */}
      <div
        className={`sticky bottom-0 isolate z-10 mt-auto shrink-0 bg-dunno-paper dunno-wide:static dunno-wide:isolation-auto dunno-wide:mt-0 dunno-wide:flex dunno-wide:flex-col dunno-wide:bg-transparent ${
          hasTalk || isTyping ? "dunno-wide:min-h-0 dunno-wide:flex-1" : ""
        }`}
      >
        <div
          {...unseen}
          className={`dunno-wide:flex dunno-wide:min-h-0 dunno-wide:flex-1 dunno-wide:flex-col ${unseen.className}`}
        >
          {(hasTalk || isTyping) && (
            <div
              className={`relative h-40 pt-5 pb-7 sm:h-52 sm:pt-7 sm:pb-9 dunno-wide:h-auto dunno-wide:min-h-0 dunno-wide:flex-1 dunno-wide:pb-10 dunno-short:pt-4 dunno-short:pb-8 ${EDGES}`}
            >
              {isTyping ? (
                type({ isFocused: hasJustAsked })
              ) : (
                <TalkButton
                  mic={mic}
                  isReading={reading !== null}
                  isReadAloud={ask.isReadAloud}
                  isTeaching={view.check !== undefined}
                  level={round.level}
                  isLow={(ask.passage?.length ?? 0) > LONG_PASSAGE}
                  onPress={() => {
                    // Shorter: a real press must never seem to do nothing.
                    if (!isStrayPress(DOUBLE_TAP_MS)) round.press();
                  }}
                  onLift={round.lift}
                />
              )}
              {tag && !isTyping && (
                <span className="pointer-events-none absolute top-0 right-12 sm:top-1 sm:right-20 dunno-wide:right-auto dunno-wide:left-14">
                  {tag}
                </span>
              )}
            </div>
          )}
          <div
            className={`relative isolate flex h-(--band) items-stretch gap-3 pt-4 pb-(--floor) sm:gap-4 ${EDGES}`}
          >
            <Ground className="visible dunno-wide:hidden" />
            {ask.isTap && (
              <GoButton
                disabled={picked === null}
                onClick={unlessStray(round.confirm)}
                className="min-h-0! flex-[1.3] px-3! text-xl! sm:text-[1.7rem]!"
              >
                {picked !== null
                  ? "That’s my answer"
                  : isLabelled && !ask.quietChoices
                    ? "Tap one to hear it"
                    : "Pick one"}
              </GoButton>
            )}
            {mayChoose && (
              <QuietButton
                disabled={mic.at === "listening" || mic.at === "finishing"}
                onClick={unlessStray(() => {
                  if (!isTyping) round.startTyping();
                  setHasJustAsked(true);
                  onPrefer(!isTyping);
                })}
                className="flex-1"
              >
                {isTyping ? (
                  <MicIcon className="size-8 shrink-0" />
                ) : (
                  <KeyboardIcon className="size-8 shrink-0" />
                )}
                {isTyping ? "Talk instead" : "Type it"}
              </QuietButton>
            )}
            <QuietButton
              fill="fill-dunno-sun"
              onPointerDown={() => {
                touchedAt.current = Date.now();
              }}
              onClick={({ detail }) => {
                if (isStray()) return;
                // VoiceOver and keyboards click with no finger: detail is 0.
                round.dontKnow(detail === 0 ? undefined : touchedAt.current);
              }}
              className="flex-[1.3] sm:text-[1.6rem]!"
            >
              <Dunno pose="shrug" className="w-9 sm:w-12" />
              <span>I don&rsquo;t know</span>
            </QuietButton>
          </div>
        </div>
        {isWaiting && <WaitArea state={state} round={round} />}
      </div>
    </div>
  );
}

const WIDE_SCROLLS =
  "dunno-wide:min-h-0 dunno-wide:overflow-y-auto dunno-wide:overscroll-contain";
