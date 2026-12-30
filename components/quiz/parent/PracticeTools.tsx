"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { SAFE_BOTTOM, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Kid, ParentKid, Pretended, RoundView } from "@/lib/quiz/api";
import type { ParentApi, ParentFailure } from "@/lib/quiz/client/parentApi";
import {
  isAtPart,
  jumpTo,
  partsOf,
  placeOfNow,
  skipNow,
  type Played,
  type Practice,
} from "@/lib/quiz/client/parentTry";
import {
  CONCERN_WORDS,
  failureWords,
  HEARD_WORDS,
  saidWords,
} from "@/lib/quiz/client/parentWords";
import type { RoundStore } from "@/lib/quiz/client/roundStore";
import type { Question } from "@/lib/quiz/types";
import { CloseIcon } from "../icons";
import type { Shown } from "../Quiz";
import {
  LINE,
  NAME,
  NEEDS,
  PAGE,
  ROUND_BUTTON,
  SIDE_BUTTON,
  SOFT,
} from "./look";
import NoteForm from "./NoteForm";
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

/** Room for the panel and the whole of a phone's screen beside it. */
const isRoomy = () => window.innerWidth >= 1024;

interface PracticeToolsProps {
  api: ParentApi;
  practice: Practice;
  shown: Shown;
  /** The round on the screen, if there is one. */
  round: RoundStore | null;
  kids: ParentKid[];
  questions: Question[];
  onRoll: (old: string, all: readonly string[]) => string | null;
  /** The app from there. null: that child's first screen. */
  onBegin: (kid: Kid, view: RoundView | null) => void;
  onLeave: () => void;
}

const never = () => () => undefined;

/**
 * The grown-up's, over the children's app and never beside it, so that theirs
 * is just as big as it is for them: a tab at the edge, and what it opens.
 */
export default function PracticeTools({
  api,
  practice,
  shown,
  round,
  kids,
  questions,
  onRoll,
  onBegin,
  onLeave,
}: PracticeToolsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [failure, setFailure] = useState<ParentFailure | null>(null);
  const { act, isBusy } = useAct();
  const byKid = useSyncExternalStore(
    practice.subscribe,
    practice.get,
    practice.get
  );
  const live = useSyncExternalStore(
    round?.subscribe ?? never,
    () => round?.get() ?? null,
    () => null
  );
  const closer = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (isOpen) closer.current?.focus({ preventScroll: true });
  }, [isOpen]);

  const { kid } = shown;
  const played = (kid && byKid[kid.id]) || null;
  const isInRound = shown.at === "round" && played !== null && live !== null;
  const isSent =
    shown.at === "home" &&
    played !== null &&
    !played.isApproved &&
    played.view.round.ask === null;
  const done = () => {
    if (!isRoomy()) setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label="Your tools and notes"
        onClick={() => setIsOpen(true)}
        // Slim, so it covers only the margin. "before" makes it a finger wide.
        className={`fixed top-36 right-0 z-10 h-16 touch-manipulation rounded-l-xl bg-dunno-ink pr-[env(safe-area-inset-right)] pl-0.5 text-white opacity-80 before:absolute before:-inset-y-2 before:right-0 before:-left-4 focus-visible:outline-3 focus-visible:outline-dunno-ink ${isOpen ? "invisible" : ""}`}
      >
        <svg
          viewBox="0 0 12 24"
          aria-hidden="true"
          className="h-6 w-3 fill-none stroke-current stroke-[2.4]"
        >
          <path
            d="M8 6l-5 6 5 6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <aside
        aria-label="For the grown-up"
        // Shut and not gone: a note half written is still there after.
        hidden={!isOpen}
        className={`fixed inset-y-0 right-0 z-20 w-[min(23rem,92%)] overflow-y-auto overscroll-contain border-l pr-[max(1rem,env(safe-area-inset-right))] pl-4 shadow-xl ${PAGE} ${LINE} ${SAFE_TOP} ${SAFE_BOTTOM}`}
      >
        <div className="space-y-6 pb-3">
          <div className="flex items-center justify-between gap-3">
            <p className={`${NAME} font-semibold`}>
              {kid ? `Playing as ${kid.name}` : "Choosing who to be"}
            </p>
            <button
              ref={closer}
              type="button"
              aria-label="Close the tools"
              onClick={() => setIsOpen(false)}
              className={`${ROUND_BUTTON} shrink-0`}
            >
              <CloseIcon className="size-5" />
            </button>
          </div>
          {failure && <Trouble>{failureWords(failure)}</Trouble>}
          <NoteForm
            api={api}
            shown={shown}
            played={played}
            phase={live?.phase ?? null}
          />
          {isInRound && (
            <RoundTools
              key={kid!.id}
              played={played}
              questions={questions}
              isBusy={isBusy}
              canAnswer={live.phase === "asking"}
              onPretend={(as) => {
                done();
                if (as !== "dont_know") practice.pretend(as);
                round?.dontKnow();
              }}
              onRoll={onRoll}
              onGo={async (state) => {
                const reply = await act(() => practice.go(kid!.id, state));
                if (!reply) return;
                setFailure(reply.ok ? null : reply);
                if (!reply.ok) return;
                done();
                onBegin(kid!, reply.value.round.ask && reply.value.round);
              }}
            />
          )}
          {isSent && (
            <Block title="It is sent to you. As the grown-up:">
              <Chips>
                <Chip
                  onPress={() => {
                    practice.approve(kid!.id);
                    done();
                    onBegin(kid!, null);
                  }}
                >
                  Approve it
                </Chip>
                <Chip
                  isOff={isBusy}
                  onPress={async () => {
                    const reply = await act(() => practice.sendBack(kid!.id));
                    if (!reply) return;
                    setFailure(reply.ok ? null : reply);
                    if (!reply.ok) return;
                    done();
                    onBegin(kid!, null);
                  }}
                >
                  Send some back
                </Chip>
              </Chips>
            </Block>
          )}
          <Block title="Practice">
            <Chips>
              {kids
                .filter(({ id }) => id !== kid?.id)
                .map((one) => (
                  <Chip
                    key={one.id}
                    onPress={() => {
                      done();
                      onBegin(one, null);
                    }}
                  >
                    <span className={NAME}>Be {one.name}</span>
                  </Chip>
                ))}
              <Chip onPress={onLeave}>Leave practice</Chip>
            </Chips>
          </Block>
        </div>
      </aside>
    </>
  );
}

interface RoundToolsProps {
  played: Played;
  questions: Question[];
  isBusy: boolean;
  /** It is waiting for an answer right now. */
  canAnswer: boolean;
  onPretend: (as: Pretended | "dont_know") => void;
  onRoll: PracticeToolsProps["onRoll"];
  onGo: (state: Played["view"]["state"]) => void;
}

/** What is right, what it heard, and anywhere else to go. */
function RoundTools({
  played,
  questions,
  isBusy,
  canAnswer,
  onPretend,
  onRoll,
  onGo,
}: RoundToolsProps) {
  const { last, view } = played;
  const { state } = view;
  const place = placeOfNow(state);
  const item = state.items[place];
  const question = questions.find(({ id }) => id === item?.questionId);
  const parts = question ? partsOf(question) : [];
  const part = item && parts.find((one) => isAtPart(item.stage, one));
  const isTap = part?.ask.expected.kind === "tap";
  return (
    <>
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
            <p>
              Pretended: {PRETEND.find(([id]) => id === last.pretended)?.[1]}
            </p>
          )}
        </Block>
      )}
      <Block title="Pretend they said something">
        <Chips>
          {PRETEND.map(([as, label]) => (
            <Chip
              key={as}
              isOff={
                !canAnswer || (isTap && (as === "close" || as === "unclear"))
              }
              onPress={() => onPretend(as)}
            >
              {label}
            </Chip>
          ))}
        </Chips>
      </Block>
      {item && (
        <Block title="Go to">
          <Chips>
            {parts.map((one) => (
              <Chip
                key={one.title}
                isOff={isBusy}
                isHere={one === part}
                onPress={() => onGo(jumpTo(state, place, one.stage))}
              >
                {one.title}
              </Chip>
            ))}
          </Chips>
        </Block>
      )}
      {item && (
        <Block title={`Question ${place + 1} of ${state.items.length}`}>
          <Chips>
            <Chip
              isOff={isBusy}
              onPress={() => {
                const all = state.items.map(({ questionId }) => questionId);
                const next = onRoll(item.questionId, all);
                if (next) onGo(jumpTo(state, place, undefined, next));
              }}
            >
              Roll another
            </Chip>
            <Chip
              isOff={isBusy || place === 0}
              onPress={() => onGo(jumpTo(state, place - 1))}
            >
              Back one
            </Chip>
            <Chip isOff={isBusy} onPress={() => onGo(skipNow(state))}>
              Skip it
            </Chip>
          </Chips>
        </Block>
      )}
      {played.heard.length > 1 && (
        <Block title="Everything you answered">
          <ul className="space-y-1 text-[0.95rem]">
            {played.heard.map((one) => (
              <li key={one.id} className="break-words">
                <bdi>{saidWords(one)}</bdi>{" "}
                <span className={SOFT}>{HEARD_WORDS[one.verdict]}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}
    </>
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

function Chip({
  children,
  onPress,
  isOff = false,
  isHere = false,
}: {
  children: ReactNode;
  onPress: () => void;
  isOff?: boolean;
  /** Where they are now. */
  isHere?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={isOff}
      aria-current={isHere ? "step" : undefined}
      onClick={onPress}
      className={`${SIDE_BUTTON} px-4! aria-[current=step]:outline-2 aria-[current=step]:outline-current`}
    >
      {children}
    </button>
  );
}
