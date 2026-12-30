"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
import {
  createKidInks,
  inMemory,
  onThisIPad,
  type KidInks,
} from "@/lib/quiz/client/kidInks";
import { HELLO } from "@/lib/quiz/client/notes";
import { createRecorder, type Recorder } from "@/lib/quiz/client/recorder";
import type { RoundStore } from "@/lib/quiz/client/roundStore";
import type { Voice } from "@/lib/quiz/client/speech";
import { createVoice } from "@/lib/quiz/client/voice";
import {
  climbsInMemory,
  climbsOnThisIPad,
  type ClimbKeep,
} from "@/lib/quiz/games/ledges/saved";
import { INK_NAMES, inkOf } from "@/lib/quiz/inks";
import { QUIZ_VERSION } from "@/lib/quiz/version";
import { dunnoDisplay, dunnoHand, dunnoReading } from "./fonts";
import Ledges from "./games/ledges/Ledges";
import InkPicker from "./InkPicker";
import KidHome from "./KidHome";
import KidPicker from "./KidPicker";
import PairScreen from "./PairScreen";
import RootSize from "./RootSize";
import RoundScreen from "./RoundScreen";
import { usePageColor } from "./usePageColor";
import { usePatient } from "./usePatient";
import { useRound } from "./useRound";
import VoicePick from "./VoicePick";
import Waiting from "./Waiting";

/** What the screens need from outside. Faked in tests. */
export interface QuizServices {
  api: QuizApi;
  voice: Voice;
  createRecorder: () => Recorder;
  /** Which ink each child is in. Left out, it is forgotten with the page. */
  inks?: KidInks;
  /** How each of them climbs. Left out, that goes with the page too. */
  climbs?: ClimbKeep;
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

function firstPlace(as: Masquerade | undefined, inks: KidInks): Place {
  if (!as) {
    return readDeviceKey() ? { at: "kids" } : { at: "pair", wasPaired: false };
  }
  const kid = inks.dress(as.start.kid);
  if (!("view" in as.start)) {
    return homeOrInk({ at: "home", ...as.start, kid, finished: null }, inks);
  }
  const { view } = as.start;
  // One that is over is where a round's end brings them.
  return view.ask
    ? { at: "round", kid, view, isNew: true }
    : { at: "home", kid, named: Promise.resolve(), finished: view };
}

/** Theirs to pick the first time they are here, and never asked again. */
const homeOrInk = (home: Home, inks: KidInks): Place =>
  inks.isNew(home.kid.id) ? { at: "ink", kid: home.kid, home } : home;

function liveServices(): QuizServices {
  const base = apiBase(window.location.hostname, {
    isProduction: process.env.NODE_ENV === "production",
    isE2e: process.env.NEXT_PUBLIC_E2E === "1",
    override: process.env.NEXT_PUBLIC_QUIZ_API,
  });
  const api = createQuizApi(base, readDeviceKey);
  return {
    api,
    inks: createKidInks(api, onThisIPad()),
    climbs: climbsOnThisIPad(),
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
      className={`dunno ${dunnoDisplay.variable} ${dunnoReading.variable} ${dunnoHand.variable} bg-dunno-paper text-dunno-line`}
    >
      {isHere ? (
        <Screens given={services} masquerade={masquerade} />
      ) : (
        <Waiting trouble={null} onTryNow={saveNothing} />
      )}
    </GameShell>
  );
}

interface Home {
  at: "home";
  kid: Kid;
  named: Promise<unknown>;
  finished: RoundView | null;
  /** They left a round half done, so they aren't put straight back in it. */
  hasStopped?: boolean;
}
type Place =
  | { at: "pair"; wasPaired: boolean }
  | { at: "kids" }
  | Home
  /** In front of the bottles, on the way home or from there. */
  | { at: "ink"; kid: Kid; home: Home }
  /** In a game, and home again after it. */
  | { at: "play"; kid: Kid; home: Home }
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
  const [inks] = useState(
    () => services.inks ?? createKidInks(api, inMemory())
  );
  const [climbs] = useState(() => services.climbs ?? climbsInMemory());
  const [place, setPlace] = useState<Place>(() => firstPlace(masquerade, inks));
  const [as] = useState(masquerade);
  const shownKid = "kid" in place ? place.kid : null;
  const page = useRef<HTMLDivElement>(null);
  const ink = inkOf(shownKid?.color);
  usePageColor(page, ink);
  useEffect(() => {
    if (shownKid) voice.forKid?.(shownKid.id);
    const at = place.at === "ink" || place.at === "play" ? "home" : place.at;
    as?.onShown({ at, kid: shownKid });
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
    inks.forget();
    setPlace({ at: "pair", wasPaired: true });
  }, [as, inks]);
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
          inks={inks}
          onRefused={signedOut}
          onPick={(kid) => {
            voice.forKid?.(kid.id);
            // Said inside the tap: iOS only lets a voice start from one.
            setPlace(
              homeOrInk(
                {
                  at: "home",
                  kid,
                  named: Promise.race([voice.say(HELLO), wait(NAME_MS)]),
                  finished: null,
                },
                inks
              )
            );
          }}
        />
      );
      break;
    case "ink": {
      const { kid, home } = place;
      screen = (
        <InkPicker
          color={kid.color}
          onTry={(color) => {
            void voice.say(INK_NAMES[color]);
            setPlace({ ...place, kid: { ...kid, color } });
          }}
          onDone={() => {
            voice.hush();
            inks.pick(kid.id, kid.color);
            setPlace({ ...home, kid });
          }}
        >
          <VoicePick kidId={kid.id} voice={voice} />
        </InkPicker>
      );
      break;
    }
    case "play":
      screen = (
        <Ledges
          kidId={place.kid.id}
          climbs={climbs}
          voice={voice}
          onLeave={() => setPlace(place.home)}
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
          hasStopped={place.hasStopped}
          named={place.named}
          onRound={(view, isNew) =>
            setPlace({ at: "round", kid: place.kid, view, isNew })
          }
          onLeave={toKids}
          onInk={() => {
            void voice.say("Pick my ink.");
            setPlace({ at: "ink", kid: place.kid, home: place });
          }}
          onPlay={() => {
            voice.hush();
            setPlace({ at: "play", kid: place.kid, home: place });
          }}
          onRefused={refused}
          climber={() => climbs.read(place.kid.id)}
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
          onStop={() => {
            // The grown-up, practising, goes straight back to their own page.
            if (as) return toKids();
            voice.hush();
            setPlace({
              at: "home",
              kid: place.kid,
              named: Promise.resolve(),
              finished: null,
              hasStopped: true,
            });
          }}
          onLeave={toKids}
          onSignedOut={signedOut}
          onRound={as?.onRound}
        />
      );
  }

  return (
    // All of it is in the child's ink: app/globals.css has what each one is.
    <div
      ref={page}
      data-ink={ink}
      className="h-full bg-dunno-paper text-dunno-line"
    >
      <RootSize />
      {screen}
      {isUpdateReady && !as && place.at !== "round" && place.at !== "play" && (
        <UpdatePill
          onUpdate={update}
          detail="It only takes a moment."
          accentClassName="bg-dunno-sun text-dunno-ink"
        />
      )}
    </div>
  );
}

function Kids({
  api,
  inks,
  onPick,
  onRefused,
}: {
  api: QuizApi;
  inks: KidInks;
  onPick: (kid: Kid) => void;
  onRefused: () => void;
}) {
  const { value, trouble, again } = usePatient(api.kids, onRefused);
  return value ? (
    <KidPicker kids={value.kids.map(inks.dress)} onPick={onPick} />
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
  /** Home, where there are games too, and this round to come back to. */
  onStop: () => void;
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
  onStop,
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
  return <RoundScreen round={round} onLeave={onStop} />;
}
