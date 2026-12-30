"use client";

import { useEffect, useRef, useState } from "react";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import type { Kid, RoundView } from "@/lib/quiz/api";
import type { Failure, QuizApi } from "@/lib/quiz/client/api";
import type { Voice } from "@/lib/quiz/client/speech";
import DoneScreen from "./DoneScreen";
import { shown } from "./look";
import type { Pose } from "./Dunno";
import { usePatient } from "./usePatient";
import Waiting from "./Waiting";

interface KidHomeProps {
  kid: Kid;
  api: QuizApi;
  voice: Voice;
  /** The round just finished here, so it needn't be asked for. */
  finished: RoundView | null;
  /** Settles when their name has been said. */
  named: Promise<unknown>;
  /** `isNew`: started just now, not come back to. */
  onRound: (view: RoundView, isNew: boolean) => void;
  onLeave: () => void;
  onRefused: (failure: Failure) => void;
}

const CHECK_AGAIN_MS = 20_000;

type Kind =
  "start" | "redo" | "sent" | "full" | "approved" | "rest" | "nothing";

const HONEST =
  "A computer checks your answers. Sometimes it gets it wrong, and that’s okay.";

const SCREENS: Record<
  Kind,
  { pose: Pose; title: (name: string) => string; words: string[]; go?: string }
> = {
  start: {
    pose: "shrug",
    title: (name) => `Hi, ${name}!`,
    words: [
      "I ask, you tell me. If you don’t know, say so. That’s where the good stuff starts.",
      HONEST,
    ],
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

/**
 * What is said of a screen: all of it but a title with their name in it. A
 * name has no clip, and never gets one. They were greeted as they tapped it.
 */
function spoken(
  { title, words }: (typeof SCREENS)[Kind],
  cheer?: string
): string {
  const hasName = title("a") !== title("b");
  const first = title("").replace(/\w$/, "$&.");
  return [
    ...(hasName ? [] : [first]),
    ...(cheer ? [cheered(cheer)] : []),
    ...words,
  ].join(" ");
}

/** Their grown-up's note. Typed by themselves, it is read by the iPad's voice. */
export const cheered = (cheer: string) => `Your grown-up says: ${cheer}`;

/** Everything said here that is known ahead, for scripts/quiz/voices.ts. */
export const homeLines = () =>
  Object.values(SCREENS).map((screen) => spoken(screen));

const isPlaying = (view: RoundView) => view.ask !== null;

function kindOf(view: RoundView | null): Kind {
  if (!view) return "start";
  if (view.status === "approved") return "approved";
  return view.status === "redo" ? "redo" : "sent";
}

/** Where a child lands: the next round, or what became of the last one. */
export default function KidHome({
  kid,
  api,
  voice,
  finished,
  named,
  onRound,
  onLeave,
  onRefused,
}: KidHomeProps) {
  const [isStarting, setIsStarting] = useState(false);
  const [instead, setInstead] = useState<Kind | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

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
  const isResumed =
    view !== null &&
    isPlaying(view) &&
    (view.status === "open" || view.index > 0 || view.feedback !== undefined);
  const kind = instead ?? kindOf(view);
  const isShown = isLoaded && !isResumed;

  useEffect(() => {
    if (isResumed && view) onRound(view, false);
  }, [isResumed, view, onRound]);

  const { pose, title, words, go } = SCREENS[kind];
  const cheer = value?.cheer?.text;
  const aloud = spoken(SCREENS[kind], cheer);
  useEffect(() => {
    if (!isShown) return;
    void voice.say(aloud);
    return () => voice.hush();
  }, [isShown, aloud, voice]);

  // "Approved!" turns up by itself.
  useVisibilityPause({ onVisible: again, onHidden: voice.hush });
  const isWaiting = isShown && kind === "sent";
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

  async function start() {
    voice.hush();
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
        return setInstead("rest");
      case "no_questions":
        return setInstead("nothing");
      case "waiting":
        return setInstead("full");
      default:
        return onRefused(reply);
    }
  }

  return (
    <DoneScreen
      key={kind}
      kid={kid}
      pose={pose}
      title={title(shown(kid.name))}
      onLeave={onLeave}
      onHear={() => void voice.say(problem ?? aloud)}
      action={
        go ? { words: go, isBusy: isStarting, onPress: start } : undefined
      }
    >
      {cheer && (
        <figure className="w-full rounded-3xl bg-white px-6 py-4">
          <figcaption className="text-lg font-bold">
            A note from your grown-up
          </figcaption>
          <blockquote className="mt-1 break-words">{shown(cheer)}</blockquote>
        </figure>
      )}
      {words.map((line) => (
        <p key={line} className={line === HONEST ? "text-xl opacity-80" : ""}>
          {line}
        </p>
      ))}
      {problem && (
        <p role="alert" className="font-bold">
          {problem}
        </p>
      )}
    </DoneScreen>
  );
}
