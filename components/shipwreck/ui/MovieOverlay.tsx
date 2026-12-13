"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { movieChapters, type MovieChapter } from "@/lib/shipwreck/movie";
import {
  stageSpec,
  type PlaybackState,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import type { SceneRuntime } from "@/components/shipwreck/scene/runtime";

/** A card fades in over this long (wall ms)... */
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
 * The chapter card playback has just passed (forward motion only: after a
 * seek, nothing stale), or null.
 */
function useChapterCard(store: PlaybackStore): Card | null {
  const [card, setCard] = useState<Card | null>(null);
  useEffect(() => {
    const chaptersOf = chapterCache();
    let id = 0;
    // The last time checked (null: the movie is off). An event right at
    // the time the movie starts (or a seek lands) still counts.
    let lastT: number | null = null;
    const check = (s: PlaybackState) => {
      if (!s.movie) {
        if (lastT !== null) setCard(null);
        lastT = null;
        return;
      }
      if (lastT === null) lastT = s.t - 1e-6;
      else if (s.t < lastT || s.t - lastT > CHAPTER_SEEK_S) {
        // Back to the start, a scrub, a new run: drop the card.
        setCard(null);
        lastT = s.t - 1e-6;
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
 * reduced motion), then goes.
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
    let raf = 0;
    if (!reduced) raf = requestAnimationFrame(() => setShown(true));
    const out = setTimeout(
      () => setShown(false),
      CHAPTER_IN_MS + CHAPTER_HOLD_MS
    );
    const gone = setTimeout(
      () => onDone(card.id),
      CHAPTER_IN_MS + CHAPTER_HOLD_MS + (reduced ? 0 : CHAPTER_OUT_MS)
    );
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(out);
      clearTimeout(gone);
    };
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
      </p>
      <p className="text-5xl font-black leading-tight text-white sm:text-7xl dark:text-white">
        {card.words}
      </p>
    </div>
  );
}

/**
 * Movie mode's overlay ("Watch the movie"): thin letterbox bars, a big
 * chapter card at each turning point of the night ("11:40 PM — Iceberg!"),
 * and a clear layer over the whole screen: any touch (or Escape) hands the
 * camera back. Renders nothing while the movie is off.
 */
export default function MovieOverlay({ store }: MovieOverlayProps) {
  const movie = useStore(store, (s) => s.movie);
  const card = useChapterCard(store);
  const [doneId, setDoneId] = useState(0);
  useEffect(() => {
    if (!movie) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") store.getState().takeControl();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [movie, store]);
  if (!movie) return null;
  const live = card && card.id !== doneId ? card : null;
  const stop = () => {
    if (store.getState().movie) store.getState().takeControl();
  };
  return (
    // safe-area-ok: a full-screen layer; its bars pad by the insets and
    // its only control is the whole screen
    <div className="absolute inset-0 z-20">
      {/* safe-area-ok: a clear full-screen tap target, no edge controls */}
      <button
        type="button"
        aria-label="Stop the movie"
        data-testid="shipwreck-movie-touch"
        className="pointer-events-auto absolute inset-0 h-full w-full cursor-pointer bg-transparent focus:outline-none dark:bg-transparent"
        onPointerDown={stop}
        onClick={stop}
      />
      <div
        aria-hidden="true"
        data-testid="shipwreck-movie-bars"
        className="pointer-events-none absolute inset-0"
      >
        <div
          data-testid="shipwreck-movie-bar-top"
          className="pointer-events-none absolute inset-x-0 top-0 h-[calc(8vh+env(safe-area-inset-top))] bg-black dark:bg-black"
        />
        <div
          data-testid="shipwreck-movie-bar-bottom"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[calc(8vh+env(safe-area-inset-bottom))] bg-black dark:bg-black"
        />
      </div>
      <div
        aria-live="polite"
        className={`pointer-events-none absolute inset-x-0 bottom-[calc(8vh+env(safe-area-inset-bottom)+1.5rem)] flex justify-center pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]`}
      >
        {live && <ChapterCard key={live.id} card={live} onDone={setDoneId} />}
      </div>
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
