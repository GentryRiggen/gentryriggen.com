"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type SyntheticEvent,
} from "react";
import { useStore } from "zustand";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { SPEEDS, type Speed } from "@/lib/shipwreck/types";
import PhotoButton from "@/components/shipwreck/photo/PhotoButton";
import Icon from "./Icon";
import { FOCUS, PANEL } from "./styles";
import Timeline from "./Timeline";

/** The movie's controls fade out after this long with no touch (ms). */
export const CONTROLS_IDLE_MS = 3000;
/**
 * The longest frame a frame clock counts (ms). The night's first seconds
 * can stall the page (the scene's build, shader compiles): a wall-clock
 * timer would spend a card's whole life on frames nobody sees.
 */
export const MAX_FRAME_MS = 250;

/**
 * Calls `onFrame` with the time counted so far (ms) on each drawn frame,
 * each frame counting at most MAX_FRAME_MS (the first counts 0), until it
 * returns false. Returns a stop function.
 */
export function runFrameClock(onFrame: (elapsedMs: number) => boolean) {
  let raf = 0;
  let last: number | null = null;
  let elapsed = 0;
  const step = (ts: number) => {
    if (last !== null)
      elapsed += Math.min(MAX_FRAME_MS, Math.max(0, ts - last));
    last = ts;
    if (onFrame(elapsed)) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/**
 * Whether the controls are up: shown at first, gone after CONTROLS_IDLE_MS
 * of drawn frames with no poke while `playing` (paused: they stay). `poke`
 * shows them and starts the wait again.
 */
export function useIdleShown(playing: boolean): [boolean, () => void] {
  const [shown, setShown] = useState(true);
  const poked = useRef(false);
  useEffect(() => {
    if (!playing || !shown) return;
    let from = 0;
    return runFrameClock((elapsed) => {
      if (poked.current) {
        poked.current = false;
        from = elapsed;
      }
      if (elapsed - from < CONTROLS_IDLE_MS) return true;
      setShown(false);
      return false;
    });
  }, [playing, shown]);
  const poke = useCallback(() => {
    poked.current = true;
    setShown(true);
  }, []);
  return [shown || !playing, poke];
}

interface MovieControlsProps {
  store: PlaybackStore;
  /** Up (faded in) or tucked away (only the strip, which brings them back). */
  shown: boolean;
  /** Any touch, move or focus here: show them and wait again. */
  onPoke: () => void;
  /** A speed chosen here, kept as the player's speed (the save). */
  onSpeed?: (speed: Speed) => void;
  /** "Snap a photo" (1.59): the camera, after the speeds. */
  onPhoto?: () => void;
}

/**
 * The movie's slim control bar over the bottom letterbox bar: play/pause,
 * the ×N speeds (the base pace: the slow-mo windows still drop to ×1, shown
 * as "Slow motion") and the scrubber. Its strip, the full width of the
 * bottom, always takes touches and never ends the movie: a touch there
 * while the bar is tucked away just brings it back.
 */
export default function MovieControls({
  store,
  shown,
  onPoke,
  onSpeed,
  onPhoto,
}: MovieControlsProps) {
  const playing = useStore(store, (s) => s.playing);
  const speed = useStore(store, (s) => s.speed);
  const slowMo = useStore(store, (s) => s.slowMo);
  // Never down to the stop layer under it (nor anything else).
  const keep = (e: SyntheticEvent) => {
    e.stopPropagation();
    onPoke();
  };
  const fade = shown
    ? "opacity-100"
    : // Tucked away: a touch lands on the strip and only shows it.
      "pointer-events-none opacity-0";
  return (
    <div
      data-testid="shipwreck-movie-controls-strip"
      onPointerDown={keep}
      onPointerMove={keep}
      onClick={(e) => e.stopPropagation()}
      onFocus={onPoke}
      onKeyDown={onPoke}
      className="pointer-events-auto absolute inset-x-0 bottom-0 z-10 flex touch-manipulation justify-center pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]"
    >
      <div
        data-testid="shipwreck-movie-controls"
        data-shown={shown ? "true" : "false"}
        className={`${PANEL} flex w-full max-w-3xl flex-col gap-1.5 rounded-3xl p-1.5 transition-opacity duration-500 motion-reduce:transition-none sm:flex-row sm:items-center sm:gap-3 ${fade}`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            data-testid="shipwreck-movie-play"
            onClick={() =>
              playing ? store.getState().pause() : store.getState().play()
            }
            className={`grid size-12 shrink-0 touch-manipulation place-items-center rounded-full bg-white/10 text-slate-100 hover:bg-white/20 active:scale-95 ${FOCUS}`}
          >
            <Icon name={playing ? "pause" : "play"} className="size-7" />
          </button>
          <div
            role="group"
            aria-label="Speed"
            className="flex shrink-0 gap-1 rounded-full bg-black/30 p-0.5"
          >
            {SPEEDS.map((v) => (
              <button
                key={v}
                type="button"
                aria-label={v === 1 ? "Real time" : `${v} times faster`}
                aria-pressed={speed === v}
                data-testid={`shipwreck-movie-speed-${v}`}
                onClick={() => {
                  store.getState().setSpeed(v);
                  onSpeed?.(v);
                }}
                className={`size-11 touch-manipulation rounded-full text-base font-semibold ${
                  speed === v
                    ? "bg-sky-500 text-white"
                    : "text-slate-200 hover:bg-white/10"
                } ${FOCUS}`}
              >
                ×{v}
              </button>
            ))}
          </div>
          <span aria-live="polite" className="flex">
            {slowMo && (
              <span
                data-testid="shipwreck-movie-slowmo"
                className="shrink-0 rounded-full bg-amber-300 px-3 py-1 text-sm font-bold text-slate-950 dark:bg-amber-300 dark:text-slate-950"
              >
                Slow motion
              </span>
            )}
          </span>
        </div>
        {/* The scrubber, then the camera at the bar's end (on a phone,
            the row under the speeds, which is full). */}
        <div
          className={`flex min-w-0 flex-1 items-center gap-3 pl-3 ${onPhoto ? "" : "pr-3"}`}
        >
          <div className="flex min-w-0 flex-1">
            <Timeline store={store} marks={false} />
          </div>
          {onPhoto && (
            <PhotoButton
              onSnap={onPhoto}
              size="small"
              testId="shipwreck-movie-photo"
            />
          )}
        </div>
      </div>
    </div>
  );
}
