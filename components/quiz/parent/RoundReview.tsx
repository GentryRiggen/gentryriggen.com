"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ParentKid, ParentRound, RoundItem } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  choose,
  notYet,
  pileOf,
  stillChosen,
  unsettled,
  wentWords,
  type Choices,
  type Pile,
} from "@/lib/quiz/client/parentReview";
import {
  failureWords,
  whenWords,
  type Decided,
} from "@/lib/quiz/client/parentWords";
import { DISPLAY } from "../look";
import DeleteRound from "./DeleteRound";
import { NAME, SOFT, TEXT_BUTTON } from "./look";
import PickAgain from "./PickAgain";
import QuestionCard, { cardId } from "./QuestionCard";
import ReviewBar from "./ReviewBar";
import { isStray, LOOK_MS, moved } from "./stray";
import { Heading, KidDot, Pending, Trouble } from "./ui";
import { useAct } from "./useAct";
import { useLoad } from "./useLoad";
import { useSend } from "./useSend";

/** What has been chosen and not sent. It outlives this screen. */
export interface Draft {
  choices: Choices;
  /** For "Have another go". null: not picking. */
  picked: string[] | null;
}

export const NO_DRAFT: Draft = { choices: {}, picked: null };

/** A round that came back from another go is reviewed afresh. */
export const draftKey = ({ id, sentAt }: ParentRound) => `${id}-${sentAt}`;

interface RoundReviewProps {
  api: ParentApi;
  roundId: string;
  kids: ParentKid[];
  drafts: Readonly<Record<string, Draft>>;
  onDraft: (key: string, draft: Draft) => void;
  /** Done with it, and what to say about that. */
  onDone: (said: string) => void;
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
  useEffect(() => {
    // Left open on the phone: it may have been played on, or decided elsewhere.
    const back = () => {
      if (document.visibilityState === "visible") void again();
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [again]);
  return (
    <>
      <button type="button" onClick={onBack} className={TEXT_BUTTON}>
        Back
      </button>
      {value ? (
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
        <Pending failure={failure} onAgain={again} />
      )}
    </>
  );
}

const PILES: { pile: Pile; title: string; isOpen: boolean }[] = [
  { pile: "worry", title: "Please look at this first", isOpen: true },
  { pile: "decide", title: "You decide", isOpen: true },
  { pile: "again", title: "Had another go", isOpen: true },
  { pile: "not_yet", title: "Not yet", isOpen: true },
  { pile: "unfinished", title: "Not finished", isOpen: true },
  { pile: "well", title: "Went well", isOpen: false },
  { pile: "unasked", title: "Not asked", isOpen: false },
];

function Review({
  api,
  round,
  kids,
  drafts,
  onDraft,
  onDone,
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

  // Decided once, so nothing jumps away from under a finger.
  const [piles] = useState(
    () =>
      new Map(
        round.items.map((item) => [
          item.questionId,
          pileOf(round, item, choices),
        ])
      )
  );
  const seeing = useAct();

  const left = unsettled(round, choices);
  const places = Array.from(
    new Set([
      ...left.answers.map(
        (id) => round.answers.find((answer) => answer.id === id)!.questionId
      ),
      ...left.questions,
    ])
  );
  // In the order they are on the page.
  const nextPlace = PILES.flatMap(({ pile }) =>
    round.items.filter(({ questionId }) => piles.get(questionId) === pile)
  ).find(({ questionId }) => places.includes(questionId))?.questionId;

  const goTo = (questionId: string) => {
    const card = document.getElementById(cardId(questionId));
    if (!card) return;
    const open = () =>
      card
        .querySelectorAll<HTMLElement>('button[aria-expanded="false"]')
        .forEach((button) => button.click());
    open();
    // An answer to look at may be a fold further in.
    requestAnimationFrame(open);
    card.scrollIntoView?.({ block: "start" });
    card.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
  };

  const change = (next: Partial<Draft>) => {
    onTrouble(null);
    onDraft(key, { ...draft, ...next });
  };

  // It has only just come under the finger, or an error has pushed it down.
  useLayoutEffect(moved, [trouble]);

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
    onLookAt: (questionId) => requestAnimationFrame(() => goTo(questionId)),
    onDone,
  });

  return (
    <div className="space-y-6">
      {!isWaiting && trouble && (
        // With no bar at the bottom to say it in. Always in sight.
        <div className="sticky top-2 z-10">
          <Trouble>{trouble}</Trouble>
        </div>
      )}
      <header className="flex items-start gap-3">
        {kid && <KidDot name={kid.name} color={kid.color} />}
        <div>
          <h2 className={`${DISPLAY} ${NAME} text-2xl leading-tight font-bold`}>
            {name}&rsquo;s round
          </h2>
          <When round={round} />
          <p>{wentWords(round, choices)}</p>
        </div>
      </header>

      {round.status === "open" || round.status === "redo" ? (
        <p className={NAME}>
          {name} is still playing this round. You can look at what has come in,
          and decide the rest when it&rsquo;s finished.
        </p>
      ) : null}

      {picked ? (
        <PickAgain
          round={round}
          name={name}
          choices={choices}
          picked={picked}
          gone={gone}
          onPick={(next) => change({ picked: next })}
        />
      ) : (
        PILES.map(({ pile, title, isOpen }) => {
          const items = round.items.filter(
            ({ questionId }) => piles.get(questionId) === pile
          );
          return items.length === 0 ? null : (
            <section key={pile} className="space-y-2.5">
              <Heading>{title}</Heading>
              {items.map((item) => (
                <QuestionCard
                  key={item.questionId}
                  round={round}
                  item={item}
                  choices={choices}
                  isOpenAtFirst={isOpen}
                  canDecide={isWaiting}
                  isBusy={seeing.isBusy}
                  onChoose={pick}
                  onSeen={markSeen}
                />
              ))}
            </section>
          );
        })
      )}

      {!picked && (
        <DeleteRound api={api} round={round} name={name} onDone={onDone} />
      )}

      {isWaiting && (
        <ReviewBar
          name={name}
          picked={picked}
          left={places.length}
          trouble={trouble}
          isBusy={isBusy}
          onNext={() => nextPlace && goTo(nextPlace)}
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
