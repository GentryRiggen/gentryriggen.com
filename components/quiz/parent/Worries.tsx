"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ParentKid, RoundSummary } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { failureWords, whenWords } from "@/lib/quiz/client/parentWords";
import { READING } from "../look";
import { CARD, NAME, SOFT, TEXT_BUTTON } from "./look";
import { PassageText } from "./ShownAsk";
import { isStray, LOOK_MS, moved } from "./stray";
import { LookAtThis, TryBody } from "./Try";
import { ErrorLine, KidDot, Pending } from "./ui";
import { useAct } from "./useAct";
import { useLoad } from "./useLoad";

interface WorriesProps {
  api: ParentApi;
  round: RoundSummary;
  kid: ParentKid | undefined;
  onOpen: (roundId: string) => void;
  /** One was looked at. */
  onSeen: () => void;
}

/**
 * What a grown-up should see in one round, finished or not, right here. One that
 * was looked at stays where it is until they leave the page: if it went, the
 * next would come under the finger and be marked unread.
 */
export default function Worries({
  api,
  round,
  kid,
  onOpen,
  onSeen,
}: WorriesProps) {
  const { value, failure, again, set } = useLoad(
    useCallback(() => api.round(round.id), [api, round.id])
  );
  // The list was asked for again, so there may be another in this round.
  const listed = useRef(round);
  useEffect(() => {
    if (listed.current === round) return;
    listed.current = round;
    void again();
  }, [again, round]);
  const [now] = useState(Date.now);
  const [trouble, setTrouble] = useState<string | null>(null);
  const { act, isBusy } = useAct();
  const [shown, setShown] = useState<string[]>([]);
  const fresh = (value?.round.answers ?? []).filter(
    ({ id, concern }) =>
      concern && !value!.round.seenFlags.includes(id) && !shown.includes(id)
  );
  if (fresh.length > 0) setShown([...shown, ...fresh.map(({ id }) => id)]);
  const count = shown.length;
  useLayoutEffect(moved, [count, trouble]);
  if (!value) return <Pending failure={failure} onAgain={again} />;

  const { answers, seenFlags, status } = value.round;
  const markSeen = async (answerId: string) => {
    if (isStray(LOOK_MS)) return;
    moved();
    const reply = await act(() => api.seen(round.id, [answerId]));
    if (!reply) return;
    if (!reply.ok) return setTrouble(failureWords(reply));
    setTrouble(null);
    set(reply.value);
    onSeen();
  };
  const isPlaying = status === "open" || status === "redo";
  return (
    <>
      {answers
        .filter(({ id }) => shown.includes(id))
        .map((answer) => (
          <article key={answer.id} className={`${CARD} space-y-3 p-4`}>
            <div className="flex items-center gap-3">
              {kid && <KidDot name={kid.name} color={kid.color} />}
              <p>
                <span
                  className={`${NAME} block text-lg leading-tight font-bold`}
                >
                  {kid?.name ?? "A child"}
                </span>
                <span className={`text-sm ${SOFT}`}>
                  {whenWords(answer.at, now)}
                  {isPlaying && ", in a round that isn't finished"}
                </span>
              </p>
            </div>
            <LookAtThis
              answer={answer}
              isUnseen={!seenFlags.includes(answer.id)}
              isBusy={isBusy}
              onSeen={markSeen}
            >
              <p>
                <span className="text-sm font-semibold">They were asked: </span>
                <span className={READING}>{answer.shown.say}</span>
              </p>
              {answer.shown.isReadAloud && answer.shown.passage && (
                <PassageText>{answer.shown.passage}</PassageText>
              )}
              <TryBody answer={answer} />
            </LookAtThis>
            {trouble && <ErrorLine>{trouble}</ErrorLine>}
            <button
              type="button"
              onClick={() => onOpen(round.id)}
              className={TEXT_BUTTON}
            >
              See the whole round
            </button>
          </article>
        ))}
    </>
  );
}
