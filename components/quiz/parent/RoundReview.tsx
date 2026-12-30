"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ParentKid, ParentRound, RoundItem } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  choose,
  needOf,
  notYet,
  stillChosen,
  unsettled,
  type Choices,
  type Need,
} from "@/lib/quiz/client/parentReview";
import {
  failureWords,
  plural,
  whenWords,
  type Decided,
} from "@/lib/quiz/client/parentWords";
import { NextIcon } from "../icons";
import { DISPLAY } from "../look";
import CheckedWork from "./CheckedWork";
import DeleteRound from "./DeleteRound";
import { NAME, SOFT, TEXT_BUTTON } from "./look";
import { MarkRow, MarkWords } from "./Mark";
import PickAgain from "./PickAgain";
import QuestionDetail from "./QuestionDetail";
import QuestionList, { type Asked } from "./QuestionList";
import ReviewBar from "./ReviewBar";
import { isStray, LOOK_MS, moved } from "./stray";
import { KidDot, Pending, Trouble } from "./ui";
import { useAct } from "./useAct";
import { useBack } from "./useBack";
import { useLoad } from "./useLoad";
import { useSend } from "./useSend";
import { useWide } from "./useWide";

/** What has been chosen and not sent. It outlives this screen. */
export interface Draft {
  choices: Choices;
  /** For "Send some back". null: not picking. */
  picked: string[] | null;
}

export const NO_DRAFT: Draft = { choices: {}, picked: null };

/** A round that came back from another go is reviewed afresh. */
export const draftKey = ({ id, sentAt }: Pick<ParentRound, "id" | "sentAt">) =>
  `${id}-${sentAt}`;

interface RoundReviewProps {
  api: ParentApi;
  roundId: string;
  /** The question that is open. null: the round itself. */
  questionId: string | null;
  kids: ParentKid[];
  drafts: Readonly<Record<string, Draft>>;
  onDraft: (key: string, draft: Draft) => void;
  /** From the round to a question, or with `isNext` from one to another. */
  onQuestion: (questionId: string | null, isNext?: boolean) => void;
  /** Done with it, and what to say about that. */
  onDone: (said: string) => void;
  /** To play that question themselves, as this child. */
  onTry: (questionId: string, kidId: string) => void;
  onBack: () => void;
}

export default function RoundReview(props: RoundReviewProps) {
  const { api, roundId, drafts, onDraft, onBack } = props;
  // Here, so it is still said when a newer round takes the place of this one.
  const [trouble, setTrouble] = useState<string | null>(null);
  const shown = useRef<ParentRound | null>(null);

  /** What they were deciding about may have been played or decided since. */
  const compare = (fresh: ParentRound, isRefused: boolean) => {
    const was = shown.current;
    shown.current = fresh;
    if (was?.status !== "waiting") return;
    if (was.turn === fresh.turn && was.status === fresh.status) return;
    const { choices } = drafts[draftKey(was)] ?? NO_DRAFT;
    const kept = stillChosen(was, fresh, choices);
    const isLess = Object.keys(kept).length < Object.keys(choices).length;
    onDraft(draftKey(fresh), { choices: kept, picked: null });
    setTrouble(
      `This round has changed since you opened it${isRefused ? ", so nothing was sent" : ""}. Here it is as it is now.${
        isLess && fresh.status === "waiting"
          ? " Please choose again for the questions that are different."
          : ""
      }`
    );
    window.scrollTo?.({ top: 0 });
  };
  const { value, failure, again, set } = useLoad(
    useCallback(() => api.round(roundId), [api, roundId]),
    ({ round }) => compare(round, false)
  );
  // Left open on the phone: it may have been played on, or decided elsewhere.
  useBack(again);
  return value ? (
    <Review
      // Sent again since: other questions need looking at now.
      key={`${draftKey(value.round)}-${value.round.status}-${value.round.turn}`}
      {...props}
      round={value.round}
      trouble={trouble}
      onTrouble={setTrouble}
      onNewer={(round) => {
        compare(round, true);
        set({ round });
      }}
    />
  ) : (
    <>
      <BackTo onClick={onBack}>Back to Today</BackTo>
      <Pending failure={failure} onAgain={again} />
    </>
  );
}

function BackTo({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${TEXT_BUTTON} ${NAME} text-left no-underline!`}
    >
      <NextIcon className="-ml-1.5 size-5 rotate-180" />
      {children}
    </button>
  );
}

const URGENCY: Record<Need, number> = { worry: 0, decide: 1, listen: 2 };
/** Worries, then what to decide, then the rest as it was asked. */
const inOrder = (a: Asked, b: Asked) =>
  (a.need ? URGENCY[a.need] : 3) - (b.need ? URGENCY[b.need] : 3) ||
  a.nth - b.nth;

function Review({
  api,
  round,
  questionId,
  kids,
  drafts,
  onDraft,
  onQuestion,
  onDone,
  onTry,
  onBack,
  trouble,
  onTrouble,
  onNewer,
}: RoundReviewProps & {
  round: ParentRound;
  trouble: string | null;
  onTrouble: (words: string | null) => void;
  onNewer: (round: ParentRound) => void;
}) {
  const key = draftKey(round);
  const draft = drafts[key] ?? NO_DRAFT;
  const { choices, picked } = draft;
  const kid = kids.find(({ id }) => id === round.kidId);
  const name = kid?.name ?? "This child";
  const isWaiting = round.status === "waiting";
  const isPlaying = round.status === "open" || round.status === "redo";
  const isWide = useWide();
  const seeing = useAct();

  // Settled once, so nothing jumps away from under a finger.
  const [needs] = useState(
    () =>
      new Map(
        round.items.map((item) => [
          item.questionId,
          needOf(round, item, choices),
        ])
      )
  );
  const asked: Asked[] = round.items
    .filter((item) =>
      round.answers.some((answer) => answer.questionId === item.questionId)
    )
    .map((item, i) => ({
      item,
      nth: i + 1,
      need: needs.get(item.questionId) ?? null,
    }));
  const listed = [...asked].sort(inOrder);
  const [first] = useState(listed[0]?.item.questionId ?? null);
  // Side by side there is always one open; on a phone it is one or the other.
  const wanted = questionId ?? (isWide ? first : null);
  const open = asked.find(({ item }) => item.questionId === wanted) ?? null;
  const openId = open?.item.questionId ?? null;

  const left = unsettled(round, choices);
  const places = listed
    .map(({ item }) => item.questionId)
    .filter(
      (id) =>
        left.questions.includes(id) ||
        round.answers.some(
          (answer) =>
            answer.questionId === id && left.answers.includes(answer.id)
        )
    );
  // After the one that is open, and from the top again after the last.
  const at = listed.findIndex(({ item }) => item.questionId === openId);
  const elsewhere = [...listed.slice(at + 1), ...listed.slice(0, at + 1)]
    .map(({ item }) => item.questionId)
    .filter((id) => id !== openId && places.includes(id));

  const goTo = (id: string) => {
    // A second tap meant for the list mustn't decide anything.
    moved();
    onQuestion(id, questionId !== null || isWide);
  };

  const change = (next: Partial<Draft>) => {
    onTrouble(null);
    onDraft(key, { ...draft, ...next });
  };

  // It has only just come under the finger, or an error has pushed it down.
  useLayoutEffect(moved, [trouble, openId]);

  const pick = (item: RoundItem, result: Decided) =>
    change({ choices: choose(round, choices, item, result) });

  const markSeen = async (answerId: string) => {
    if (isStray(LOOK_MS)) return;
    moved();
    const reply = await seeing.act(() => api.seen(round.id, [answerId]));
    if (!reply) return;
    if (reply.ok) {
      onTrouble(null);
      onNewer(reply.value.round);
    } else {
      onTrouble(failureWords(reply));
    }
  };

  const { send, isBusy, gone } = useSend({
    api,
    round,
    name,
    choices,
    picked,
    onTrouble,
    onNewer,
    onPicked: (next) => onDraft(key, { ...draft, picked: next }),
    onLookAt: goTo,
    onDone,
  });

  const detail = open && (
    <QuestionDetail
      key={open.item.questionId}
      round={round}
      item={open.item}
      name={name}
      nth={open.nth}
      total={asked.length}
      need={open.need}
      choices={choices}
      canDecide={isWaiting}
      isBusy={seeing.isBusy}
      back={
        !isWide && (
          <BackTo onClick={() => onQuestion(null)}>{name}&rsquo;s round</BackTo>
        )
      }
      onChoose={pick}
      onSeen={markSeen}
      onStep={(by) => goTo(asked[open.nth - 1 + by].item.questionId)}
      onTry={() => onTry(open.item.questionId, round.kidId)}
    />
  );
  const isAlone = open !== null && !isWide && !picked;

  const list = (
    <div className="space-y-6">
      <header className="flex items-start gap-3.5">
        {kid && <KidDot name={kid.name} color={kid.color} />}
        <div className="min-w-0 space-y-2">
          <div>
            <h2
              className={`${DISPLAY} ${NAME} text-2xl leading-tight font-bold`}
            >
              {name}&rsquo;s round
            </h2>
            <When round={round} />
          </div>
          <MarkRow round={round} choices={choices} />
          <p className="text-[0.95rem]">
            <MarkWords round={round} choices={choices} />
          </p>
        </div>
      </header>
      {round.cheer && (
        <p className={NAME}>
          <span className="font-semibold">Your note: </span>
          {round.cheer}
        </p>
      )}
      {isPlaying && (
        <p className={NAME}>
          {name} is still playing this round. You can look at what has come in,
          and decide the rest when it&rsquo;s finished.
        </p>
      )}
      <QuestionList
        round={round}
        asked={listed}
        choices={choices}
        openId={isWide ? openId : null}
        onOpen={goTo}
      />
      {round.check && (
        <CheckedWork check={round.check} name={name} onOpen={goTo} />
      )}
      <DeleteRound api={api} round={round} name={name} onDone={onDone} />
    </div>
  );

  let page;
  if (picked) {
    page = (
      <div className="mx-auto max-w-2xl">
        <PickAgain
          round={round}
          name={name}
          choices={choices}
          picked={picked}
          gone={gone}
          onPick={(next) => change({ picked: next })}
        />
      </div>
    );
  } else if (isWide) {
    page = (
      <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-8">
        {list}
        {detail}
      </div>
    );
  } else {
    page = detail ?? list;
  }

  return (
    <div className="space-y-4">
      {!isAlone && !picked && <BackTo onClick={onBack}>Back to Today</BackTo>}
      {!isWaiting && trouble && (
        // With no bar at the bottom to say it in. Always in sight.
        <div className="sticky top-[max(0.5rem,env(safe-area-inset-top))] z-10">
          <Trouble>{trouble}</Trouble>
        </div>
      )}
      {page}
      {isWaiting && (
        <ReviewBar
          round={round}
          choices={choices}
          name={name}
          picked={picked}
          left={places.length}
          next={
            elsewhere.length === 0
              ? null
              : isAlone || (isWide && places.includes(openId ?? ""))
                ? "Next one that needs you"
                : `Review ${plural(elsewhere.length, "question")}`
          }
          isAlone={isAlone}
          trouble={trouble}
          isBusy={isBusy}
          onNext={() => goTo(elsewhere[0])}
          onPicking={(isPicking) => {
            change({ picked: isPicking ? notYet(round, choices) : null });
            if (isPicking) window.scrollTo?.({ top: 0 });
          }}
          onSend={(then) => void send(then)}
        />
      )}
    </div>
  );
}

function When({ round }: { round: ParentRound }) {
  const [now] = useState(Date.now);
  const { approvedAt, sentAt, createdAt } = round;
  const [word, at] = approvedAt
    ? ["Approved", approvedAt]
    : sentAt
      ? ["Finished", sentAt]
      : ["Started", createdAt];
  return (
    <p className={SOFT}>
      {word} {whenWords(at, now)}
    </p>
  );
}
