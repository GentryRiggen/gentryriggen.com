"use client";

import { useEffect, useRef, useState } from "react";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { type WalkerWho, stageArt } from "../art/art";
import Picture from "../art/Picture";
import { playSound } from "../audio/sound";
import BeatBar from "../cinema/BeatBar";
import { useBeats } from "../cinema/useBeats";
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
  /** The beats of the scene after it, for the bar (0.64.0). */
  beatsAfter?: number;
}

/** A device that can't get the 3D up in this long sees the ejection. */
const PATIENCE_MS = 4500;
/** About how long a fall takes, for the bar. */
export const FALL_ABOUT_MS = 5000;

/**
 * How a Walker goes down (0.53.0): one of many short films in live 3D
 * (cinema/falls), on the Walker's own picture until it is ready. Without
 * WebGL, or on a device too slow for it, the pilot ejects, as before. It
 * is one beat of the battle's ending (0.64.0): a tap anywhere, Skip or a
 * key ends it.
 */
export default function WalkerFall(props: WalkerFallProps) {
  const {
    fall,
    who,
    stage,
    trophy = null,
    neon,
    onDone,
    beatsAfter = 0,
  } = props;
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
  const beats = useBeats([{ id: "fall", about: FALL_ABOUT_MS }], {
    isOn: !isEject,
    onEnd: onDone,
    canSkip: true,
  });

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

  if (isEject)
    return (
      <EjectFall
        who={who}
        stage={stage}
        neon={neon}
        onDone={onDone}
        beatsAfter={beatsAfter}
      />
    );

  return (
    <div
      data-testid="hp-fall"
      data-fall={fall}
      data-live={isLive}
      onClick={beats.onClick}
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
      <BeatBar beats={beats.bar} after={beatsAfter} />
      <TopExit label="Skip" testId="hp-fall-skip" isRight onClick={onDone} />
    </div>
  );
}
