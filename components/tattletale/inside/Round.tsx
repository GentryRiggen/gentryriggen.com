"use client";

import { useEffect, useRef, useState } from "react";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { TEXT } from "../ui/style";
import type { Play } from "./engine/play";
import HideRound from "./HideRound";
import SeekRound from "./SeekRound";
import { useStage } from "./useStage";

interface RoundProps {
  /** A new one for every round. */
  play: Play;
  /** Another one, once this is over. */
  onAgain: () => void;
}

/**
 * A round, whichever side you are on, in front of a room that stays. It goes
 * in a `GameShell` with the fonts of the game.
 */
export default function Round({ play, onAgain }: RoundProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const staged = useStage(canvas, play);
  const { stage, booth, isReady, isBroken } = staged;
  // A new screen for every round, over the same picture.
  const [at, setAt] = useState({ play, n: 0 });
  if (at.play !== play) setAt({ play, n: at.n + 1 });
  useEffect(() => {
    if (!isReady) return;
    return createTestHooks("__inside", {
      play,
      stage: stage.current,
      booth: booth.current,
    });
  }, [booth, isReady, play, stage]);

  const Screen = play.seen.player.role === "seek" ? SeekRound : HideRound;
  return (
    <>
      <canvas
        ref={canvas}
        data-ready={isReady}
        data-testid="inside-canvas"
        className="absolute inset-0 size-full touch-none outline-none"
      />
      {isReady && (
        <Screen key={at.n} play={play} staged={staged} onAgain={onAgain} />
      )}
      {!isReady && (
        <p
          role="status"
          className={`pointer-events-none absolute inset-0 grid animate-pulse place-items-center text-2xl motion-reduce:animate-none ${TEXT}`}
        >
          {isBroken
            ? "This device can\u2019t draw the room."
            : "Lighting the lamps..."}
        </p>
      )}
    </>
  );
}
