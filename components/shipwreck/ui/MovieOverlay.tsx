"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { movieChapters, type MovieChapter } from "@/lib/shipwreck/movie";
import CarsToasted from "./CarsToasted";
import MoneyLost, { MoneyFinish } from "./MoneyLost";
import MovieControls, { runFrameClock, useIdleShown } from "./MovieControls";
import {
  stageSpec,
  type PlaybackState,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import type { SceneRuntime } from "@/components/shipwreck/scene/runtime";
import type { Speed } from "@/lib/shipwreck/types";

/**
 * A card fades in over this long (ms of drawn frames, `runFrameClock`: a
 * stall in the night's first seconds never eats the card)...
 */
export const CHAPTER_IN_MS = 400;
/** ...stays this long... */
export const CHAPTER_HOLD_MS = 2500;
/** ...and fades out over this long. */
export const CHAPTER_OUT_MS = 600;
/**
 * A jump forward longer than this (shown s) in one step is a seek: no
 * card for what it skipped.
 */
export const CHAPTER_SEEK_S = 90;
/** While her night is still being computed, the chapters are found again
 *  once playback comes this close to where they were last found (shown s). */
const AHEAD_S = 60;

interface MovieOverlayProps {
  store: PlaybackStore;
  /** The scene's runtime (the cut's dip is `CutDip`'s; kept for the
   *  overlay's own per-frame needs). */
  runtime: SceneRuntime;
  /** A speed chosen on the movie's bar, kept as the player's (the save). */
  onSpeed?: (speed: Speed) => void;
  /** "Snap a photo" (1.59): the camera on the movie's bar. */
  onPhoto?: () => void;
}

interface Card extends MovieChapter {
  /** Bumped per card: a newer one replaces the current one. */
  id: number;
}

type ChapterState = Pick<
  PlaybackState,
  | "track"
  | "done"
  | "computedT"
  | "ship"
  | "wreck"
  | "ram"
  | "openings"
  | "hits"
  | "waveRun"
  | "fireRun"
>;

/**
 * The run's chapters, found once per track, never per frame: a finished
 * night once; a night still being computed again only when playback comes
 * within `AHEAD_S` of where the list was last found.
 */
function chapterCache() {
  let c: {
    track: PlaybackState["track"];
    done: boolean;
    computedT: number;
    list: MovieChapter[];
  } | null = null;
  return (s: ChapterState & Pick<PlaybackState, "t">): MovieChapter[] => {
    if (
      c &&
      c.track !== null &&
      (c.track === s.track ||
        (!s.done &&
          !c.done &&
          s.computedT >= c.computedT &&
          s.t < c.computedT - AHEAD_S))
    )
      return c.list;
    const list = movieChapters(s.track, stageSpec(s), {
      openings: s.openings,
      hits: Math.max(1, s.hits.length),
      ...(s.waveRun ? { wave: s.waveRun } : {}),
      ...(s.fireRun ? { fire: s.fireRun } : {}),
    });
    c = { track: s.track, done: s.done, computedT: s.computedT, list };
    return list;
  };
}

/**
 * The chapter card playback has just passed (forward motion only), or
 * null. A seek (the store's `snapId` bumps; or `t` goes back, or jumps on
 * more than CHAPTER_SEEK_S) drops the card: only a chapter right where it
 * lands shows (scrubbed back to the very start: the first one again).
 */
function useChapterCard(store: PlaybackStore): Card | null {
  const [card, setCard] = useState<Card | null>(null);
  useEffect(() => {
    const chaptersOf = chapterCache();
    let id = 0;
    // The last time checked (null: the movie is off). An event right at
    // the time the movie starts (or a seek lands) still counts.
    let lastT: number | null = null;
    let lastSnap = 0;
    const check = (s: PlaybackState) => {
      if (!s.movie) {
        if (lastT !== null) setCard(null);
        lastT = null;
        return;
      }
      if (lastT === null) {
        lastT = s.t - 1e-6;
        lastSnap = s.snapId;
      } else if (
        s.snapId !== lastSnap ||
        s.t < lastT ||
        s.t - lastT > CHAPTER_SEEK_S
      ) {
        // Back to the start, a scrub, a new run: drop the card.
        setCard(null);
        lastT = s.t - 1e-6;
        lastSnap = s.snapId;
      }
      if (!(s.t > lastT) || !s.track) return;
      const list = chaptersOf(s);
      let hit: MovieChapter | null = null;
      for (const c of list) if (c.t > lastT && c.t <= s.t) hit = c;
      lastT = s.t;
      if (hit) {
        id += 1;
        setCard({ ...hit, id });
      }
    };
    check(store.getState());
    return store.subscribe(check);
  }, [store]);
  return card;
}

/**
 * The movie's chapter card: fades in, holds, fades out (no fade with
 * reduced motion), then goes. Timed on drawn frames (`runFrameClock`), not
 * wall time: the night's first seconds can stall the page for seconds (the
 * scene's build, shader compiles), and a wall-clock timer spent the first
 * card's whole life on frames never drawn (1.49's "Iceberg!" vanished).
 */
function ChapterCard({
  card,
  onDone,
}: {
  card: Card;
  onDone: (id: number) => void;
}) {
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(reduced);
  useEffect(() => {
    const id = card.id;
    let phase: "new" | "in" | "out" = "new";
    return runFrameClock((ms) => {
      // From the second frame (the card drawn clear once): fade in.
      if (phase === "new" && ms > 0) {
        phase = "in";
        if (!reduced) setShown(true);
      }
      if (phase !== "out" && ms >= CHAPTER_IN_MS + CHAPTER_HOLD_MS) {
        phase = "out";
        setShown(false);
      }
      if (ms < CHAPTER_IN_MS + CHAPTER_HOLD_MS + (reduced ? 0 : CHAPTER_OUT_MS))
        return true;
      onDone(id);
      return false;
    });
  }, [card.id, reduced, onDone]);
  const fade = reduced
    ? "transition-none"
    : shown
      ? "transition-opacity duration-[400ms] ease-out"
      : "transition-opacity duration-[600ms] ease-in";
  return (
    <div
      data-testid="shipwreck-movie-chapter"
      className={`flex flex-col items-center gap-1 px-6 text-center text-white text-shadow-lg text-shadow-black/70 motion-reduce:transition-none ${fade} ${
        shown || reduced ? "opacity-100" : "opacity-0"
      }`}
    >
      <p className="text-lg font-semibold tracking-wide text-white/90 sm:text-2xl dark:text-white/90">
        {card.clock}
        {/* Read as one line: "11:40 PM — Iceberg!" */}
        <span className="sr-only"> — </span>
      </p>
      <p className="text-5xl font-black leading-tight text-white sm:text-7xl dark:text-white">
        {card.words}
      </p>
    </div>
  );
}

/**
 * Movie mode's overlay ("Watch the movie"): letterbox bars (thin in
 * portrait), a big chapter card at each turning point of the night
 * ("11:40 PM — Iceberg!"), a slim control bar over the bottom bar
 * (`MovieControls`: play/pause, speeds, the scrubber; it fades after
 * CONTROLS_IDLE_MS and a touch on its strip brings it back), and a clear
 * layer over the rest of the screen: a touch there (or Escape) hands the
 * camera back. Renders nothing while the movie is off.
 */
export default function MovieOverlay({
  store,
  onSpeed,
  onPhoto,
}: MovieOverlayProps) {
  const movie = useStore(store, (s) => s.movie);
  if (!movie) return null;
  return <MovieOn store={store} onSpeed={onSpeed} onPhoto={onPhoto} />;
}

/** The overlay while the movie plays (its controls start shown). */
interface MovieOnProps {
  store: PlaybackStore;
  onSpeed?: (speed: Speed) => void;
  onPhoto?: () => void;
}

function MovieOn({ store, onSpeed, onPhoto }: MovieOnProps) {
  const card = useChapterCard(store);
  const [doneId, setDoneId] = useState(0);
  const playing = useStore(store, (s) => s.playing);
  const [controls, poke] = useIdleShown(playing);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") store.getState().takeControl();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store]);
  const live = card && card.id !== doneId ? card : null;
  const stop = () => {
    if (store.getState().movie) store.getState().takeControl();
  };
  return (
    // safe-area-ok: a full-screen layer; its bars pad by the insets and
    // its controls (MovieControls) pad by them too
    <div className="absolute inset-0 z-20">
      {/* safe-area-ok: a clear full-screen tap target, no edge controls */}
      <button
        type="button"
        aria-label="Stop the movie"
        data-testid="shipwreck-movie-touch"
        className="pointer-events-auto absolute inset-0 h-full w-full cursor-pointer bg-transparent focus:outline-none dark:bg-transparent"
        onPointerDown={stop}
        onPointerMove={(e) => {
          // A mouse moving over the picture shows the controls (a finger
          // can only move after it touched: that already stopped it).
          if (e.pointerType === "mouse") poke();
        }}
        onClick={stop}
      />
      <div
        aria-hidden="true"
        data-testid="shipwreck-movie-bars"
        className="pointer-events-none absolute inset-0"
      >
        <div
          data-testid="shipwreck-movie-bar-top"
          className="pointer-events-none absolute inset-x-0 top-0 h-[calc(8vh+env(safe-area-inset-top))] bg-black portrait:h-[calc(1.5rem+env(safe-area-inset-top))] dark:bg-black"
        />
        <div
          data-testid="shipwreck-movie-bar-bottom"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[calc(8vh+env(safe-area-inset-bottom))] bg-black portrait:h-[calc(1.5rem+env(safe-area-inset-bottom))] dark:bg-black"
        />
      </div>
      {/* The Felicity Ace's cars, or the $1 Yacht's dollar, counted under
          the top bar. */}
      <div className="pointer-events-none absolute left-[max(1rem,env(safe-area-inset-left))] top-[calc(8vh+env(safe-area-inset-top)+0.75rem)] portrait:top-[calc(2.25rem+env(safe-area-inset-top))]">
        <CarsToasted store={store} plain />
        <MoneyLost store={store} />
      </div>
      <MoneyFinish store={store} />
      <div
        aria-live="polite"
        data-testid="shipwreck-movie-card-slot"
        className={`pointer-events-none absolute inset-x-0 flex justify-center pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] transition-[bottom] duration-300 motion-reduce:transition-none ${
          controls
            ? // Just above the control bar (two rows on a narrow screen).
              "bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+8.5rem)] sm:bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+5rem)]"
            : // Just above the bottom letterbox bar.
              "bottom-[calc(8vh+env(safe-area-inset-bottom)+1.5rem)] portrait:bottom-[calc(3rem+env(safe-area-inset-bottom))]"
        }`}
      >
        {live && <ChapterCard key={live.id} card={live} onDone={setDoneId} />}
      </div>
      <MovieControls
        store={store}
        shown={controls}
        onPoke={poke}
        onSpeed={onSpeed}
        onPhoto={onPhoto}
      />
    </div>
  );
}

/**
 * The cinematic camera's dip to black at a cut: a black layer whose
 * opacity follows `runtime.movieDip` (0 clear – 1 black), written straight
 * to the element each frame (no React state per frame). Always mounted;
 * lets every pointer through.
 */
export function CutDip({ runtime }: { runtime: SceneRuntime }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let shown = -1;
    const loop = () => {
      const el = ref.current;
      const dip = Math.min(1, Math.max(0, runtime.movieDip || 0));
      // Only when it changes: most frames there is no cut.
      if (el && Math.abs(dip - shown) > 0.001) {
        shown = dip;
        el.style.opacity = String(dip);
        el.style.visibility = dip > 0 ? "visible" : "hidden";
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [runtime]);
  return (
    // safe-area-ok: a full-bleed black dip with no pointer events
    <div
      ref={ref}
      aria-hidden="true"
      data-testid="shipwreck-cut-dip"
      className="pointer-events-none invisible absolute inset-0 bg-black opacity-0 dark:bg-black"
    />
  );
}
