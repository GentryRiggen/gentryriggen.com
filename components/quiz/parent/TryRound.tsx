"use client";

import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import GameShell from "@/components/game-kit/GameShell";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import type {
  AnswerRecord,
  ParentKid,
  Pretended,
  TryState,
  TryView,
} from "@/lib/quiz/api";
import type { ParentApi, ParentFailure } from "@/lib/quiz/client/parentApi";
import {
  createTryApi,
  isAtPart,
  jumpTo,
  partsOf,
  placeOfNow,
  skipNow,
  type Moved,
} from "@/lib/quiz/client/parentTry";
import {
  CONCERN_WORDS,
  failureWords,
  HEARD_WORDS,
  saidWords,
} from "@/lib/quiz/client/parentWords";
import { createRecorder } from "@/lib/quiz/client/recorder";
import type { RoundStore } from "@/lib/quiz/client/roundStore";
import type { Voice } from "@/lib/quiz/client/speech";
import type { Question } from "@/lib/quiz/types";
import RoundScreen from "../RoundScreen";
import { useRound } from "../useRound";
import { LINE, NEEDS, PAGE, SIDE_BUTTON, SOFT } from "./look";
import RightAnswer from "./RightAnswer";
import Said from "./Said";
import { PassageText } from "./ShownAsk";
import { Trouble } from "./ui";
import { useAct } from "./useAct";

const PRETEND: [Pretended | "dont_know", string][] = [
  ["right", "Right"],
  ["close", "Nearly"],
  ["wrong", "Wrong"],
  ["unclear", "Mumbled"],
  ["dont_know", "I don’t know"],
];

interface TryRoundProps {
  api: ParentApi;
  voice: Voice;
  kid: ParentKid;
  questions: Question[];
  start: TryView;
  /** Another question in place of that one. null: there is none. */
  onRoll: (old: string, all: readonly string[]) => string | null;
  /** Over, or left. `heard` is everything really answered. */
  onDone: (state: TryState, heard: AnswerRecord[]) => void;
}

/**
 * The children's own screen, with the grown-up's tools under it, or beside it
 * where there is room. Going somewhere else in it begins the screen afresh.
 */
export default function TryRound({ start, onDone, ...rest }: TryRoundProps) {
  const [at, setAt] = useState({ n: 0, view: start });
  const heard = useRef<AnswerRecord[]>([]);
  return (
    <GameShell
      testId="dunno-try"
      className="z-50 flex flex-col bg-dunno-paper text-dunno-ink xl:flex-row"
    >
      <Playing
        key={at.n}
        {...rest}
        start={at.view}
        onHeard={(answer) => heard.current.push(answer)}
        onJump={(view) => setAt(({ n }) => ({ n: n + 1, view }))}
        onDone={(state) => onDone(state, heard.current)}
      />
    </GameShell>
  );
}

function Playing({
  api,
  voice,
  kid,
  questions,
  start,
  onRoll,
  onHeard,
  onJump,
  onDone,
}: Omit<TryRoundProps, "onDone"> & {
  onHeard: (answer: AnswerRecord) => void;
  onJump: (view: TryView) => void;
  onDone: (state: TryState) => void;
}) {
  const [now, setNow] = useState<TryState>(start.state);
  const [last, setLast] = useState<Moved | null>(null);
  const [tryApi] = useState(() =>
    createTryApi(api, start, (moved) => {
      setNow(moved.view.state);
      setLast(moved);
      if (moved.heard) onHeard(moved.heard);
    })
  );
  // Not `now`: the round goes by what it was given first.
  const leave = () => onDone(tryApi.state());
  const round = useRound({
    api: tryApi,
    voice,
    createRecorder,
    kidId: kid.id,
    view: start.round,
    isNew: true,
    onOver: leave,
    onSignedOut: leave,
    onGone: leave,
  });
  if (!round) return null;
  return (
    <>
      <div className="min-h-0 min-w-0 flex-1">
        <RoundScreen
          round={round}
          color={kid.color}
          onLeave={leave}
          hasBarBelow
        />
      </div>
      <Tools
        api={api}
        round={round}
        kid={kid}
        state={now}
        last={last}
        questions={questions}
        onPretend={(as) => {
          if (as !== "dont_know") tryApi.pretend(as);
          round.dontKnow();
        }}
        onRoll={onRoll}
        onJump={onJump}
      />
    </>
  );
}

interface ToolsProps {
  api: ParentApi;
  round: RoundStore;
  kid: ParentKid;
  state: TryState;
  last: Moved | null;
  questions: Question[];
  onPretend: (as: Pretended | "dont_know") => void;
  onRoll: TryRoundProps["onRoll"];
  onJump: (view: TryView) => void;
}

function lastWords(last: Moved | null, name: string): string {
  if (!last) return `Playing as ${name}. Nothing is saved.`;
  if (last.heard) {
    return `${saidWords(last.heard)} ${HEARD_WORDS[last.heard.verdict]}`;
  }
  const as = PRETEND.find(([id]) => id === last.pretended)?.[1] ?? "";
  return `Pretended: ${as}`;
}

/** For the grown-up: what is right, what it heard, and anywhere else to go. */
function Tools({
  api,
  round,
  kid,
  state,
  last,
  questions,
  onPretend,
  onRoll,
  onJump,
}: ToolsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [failure, setFailure] = useState<ParentFailure | null>(null);
  const { act, isBusy } = useAct();
  const inside = useId();
  const { phase } = useSyncExternalStore(round.subscribe, round.get, round.get);
  const place = placeOfNow(state);
  const item = state.items[place];
  const question = questions.find(({ id }) => id === item?.questionId);
  const parts = question ? partsOf(question) : [];
  const part = item && parts.find((one) => isAtPart(item.stage, one));
  const isTap = part?.ask.expected.kind === "tap";
  const isAsking = phase === "asking";

  async function go(next: TryState) {
    const reply = await act(() => api.tryShow(next));
    if (!reply) return;
    if (reply.ok) onJump(reply.value);
    else setFailure(reply);
  }

  const chip = (label: string, onPress: () => void, isOff = false) => (
    <button
      key={label}
      type="button"
      disabled={isBusy || isOff}
      onClick={onPress}
      className={`${SIDE_BUTTON} px-4!`}
    >
      {label}
    </button>
  );

  return (
    <aside
      aria-label="For the grown-up"
      className={`flex max-h-[60%] shrink-0 flex-col border-t xl:h-full xl:max-h-none xl:w-96 xl:border-t-0 xl:border-l ${PAGE} ${LINE} ${SAFE_BOTTOM}`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={inside}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex min-h-12 w-full shrink-0 items-center justify-between gap-4 text-left focus-visible:outline-3 xl:hidden ${SAFE_SIDES}`}
      >
        <span className="min-w-0 flex-1 truncate text-[0.95rem]">
          {lastWords(last, kid.name)}
        </span>
        <span className="shrink-0 font-semibold underline underline-offset-4">
          {isOpen ? "Close" : "Tools"}
        </span>
      </button>
      <div
        id={inside}
        className={`min-h-0 space-y-5 overflow-y-auto overscroll-contain pt-1 pb-3 xl:block xl:pt-5 ${SAFE_SIDES} ${isOpen ? "" : "hidden"}`}
      >
        {failure && <Trouble>{failureWords(failure)}</Trouble>}
        {part && (
          <Block title="What is right">
            {part.ask.expected.kind === "readAloud" && part.ask.passage && (
              <PassageText>{part.ask.passage}</PassageText>
            )}
            <RightAnswer
              isWhole
              expected={part.ask.expected}
              answer={part.answer}
            />
          </Block>
        )}
        {last && (
          <Block title="Your last answer">
            {last.heard ? (
              <>
                <Said answer={last.heard} hasClip={false} />
                {last.heard.concern && (
                  <p className={`rounded-xl px-3 py-2 text-[0.95rem] ${NEEDS}`}>
                    In a real round you&rsquo;d be asked to look at this:{" "}
                    {CONCERN_WORDS[last.heard.concern].title.toLowerCase()}.
                  </p>
                )}
              </>
            ) : (
              <p>{lastWords(last, kid.name)}</p>
            )}
          </Block>
        )}
        <Block title="Pretend they said something">
          <Chips>
            {PRETEND.map(([as, label]) =>
              chip(
                label,
                () => {
                  setIsOpen(false);
                  onPretend(as);
                },
                !isAsking || (isTap && (as === "close" || as === "unclear"))
              )
            )}
          </Chips>
        </Block>
        {item && (
          <Block title="Go to">
            <Chips>
              {parts.map((one) => (
                <button
                  key={one.title}
                  type="button"
                  disabled={isBusy}
                  aria-current={one === part ? "step" : undefined}
                  onClick={() => void go(jumpTo(state, place, one.stage))}
                  className={`${SIDE_BUTTON} px-4! aria-[current=step]:outline-2 aria-[current=step]:outline-current`}
                >
                  {one.title}
                </button>
              ))}
            </Chips>
          </Block>
        )}
        {item && (
          <Block title={`Question ${place + 1} of ${state.items.length}`}>
            <Chips>
              {chip("Roll another", () => {
                const all = state.items.map(({ questionId }) => questionId);
                const next = onRoll(item.questionId, all);
                if (next) void go(jumpTo(state, place, undefined, next));
              })}
              {chip(
                "Back one",
                () => void go(jumpTo(state, place - 1)),
                place === 0
              )}
              {chip("Skip it", () => void go(skipNow(state)))}
            </Chips>
          </Block>
        )}
      </div>
    </aside>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className={`text-sm font-semibold ${SOFT}`}>{title}</h2>
      {children}
    </section>
  );
}

const Chips = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap gap-2">{children}</div>
);
