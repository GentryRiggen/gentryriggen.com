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

/**
 * The guard (0.65.3, one for every scene): a tap or a key this soon after a
 * scene starts was meant for what was there before, and a beat's buttons
 * (`hasButtons`) wait this long after it comes, so tapping or pressing
 * through fast never presses one by mistake. The old ejection used it for
 * its keys.
 */
export const GUARD_MS = 350;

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
   * The last beat's own button (Fight, Join): Space, Enter and the right
   * arrow press it once the beat is live, and so does Escape where the
   * scene has Skip.
   */
  onGo?: () => void;
  /** Escape closes the scene, from any beat: it has Close (or Back). */
  onClose?: () => void;
  /**
   * The scene. A beat cut short, or a line shown whole, has its motion
   * played to the end: only the parts marked `data-beat="<its id>"`
   * (several ids, space-separated), so the next beat's parts still come in
   * as they should.
   */
  root?: RefObject<HTMLElement | null>;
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
  /**
   * A tap asked for this line whole: show all its words at once and let
   * its voice carry on. It now waits for the next tap.
   */
  isWhole: (id: string) => boolean;
  /**
   * This beat has begun and its buttons may be pressed: a beat with
   * buttons is live `GUARD_MS` after it comes.
   */
  isLive: (id: string) => boolean;
  /** Does what a tap does: shows a line whole, or ends the beat playing. */
  next: () => void;
  /** Jumps to the last beat (Skip); on it, ends a scene that can end. */
  skip: () => void;
  /** Jumps to a beat further on (a button that moves the scene on). */
  go: (id: string) => void;
  /**
   * The beat is over by itself (its line is said). A line a tap showed
   * whole waits for the next tap instead.
   */
  done: (id: string) => void;
  /** This line's words are all out: a tap now moves on. */
  shown: (id: string) => void;
  /** For the scene's root: a tap anywhere but on a button. */
  onClick: (event: MouseEvent) => void;
}

interface Place {
  index: number;
  cut: readonly string[];
  whole: readonly string[];
}

const ADVANCE_KEYS = new Set([" ", "Enter", "ArrowRight"]);

/**
 * A scene's beats (0.64.0): which one is playing, its clock, and the taps
 * and keys that move it on. Every scene's keys live here (0.65.3): Space,
 * Enter and the right arrow do what a tap does (on the last beat they press
 * its button, `onGo`); Escape closes a scene with Close (`onClose`), or
 * skips to the end where it has Skip.
 */
export function useBeats(
  beats: readonly Beat[],
  {
    isOn = true,
    onEnd,
    canSkip = false,
    onGo,
    onClose,
    root,
  }: BeatsOptions = {}
): Beats {
  const [place, setPlace] = useState<Place>({ index: 0, cut: [], whole: [] });
  /** The highest beat whose buttons are past the guard. */
  const [armed, setArmed] = useState(-1);
  const at = useRef(0);
  const ended = useRef(false);
  /** When the beat playing began (the scene, for the first). */
  const beganAt = useRef<number | null>(null);
  /** Lines whose words are all out: a tap moves on from them. */
  const out = useRef(new Set<string>());
  /** Lines a tap showed whole: they wait for the next tap. */
  const held = useRef(new Set<string>());
  const last = beats.length - 1;
  const latest = useRef({ beats, onEnd, onGo, onClose, root, isOn });
  useEffect(() => {
    latest.current = { beats, onEnd, onGo, onClose, root, isOn };
  });

  useEffect(() => {
    if (isOn && beganAt.current === null) beganAt.current = performance.now();
  }, [isOn]);

  /** The first beat, and any with buttons, waits out the guard. */
  const isGuarded = useCallback(
    (i: number) => i === 0 || !!latest.current.beats[i]?.hasButtons,
    []
  );

  /** Plays these beats' own marked parts to their end. */
  const snap = useCallback((ids: readonly string[]) => {
    const scene = latest.current.root?.current;
    if (scene)
      for (const id of ids)
        scene.querySelectorAll(`[data-beat~="${id}"]`).forEach(snapMotion);
  }, []);

  const goTo = useCallback(
    (to: number, isCut: boolean) => {
      const from = at.current;
      const list = latest.current.beats;
      if (to <= from || to >= list.length) return;
      const cut = isCut ? list.slice(from, to).map((b) => b.id) : [];
      // Only the cut beats' own parts: the next one's come in as they should.
      snap(cut);
      at.current = to;
      beganAt.current = performance.now();
      setPlace((was) => ({ ...was, index: to, cut: [...was.cut, ...cut] }));
    },
    [snap]
  );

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

  /** Too soon after the scene or a beat with buttons began, or before. */
  const isEarly = useCallback(
    () =>
      !latest.current.isOn ||
      beganAt.current === null ||
      (isGuarded(at.current) && performance.now() - beganAt.current < GUARD_MS),
    [isGuarded]
  );

  const next = useCallback(() => {
    const beat = latest.current.beats[at.current];
    if (isEarly() || !beat || beat.isHeld) return;
    if (beat.isLine && !out.current.has(beat.id)) {
      // Still coming out: this tap shows it whole, and nothing more.
      out.current.add(beat.id);
      held.current.add(beat.id);
      snap([beat.id]);
      setPlace((was) => ({ ...was, whole: [...was.whole, beat.id] }));
      return;
    }
    end(true);
  }, [end, isEarly, snap]);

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
      if (held.current.has(id)) return;
      if (latest.current.beats[at.current]?.id === id) end(false);
    },
    [end]
  );

  const shown = useCallback((id: string) => {
    out.current.add(id);
  }, []);

  const onClick = useCallback(
    (event: MouseEvent) => {
      if (!isOnControl(event.target)) next();
    },
    [next]
  );

  // Its clock: a line shown whole waits for a tap instead.
  const beat = beats[place.index];
  const ms = beat?.ms;
  const isWaiting = !!beat && place.whole.includes(beat.id);
  useEffect(() => {
    if (!isOn || ms === undefined || isWaiting) return;
    const timer = window.setTimeout(() => end(false), ms);
    return () => window.clearTimeout(timer);
  }, [end, isOn, isWaiting, ms, place.index]);

  // Its buttons go live once the guard is past.
  const index = place.index;
  useEffect(() => {
    if (!isOn || !isGuarded(index) || beganAt.current === null) return;
    const left = GUARD_MS - (performance.now() - beganAt.current);
    const timer = window.setTimeout(
      () => setArmed((was) => Math.max(was, index)),
      Math.max(0, left)
    );
    return () => window.clearTimeout(timer);
  }, [index, isGuarded, isOn]);

  // Its keys: the only listener a scene in beats has.
  const isLast = index >= last;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented) return;
      const { onEnd: finish, onGo: press, onClose: close } = latest.current;
      if (event.key === "Escape") {
        if (isEarly()) return;
        if (close) {
          event.preventDefault();
          close();
          return;
        }
        if (!canSkip) return;
        if (!isLast) {
          event.preventDefault();
          skip();
        } else if (finish) {
          event.preventDefault();
          end(true);
        } else if (press) {
          event.preventDefault();
          press();
        }
        return;
      }
      if (!ADVANCE_KEYS.has(event.key)) return;
      // A focused button presses itself.
      if (isOnControl(event.target)) return;
      if (isLast && !finish) {
        if (!press || isEarly()) return;
        event.preventDefault();
        press();
        return;
      }
      event.preventDefault();
      next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canSkip, end, isEarly, isLast, next, skip]);

  const indexOf = (id: string) => beats.findIndex((b) => b.id === id);

  return {
    index,
    id: beat?.id ?? "",
    isLast,
    has: (id) => index >= indexOf(id),
    isPast: (id) => index > indexOf(id),
    isCut: (id) => place.cut.includes(id),
    isWhole: (id) => place.whole.includes(id),
    isLive: (id) => {
      const i = indexOf(id);
      if (i < 0 || i > index) return false;
      return i < index || !isGuarded(i) || armed >= i;
    },
    next,
    skip,
    go,
    done,
    shown,
    onClick,
  };
}
