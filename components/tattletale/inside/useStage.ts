"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { KindId } from "@/lib/tattletale/inside/types";
import { watchFingers } from "./engine/fingers";
import { Booth } from "./engine/booth";
import { type Play } from "./engine/play";
import { type Moment, Stage } from "./engine/Stage";
import { loadLook } from "./places";
import type { PlaceLook } from "./places/types";

/** What a round's screen hears from the picture. */
export interface Listener {
  moment: (m: Moment) => void;
  frame: (stage: Stage, dt: number) => void;
}

export interface Staged {
  stage: RefObject<Stage | null>;
  booth: RefObject<Booth | null>;
  /** This round is the one that is drawn. */
  isReady: boolean;
  isBroken: boolean;
  /** Everything waits, for as long as somebody is asked something. */
  pause: (isOn: boolean) => void;
  own: readonly { kind: KindId; picture: string }[];
  /** How this place looks and sounds: there once it `isReady`. */
  made: RefObject<PlaceLook | null>;
  /** Whoever says so last is told; a screen that goes needn't say. */
  listen: (to: Listener) => void;
}

/**
 * The picture behind everything. The room stays from one round to the next,
 * whichever side you are on: a real one takes seconds to load.
 */
export function useStage(
  canvas: RefObject<HTMLCanvasElement | null>,
  play: Play
): Staged {
  const stage = useRef<Stage | null>(null);
  const booth = useRef<Booth | null>(null);
  const made = useRef<PlaceLook | null>(null);
  const isCalm = usePrefersReducedMotion();
  const heard = useRef<Listener | null>(null);
  const first = useRef(play);
  const isPaused = useRef(false);
  const [isIn, setIsIn] = useState(false);
  const [on, setOn] = useState<Play | null>(null);
  const [isBroken, setIsBroken] = useState(false);
  const [own, setOwn] = useState<Staged["own"]>([]);
  const listen = useCallback((to: Listener) => {
    heard.current = to;
  }, []);
  const pause = useCallback((isOn: boolean) => {
    isPaused.current = isOn;
  }, []);

  useEffect(() => {
    if (stage.current) stage.current.isCalm = isCalm;
  }, [isCalm, isIn]);

  useEffect(() => {
    const el = canvas.current!;
    let isGone = false;
    let close = () => undefined as void;
    const open = (to: PlaceLook) => {
      made.current = to;
      let s: Stage;
      try {
        s = new Stage(el, first.current, to);
      } catch {
        setIsBroken(true);
        return;
      }
      stage.current = s;
      const b = new Booth(s);
      booth.current = b;
      s.onMoment = (m) => heard.current?.moment(m);
      const size = () => s.resize(el.clientWidth, el.clientHeight);
      size();
      const watch = new ResizeObserver(size);
      watch.observe(el);
      const stop = watchFingers(el, {
        drag: (dx, dy, x0, y0) => s.drag(dx, dy, x0, y0),
        drop: (isUndone) => s.drop(isUndone),
        turn: (dx, dy, twist, times) => s.look2(dx, dy, twist, times),
        wheel: (times) => s.look2(0, 0, 0, times),
        canTap: () => s.canTap(),
        tap: (x, y) => s.tap(x, y),
      });
      // An iPad that runs out of room takes the picture away: say so.
      const lost = () => setIsBroken(true);
      el.addEventListener("webglcontextlost", lost);
      let id = 0;
      let last = 0;
      const tick = (now: number) => {
        id = requestAnimationFrame(tick);
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
        last = now;
        if (document.visibilityState === "hidden" || isPaused.current) return;
        s.frame(dt);
        heard.current?.frame(s, dt);
      };
      id = requestAnimationFrame(tick);
      const come = () => {
        if (isGone) return;
        s.isIn = true;
        s.stale();
        setIsIn(true);
      };
      void s.look.ready.then(come, () => setIsBroken(true));

      close = () => {
        el.removeEventListener("webglcontextlost", lost);
        cancelAnimationFrame(id);
        stop();
        watch.disconnect();
        stage.current = null;
        booth.current = null;
        b.dispose();
        s.dispose();
      };
    };
    // A moment later: React tries an effect twice while we build, and two
    // rooms on one canvas get in each other's way.
    void loadLook(first.current.seen.room).then(
      (to) => {
        if (!isGone) open(to);
      },
      () => {
        if (!isGone) setIsBroken(true);
      }
    );
    return () => {
      isGone = true;
      close();
    };
  }, [canvas]);

  // Another round is the same room: only the things in it are new.
  useEffect(() => {
    const s = stage.current;
    if (!s || !isIn) return;
    if (s.play !== play) s.begin(play);
    setOwn(
      play.seen.hand.map((kind) => ({ kind, picture: s.look.picture(kind) }))
    );
    setOn(play);
  }, [play, isIn]);

  return {
    stage,
    booth,
    isReady: on === play && !isBroken,
    isBroken,
    pause,
    own,
    made,
    listen,
  };
}
