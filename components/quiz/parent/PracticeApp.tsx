"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Kid, ParentKid, RoundView } from "@/lib/quiz/api";
import { createKidInks, inMemory } from "@/lib/quiz/client/kidInks";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import type { Practice } from "@/lib/quiz/client/parentTry";
import { createRecorder } from "@/lib/quiz/client/recorder";
import type { RoundStore } from "@/lib/quiz/client/roundStore";
import type { Voice } from "@/lib/quiz/client/speech";
import type { TryQuestion } from "@/lib/quiz/client/parentSets";
import { climbsInMemory } from "@/lib/quiz/games/ledges/saved";
import Quiz, { type Masquerade, type Shown } from "../Quiz";
import PracticeTools from "./PracticeTools";

/** Who they are, and the round that goes with it. */
export interface Masked {
  practice: Practice;
  kid: ParentKid;
  /** Settles when the child's name has been said. */
  named: Promise<unknown>;
}

interface PracticeAppProps {
  api: ParentApi;
  voice: Voice;
  kids: ParentKid[];
  questions: TryQuestion[];
  masked: Masked;
  /** Another question in place of that one. null: there is none. */
  onRoll: (old: string, all: readonly string[]) => string | null;
  /** With who they were at the end. */
  onLeave: (kidId: string | null) => void;
}

/** What was picked while practising: never the child's own, and soon forgotten. */
const INKS = inMemory();
const CLIMBS = climbsInMemory();

/**
 * The children's app itself, on the whole screen, with the function behind it
 * swapped for one that keeps nothing. Whatever changes for them changes here,
 * because it is the same thing. All that is added is a tab at the edge.
 */
export default function PracticeApp({
  api,
  voice,
  kids,
  questions,
  masked,
  onRoll,
  onLeave,
}: PracticeAppProps) {
  const { practice } = masked;
  const [shown, setShown] = useState<Shown>({ at: "home", kid: masked.kid });
  const [round, setRound] = useState<RoundStore | null>(null);
  // Beginning somewhere else is beginning the app again, at that place.
  const [run, setRun] = useState<{ n: number; start: Masquerade["start"] }>({
    n: 0,
    start: { kid: masked.kid, named: masked.named },
  });
  const [services] = useState(() => ({
    api: practice.quiz,
    inks: createKidInks(practice.quiz, INKS),
    climbs: CLIMBS,
    voice,
    createRecorder,
  }));
  const kidId = shown.kid?.id ?? null;
  // Who they were is kept for what the page says about it afterwards.
  const kidNow = useRef(kidId);
  useEffect(() => {
    kidNow.current = kidId;
  }, [kidId]);
  const leave = useCallback(() => onLeave(kidNow.current), [onLeave]);
  const signedOut = useCallback(() => onLeave(null), [onLeave]);
  const masquerade = useMemo<Masquerade>(
    () => ({
      start: run.start,
      onShown: setShown,
      onRound: setRound,
      onSignedOut: signedOut,
      onLeave: leave,
    }),
    [run, signedOut, leave]
  );
  const begin = (kid: Kid, view: RoundView | null) => {
    voice.hush();
    setRun(({ n }) => ({
      n: n + 1,
      start: view ? { kid, view } : { kid, named: Promise.resolve() },
    }));
  };
  return (
    <div data-testid="dunno-practice" className="relative z-50">
      <Quiz key={run.n} services={services} masquerade={masquerade} />
      <PracticeTools
        api={api}
        practice={practice}
        shown={shown}
        round={round}
        kids={kids}
        questions={questions}
        onRoll={onRoll}
        onBegin={begin}
        onLeave={leave}
      />
    </div>
  );
}
