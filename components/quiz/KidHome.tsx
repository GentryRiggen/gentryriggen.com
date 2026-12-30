"use client";

import { useEffect, useRef, useState } from "react";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import type { Kid, RoundView } from "@/lib/quiz/api";
import type { Failure, QuizApi } from "@/lib/quiz/client/api";
import type { KidBoat } from "@/lib/quiz/boat/view";
import type { Voice } from "@/lib/quiz/client/speech";
import type { Climber } from "@/lib/quiz/games/ledges/climber";
import BoatButton from "./boat/BoatButton";
import BoatScreen from "./boat/BoatScreen";
import { shown } from "./look";
import type { Pose } from "./Dunno";
import EndScreen, { recapAloud } from "./EndScreen";
import PlayButton from "./games/PlayButton";
import HomeScene from "./HomeScene";
import { drawingsOf } from "./HungLine";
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
  return boat;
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
  const [problem, setProblem] = useState<string | null>(null);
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
  const aloud = recap
    ? recapAloud(recap)
    : [
        ...(note ? [`Your grown-up says: ${note}`] : []),
        title(kid.name),
        ...words,
      ].join(" ");
  const boat = useBoat(
    api,
    kid.id,
    isShown ? `${view?.id} ${view?.status}` : null
  );
  const isAboard = aboard !== null && boat !== null;
  useEffect(() => {
    if (!isShown || isAboard) return;
    void voice.say(aloud);
    return () => voice.hush();
  }, [isShown, isAboard, aloud, voice]);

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

  function tell(what: string) {
    setProblem(what);
    void voice.say(what);
  }

  /** Home says why, so that is where they are. */
  function nothingMore(why: Kind) {
    setAboard(null);
    setInstead(why);
  }

  async function start() {
    voice.hush();
    if (kind === "open" && view) return onRound(view, false);
    if (kind === "redo" && view) return onRound(view, true);
    setIsStarting(true);
    setProblem(null);
    const reply = await api.start(kid.id);
    if (!isHere.current) return;
    setIsStarting(false);
    if (reply.ok) return onRound(reply.value.round, true);
    switch (reply.why) {
      case "offline":
        return tell("I can’t find the internet. Try again in a moment.");
      case "busy":
      case "broken":
      case "not_allowed":
        return tell("I tripped over something. Try me again.");
      case "enough_for_today":
        return nothingMore("rest");
      case "no_questions":
        return nothingMore("nothing");
      case "waiting":
        return nothingMore("full");
      default:
        return onRefused(reply);
    }
  }

  const action = go
    ? { words: go, isBusy: isStarting, onPress: start }
    : undefined;
  if (isAboard) {
    return (
      <BoatScreen
        boat={boat}
        climber={aboard}
        voice={voice}
        action={action}
        problem={problem}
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
      {problem}
    </p>
  );
  const hear = () => void voice.say(problem ?? aloud);
  if (recap) {
    return (
      <EndScreen
        recap={recap}
        isBusy={isStarting}
        onAnother={start}
        onHear={hear}
        onLeave={onLeave}
      >
        {toBoat}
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
      {wrong}
    </HomeScene>
  );
}
