"use client";

import { useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { type WalkerWho, fallArt, stageArt } from "../art/art";
import { cueScore } from "../audio/scoreCues";
import { playSound } from "../audio/sound";
import type { Core, Doom } from "../cinema/doom/scenes";
import { useBeats } from "../cinema/useBeats";
import Ground from "../ground/Ground";
import type { GroundId } from "../ground/grounds";
import TopExit from "../menu/TopExit";
import { lightOfWalker } from "./fallLight";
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
  /** The class that sets their light (`--hp-neon`). */
  neon: string;
  /** Played out, skipped, or it couldn't be drawn. */
  onDone: () => void;
}

/** Pictures that can't load in this long: on to the result. */
const PATIENCE_MS = 4500;
/** With less motion: the still is held this long. */
const STILL_MS = 2600;

/**
 * How a Walker goes (0.66.0, the Reset; painted since 0.72.0): a short
 * film in the land the battle was fought in. The killing blow, a freeze
 * and the music cut; it is doomed while the colour drains from everything
 * but it; its core goes; the wreck is held a beat. Its two paintings
 * (standing, doomed) are cut-outs over the ground; the light, sparks,
 * smoke and pieces are drawn on a 2D canvas (cinema/doom/film.ts). One
 * beat of the battle's ending (0.64.0): a tap anywhere, Skip or a key ends
 * it. With less motion it is the doomed Walker, still, its light out.
 */
export default function WalkerFall(props: WalkerFallProps) {
  const { fall, who, ground = "farm", stage, neon, onDone } = props;
  const [doom, core] = fall.split("-") as [Doom, Core];
  const isStill = usePrefersReducedMotion();
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [isLive, setIsLive] = useState(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const standing = stageArt(who, true, stage === "wreck" ? "standing" : stage);
  const doomed = fallArt(who, doom, stage);

  // A tap ends it even while its paintings are still coming.
  const beats = useBeats([{ id: "fall" }], {
    onEnd: onDone,
    canSkip: true,
  });

  // The music stops dead with the blow.
  useEffect(() => cueScore({ kind: "finish" }), []);

  // Both paintings in hand before it starts; without them, or with
  // nothing to draw its light on, the result.
  useEffect(() => {
    let isGone = false;
    if (!canvas.current?.getContext("2d")) {
      const timer = window.setTimeout(() => done.current(), 0);
      return () => window.clearTimeout(timer);
    }
    const patience = window.setTimeout(() => {
      if (!isGone) done.current();
    }, PATIENCE_MS);
    const load = (src: string) =>
      new Promise<void>((ok, fail) => {
        const img = new window.Image();
        img.onload = () => ok();
        img.onerror = () => fail(new Error(src));
        img.src = src;
      });
    Promise.all([load(standing), load(doomed)])
      .then(() => {
        if (isGone) return;
        window.clearTimeout(patience);
        setIsLive(true);
      })
      .catch(() => {
        if (isGone) return;
        window.clearTimeout(patience);
        done.current();
      });
    return () => {
      isGone = true;
      window.clearTimeout(patience);
    };
  }, [standing, doomed]);

  useEffect(() => {
    const el = scene.current;
    const target = canvas.current;
    const walker = box.current;
    if (!isLive || !el || !target || !walker) return;
    if (isStill) {
      el.style.setProperty("--fall-swap", "1");
      el.style.setProperty("--fall-power", "0");
      el.style.setProperty("--doom-drain", "1");
      const timer = window.setTimeout(() => done.current(), STILL_MS);
      return () => window.clearTimeout(timer);
    }
    let stop = () => {};
    let isGone = false;
    import("../cinema/doom/film")
      .then(({ playDoomFilm }) => {
        if (isGone) return;
        stop = playDoomFilm({
          scene: el,
          canvas: target,
          walker,
          doom,
          core,
          neon: lightOfWalker(who),
          onSound: (name) => playSound(name, { weight: 3 }),
          onDone: () => done.current(),
        });
      })
      .catch(() => done.current());
    return () => {
      isGone = true;
      stop();
    };
  }, [isLive, isStill, doom, core, who]);

  const picture =
    "pointer-events-none absolute inset-0 h-full w-full select-none object-contain object-bottom";
  return (
    <div
      ref={scene}
      data-testid="hp-fall"
      data-fall={fall}
      data-live={isLive}
      onClick={beats.onClick}
      // safe-area-ok: a picture to the edges; Skip pads itself
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-[#0b1118] ${neon}`}
    >
      <div className="absolute inset-0 [transform:translate(calc(var(--shake-x,0)*1px),calc(var(--shake-y,0)*1px))]">
        <Ground
          ground={ground}
          veil="clear"
          className="origin-[50%_60%] [filter:saturate(calc(1-var(--doom-drain,0)))_brightness(calc(1-var(--doom-drain,0)*.25))] [transform:scale(var(--doom-zoom,1))]"
        />
        <div
          aria-hidden="true"
          className={`absolute inset-0 origin-[50%_70%] transition-opacity duration-300 [transform:scale(var(--doom-zoom,1))] ${isLive ? "" : "opacity-0"}`}
        >
          {/* The Walker: standing, then doomed; its light goes with it. */}
          <div
            ref={box}
            className="absolute bottom-[3%] left-1/2 aspect-[13/14] h-[min(86svh,128vw)] -translate-x-1/2 landscape:h-[92svh]"
          >
            <div className="absolute inset-0 origin-[50%_95%] [filter:brightness(calc(.38+.62*var(--fall-power,1)))_saturate(calc(.3+.7*min(1,var(--fall-power,1))))] [transform:translate(calc(var(--fall-x,0)*1%),calc(var(--fall-y,0)*1%))_rotate(calc(var(--fall-tilt,0)*1deg))]">
              <span className="absolute bottom-[0.5%] left-1/2 h-[7%] w-[62%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(4,6,10,.6),transparent)]" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={standing}
                alt=""
                draggable={false}
                className={`${picture} opacity-[calc(1-var(--fall-swap,0))]`}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={doomed}
                alt=""
                draggable={false}
                className={`${picture} opacity-[var(--fall-swap,0)]`}
              />
            </div>
          </div>
        </div>
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </div>
      <TopExit label="Skip" testId="hp-fall-skip" isRight onClick={onDone} />
    </div>
  );
}
