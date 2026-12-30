"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Slot } from "@/lib/quiz/games/ledges/run";
import Dunno, { type Pose } from "../../Dunno";
import { CloseIcon, GoIcon } from "../../icons";
import { GoButton, QuietButton } from "../../ink/Buttons";
import Drawn from "../../ink/Drawn";
import { Grass, Ground } from "../../ink/Scenery";
import StepTag from "../../ink/StepTag";
import { useSize } from "../../ink/useSize";
import { DISPLAY, EDGES } from "../../look";
import { geometryOf, type Geometry } from "./geometry";
import { LedgeIcon, NoSoundIcon, SoundIcon } from "./icons";
import { LOW, type Frame, type Stage, type StageState } from "./stage";
import SumCard from "./SumCard";
import Wall from "./Wall";

interface ClimbProps {
  stage: Stage;
  isQuiet: boolean;
  onQuiet: () => void;
  onLeave: () => void;
  /** Said once, the first time: how it goes. */
  tip: string | null;
}

const SLOTS: Slot[] = [0, 1, 2];

function poseOf({ is, run }: StageState, isLow: boolean): Pose {
  switch (is) {
    case "hopping":
      return "cheer";
    case "missing":
    case "falling":
      return "shrug";
    case "resting":
      return "up";
    case "asking":
      if (isLow) return "shrug";
      return run.asked.inkMs === null ? "think" : "up";
  }
}

/** One climb, for as long as there is ink. */
export default function Climb({
  stage,
  isQuiet,
  onQuiet,
  onLeave,
  tip,
}: ClimbProps) {
  const state = useSyncExternalStore(stage.subscribe, stage.get, stage.get);
  const { run, is, was, isPaused } = state;
  const [watchWall, wall] = useSize();
  const [watchTop, top] = useSize();
  const topHeight = top?.height ?? 150;
  const g = useMemo(() => geometryOf(wall, topHeight), [wall, topHeight]);

  const world = useRef<HTMLDivElement>(null);
  const him = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const taps = useRef<HTMLDivElement>(null);
  const ink = useRef<SVGGElement>(null);
  const drips = useRef<SVGGElement>(null);
  const geometry = useRef<Geometry>(g);

  /** Hardly any ink left, and he has seen it. */
  const [isLow, setIsLow] = useState(false);
  const draw = useCallback((frame: Frame) => {
    const { current: now } = geometry;
    const { x, y, camera, wide, tall, tilt, isSeen, ink: left } = frame;
    if (world.current) {
      world.current.style.transform = `translate3d(0, ${now.standsAt + camera * now.rise}px, 0)`;
    }
    if (him.current) {
      const across = (now.width * (2 * x + 1)) / 6 - now.unit / 2;
      const down = now.standsAt + (camera - y) * now.rise - now.unit * 1.085;
      him.current.style.transform = `translate3d(${across}px, ${down}px, 0) rotate(${tilt}deg)`;
      him.current.style.opacity = String(isSeen);
    }
    if (body.current) {
      body.current.style.transform = `scale(${wide}, ${tall})`;
    }
    ink.current?.setAttribute("transform", `scale(${left.toFixed(4)} 1)`);
    const end = (now.slab.width / 2 - 5) * left;
    drips.current?.childNodes.forEach((drip, i) =>
      (drip as SVGGElement).setAttribute(
        "transform",
        `translate(${i ? end : -end} ${now.slab.height + 2})`
      )
    );
    setIsLow(left > 0 && left < LOW);
  }, []);

  useLayoutEffect(() => {
    geometry.current = g;
    him.current?.style.setProperty("width", `${g.unit}px`);
    // Bigger than what is drawn: near enough is on it.
    const high = Math.min(g.rise * 0.84, g.unit * 2);
    taps.current?.style.setProperty(
      "top",
      `${g.standsAt - g.rise - g.unit * 0.42}px`
    );
    taps.current?.style.setProperty("height", `${high}px`);
    draw(stage.tick(0));
  }, [g, draw, stage]);
  // Something new is on the wall: it is put right before anybody sees it.
  useLayoutEffect(() => draw(stage.tick(0)), [state, draw, stage]);

  useEffect(() => {
    let last: number | null = null;
    let id = requestAnimationFrame(function next(now) {
      draw(stage.tick(last === null ? 0 : now - last));
      last = now;
      id = requestAnimationFrame(next);
    });
    return () => cancelAnimationFrame(id);
  }, [stage, draw]);
  useVisibilityPause({ onHidden: stage.pause });

  /** The same tap comes as a press and then as a click: it is one. */
  const pressed = useRef(false);
  const isMissing = is === "missing";
  const { asked } = run;
  const sum = isMissing && was ? was.asked.sum : asked.sum;
  const isKept = is === "asking" && asked.inkMs === null && run.height > 0;

  return (
    <div className="relative h-full overflow-hidden bg-dunno-shade">
      {/* A tall sheet of paper, with some of the room beside it on a wide screen. */}
      <main
        ref={watchWall}
        className="relative isolate mx-auto h-full max-w-4xl overflow-hidden border-dunno-line bg-dunno-paper min-[56.5rem]:border-x-4"
      >
        <div
          ref={world}
          className="pointer-events-none absolute inset-x-0 top-0 h-0 will-change-transform"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-screen">
            <Ground />
            <Grass className="absolute -top-5 left-[9%]" />
            <Grass className="absolute -top-5 right-[12%] -scale-x-75" />
          </div>
          <Wall g={g} state={state} ink={ink} drips={drips} />
        </div>
        <div
          ref={him}
          data-testid="ledges-dunno"
          data-moment={is}
          data-height={run.height}
          className="pointer-events-none absolute top-0 left-0 origin-bottom will-change-transform"
        >
          <div ref={body} className="origin-bottom">
            <Dunno pose={poseOf(state, isLow)} className="block w-full" />
          </div>
        </div>

        <div
          ref={taps}
          role="group"
          aria-label="Ledges"
          className="absolute inset-x-0 z-10 grid grid-cols-3"
        >
          {SLOTS.map((slot) => (
            <button
              key={slot}
              type="button"
              disabled={isPaused || isMissing || is === "falling"}
              aria-label={String(asked.choices[slot])}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                pressed.current = true;
                stage.pick(slot);
              }}
              onClick={() => {
                if (!pressed.current) stage.pick(slot);
                pressed.current = false;
              }}
              className="touch-manipulation rounded-3xl"
            />
          ))}
        </div>
        {isMissing && (
          <button
            type="button"
            aria-label="Go on"
            onClick={stage.goOn}
            className="absolute inset-0 z-10 rounded-3xl"
          />
        )}

        <header
          ref={watchTop}
          className={`absolute inset-x-0 top-0 z-20 grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-2 dunno-wide:grid-cols-[1fr_auto_1fr] ${SAFE_TOP} px-[max(0.9rem,env(safe-area-inset-left))]`}
        >
          <p
            aria-label={`${run.height} ledges up`}
            className={`${DISPLAY} relative isolate flex h-16 w-fit items-center gap-2 pr-4 pl-2.5 text-[2.1rem] font-extrabold text-dunno-ink tabular-nums`}
          >
            <Drawn fill="fill-dunno-page" pen={3.5} corner={22} />
            <LedgeIcon className="size-9" />
            {run.height}
          </p>
          <div className="flex justify-end gap-2.5 dunno-wide:order-last">
            <QuietButton
              onClick={onQuiet}
              aria-label="Sound"
              aria-pressed={!isQuiet}
              className="size-16 px-0!"
            >
              {isQuiet ? (
                <NoSoundIcon className="size-8" />
              ) : (
                <SoundIcon className="size-8" />
              )}
            </QuietButton>
            <QuietButton
              onClick={onLeave}
              aria-label="Stop for now"
              className="size-16 px-0!"
            >
              <CloseIcon className="size-8" />
            </QuietButton>
          </div>
          <div className="col-span-2 flex flex-col items-center dunno-wide:col-span-1">
            <SumCard sum={sum} isWhole={isMissing || is === "falling"} />
            {/* Its room is kept, so that nothing jumps. */}
            <span className="-mt-2.5 block h-11 sm:-mt-3">
              {isKept && asked.isNew && (
                <span className="dunno-rise block">
                  <StepTag icon={null} is="now">
                    {asked.isBack ? "This one again" : "New one. No hurry"}
                  </StepTag>
                </span>
              )}
            </span>
          </div>
        </header>

        {tip && run.height === 0 && is === "asking" && (
          <p
            className={`${DISPLAY} pointer-events-none absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-10 text-center text-2xl text-balance font-extrabold text-dunno-line sm:text-4xl ${EDGES}`}
          >
            {tip}
          </p>
        )}
      </main>
      {isPaused && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-dunno-shade p-6">
          <GoButton onClick={stage.carryOn} className="w-full max-w-md">
            Carry on
            <GoIcon className="size-10 shrink-0" />
          </GoButton>
        </div>
      )}
    </div>
  );
}
