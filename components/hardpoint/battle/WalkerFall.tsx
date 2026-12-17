"use client";

import { useEffect, useRef, useState } from "react";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { type WalkerWho, stageArt } from "../art/art";
import Picture from "../art/Picture";
import { playSound } from "../audio/sound";
import SceneSpeed from "../cinema/SceneSpeed";
import TopExit from "../menu/TopExit";
import EjectFall from "./EjectFall";
import type { FallId } from "./falls";

interface WalkerFallProps {
  /** Which way it goes down. */
  fall: FallId;
  /** Whose Walker is down. */
  who: WalkerWho;
  /** How far a player's is rebuilt. */
  stage?: WalkerStageId;
  /** The commander whose part a player's wears. */
  trophy?: CommanderId | null;
  /** The class that sets their light (`--hp-neon`). */
  neon: string;
  /** Played out, skipped, or it couldn't be drawn. */
  onDone: () => void;
}

/** A device that can't get the 3D up in this long sees the ejection. */
const PATIENCE_MS = 4500;
/** A key pressed for the board doesn't skip it. */
const TAP_GUARD_MS = 350;

/**
 * How a Walker goes down (0.53.0): one of many short films in live 3D
 * (cinema/falls), on the Walker's own picture until it is ready. Without
 * WebGL, or on a device too slow for it, the pilot ejects, as before. Only
 * Skip (or Escape or Enter) ends it early (0.59.0); a tap anywhere else plays
 * it faster (0.62.0).
 */
export default function WalkerFall(props: WalkerFallProps) {
  const { fall, who, stage, trophy = null, neon, onDone } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isLive, setIsLive] = useState(false);
  // No WebGL, no waiting for it.
  const [isLost, setIsLost] = useState(
    () => typeof WebGL2RenderingContext === "undefined"
  );
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const isEject = fall === "eject" || isLost;

  useEffect(() => {
    const target = canvas.current;
    if (isLost || fall === "eject" || !target) return;
    let isGone = false;
    let close = () => {};
    const lose = () => {
      if (isGone) return;
      close();
      setIsLost(true);
    };
    const patience = window.setTimeout(lose, PATIENCE_MS);
    import("../cinema/falls/openFall")
      .then(({ openFall }) => {
        if (isGone) return;
        close = openFall({
          canvas: target,
          fall,
          who,
          stage,
          trophy,
          onSound: (name) => playSound(name, { weight: 3 }),
          onLive: () => {
            window.clearTimeout(patience);
            setIsLive(true);
          },
          onDone: () => done.current(),
          onLost: lose,
        });
      })
      .catch(lose);
    return () => {
      isGone = true;
      window.clearTimeout(patience);
      close();
    };
  }, [fall, isLost, who, stage, trophy]);

  useEffect(() => {
    if (isEject) return;
    const mounted = performance.now();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" && event.key !== "Enter") return;
      if (performance.now() - mounted > TAP_GUARD_MS) done.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isEject]);

  if (isEject)
    return <EjectFall who={who} stage={stage} neon={neon} onDone={onDone} />;

  return (
    <div
      data-testid="hp-fall"
      data-fall={fall}
      data-live={isLive}
      // safe-area-ok: a picture to the edges; Skip pads itself
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-black ${neon}`}
    >
      {!isLive && (
        <div
          aria-hidden="true"
          className="hp-fall-wait absolute inset-0 flex items-end justify-center"
        >
          <Picture
            src={stageArt(who, true, stage)}
            width={1040}
            height={1120}
            isPriority
            className="h-[62%] w-auto max-w-none shrink-0 landscape:h-full"
          />
        </div>
      )}
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full ${isLive ? "" : "opacity-0"}`}
      />
      <SceneSpeed />
      <TopExit label="Skip" testId="hp-fall-skip" isRight onClick={onDone} />
    </div>
  );
}
