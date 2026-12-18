"use client";

import {
  type MouseEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { type Beat, isOnControl, snapMotion } from "./beats";

/** A tap or a key this soon after a scene starts was meant for what was there before. */
export const START_GUARD_MS = 250;

interface BeatsOptions {
  /** Not started yet (its pictures are loading): no clock and no taps. */
  isOn?: boolean;
  /**
   * Ending the last beat (a tap, a key or its clock) ends the scene. Without
   * it the last beat stays: it has the buttons.
   */
  onEnd?: () => void;
  /** Escape jumps to the last beat: the scene has Skip. */
  canSkip?: boolean;
  /**
   * The scene. A beat cut short has its motion played to the end: the parts
   * marked `data-beat="<its id>"`, or all of it when nothing is marked.
   */
  root?: RefObject<HTMLElement | null>;
}

/** What the bar needs to show where the scene is. */
export interface BeatBarState {
  count: number;
  index: number;
  /** How long the beat playing takes, if anyone knows. */
  ms: number | null;
  /** `ms` is a guess: it may end before or after. */
  isGuess: boolean;
  isOn: boolean;
}

export interface Beats {
  index: number;
  /** The beat playing. */
  id: string;
  isLast: boolean;
  /** This beat has begun (it is playing, or over). */
  has: (id: string) => boolean;
  /** This beat is over. */
  isPast: (id: string) => boolean;
  /** This beat was cut short: show how it ends, at once. */
  isCut: (id: string) => boolean;
  /** Ends the beat playing, as a tap does. */
  next: () => void;
  /** Jumps to the last beat (Skip); on it, ends a scene that can end. */
  skip: () => void;
  /** Jumps to a beat further on (a button that moves the scene on). */
  go: (id: string) => void;
  /** The beat says it is over by itself (its line is said). */
  done: (id: string) => void;
  /** For the scene's root: a tap anywhere but on a button. */
  onClick: (event: MouseEvent) => void;
  bar: BeatBarState;
}

interface Place {
  index: number;
  cut: readonly string[];
}

/**
 * A scene's beats (0.64.0): which one is playing, its clock, and the taps
 * and keys that move it on. Space, Enter and the right arrow do what a tap
 * does; Escape skips to the end when the scene has Skip.
 */
export function useBeats(
  beats: readonly Beat[],
  { isOn = true, onEnd, canSkip = false, root }: BeatsOptions = {}
): Beats {
  const [place, setPlace] = useState<Place>({ index: 0, cut: [] });
  const at = useRef(0);
  const ended = useRef(false);
  const startedAt = useRef<number | null>(null);
  const last = beats.length - 1;
  const latest = useRef({ beats, onEnd, root, isOn });
  useEffect(() => {
    latest.current = { beats, onEnd, root, isOn };
  });

  useEffect(() => {
    if (isOn && startedAt.current === null)
      startedAt.current = performance.now();
  }, [isOn]);

  const goTo = useCallback((to: number, isCut: boolean) => {
    const from = at.current;
    const list = latest.current.beats;
    if (to <= from || to >= list.length) return;
    const cut = isCut ? list.slice(from, to).map((b) => b.id) : [];
    const scene = latest.current.root?.current;
    if (scene && cut.length) {
      const marked = cut.flatMap((id) => [
        ...scene.querySelectorAll(`[data-beat~="${id}"]`),
      ]);
      const hasMarks = scene.querySelector("[data-beat]") !== null;
      (hasMarks ? marked : [scene]).forEach(snapMotion);
    }
    at.current = to;
    setPlace((was) => ({ index: to, cut: [...was.cut, ...cut] }));
  }, []);

  const end = useCallback(
    (isCut: boolean) => {
      const { beats: list, onEnd: finish } = latest.current;
      if (at.current < list.length - 1) return goTo(at.current + 1, isCut);
      if (!finish || ended.current) return;
      ended.current = true;
      finish();
    },
    [goTo]
  );

  /** Too soon after it started, or before: the tap wasn't for this. */
  const isEarly = useCallback(
    () =>
      !latest.current.isOn ||
      startedAt.current === null ||
      performance.now() - startedAt.current < START_GUARD_MS,
    []
  );

  const next = useCallback(() => {
    if (isEarly() || latest.current.beats[at.current]?.isHeld) return;
    end(true);
  }, [end, isEarly]);

  const skip = useCallback(() => {
    const final = latest.current.beats.length - 1;
    // Already there: a scene that ends by itself ends (a fall).
    if (at.current >= final) end(true);
    else goTo(final, true);
  }, [end, goTo]);

  const go = useCallback(
    (id: string) => {
      goTo(
        latest.current.beats.findIndex((b) => b.id === id),
        true
      );
    },
    [goTo]
  );

  const done = useCallback(
    (id: string) => {
      if (latest.current.beats[at.current]?.id === id) end(false);
    },
    [end]
  );

  const onClick = useCallback(
    (event: MouseEvent) => {
      if (!isOnControl(event.target)) next();
    },
    [next]
  );

  // Its clock.
  const beat = beats[place.index];
  const ms = beat?.ms;
  useEffect(() => {
    if (!isOn || ms === undefined) return;
    const timer = window.setTimeout(() => end(false), ms);
    return () => window.clearTimeout(timer);
  }, [end, isOn, ms, place.index]);

  // Its keys.
  const hasEnd = onEnd !== undefined;
  const isLast = place.index >= last;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented) return;
      if (event.key === "Escape") {
        if (!canSkip || (isLast && !hasEnd) || isEarly()) return;
        event.preventDefault();
        skip();
        return;
      }
      if (
        event.key !== " " &&
        event.key !== "Enter" &&
        event.key !== "ArrowRight"
      )
        return;
      // A focused button presses itself.
      if (isOnControl(event.target)) return;
      if (isLast && !hasEnd) return;
      event.preventDefault();
      next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canSkip, hasEnd, isEarly, isLast, next, skip]);

  const indexOf = (id: string) => beats.findIndex((b) => b.id === id);

  return {
    index: place.index,
    id: beat?.id ?? "",
    isLast,
    has: (id) => place.index >= indexOf(id),
    isPast: (id) => place.index > indexOf(id),
    isCut: (id) => place.cut.includes(id),
    next,
    skip,
    go,
    done,
    onClick,
    bar: {
      count: beats.length,
      index: place.index,
      ms: ms ?? beat?.about ?? null,
      isGuess: ms === undefined,
      isOn,
    },
  };
}
