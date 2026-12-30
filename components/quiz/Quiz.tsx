"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import UpdatePill from "@/components/update/UpdatePill";
import type { Kid, RoundView } from "@/lib/quiz/api";
import {
  apiBase,
  createQuizApi,
  type Failure,
  type QuizApi,
} from "@/lib/quiz/client/api";
import { readDeviceKey, saveDeviceKey } from "@/lib/quiz/client/deviceKey";
import { HELLO } from "@/lib/quiz/client/notes";
import { createRecorder, type Recorder } from "@/lib/quiz/client/recorder";
import type { RoundStore } from "@/lib/quiz/client/roundStore";
import type { Voice } from "@/lib/quiz/client/speech";
import { createVoice } from "@/lib/quiz/client/voice";
import { QUIZ_VERSION } from "@/lib/quiz/version";
import { dunnoDisplay, dunnoReading } from "./fonts";
import KidHome from "./KidHome";
import KidPicker from "./KidPicker";
import PairScreen from "./PairScreen";
import RoundScreen from "./RoundScreen";
import { usePatient } from "./usePatient";
import { useRound } from "./useRound";
import Waiting from "./Waiting";

/** What the screens need from outside. Faked in tests. */
export interface QuizServices {
  api: QuizApi;
  voice: Voice;
  createRecorder: () => Recorder;
}

/**
 * For the grown-up, who plays as a child in this very app (parent/PracticeApp.tsx).
 * It only says where to begin and what is on the screen: never add a way for
 * practice to look or go differently, or it stops being a test of this.
 */
export interface Masquerade {
  start: { kid: Kid; named: Promise<unknown> } | { kid: Kid; view: RoundView };
  onShown: (shown: Shown) => void;
  onRound: (round: RoundStore | null) => void;
  onSignedOut: () => void;
  /** In place of the children's own "who is playing?". */
  onLeave: () => void;
}

export interface Shown {
  at: "pair" | "kids" | "home" | "round";
  kid: Kid | null;
}

function firstPlace(as: Masquerade | undefined): Place {
  if (!as) {
    return readDeviceKey() ? { at: "kids" } : { at: "pair", wasPaired: false };
  }
  return "view" in as.start
    ? { at: "round", ...as.start, isNew: true }
    : { at: "home", ...as.start, finished: null };
}

function liveServices(): QuizServices {
  const base = apiBase(window.location.hostname, {
    isProduction: process.env.NODE_ENV === "production",
    isE2e: process.env.NEXT_PUBLIC_E2E === "1",
    override: process.env.NEXT_PUBLIC_QUIZ_API,
  });
  return {
    api: createQuizApi(base, readDeviceKey),
    voice: createVoice(),
    createRecorder,
  };
}

const never = () => () => {};
const saveNothing = () => {};
/** Long enough for a hello, and no wait at all worth noticing without a voice. */
const NAME_MS = 2_000;
const wait = (ms: number) =>
  new Promise<void>((done) => {
    setTimeout(done, ms);
  });

export default function Quiz({
  services,
  masquerade,
}: {
  services?: QuizServices;
  masquerade?: Masquerade;
}) {
  // The page is made ahead of time, where there is no iPad to ask.
  const isHere = useSyncExternalStore(
    never,
    () => true,
    () => false
  );
  return (
    <GameShell
      testId="dunno"
      className={`${dunnoDisplay.variable} ${dunnoReading.variable} bg-dunno-paper text-dunno-ink`}
    >
      {isHere ? (
        <Screens given={services} masquerade={masquerade} />
      ) : (
        <Waiting trouble={null} onTryNow={saveNothing} />
      )}
    </GameShell>
  );
}

type Place =
  | { at: "pair"; wasPaired: boolean }
  | { at: "kids" }
  | {
      at: "home";
      kid: Kid;
      named: Promise<unknown>;
      finished: RoundView | null;
    }
  | { at: "round"; kid: Kid; view: RoundView; isNew: boolean };

function Screens({
  given,
  masquerade,
}: {
  given?: QuizServices;
  masquerade?: Masquerade;
}) {
  const [services] = useState(() => given ?? liveServices());
  const { api, voice } = services;
  const [place, setPlace] = useState<Place>(() => firstPlace(masquerade));
  const [as] = useState(masquerade);
  const shownKid = "kid" in place ? place.kid : null;
  useEffect(() => {
    if (shownKid) voice.forKid?.(shownKid.id);
    as?.onShown({ at: place.at, kid: shownKid });
  }, [as, place.at, shownKid, voice]);
  const { isUpdateReady, update } = useGameUpdate("dunno", {
    saveNow: saveNothing,
    version: QUIZ_VERSION,
  });

  const isPaired = place.at !== "pair";
  useEffect(() => {
    // Its ears take a while to wake. By the first answer they are ready.
    if (isPaired) api.warm();
  }, [api, isPaired]);

  const signedOut = useCallback(() => {
    if (as) return as.onSignedOut();
    saveDeviceKey(null);
    setPlace({ at: "pair", wasPaired: true });
  }, [as]);
  const toKids = useCallback(() => {
    voice.hush();
    // The grown-up came from their own page, so closing goes back there.
    if (as) return as.onLeave();
    setPlace({ at: "kids" });
  }, [as, voice]);
  const refused = useCallback(
    ({ why }: Failure) => (why === "sign_in" ? signedOut() : toKids()),
    [signedOut, toKids]
  );

  let screen;
  switch (place.at) {
    case "pair":
      screen = (
        <PairScreen
          api={api}
          wasPaired={place.wasPaired}
          onPaired={(key) => {
            saveDeviceKey(key);
            setPlace({ at: "kids" });
          }}
        />
      );
      break;
    case "kids":
      screen = (
        <Kids
          api={api}
          onRefused={signedOut}
          onPick={(kid) => {
            voice.forKid?.(kid.id);
            // Said inside the tap: iOS only lets a voice start from one.
            setPlace({
              at: "home",
              kid,
              named: Promise.race([voice.say(HELLO), wait(NAME_MS)]),
              finished: null,
            });
          }}
        />
      );
      break;
    case "home":
      screen = (
        <KidHome
          key={place.kid.id}
          kid={place.kid}
          api={api}
          voice={voice}
          finished={place.finished}
          named={place.named}
          onRound={(view, isNew) =>
            setPlace({ at: "round", kid: place.kid, view, isNew })
          }
          onLeave={toKids}
          onRefused={refused}
        />
      );
      break;
    case "round":
      screen = (
        <Round
          key={place.view.id}
          services={services}
          kid={place.kid}
          view={place.view}
          isNew={place.isNew}
          onOver={(finished) =>
            setPlace({
              at: "home",
              kid: place.kid,
              named: Promise.resolve(),
              finished,
            })
          }
          onLeave={toKids}
          onSignedOut={signedOut}
          onRound={as?.onRound}
        />
      );
  }

  return (
    <>
      {screen}
      {isUpdateReady && !as && place.at !== "round" && (
        <UpdatePill
          onUpdate={update}
          detail="It only takes a moment."
          accentClassName="bg-dunno-sun text-dunno-ink"
        />
      )}
    </>
  );
}

function Kids({
  api,
  onPick,
  onRefused,
}: {
  api: QuizApi;
  onPick: (kid: Kid) => void;
  onRefused: () => void;
}) {
  const { value, trouble, again } = usePatient(api.kids, onRefused);
  return value ? (
    <KidPicker kids={value.kids} onPick={onPick} />
  ) : (
    <Waiting trouble={trouble} onTryNow={again} />
  );
}

interface RoundProps {
  services: QuizServices;
  kid: Kid;
  view: RoundView;
  isNew: boolean;
  onOver: (view: RoundView) => void;
  onLeave: () => void;
  onSignedOut: () => void;
  onRound?: (round: RoundStore | null) => void;
}

function Round({
  services,
  kid,
  view,
  isNew,
  onOver,
  onLeave,
  onSignedOut,
  onRound,
}: RoundProps) {
  const round = useRound({
    api: services.api,
    voice: services.voice,
    createRecorder: services.createRecorder,
    kidId: kid.id,
    view,
    isNew,
    onOver,
    onSignedOut,
    onGone: onLeave,
  });
  useEffect(() => {
    onRound?.(round);
    return () => onRound?.(null);
  }, [onRound, round]);
  if (!round) return null;
  return <RoundScreen round={round} color={kid.color} onLeave={onLeave} />;
}
