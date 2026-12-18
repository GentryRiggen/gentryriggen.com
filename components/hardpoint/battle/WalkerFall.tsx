"use client";

import { useEffect, useRef, useState } from "react";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { WalkerWho } from "../art/art";
import { cueScore } from "../audio/scoreCues";
import { playSound } from "../audio/sound";
import { useBeats } from "../cinema/useBeats";
import Ground from "../ground/Ground";
import type { GroundId } from "../ground/grounds";
import TopExit from "../menu/TopExit";
import type { FallId } from "./falls";

interface WalkerFallProps {
  /** How it is doomed, and how its core goes. */
  fall: FallId;
  /** Whose Walker is down. */
  who: WalkerWho;
  /** Where it falls: the ground the battle was fought on. */
  ground?: GroundId;
  /** How far a player's is rebuilt. */
  stage?: WalkerStageId;
  /** The commander whose part a player's wears. */
  trophy?: CommanderId | null;
  /** The class that sets their light (`--hp-neon`). */
  neon: string;
  /** Played out, skipped, or it couldn't be drawn. */
  onDone: () => void;
}

/** A device that can't get the 3D up in this long goes to the result. */
const PATIENCE_MS = 4500;

/**
 * How a Walker goes (0.66.0, the Reset): a short film in live 3D
 * (cinema/doom) in the land the battle was fought in. The killing blow, a
 * freeze and the music cut; it is doomed while the colour drains from
 * everything but it; its core goes; the wreck is held a beat. One beat of
 * the battle's ending (0.64.0): a tap anywhere, Skip or a key ends it.
 * Without WebGL it goes straight on to the result.
 */
export default function WalkerFall(props: WalkerFallProps) {
  const {
    fall,
    who,
    ground = "farm",
    stage,
    trophy = null,
    neon,
    onDone,
  } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [isLive, setIsLive] = useState(false);
  const [isLost, setIsLost] = useState(
    () => typeof WebGL2RenderingContext === "undefined"
  );
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const beats = useBeats([{ id: "fall" }], {
    isOn: !isLost,
    onEnd: onDone,
    canSkip: true,
  });

  // The music stops dead with the blow.
  useEffect(() => cueScore({ kind: "finish" }), []);

  // Nothing to draw it on: on to the result, a moment later.
  useEffect(() => {
    if (!isLost) return;
    const timer = window.setTimeout(() => done.current(), 0);
    return () => window.clearTimeout(timer);
  }, [isLost]);

  useEffect(() => {
    const target = canvas.current;
    if (isLost || !target) return;
    let isGone = false;
    let close = () => {};
    const lose = () => {
      if (isGone) return;
      close();
      setIsLost(true);
    };
    const patience = window.setTimeout(lose, PATIENCE_MS);
    import("../cinema/doom/openDoom")
      .then(({ openDoom }) => {
        if (isGone) return;
        close = openDoom({
          canvas: target,
          doom: fall,
          who,
          stage,
          trophy,
          onSound: (name) => playSound(name, { weight: 3 }),
          onLook: ({ drain, zoom }) => {
            const el = scene.current;
            if (!el) return;
            el.style.setProperty("--doom-drain", drain.toFixed(3));
            el.style.setProperty("--doom-zoom", zoom.toFixed(4));
          },
          onLive: () => {
            window.clearTimeout(patience);
            setIsLive(true);
          },
          onDone: () => done.current(),
          onLost: lose,
        }).close;
      })
      .catch(lose);
    return () => {
      isGone = true;
      window.clearTimeout(patience);
      close();
    };
  }, [fall, isLost, who, stage, trophy]);

  return (
    <div
      ref={scene}
      data-testid="hp-fall"
      data-fall={fall}
      data-live={isLive}
      onClick={beats.onClick}
      // safe-area-ok: a picture to the edges; Skip pads itself
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden ${neon}`}
    >
      <Ground
        ground={ground}
        veil="clear"
        className="origin-[50%_60%] [filter:saturate(calc(1-var(--doom-drain,0)))_brightness(calc(1-var(--doom-drain,0)*.22))] [transform:scale(var(--doom-zoom,1))]"
      />
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${isLive ? "" : "opacity-0"}`}
      />
      <TopExit label="Skip" testId="hp-fall-skip" isRight onClick={onDone} />
    </div>
  );
}
