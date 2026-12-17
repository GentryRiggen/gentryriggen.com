"use client";

import { useEffect, useRef } from "react";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { type WalkerWho, ejectArt, stageArt } from "../art/art";
import { playSound } from "../audio/sound";
import SceneSpeed from "../cinema/SceneSpeed";
import { sceneSpeed } from "../cinema/speed";
import TopExit from "../menu/TopExit";
import { createFall, FALL } from "./fallScene";

interface EjectFallProps {
  /** Whose Walker is down. */
  who: WalkerWho;
  /** How far a player's is rebuilt. */
  stage?: WalkerStageId;
  /** The class that sets their light (`--hp-neon`). */
  neon: string;
  /** Played out, skipped, or it couldn't be drawn. */
  onDone: () => void;
}

/** Give slow pictures this long, then go without the scene. */
const PATIENCE_MS = 700;
/** Sharp enough for a moving picture, and kind to an old iPad. */
const MAX_DPR = 1.5;
/** A key pressed for the board doesn't skip it. */
const TAP_GUARD_MS = 350;

const CUES = [
  [0.02, "walkerHit"],
  [FALL.hatch, "eject"],
  [FALL.blow, "boom"],
  [FALL.blow + 0.12, "wreck"],
  [FALL.chute, "chute"],
] as const;

export function fallPictures(who: WalkerWho, stage?: WalkerStageId): string[] {
  return [
    stageArt(who, true, stage),
    stageArt(who, false, stage),
    ejectArt(who),
  ];
}

/**
 * The pilot gets out (0.37.0): the boarding scene's answer. The loser's
 * Walker fills the screen, throws its pilot clear and comes apart. Only
 * Skip (or Escape or Enter) ends it early (0.59.0); a tap anywhere else
 * plays it faster (0.62.0).
 */
export default function EjectFall({
  who,
  stage,
  neon,
  onDone,
}: EjectFallProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    let isLive = true;
    let frame = 0;
    const finish = () => {
      if (!isLive) return;
      isLive = false;
      cancelAnimationFrame(frame);
      done.current();
    };
    if (!canvas || !g) {
      const now = window.setTimeout(finish, 0);
      return () => window.clearTimeout(now);
    }
    const mounted = performance.now();
    const patience = window.setTimeout(finish, PATIENCE_MS);
    const skip = () => {
      if (performance.now() - mounted > TAP_GUARD_MS) finish();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") skip();
    };
    window.addEventListener("keydown", onKey);

    const load = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new window.Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });
    Promise.all(fallPictures(who, stage).map(load)).then(
      ([lit, dark, pilot]) => {
        window.clearTimeout(patience);
        if (!isLive) return;
        const light = getComputedStyle(canvas)
          .getPropertyValue("--hp-neon")
          .trim();
        const draw = createFall({ lit, dark, pilot }, light || "#ffffff");
        let last = 0;
        let t = 0;
        let cue = 0;
        const loop = (now: number) => {
          frame = requestAnimationFrame(loop);
          // A hidden tab or a stall slows it, and never jumps to the end.
          t += last ? Math.min(0.06, (now - last) / 1000) * sceneSpeed() : 0;
          last = now;
          while (cue < CUES.length && t >= CUES[cue][0])
            playSound(CUES[cue++][1], { weight: 3 });
          const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
          const width = canvas.clientWidth;
          const height = canvas.clientHeight;
          if (canvas.width !== Math.round(width * dpr))
            canvas.width = Math.round(width * dpr);
          if (canvas.height !== Math.round(height * dpr))
            canvas.height = Math.round(height * dpr);
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          draw(g, width, height, t);
          if (t >= FALL.end) finish();
        };
        frame = requestAnimationFrame(loop);
      },
      finish
    );
    return () => {
      isLive = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(patience);
      window.removeEventListener("keydown", onKey);
    };
  }, [who, stage]);

  return (
    <div
      data-testid="hp-fall"
      // safe-area-ok: a picture to the edges; Skip pads itself
      className={`fixed inset-0 z-50 touch-manipulation bg-black ${neon}`}
    >
      <canvas
        ref={ref}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
      />
      <SceneSpeed />
      <TopExit label="Skip" testId="hp-fall-skip" isRight onClick={onDone} />
    </div>
  );
}
