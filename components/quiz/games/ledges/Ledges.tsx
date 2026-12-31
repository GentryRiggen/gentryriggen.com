"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { applyAudioSession } from "@/components/game-audio/audioSession";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { Voice } from "@/lib/quiz/client/speech";
import type { Climber } from "@/lib/quiz/games/ledges/climber";
import type { Random } from "@/lib/quiz/games/ledges/facts";
import { endingOf } from "@/lib/quiz/games/ledges/proud";
import type { Run } from "@/lib/quiz/games/ledges/run";
import type { ClimbKeep } from "@/lib/quiz/games/ledges/saved";
import Climb from "./Climb";
import ClimbEnd from "./ClimbEnd";
import { playSound } from "./sounds";
import { createStage } from "./stage";

export const TIPS = {
  hop: "Tap the right answer, and up I jump!",
  ink: "You know this one. Hop before the ledge runs out!",
};

/** There for this long, it has been seen. */
const TOLD_MS = 600;

interface LedgesProps {
  kidId: string;
  climbs: ClimbKeep;
  voice: Voice;
  random?: Random;
  onLeave: () => void;
}

/** The ledge game: climbs, one after another, until they have had enough. */
export default function Ledges({
  kidId,
  climbs,
  voice,
  random,
  onLeave,
}: LedgesProps) {
  const audio = useResilientAudio();
  // The microphone can't be opened in the way a game is heard.
  useEffect(() => () => applyAudioSession("auto"), []);
  const isCalm = usePrefersReducedMotion();
  const [isQuiet, setIsQuiet] = useState(() => climbs.read(kidId).isQuiet);
  /** What they know grows in the climb. The rest is changed here. */
  const keep = useCallback(
    (change: Partial<Climber>) =>
      climbs.write(kidId, { ...climbs.read(kidId), ...change }),
    [climbs, kidId]
  );
  const say = useCallback(
    (words: string) => {
      if (!climbs.read(kidId).isQuiet) void voice.say(words);
    },
    [voice, climbs, kidId]
  );
  useEffect(() => () => voice.hush(), [voice]);

  const [ended, setEnded] = useState<Run | null>(null);
  const start = () => createStage(climbs.read(kidId), random);
  const [stage, setStage] = useState(start);
  useEffect(() => {
    stage.playTo({
      isCalm,
      onSound: (sound, height) => {
        if (!isQuiet) playSound(audio, sound, height);
      },
      onLearned: (climber) => {
        const { isQuiet: quiet, hasSeen } = climbs.read(kidId);
        keep({ ...climber, isQuiet: quiet, hasSeen });
      },
      onOver: (over) => {
        setEnded(over);
        say(endingOf(over).aloud);
      },
    });
  }, [stage, isCalm, isQuiet, audio, climbs, kidId, keep, say]);

  const { run, is } = useSyncExternalStore(
    stage.subscribe,
    stage.get,
    stage.get
  );
  const [seen, setSeen] = useState(() => climbs.read(kidId).hasSeen);
  const now =
    is !== "asking"
      ? null
      : !seen.hop && run.height === 0
        ? "hop"
        : !seen.ink && run.asked.inkMs !== null
          ? "ink"
          : null;
  useEffect(() => {
    if (!now) return;
    say(TIPS[now]);
    let hasSeen: Climber["hasSeen"] | null = null;
    const told = setTimeout(() => {
      hasSeen = { ...climbs.read(kidId).hasSeen, [now]: true };
      keep({ hasSeen });
    }, TOLD_MS);
    // It stays until they have gone on from it.
    return () => {
      clearTimeout(told);
      if (hasSeen) setSeen(hasSeen);
    };
  }, [now, say, keep, climbs, kidId]);

  if (ended) {
    return (
      <ClimbEnd
        run={ended}
        onAgain={() => {
          voice.hush();
          setEnded(null);
          setStage(start());
        }}
        onLeave={onLeave}
      />
    );
  }
  return (
    <Climb
      stage={stage}
      isQuiet={isQuiet}
      onQuiet={() => {
        if (!isQuiet) voice.hush();
        setIsQuiet(!isQuiet);
        keep({ isQuiet: !isQuiet });
      }}
      onLeave={onLeave}
      tip={now && TIPS[now]}
    />
  );
}
