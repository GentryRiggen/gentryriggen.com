"use client";

import dynamic from "next/dynamic";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import type { ShipwreckBeachHooks } from "@/lib/shipwreck/testHooks";
import {
  BEACH_HALF_M,
  BEACH_HELLO,
  BEACH_KIND,
  beachFinds,
  LITTER,
  litterWords,
  type LitterId,
} from "@/lib/shipwreck/toys/beach";
import Icon from "../ui/Icon";
import ShipwreckErrorBoundary from "../ui/ShipwreckErrorBoundary";
import type { BeachInfo, BeachView } from "./BeachScene";
import { useBeachSound } from "./useBeachSound";

const BeachScene = dynamic(() => import("./BeachScene"), { ssr: false });

interface BeachProps {
  isSoundOn: boolean;
  onSound: () => void;
  engine: () => VoiceEngine | null;
  /** A toy picked up: saved with her dive's finds. */
  onFound: (id: string) => void;
  onBack: () => void;
}

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500";
const CARD =
  "rounded-3xl border border-white/70 bg-white/90 text-slate-900 shadow-xl shadow-amber-950/25 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-50";
const ROUND = `pointer-events-auto grid size-14 shrink-0 touch-manipulation place-items-center rounded-full border border-white/70 bg-white/90 text-slate-900 shadow-lg shadow-amber-950/25 active:scale-95 sm:size-16 short:size-12 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-50 ${FOCUS}`;
const MAIN = `pointer-events-auto inline-flex min-h-14 touch-manipulation items-center justify-center rounded-full bg-sky-600 px-6 text-lg font-bold text-white hover:bg-sky-500 active:scale-95 sm:text-xl short:min-h-12 dark:bg-sky-500 dark:hover:bg-sky-400 ${FOCUS}`;
const OTHER = `pointer-events-auto inline-flex min-h-14 touch-manipulation items-center justify-center rounded-full bg-slate-200 px-6 text-lg font-bold text-slate-900 hover:bg-slate-300 active:scale-95 sm:text-xl short:min-h-12 dark:bg-slate-700 dark:text-slate-50 dark:hover:bg-slate-600 ${FOCUS}`;

const isLitter = (id: string): id is LitterId =>
  LITTER.some((l) => l.id === id);
const TAP_PX = 12;

/**
 * The beach (the Tokio Express's): walk along it by dragging, tap a toy the
 * sea has brought in and hear what is true about it, and pick up the
 * litter too. Its own screen and its own 3D (one WebGL context at a time).
 */
export default function Beach({
  isSoundOn,
  onSound,
  engine,
  onFound,
  onBack,
}: BeachProps) {
  const finds = beachFinds();
  const [tide, setTide] = useState(1);
  const [taken, setTaken] = useState<readonly string[]>([]);
  const [held, setHeld] = useState<string | null>(null);
  const [said, setSaid] = useState(BEACH_HELLO);
  const [isReady, setReady] = useState(false);
  const [isDone, setDone] = useState(false);
  const isReducedMotion = usePrefersReducedMotion();
  const play = useBeachSound(engine, isSoundOn);
  const view = useRef<BeachView>({ x: 0, to: 0 });
  const pickRef = useRef<((u: number, v: number) => string | null) | null>(
    null
  );
  const infoRef = useRef<(() => BeachInfo) | null>(null);
  const drag = useRef<{ id: number; x: number; from: number; px: number }>(
    null
  );
  const nextRef = useRef<HTMLButtonElement>(null);

  const got = finds.filter((f) => taken.includes(f.id)).length;
  const bagged = LITTER.filter((l) => taken.includes(l.id)).length;
  const find = finds.find((f) => f.id === held);

  const pickUp = (id: string) => {
    if (held || taken.includes(id)) return;
    const all = [...taken, id];
    setTaken(all);
    if (isLitter(id)) {
      play("bag");
      setSaid(litterWords(id, LITTER.filter((l) => all.includes(l.id)).length));
      return;
    }
    play("find");
    setHeld(id);
    setSaid("");
    onFound(id);
  };
  const putAway = () => {
    setHeld(null);
    if (got >= finds.length) {
      setDone(true);
      play("all");
    }
  };
  useEffect(() => {
    if (held || isDone) nextRef.current?.focus({ preventScroll: true });
  }, [held, isDone]);

  useEffect(() =>
    createTestHooks<ShipwreckBeachHooks>("__shipwreckBeach", {
      info: () => {
        const i = infoRef.current?.();
        return {
          isReady: i?.ready ?? false,
          calls: i?.calls ?? 0,
          triangles: i?.triangles ?? 0,
          found: got,
          bagged,
          held,
        };
      },
      spot: (id) => infoRef.current?.().spotOf(id) ?? null,
      walkTo: (x) => {
        view.current.to = x;
      },
      pick: pickUp,
    })
  );

  const walk = (by: number) => {
    view.current.to = Math.max(
      -BEACH_HALF_M,
      Math.min(BEACH_HALF_M, view.current.to + by)
    );
  };
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      from: view.current.to,
      px: 0,
    };
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.px = Math.max(d.px, Math.abs(e.clientX - d.x));
    if (d.px > TAP_PX)
      view.current.to = Math.max(
        -BEACH_HALF_M,
        Math.min(
          BEACH_HALF_M,
          d.from - ((e.clientX - d.x) / e.currentTarget.clientWidth) * 9
        )
      );
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.px > TAP_PX || held || isDone) return;
    const box = e.currentTarget.getBoundingClientRect();
    const id = pickRef.current?.(
      (e.clientX - box.left) / box.width,
      (e.clientY - box.top) / box.height
    );
    if (id) pickUp(id);
  };

  return (
    <div
      data-testid="shipwreck-beach"
      className="absolute inset-0 select-none overflow-hidden bg-[#f3c794] dark:bg-[#f3c794]"
    >
      <div
        className="absolute inset-0 touch-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <ShipwreckErrorBoundary>
          <BeachScene
            tide={tide}
            taken={taken}
            held={held}
            view={view}
            isReducedMotion={isReducedMotion}
            pickRef={pickRef}
            infoRef={infoRef}
            onReady={() => setReady(true)}
          />
        </ShipwreckErrorBoundary>
      </div>
      {!isReady && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <p className={`${CARD} px-7 py-4 text-2xl font-bold`}>
            Walking down to the beach…
          </p>
        </div>
      )}

      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <button
          type="button"
          aria-label="Back to the ship"
          data-testid="shipwreck-beach-back"
          onClick={onBack}
          className={ROUND}
        >
          <Icon name="back" className="size-7" />
        </button>
        <div className="flex min-w-0 flex-col items-center gap-2">
          <p
            data-testid="shipwreck-beach-count"
            className={`${CARD} flex flex-wrap items-baseline justify-center gap-x-3 px-5 py-2 text-lg font-extrabold leading-tight tabular-nums sm:text-2xl`}
          >
            <span className="whitespace-nowrap">
              {got} of {finds.length} toys
            </span>
            <span className="whitespace-nowrap text-base font-bold text-emerald-700 sm:text-lg dark:text-emerald-300">
              Litter bag: {bagged}
            </span>
          </p>
          <p
            aria-live="polite"
            data-testid="shipwreck-beach-words"
            className={`max-w-xl text-balance text-center text-base font-semibold sm:text-lg ${
              said && !isDone && isReady ? `${CARD} px-4 py-2` : ""
            }`}
          >
            {isReady && !isDone ? said : ""}
          </p>
        </div>
        <button
          type="button"
          aria-label={isSoundOn ? "Turn sound off" : "Turn sound on"}
          data-testid="shipwreck-beach-sound"
          onClick={onSound}
          className={ROUND}
        >
          <Icon name={isSoundOn ? "sound" : "mute"} className="size-7" />
        </button>
      </div>

      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center gap-3 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        {!held && !isDone && isReady && (
          <>
            <button
              type="button"
              aria-label="Walk left"
              data-testid="shipwreck-beach-left"
              onClick={() => walk(-3)}
              className={`${ROUND} mr-auto`}
            >
              <Icon name="back" className="size-7" />
            </button>
            <button
              type="button"
              aria-label="Walk right"
              data-testid="shipwreck-beach-right"
              onClick={() => walk(3)}
              className={ROUND}
            >
              <Icon name="back" className="size-7 rotate-180" />
            </button>
          </>
        )}
        {find && (
          <div
            role="dialog"
            aria-label={find.name}
            data-testid="shipwreck-beach-find"
            className={`${CARD} pointer-events-auto flex w-full max-w-xl flex-col items-center gap-2 p-4 text-center sm:p-5 short:max-w-3xl short:gap-1 short:p-2.5`}
          >
            <h2 className="text-2xl font-extrabold sm:text-3xl short:text-xl">
              {find.name}
            </h2>
            <p className="text-base sm:text-lg">{find.line}</p>
            <p className="text-lg font-semibold leading-snug sm:text-xl short:text-base">
              {find.fact}
            </p>
            <button
              ref={nextRef}
              type="button"
              data-testid="shipwreck-beach-next"
              onClick={putAway}
              className={`${MAIN} mt-1`}
            >
              {got >= finds.length ? "Into my bucket!" : "Keep looking!"}
            </button>
          </div>
        )}
        {isDone && (
          <div
            role="dialog"
            aria-label="You found them all"
            data-testid="shipwreck-beach-done"
            className={`${CARD} pointer-events-auto flex w-full max-w-xl flex-col items-center gap-2 p-5 text-center short:p-3`}
          >
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              You found them all!
            </h2>
            <p className="text-lg leading-snug">
              Real beachcombers in Cornwall have been finding these toys since
              1997, and they still do.
            </p>
            <p className="text-lg font-semibold leading-snug">{BEACH_KIND}</p>
            <div className="mt-1 flex flex-wrap justify-center gap-3">
              <button
                ref={nextRef}
                type="button"
                data-testid="shipwreck-beach-tide"
                onClick={() => {
                  setTide((n) => n + 1);
                  setTaken([]);
                  setDone(false);
                  setSaid("The tide brought more in. Off you go!");
                }}
                className={MAIN}
              >
                Next tide!
              </button>
              <button type="button" onClick={onBack} className={OTHER}>
                Back to the ship
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
