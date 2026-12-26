"use client";

import { useEffect, useState } from "react";
import { useStore } from "zustand";
import { RIDES, type RideKind } from "@/lib/shipwreck/float";
import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import PhotoButton from "@/components/shipwreck/photo/PhotoButton";
import {
  floatHop,
  floatSwapView,
  floatWhistle,
  type SceneRuntime,
} from "@/components/shipwreck/scene/runtime";
import Icon from "./Icon";
import RoundFace from "./RoundFace";
import WalkJoystick from "./WalkJoystick";
import WalkLookLayer from "./WalkLookLayer";
import { BIG_BUTTON, PANEL, ROUND, ROUND_ON } from "./styles";

/** The words about a piece stay this long after climbing on (ms). */
export const LINE_MS = 7000;

interface Feel {
  on: RideKind | null;
  near: RideKind | null;
  isHopping: boolean;
  isOutside: boolean;
  canSeeMe: boolean;
  /** No lifeboat yet, on its way, or here. */
  boat: "none" | "coming" | "here";
  ridden: number;
  total: number;
}

function readFeel(rt: SceneRuntime): Feel {
  const f = rt.float;
  const s = f?.state;
  const hasBoat = s?.rides.some((r) => r.kind === "boat") ?? false;
  return {
    on: s ? s.rides[s.on].kind : null,
    near: s && s.near >= 0 ? s.rides[s.near].kind : null,
    isHopping: !!s?.hop,
    isOutside: f?.isOutside ?? true,
    canSeeMe: f?.canSeeMe ?? false,
    boat: !hasBoat ? "none" : s?.isBoatComing ? "coming" : "here",
    ridden: s?.ridden.filter((k) => k !== "boat").length ?? 0,
    total: s?.rides.filter((r) => r.kind !== "boat").length ?? 0,
  };
}

interface FloatHudProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  onLeave: () => void;
  onPhoto?: () => void;
}

/**
 * The controls on the wreckage: Back top left, how many pieces have been
 * ridden top right, the stick to paddle and drag anywhere to look, a whistle
 * for the lifeboat, and a big button to hop to whatever is in reach.
 */
export default function FloatHud({
  store,
  runtime,
  onLeave,
  onPhoto,
}: FloatHudProps) {
  const seq = useStore(store, (s) => s.float.seq);
  const [feel, setFeel] = useState<Feel>(() => readFeel(runtime));
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const next = readFeel(runtime);
      setFeel((f) =>
        (Object.keys(next) as (keyof Feel)[]).every((k) => f[k] === next[k])
          ? f
          : next
      );
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [runtime]);

  // The words about the piece they are on, for a few seconds.
  const shown = feel.isHopping ? null : feel.on;
  const [read, setRead] = useState<string | null>(null);
  const key = shown ? `${seq}:${shown}` : null;
  useEffect(() => {
    if (!key) return;
    const id = setTimeout(() => setRead(key), LINE_MS);
    return () => clearTimeout(id);
  }, [key]);

  const ride = shown ? RIDES[shown] : null;
  const isAll = feel.total > 0 && feel.ridden === feel.total;
  const words =
    feel.boat === "coming"
      ? "A lifeboat heard you! Here it comes."
      : ride && key !== read
        ? ride.line
        : null;

  return (
    <div
      data-testid="shipwreck-float-hud"
      data-on={feel.on ?? undefined}
      data-boat={feel.boat}
      className="pointer-events-none absolute inset-0 z-20"
    >
      <WalkLookLayer />

      <div
        className={`absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <button
          type="button"
          aria-label="Back"
          data-testid="shipwreck-float-leave"
          onClick={onLeave}
          className={ROUND}
        >
          <Icon name="back" className="size-8" />
        </button>
        {ride && words && (
          <p
            key={feel.boat === "coming" ? "boat" : key}
            role="status"
            data-testid="shipwreck-float-words"
            className={`${PANEL} order-last flex w-full min-w-0 flex-col px-4 py-2 text-center sm:order-none sm:w-auto sm:max-w-md motion-safe:animate-[sw-pop-in_0.35s_ease-out_both]`}
          >
            {feel.boat !== "coming" && (
              <span className="text-xl font-semibold text-white">
                {ride.name}
              </span>
            )}
            <span className="text-base leading-snug text-slate-100 sm:text-lg">
              {words}
            </span>
          </p>
        )}
        <p
          data-testid="shipwreck-float-count"
          aria-label={`Ridden ${feel.ridden} of ${feel.total}`}
          className={`${PANEL} flex min-h-16 shrink-0 items-center gap-2 rounded-full px-4 text-xl font-semibold tabular-nums ${
            isAll ? "text-amber-200" : "text-white"
          }`}
        >
          <Icon
            name={isAll ? "star" : "raft"}
            className={`size-7 ${isAll ? "sw-star-pop fill-amber-300" : ""}`}
          />
          {feel.ridden} of {feel.total}
        </p>
      </div>

      <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))]">
        <WalkJoystick />
      </div>

      {/* Something in reach: over the other controls on a phone. */}
      {feel.near && (
        <div
          className={`absolute inset-x-0 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+15rem)] flex justify-center sm:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+1.5rem)] ${SAFE_SIDES}`}
        >
          <button
            type="button"
            data-testid="shipwreck-float-hop"
            onClick={() => floatHop(runtime)}
            className={`${BIG_BUTTON} border border-amber-100 bg-amber-400 text-slate-950 hover:bg-amber-300 dark:bg-amber-400 dark:text-slate-950`}
          >
            <Icon name="jump" className="size-8" />
            {feel.near === "boat" ? "Climb in" : "Hop on"}
          </button>
        </div>
      )}

      <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] flex flex-col items-end gap-3 short:flex-row">
        {onPhoto && (
          <PhotoButton onSnap={onPhoto} testId="shipwreck-float-photo" />
        )}
        {feel.canSeeMe && (
          <button
            type="button"
            aria-label={
              feel.isOutside ? "See with your own eyes" : "See yourself"
            }
            data-testid="shipwreck-float-view"
            onClick={() => floatSwapView(runtime)}
            className={ROUND}
          >
            <RoundFace
              icon="orbit"
              word={feel.isOutside ? "My eyes" : "See me"}
            />
          </button>
        )}
        {/* (A boat with nobody in it would not come for a whistle.) */}
        {feel.canSeeMe && (
          <button
            type="button"
            aria-label="Blow your whistle for a lifeboat"
            data-testid="shipwreck-float-whistle"
            onClick={() => floatWhistle(runtime)}
            className={feel.boat === "coming" ? ROUND_ON : ROUND}
          >
            <RoundFace icon="whistle" word="Whistle" />
          </button>
        )}
      </div>
    </div>
  );
}
