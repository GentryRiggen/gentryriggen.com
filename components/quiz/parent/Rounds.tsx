"use client";

import { useCallback, useState, type ReactNode } from "react";
import type { ParentKid, RoundSummary } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { finalResult, wentWords } from "@/lib/quiz/client/parentReview";
import { movedLately } from "@/lib/quiz/client/parentLevels";
import { lengthWords } from "@/lib/quiz/client/parentToday";
import { failureWords, plural, whenWords } from "@/lib/quiz/client/parentWords";
import Dunno from "../Dunno";
import { NextIcon } from "../icons";
import LevelNews from "./LevelNews";
import {
  CARD,
  LINE,
  NAME,
  PILL,
  SETTLED,
  SIDE_BUTTON,
  SOFT,
  TEXT_BUTTON,
} from "./look";
import { MarkRow, MarkWords } from "./Mark";
import TodayCard from "./TodayCard";
import { ErrorLine, Heading, KidDot, Pending, Trouble } from "./ui";
import { useAct } from "./useAct";
import { useBack } from "./useBack";
import { useLoad, type Loaded } from "./useLoad";
import WorryCard from "./WorryCard";

type OnOpen = (roundId: string, questionId?: string) => void;

interface RoundsProps {
  api: ParentApi;
  kids: ParentKid[];
  onOpen: OnOpen;
  onChildren: () => void;
  /** Whether something was chosen in it that isn't sent. */
  isBegun: (round: RoundSummary) => boolean;
  /** The children afresh: approving a round may have moved their levels. */
  onKids: () => Promise<void>;
  /** Something is done, and what to say about it. */
  onTold: (said: string) => void;
}

/**
 * The front page: what a grown-up should see, what waits for a yes, what is
 * still being played, and beside or below it every round before.
 */
export default function Rounds({
  api,
  kids,
  onOpen,
  onChildren,
  isBegun,
  onKids,
  onTold,
}: RoundsProps) {
  const [now] = useState(Date.now);
  const waiting = useLoad(useCallback(() => api.rounds("waiting"), [api]));
  const worries = useLoad(useCallback(() => api.rounds("needs_look"), [api]));
  const playing = useLoad(useCallback(() => api.rounds("open"), [api]));
  const sentBack = useLoad(useCallback(() => api.rounds("redo"), [api]));
  const past = useLoad(useCallback(() => api.rounds("approved"), [api]));
  const { again: waitingAgain } = waiting;
  const { again: worriesAgain } = worries;
  const { again: playingAgain } = playing;
  const { again: sentBackAgain } = sentBack;
  const { again: pastAgain } = past;
  const again = useCallback(() => {
    void waitingAgain();
    void worriesAgain();
    void playingAgain();
    void sentBackAgain();
    void pastAgain();
    void onKids();
  }, [
    waitingAgain,
    worriesAgain,
    playingAgain,
    sentBackAgain,
    pastAgain,
    onKids,
  ]);

  // Opened again later in the evening: there may be another.
  useBack(again);

  const failure =
    waiting.failure ?? worries.failure ?? playing.failure ?? sentBack.failure;
  if (!waiting.value || !worries.value) {
    return <Pending failure={failure} onAgain={again} />;
  }
  const { rounds } = waiting.value;
  const toLookAt = worries.value.rounds;
  const unfinished = [
    ...(playing.value?.rounds ?? []),
    ...(sentBack.value?.rounds ?? []),
  ];
  const moved = movedLately(kids, now);
  const shared = { api, kids, onOpen, onChanged: again };

  return (
    <div className="grid grid-cols-1 items-start gap-9 lg:grid-cols-2">
      <div className="space-y-9">
        {failure && (
          <Trouble>
            This may be out of date: no answer from Dunno just now.
          </Trouble>
        )}
        {toLookAt.length > 0 && (
          <Section title="Please look at this first">
            {toLookAt.map((round) => (
              <WorryCard
                key={round.id}
                api={api}
                round={round}
                kid={kids.find(({ id }) => id === round.kidId)}
                onOpen={onOpen}
              />
            ))}
          </Section>
        )}
        {rounds.length > 0 ? (
          <Section title="Ready to review">
            <ul className="space-y-2.5">
              {rounds.map((round) => (
                <li key={round.id} className={CARD}>
                  <RoundRow {...shared} round={round} />
                  {!round.isDeleting && (
                    <TodayCard
                      // Played again since: nothing chosen here was about it.
                      key={round.turn}
                      api={api}
                      round={round}
                      name={
                        kids.find(({ id }) => id === round.kidId)?.name ??
                        "This child"
                      }
                      isBegun={isBegun(round)}
                      onOpen={() => onOpen(round.id)}
                      onDone={(said) => {
                        onTold(said);
                        again();
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          </Section>
        ) : (
          <NothingWaiting
            hasKids={kids.length > 0}
            isLoading={waiting.isLoading}
            onAgain={again}
            onChildren={onChildren}
          />
        )}
        {moved.length > 0 && (
          <Section title="Levels that moved">
            <LevelNews
              api={api}
              moved={moved}
              onUndone={async (said) => {
                await onKids();
                onTold(said);
              }}
            />
          </Section>
        )}
        {unfinished.length > 0 && (
          <Section title="Still playing">
            <ul className="space-y-2.5">
              {unfinished.map((round) => (
                <li key={round.id} className={CARD}>
                  <RoundRow {...shared} round={round} />
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
      <Earlier {...shared} past={past} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3" aria-label={title}>
      <Heading>{title}</Heading>
      {children}
    </section>
  );
}

interface RowProps {
  api: ParentApi;
  round: RoundSummary;
  kids: ParentKid[];
  onOpen: OnOpen;
  onChanged: () => void;
  /** Long over: its marks are enough. */
  isPast?: boolean;
}

/** One round: whose, when, how it went, and what it wants from them. */
function RoundRow({
  api,
  round,
  kids,
  onOpen,
  onChanged,
  isPast = false,
}: RowProps) {
  const [now] = useState(Date.now);
  if (round.isDeleting) {
    return (
      <div className="px-4 py-3">
        <HalfDeleted api={api} round={round} onChanged={onChanged} />
      </div>
    );
  }
  const kid = kids.find(({ id }) => id === round.kidId);
  const { status, items } = round;
  const results = items.map((item) => finalResult(item));
  const done = results.filter((result) => result !== null).length;
  const note =
    status === "open"
      ? `${done} of ${items.length} done`
      : status === "redo"
        ? "Sent back, trying again"
        : null;
  return (
    <button
      type="button"
      onClick={() => onOpen(round.id)}
      className="flex w-full touch-manipulation items-center gap-3.5 rounded-2xl px-4 py-4 text-left focus-visible:outline-3"
    >
      {kid && <KidDot name={kid.name} color={kid.color} />}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className={`${NAME} min-w-0 text-lg leading-tight font-bold`}>
            {kid?.name ?? "A child"}
          </span>
          <span className={`text-sm ${SOFT}`}>
            {whenWords(round.sentAt ?? round.createdAt, now)}
          </span>
        </span>
        {status === "waiting" && (
          <span className={`block text-sm ${SOFT}`}>{lengthWords(round)}</span>
        )}
        <span className="mt-2 block">
          <MarkRow round={round} className="size-5" />
        </span>
        {isPast ? (
          <span className="sr-only">{wentWords(round)}</span>
        ) : (
          <span className="mt-2 block text-sm">
            <MarkWords round={round} />
          </span>
        )}
        {note && <span className={`mt-2.5 ${PILL} ${SETTLED}`}>{note}</span>}
      </span>
      <NextIcon className={`size-5 shrink-0 ${SOFT}`} />
    </button>
  );
}

const FIRST_FEW = 6;

/** The rounds they approved, for one child or for all of them. */
function Earlier({
  past,
  kids,
  ...shared
}: Omit<RowProps, "round"> & { past: Loaded<{ rounds: RoundSummary[] }> }) {
  const [kidId, setKidId] = useState<string | null>(null);
  const [isAll, setIsAll] = useState(false);
  const { value, failure, again } = past;
  const theirs = (value?.rounds ?? []).filter(
    (round) => !kidId || round.kidId === kidId
  );
  const shown = isAll ? theirs : theirs.slice(0, FIRST_FEW);
  const chips: [string | null, string][] = [
    [null, "Everyone"],
    ...kids.map(({ id, name }): [string, string] => [id, name]),
  ];
  return (
    <Section title="Earlier rounds">
      {!value ? (
        <Pending failure={failure} onAgain={again} />
      ) : (
        <>
          {kids.length > 1 && value.rounds.length > 0 && (
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Whose"
            >
              {chips.map(([id, name]) => (
                <button
                  key={id ?? "all"}
                  type="button"
                  aria-pressed={kidId === id}
                  onClick={() => setKidId(id)}
                  className={`${NAME} min-h-11 touch-manipulation rounded-full px-4 font-semibold focus-visible:outline-3 ${
                    kidId === id
                      ? "bg-dunno-ink text-white dark:bg-[#e3eeea] dark:text-dunno-ink"
                      : "bg-dunno-ink/8 dark:bg-white/12"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          {theirs.length === 0 ? (
            <p className={SOFT}>The rounds you approve are kept here.</p>
          ) : (
            <ul className={CARD}>
              {shown.map((round) => (
                <li
                  key={round.id}
                  className={`border-b last:border-b-0 ${LINE}`}
                >
                  <RoundRow {...shared} isPast kids={kids} round={round} />
                </li>
              ))}
            </ul>
          )}
          {shown.length < theirs.length && (
            <button
              type="button"
              onClick={() => setIsAll(true)}
              className={TEXT_BUTTON}
            >
              Show {theirs.length - shown.length} more
            </button>
          )}
          {isAll && value.rounds.length >= 100 && (
            <p className={SOFT}>These are the last 100.</p>
          )}
        </>
      )}
    </Section>
  );
}

function NothingWaiting({
  hasKids,
  isLoading,
  onAgain,
  onChildren,
}: {
  hasKids: boolean;
  isLoading: boolean;
  onAgain: () => void;
  onChildren: () => void;
}) {
  return (
    <section
      className={`${CARD} flex flex-col items-center gap-3 px-6 py-8 text-center`}
    >
      <Dunno pose="idle" className="w-18" />
      {hasKids ? (
        <>
          <p className="text-lg font-bold">You&rsquo;re all caught up</p>
          <p className={`max-w-xs ${SOFT}`}>
            A round shows up here when it&rsquo;s finished.
          </p>
          <button type="button" onClick={onAgain} className={TEXT_BUTTON}>
            {isLoading ? "Looking…" : "Look again"}
          </button>
        </>
      ) : (
        <>
          <p className="max-w-xs">
            Add a child, then pair the iPad they&rsquo;ll play on.
          </p>
          <button type="button" onClick={onChildren} className={SIDE_BUTTON}>
            Add a child
          </button>
        </>
      )}
    </section>
  );
}

/** Deleting it was cut short, and only asking again finishes it. */
function HalfDeleted({
  api,
  round,
  onChanged,
}: Pick<RowProps, "api" | "round" | "onChanged">) {
  const { act, isBusy } = useAct();
  const [trouble, setTrouble] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <p>
        A round of {plural(round.items.length, "question")} is only half
        deleted.
      </p>
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
      <button
        type="button"
        disabled={isBusy}
        onClick={async () => {
          const reply = await act(() => api.deleteRound(round.id));
          if (reply?.ok) onChanged();
          else if (reply) setTrouble(failureWords(reply));
        }}
        className={SIDE_BUTTON}
      >
        {isBusy ? "Deleting…" : "Delete the rest"}
      </button>
    </div>
  );
}
