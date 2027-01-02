"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import Leave, { AskLeave } from "../ui/Leave";
import { MAIN, TEXT } from "../ui/style";
import type { Play } from "./engine/play";
import HideRound from "./HideRound";
import SeekRound from "./SeekRound";
import { useStage } from "./useStage";

interface RoundProps {
  /** A new one for every round. */
  play: Play;
  /** Another one, once this is over. */
  onAgain: () => void;
  /** The same place again, the other way round: then the end has both. */
  onOther?: () => void;
  /** The way out, if it is this screen that has one. */
  onLeave?: () => void;
  /** Said at the end, beside Again!: who looks next, if there are more of you. */
  ending?: ReactNode;
  /** It can't be drawn here (any more); then whoever is told says so. */
  onBroken?: () => void;
}

/**
 * A round, whichever side you are on, in front of a room that stays. It goes
 * in a `GameShell` with the fonts of the game.
 */
export default function Round({
  play,
  onAgain,
  onOther,
  onLeave,
  ending,
  onBroken,
}: RoundProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const staged = useStage(canvas, play);
  const { stage, booth, isReady, isBroken, pause } = staged;
  const [isAsked, setIsAsked] = useState(false);
  useEffect(() => pause(isAsked), [isAsked, pause]);
  useEffect(() => {
    if (isBroken) onBroken?.();
  }, [isBroken, onBroken]);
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

  // Only while she is looking: nothing else is lost by going.
  const leave = () => {
    const { phase } = play.seen;
    if (isReady && (phase === "count" || phase === "seek")) setIsAsked(true);
    else onLeave?.();
  };
  const Screen =
    play.seen.player.role === "seek"
      ? SeekRound
      : (staged.made.current?.Hide ?? HideRound);
  return (
    <>
      <canvas
        ref={canvas}
        data-ready={isReady}
        data-testid="inside-canvas"
        className="absolute inset-0 size-full touch-none outline-none"
      />
      {isReady && (
        <Screen
          key={at.n}
          play={play}
          staged={staged}
          onAgain={onAgain}
          onOther={onOther}
          ending={ending}
        />
      )}
      {!isReady && !isBroken && (
        <p
          role="status"
          className={`pointer-events-none absolute inset-0 grid animate-pulse place-items-center text-2xl motion-reduce:animate-none ${TEXT}`}
        >
          Lighting the lamps...
        </p>
      )}
      {isBroken && !onBroken && (
        <div
          // safe-area-ok: a few words in the middle
          className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[#0c0f19] p-16"
        >
          <p role="alert" className={`text-center text-2xl ${TEXT}`}>
            The lamps went out.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={MAIN}
          >
            Try again
          </button>
        </div>
      )}
      {onLeave && <Leave onLeave={leave} />}
      {isAsked && (
        <AskLeave
          onLeave={() => onLeave?.()}
          onStay={() => setIsAsked(false)}
        />
      )}
    </>
  );
}
