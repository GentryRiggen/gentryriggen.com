"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_TRY_ITEMS, type ParentKid } from "@/lib/quiz/api";
import { HELLO } from "@/lib/quiz/client/notes";
import type { ParentApi, ParentFailure } from "@/lib/quiz/client/parentApi";
import {
  createPractice,
  rollOne,
  type Played,
} from "@/lib/quiz/client/parentTry";
import {
  failureWords,
  HEARD_WORDS,
  levelWords,
  RESULT_WORDS,
  saidWords,
  SKILL_NAMES,
} from "@/lib/quiz/client/parentWords";
import { createVoice } from "@/lib/quiz/client/voice";
import type { Question } from "@/lib/quiz/types";
import { CloseIcon, SwapIcon } from "../icons";
import { READING, shown } from "../look";
import {
  CARD,
  LINE,
  MAIN_BUTTON,
  NAME,
  ROUND_BUTTON,
  SIDE_BUTTON,
  SOFT,
  TEXT_BUTTON,
} from "./look";
import Mark from "./Mark";
import Notes from "./Notes";
import PracticeApp, { type Masked } from "./PracticeApp";
import { Fold, Heading, KidDot, Pending, Trouble } from "./ui";
import { useAct } from "./useAct";
import { useLoad } from "./useLoad";
import { useQuestionFilter } from "./useQuestionFilter";

/** As long as the children's app waits for a name. */
const NAME_MS = 2_000;

interface TryOutProps {
  api: ParentApi;
  kids: ParentKid[];
  /** Who to be at first. null: the first of them. */
  kidId: string | null;
  /** Only this one, to begin with. null: what they would be dealt. */
  questionId: string | null;
  onChildren: () => void;
}

/** Playing as one of the children, with nothing of it kept. */
export default function TryOut(props: TryOutProps) {
  const { api, onChildren } = props;
  const kids = props.kids.filter(({ isDeleting }) => !isDeleting);
  const questions = useLoad(useCallback(() => api.questions(), [api]));
  if (kids.length === 0) {
    return (
      <section className="space-y-3">
        <Heading>Practice</Heading>
        <p>Add a child first. Then you can play as them.</p>
        <button type="button" onClick={onChildren} className={MAIN_BUTTON}>
          Add a child
        </button>
      </section>
    );
  }
  return questions.value ? (
    <Setting {...props} kids={kids} questions={questions.value.questions} />
  ) : (
    <Pending failure={questions.failure} onAgain={questions.again} />
  );
}

function Setting({
  api,
  kids,
  kidId,
  questionId,
  questions,
}: Omit<TryOutProps, "onChildren"> & { questions: Question[] }) {
  const [kid, setKid] = useState(
    () => kids.find(({ id }) => id === kidId) ?? kids[0]
  );
  const [ids, setIds] = useState<string[]>(() =>
    questions.some(({ id }) => id === questionId) ? [questionId!] : []
  );
  /** Chosen by hand, so being somebody else doesn't deal others. */
  const [isChosen, setIsChosen] = useState(ids.length > 0);
  const [failure, setFailure] = useState<ParentFailure | null>(null);
  const [playing, setPlaying] = useState<Masked | null>(null);
  const [played, setPlayed] = useState<Played | null>(null);
  const [voice] = useState(createVoice);
  const { act, isBusy } = useAct();
  /** Seen already, so that rolling brings others. */
  const seen = useRef<string[]>(ids);

  const remember = useCallback((dealt: string[]) => {
    // Any again means that they have all been round.
    seen.current = dealt.some((id) => seen.current.includes(id))
      ? dealt
      : [...seen.current, ...dealt];
  }, []);

  const deal = useCallback(
    async (kidId: string) => {
      const reply = await act(() => api.tryDeal(kidId, seen.current));
      if (!reply) return;
      setFailure(reply.ok ? null : reply);
      if (!reply.ok) return;
      const { questionIds } = reply.value;
      remember(questionIds);
      setIds(questionIds);
      setIsChosen(false);
    },
    [act, api, remember]
  );

  const [first] = useState({ kidId: kid.id, isChosen });
  useEffect(() => {
    api.tryWarm();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it only says that it is loading
    if (!first.isChosen) void deal(first.kidId);
  }, [api, deal, first]);
  useEffect(() => () => voice.hush(), [voice]);

  const named = (id: string) => questions.find((one) => one.id === id);

  /** Another in place of `old`, that hasn't come up yet if there is one. */
  function roll(old: string, all: readonly string[]): string | null {
    const next =
      rollOne(questions, kid.levels, named(old), [...seen.current, ...all]) ??
      rollOne(questions, kid.levels, named(old), all);
    if (next) seen.current = [...seen.current, next.id];
    return next?.id ?? null;
  }

  function play(which: string[]) {
    // These are for the first round of the child they were chosen for.
    let first: string[] | null = which;
    const idsFor = async (kidId: string) => {
      if (first && kidId === kid.id) {
        const questionIds = first;
        first = null;
        return { ok: true as const, value: { questionIds } };
      }
      const reply = await api.tryDeal(kidId, seen.current);
      if (reply.ok) remember(reply.value.questionIds);
      return reply;
    };
    setPlayed(null);
    voice.forKid?.(kid.id);
    setPlaying({
      practice: createPractice(api, kids, idsFor),
      kid,
      // Said inside the tap: iOS only lets a voice start from one.
      named: Promise.race([
        voice.say(HELLO),
        new Promise((done) => setTimeout(done, NAME_MS)),
      ]),
    });
  }

  const count = ids.length;
  return (
    <>
      <div hidden={playing !== null} className="max-w-2xl space-y-7">
        <section className="space-y-3">
          <Heading>Practice</Heading>
          <p>
            Dunno just as your children have it. None of it counts, and their
            rounds and marks stay as they are. The tab at the edge has your
            tools, and is where you say what should be better.
          </p>
          <div
            role="group"
            aria-label="Play as"
            className="flex flex-wrap gap-2"
          >
            {kids.map((one) => (
              <button
                key={one.id}
                type="button"
                aria-pressed={one.id === kid.id}
                disabled={isBusy}
                onClick={() => {
                  if (one.id === kid.id) return;
                  setKid(one);
                  if (!isChosen) void deal(one.id);
                }}
                className={`${SIDE_BUTTON} pl-1.5! aria-pressed:outline-2 aria-pressed:outline-current`}
              >
                <KidDot
                  name={one.name}
                  color={one.color}
                  className="size-8 text-base"
                />
                <span className={NAME}>{one.name}</span>
              </button>
            ))}
          </div>
        </section>

        {failure && <Trouble>{failureWords(failure)}</Trouble>}
        {played && <HowItWent played={played} named={named} />}

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <Heading>
              {isChosen ? "Your questions" : "What they’d get next"}
            </Heading>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void deal(kid.id)}
              className={TEXT_BUTTON}
            >
              {isChosen ? "Roll a whole round" : "Roll new ones"}
            </button>
          </div>
          {count > 0 ? (
            <ol className={CARD}>
              {ids.map((id, i) => (
                <li
                  key={id}
                  className={`flex items-center gap-2 border-b py-3 pr-3 pl-4 last:border-b-0 ${LINE}`}
                >
                  <QuestionLine question={named(id)} />
                  <button
                    type="button"
                    aria-label={`Roll another for question ${i + 1}`}
                    onClick={() => {
                      const next = roll(id, ids);
                      if (!next) return;
                      setIds(ids.map((one) => (one === id ? next : one)));
                    }}
                    className={`${ROUND_BUTTON} shrink-0`}
                  >
                    <SwapIcon className="size-5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Take out question ${i + 1}`}
                    onClick={() => {
                      setIds(ids.filter((one) => one !== id));
                      setIsChosen(true);
                    }}
                    className={`${ROUND_BUTTON} shrink-0`}
                  >
                    <CloseIcon className="size-5" />
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className={SOFT}>
              {isBusy ? "Rolling…" : "None yet. Roll some, or choose below."}
            </p>
          )}
          <button
            type="button"
            disabled={isBusy || count === 0}
            onClick={() => play(ids)}
            className={`${MAIN_BUTTON} ${NAME} max-w-full`}
          >
            Play as {kid.name}
          </button>
        </section>

        <section className={`border-t ${LINE}`}>
          <Fold
            isHeading
            head={<span className="font-semibold">Choose questions</span>}
          >
            <Chooser
              questions={questions}
              ids={ids}
              isBusy={isBusy}
              onPlay={(id) => play([id])}
              onAdd={(id) => {
                setIds([...ids, id]);
                setIsChosen(true);
              }}
            />
          </Fold>
        </section>
        {/* Afresh after each time, with what was written then. */}
        {!playing && <Notes api={api} questions={questions} />}
      </div>

      {playing && (
        <PracticeApp
          api={api}
          voice={voice}
          kids={kids}
          questions={questions}
          masked={playing}
          onRoll={roll}
          onLeave={(kidId) => {
            voice.hush();
            setPlayed((kidId && playing.practice.get()[kidId]) || null);
            setPlaying(null);
            window.scrollTo?.({ top: 0 });
          }}
        />
      )}
    </>
  );
}

/** Its words, and what it practises. */
function QuestionLine({ question }: { question: Question | undefined }) {
  if (!question) return <span className="flex-1">A new question</span>;
  return (
    <span className="min-w-0 flex-1">
      <span className={`${READING} line-clamp-2 leading-snug font-bold`}>
        {shown(question.say)}
      </span>
      <span className={`block text-sm ${SOFT}`}>
        {SKILL_NAMES[question.skill].name}, {levelWords(question.level)}
      </span>
    </span>
  );
}

function Chooser({
  questions,
  ids,
  isBusy,
  onPlay,
  onAdd,
}: {
  questions: Question[];
  ids: string[];
  isBusy: boolean;
  onPlay: (id: string) => void;
  onAdd: (id: string) => void;
}) {
  const { filter, shown: list } = useQuestionFilter(questions);
  const isFull = ids.length >= MAX_TRY_ITEMS;
  return (
    <div className="space-y-2.5 pt-1">
      {filter}
      {isFull && (
        <p className={SOFT}>{MAX_TRY_ITEMS} is as many as a try can have.</p>
      )}
      <ul className={CARD}>
        {list.map((question) => {
          const isIn = ids.includes(question.id);
          return (
            <li
              key={question.id}
              className={`border-b px-4 pt-3 pb-1 last:border-b-0 ${LINE}`}
            >
              <QuestionLine question={question} />
              <span className="flex gap-6">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onPlay(question.id)}
                  className={TEXT_BUTTON}
                >
                  Play just this
                </button>
                <button
                  type="button"
                  disabled={isIn || isFull}
                  onClick={() => onAdd(question.id)}
                  className={TEXT_BUTTON}
                >
                  {isIn ? "Added" : "Add"}
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** What it would have come to, had it been a child's. Only here, and only now. */
function HowItWent({
  played: { view, heard },
  named,
}: {
  played: Played;
  named: (id: string) => Question | undefined;
}) {
  return (
    <section className="space-y-3">
      <Heading>How that went</Heading>
      <ul className={CARD}>
        {view.state.items.map(({ questionId, stage, isSkipped }, i) => {
          const result = stage.at === "done" ? stage.result : null;
          return (
            <li
              key={i}
              className={`space-y-1.5 border-b px-4 py-3 last:border-b-0 ${LINE}`}
            >
              <span className="flex items-start gap-3">
                <QuestionLine question={named(questionId)} />
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[0.95rem] font-semibold">
                  <Mark result={result} />
                  {result
                    ? RESULT_WORDS[result]
                    : isSkipped
                      ? "Skipped"
                      : "Not finished"}
                </span>
              </span>
              {heard
                .filter((one) => one.questionId === questionId)
                .map((one) => (
                  <span
                    key={one.id}
                    className="block text-[0.95rem] break-words"
                  >
                    <bdi>{saidWords(one)}</bdi>
                    <span className={SOFT}> {HEARD_WORDS[one.verdict]}</span>
                  </span>
                ))}
            </li>
          );
        })}
      </ul>
      <p className={`text-sm ${SOFT}`}>
        This isn&rsquo;t saved. It goes when you leave this page.
      </p>
    </section>
  );
}
