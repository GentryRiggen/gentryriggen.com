"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import type { Kid, RoundView } from "@/lib/quiz/api";
import type { Failure, QuizApi } from "@/lib/quiz/client/api";
import { changed, type Wish } from "@/lib/quiz/boat/changed";
import type { KidBoat } from "@/lib/quiz/boat/view";
import type { Voice } from "@/lib/quiz/client/speech";
import type { Climber } from "@/lib/quiz/games/ledges/climber";
import BoatButton from "./boat/BoatButton";
import BoatScreen from "./boat/BoatScreen";
import { NONE_NEW, WISHES } from "./boat/words";
import Fresh from "./boat/Fresh";
import type { SetInvite } from "@/lib/quiz/sets";
import type { SkillId } from "@/lib/quiz/types";
import { shown } from "./look";
import type { Pose } from "./Dunno";
import EndScreen, { recapAloud, restWords } from "./EndScreen";
import PlayButton from "./games/PlayButton";
import HomeScene from "./HomeScene";
import { drawingsOf } from "./HungLine";
import SetCards, {
  setsAloud,
  setsToShow,
  titlesAloud,
  type When,
} from "./SetCards";
import { usePatient } from "./usePatient";
import Waiting from "./Waiting";

interface KidHomeProps {
  kid: Kid;
  api: QuizApi;
  voice: Voice;
  /** The round just finished here, so it needn't be asked for. */
  finished: RoundView | null;
  /** They have just come out of one that isn't done: they are asked first. */
  hasStopped?: boolean;
  /** Settles when their name has been said. */
  named: Promise<unknown>;
  /** `isNew`: started just now, not come back to. */
  onRound: (view: RoundView, isNew: boolean) => void;
  onLeave: () => void;
  /** To the bottles, for another ink. */
  onInk: () => void;
  /** To the games. */
  onPlay: () => void;
  onRefused: (failure: Failure) => void;
  /** How they do on the ledges, as this iPad has it. */
  climber: () => Climber;
}

const CHECK_AGAIN_MS = 20_000;
/** Long enough for a title. Without a voice there is nothing to wait for. */
const TITLE_MS = 3_000;

type Kind =
  | "start"
  | "open"
  | "back"
  | "redo"
  | "sent"
  | "full"
  | "approved"
  | "rest"
  | "nothing";

const HONEST =
  "A computer checks your answers. Sometimes it gets it wrong, and that’s okay.";

const SCREENS: Record<
  Kind,
  { pose: Pose; title: (name: string) => string; words: string[]; go?: string }
> = {
  // The very first time.
  start: {
    pose: "shrug",
    title: (name) => `Hi, ${name}!`,
    words: ["Don’t know? Just say so. That’s the good part.", HONEST],
    go: "Let’s go",
  },
  // Half done, and kept as it is.
  open: {
    pose: "idle",
    title: (name) => `Hi, ${name}!`,
    words: ["Your questions are right where you left them."],
    go: "Carry on",
  },
  back: {
    pose: "up",
    title: (name) => `Hi, ${name}!`,
    words: ["Teach me some more?"],
    go: "Let’s go",
  },
  redo: {
    pose: "idle",
    title: () => "Have another go at these",
    words: ["Your grown-up picked a few to try again."],
    go: "Let’s go",
  },
  sent: {
    pose: "cheer",
    title: () => "That’s a round!",
    words: ["Your grown-up can hear all of it now. Want to do another?"],
    go: "Another round",
  },
  // They have a few to go through first.
  full: {
    pose: "doze",
    title: () => "That’s plenty for now",
    words: ["Your grown-up has some listening to do first."],
  },
  approved: {
    pose: "cheer",
    title: () => "Approved!",
    words: ["Your grown-up went through all of it. Nice thinking."],
    go: "New questions",
  },
  rest: {
    pose: "doze",
    title: () => "That’s all from me for now",
    words: ["My head is full of your answers. Come and see me again."],
  },
  nothing: {
    pose: "shrug",
    title: () => "I’m out of questions",
    words: ["Ask your grown-up to have a look on their phone."],
  },
};

/** There is a round to finish first, and one at a time is all there is. */
const SETS_LATER: readonly Kind[] = ["open", "redo"];
/** More words than usual, so there is room for fewer of them. */
const WORDY: readonly Kind[] = ["start", ...SETS_LATER];
/** No round at all just now, of a set or not. */
const NO_SETS: readonly Kind[] = ["full", "rest"];

/**
 * What is said of a screen: all of it but a title with their name in it. A
 * name has no clip, and never gets one. They were greeted as they tapped it.
 */
function spoken(
  { title, words }: (typeof SCREENS)[Kind],
  note?: string,
  sets?: When
): string {
  const hasName = title("a") !== title("b");
  const first = title("").replace(/\w$/, "$&.");
  return [
    ...(note ? [noteAloud(note)] : []),
    ...(hasName ? [] : [first]),
    ...words,
    ...(sets ? [setsAloud(sets)] : []),
  ].join(" ");
}

/** What the last round has shown: as many as there is room for. */
const MOST_FRESH = 3;
export const freshAloud = (fresh: readonly string[]) =>
  fresh.length > 0
    ? ["Look what you can do now.", ...fresh.map((can) => `${can}.`)].join(" ")
    : "";

/** Their grown-up's note. Typed by themselves, it is read by the iPad's voice. */
export const noteAloud = (note: string) => `Your grown-up says: ${note}`;

const OFFLINE = "I can’t find the internet. Try again in a moment.";
const TRIPPED = "I tripped over something. Try me again.";

/** Everything said here that is known ahead, for scripts/quiz/voices.ts. */
export const homeLines = () => [
  OFFLINE,
  TRIPPED,
  ...Object.values(SCREENS).flatMap((screen) => [
    spoken(screen),
    spoken(screen, undefined, "now"),
    spoken(screen, undefined, "next"),
  ]),
];

/** `aloud` has no title in it, as a title has no clip. */
interface Problem {
  aloud: string;
  words: string;
}

const isPlaying = (view: RoundView) => view.ask !== null;

function kindOf(view: RoundView | null, isJustDone: boolean): Kind {
  if (!view) return "start";
  if (view.status === "approved") return "approved";
  if (view.status === "redo") return "redo";
  return isJustDone ? "sent" : "back";
}

/**
 * Their boat, fetched again whenever a round has come further. null: not yet,
 * or not at all, and then there is no way on board.
 */
function useBoat(api: QuizApi, kidId: string, since: string | null) {
  const [boat, setBoat] = useState<KidBoat | null>(null);
  useEffect(() => {
    if (since === null) return;
    let isGone = false;
    void api.boat(kidId).then((reply) => {
      if (!isGone && reply.ok) setBoat(reply.value);
    });
    return () => {
      isGone = true;
    };
  }, [api, kidId, since]);
  return [boat, setBoat] as const;
}

/** Where a child lands: the next round, or what became of the last one. */
export default function KidHome({
  kid,
  api,
  voice,
  finished,
  hasStopped = false,
  named,
  onRound,
  onLeave,
  onInk,
  onPlay,
  onRefused,
  climber,
}: KidHomeProps) {
  const [isStarting, setIsStarting] = useState(false);
  const [instead, setInstead] = useState<Kind | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [aboard, setAboard] = useState<Climber | null>(null);

  // A reply may come once somebody else is playing: it isn't theirs.
  const isHere = useRef(false);
  useEffect(() => {
    isHere.current = true;
    return () => {
      isHere.current = false;
    };
  }, []);

  const { value, trouble, again } = usePatient(async () => {
    const [reply] = await Promise.all([api.round(kid.id), named]);
    return reply;
  }, onRefused);
  const view = value ? value.round : finished;
  const isLoaded = value !== null || finished !== null;

  // Straight back to where they were. Only a new "another go" is announced.
  const isBegun =
    view !== null &&
    isPlaying(view) &&
    (view.status === "open" || view.index > 0 || view.feedback !== undefined);
  const isResumed = isBegun && !hasStopped;
  const kind = instead ?? (isBegun ? "open" : kindOf(view, finished !== null));
  const isShown = isLoaded && !isResumed;

  useEffect(() => {
    if (isResumed && view) onRound(view, false);
  }, [isResumed, view, onRound]);

  const { pose, title, words, go } = SCREENS[kind];
  // Not there from an older function: then only that it was a round.
  const note = value?.cheer?.text;
  const recap = kind === "sent" && !note ? view?.recap : undefined;
  const setsWhen = SETS_LATER.includes(kind) ? "next" : "now";
  const sets = NO_SETS.includes(kind)
    ? []
    : setsToShow(
        value?.sets,
        note || WORDY.includes(kind) ? "crowded" : "usual"
      );
  // Of the set they have just done some of. There may be more in it.
  const rest = value?.sets?.find(
    ({ id, left }) => recap && id === view?.setId && left > 0
  );
  const restAloud = rest && `${restWords(rest.title)}?`;
  const aloud = recap
    ? recapAloud(recap)
    : spoken(SCREENS[kind], note, sets.length > 0 ? setsWhen : undefined);
  // Said by itself, as only a title is in the iPad's voice. The rest of a set
  // is known a little later than what they did of it, so that is last too.
  const [boat, setBoat] = useBoat(
    api,
    kid.id,
    isShown ? `${view?.id} ${view?.status}` : null
  );
  const fresh =
    kind === "approved"
      ? (boat?.fresh ?? []).slice(0, note ? MOST_FRESH - 1 : MOST_FRESH)
      : [];
  const last = recap
    ? (restAloud ?? "")
    : [freshAloud(fresh), titlesAloud(sets)].filter(Boolean).join(" ");
  const isAboard = aboard !== null && boat !== null;
  const isHome = isShown && !isAboard;
  const [wasRead, setWasRead] = useState<string | null>(null);
  const readOut = useCallback(
    () =>
      voice.say(aloud).then((how) => {
        if (how === "finished") setWasRead(aloud);
      }),
    [voice, aloud]
  );
  useEffect(() => {
    if (!isHome) return;
    void readOut();
    return () => {
      setWasRead(null);
      voice.hush();
    };
  }, [isHome, readOut, voice]);
  const lastNow = isHome && wasRead === aloud && last;
  useEffect(() => {
    if (lastNow) void voice.say(lastNow);
  }, [lastNow, voice]);

  // "Approved!" turns up by itself.
  useVisibilityPause({ onVisible: again, onHidden: voice.hush });
  const isWaiting = isShown && (kind === "sent" || kind === "back");
  useEffect(() => {
    if (!isWaiting) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") again();
    }, CHECK_AGAIN_MS);
    return () => clearInterval(timer);
  }, [isWaiting, again]);

  if (!isShown) return <Waiting trouble={trouble} onTryNow={again} />;

  function tell(aloud: string, words = aloud) {
    setProblem({ aloud, words });
    return voice.say(aloud);
  }

  /** Home says why, so that is where they are. */
  function nothingMore(why: Kind) {
    setAboard(null);
    setInstead(why);
  }

  async function start(set?: SetInvite) {
    voice.hush();
    if (kind === "open" && view) return onRound(view, false);
    if (kind === "redo" && view) return onRound(view, true);
    setIsStarting(true);
    setProblem(null);
    // Said in the tap, so that they hear which one it is.
    const isSaid =
      set &&
      Promise.race([
        voice.say(set.title),
        new Promise((done) => setTimeout(done, TITLE_MS)),
      ]);
    const [reply] = await Promise.all([
      set ? api.start(kid.id, set.id) : api.start(kid.id),
      isSaid,
    ]);
    if (!isHere.current) return;
    setIsStarting(false);
    if (reply.ok) return onRound(reply.value.round, true);
    switch (reply.why) {
      case "offline":
        return void tell(OFFLINE);
      case "busy":
      case "broken":
      case "not_allowed":
        return void tell(TRIPPED);
      case "enough_for_today":
        return nothingMore("rest");
      case "no_questions":
        if (!set) return nothingMore("nothing");
        // Taken back since. What there is now is read out after that.
        await tell("That one isn’t here any more.");
        return isHere.current ? again() : undefined;
      case "waiting":
        return nothingMore("full");
      default:
        return onRefused(reply);
    }
  }

  /** Asks something of a room, and gives back what to say to it. */
  async function wishFor(wish: Wish, skill: SkillId): Promise<string> {
    const reply = await api[wish](kid.id, skill);
    if (reply.ok) {
      setBoat((now) => now && changed(now, wish, skill));
      return WISHES[wish].done;
    }
    if (reply.why === "no_questions") {
      // Their boat is an older one, then.
      const fresh = await api.boat(kid.id);
      if (fresh.ok) setBoat(fresh.value);
      return NONE_NEW;
    }
    return reply.why === "offline" ? OFFLINE : TRIPPED;
  }

  const action = go
    ? { words: go, isBusy: isStarting, onPress: () => void start() }
    : undefined;
  if (isAboard) {
    return (
      <BoatScreen
        boat={boat}
        climber={aboard}
        voice={voice}
        action={action}
        problem={problem && problem.words}
        onWish={wishFor}
        onBack={() => setAboard(null)}
      />
    );
  }
  const toBoat = boat && (
    <BoatButton
      className={recap ? "mb-3 self-start" : ""}
      onOpen={() => {
        setProblem(null);
        setAboard(climber());
      }}
    />
  );
  const wrong = problem && (
    <p role="alert" className="font-bold">
      {shown(problem.words)}
    </p>
  );
  function hear() {
    if (problem) return void voice.say(problem.aloud);
    setWasRead(null);
    void readOut();
  }
  if (recap) {
    return (
      <EndScreen
        recap={recap}
        isBusy={isStarting}
        onAnother={() => void start()}
        rest={rest && { title: rest.title, onPick: () => void start(rest) }}
        onHear={hear}
        onLeave={onLeave}
      >
        {/* A set inks nothing in, so there is nothing new to see there. */}
        {!view?.setId && toBoat}
        {wrong}
      </EndScreen>
    );
  }
  return (
    <HomeScene
      key={kind}
      kid={kid}
      pose={pose}
      title={title(shown(kid.name))}
      drawings={drawingsOf(view)}
      note={note}
      cards={
        sets.length > 0 ? (
          <SetCards
            sets={sets}
            when={setsWhen}
            isOff={isStarting}
            onPick={(set) =>
              void (setsWhen === "now"
                ? start(set)
                : tell(
                    "First your questions. Then this one.",
                    `First your questions. Then ${set.title}.`
                  ))
            }
          />
        ) : undefined
      }
      onLeave={onLeave}
      onInk={onInk}
      onHear={hear}
      play={<PlayButton onPlay={onPlay} />}
      boat={toBoat}
      action={action}
    >
      {words.map((line) => (
        <p key={line} className={line === HONEST ? "text-[0.8em]" : ""}>
          {line}
        </p>
      ))}
      {fresh.length > 0 && <Fresh fresh={fresh} />}
      {wrong}
    </HomeScene>
  );
}
