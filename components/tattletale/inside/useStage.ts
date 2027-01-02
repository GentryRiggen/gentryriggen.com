"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { KindId } from "@/lib/tattletale/types";
import { watchFingers } from "./engine/fingers";
import { Booth } from "./engine/booth";
import { portraits } from "./engine/portraits";
import { type Play } from "./engine/play";
import { type Moment, Stage } from "./engine/Stage";
import { lookOf } from "./looks";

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
  own: readonly { kind: KindId; picture: string }[];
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
  const isCalm = usePrefersReducedMotion();
  const heard = useRef<Listener | null>(null);
  const first = useRef(play);
  const [isIn, setIsIn] = useState(false);
  const [on, setOn] = useState<Play | null>(null);
  const [isBroken, setIsBroken] = useState(false);
  const [own, setOwn] = useState<Staged["own"]>([]);
  const listen = useCallback((to: Listener) => {
    heard.current = to;
  }, []);

  useEffect(() => {
    if (stage.current) stage.current.isCalm = isCalm;
  }, [isCalm, isIn]);

  useEffect(() => {
    const el = canvas.current!;
    let isGone = false;
    let close = () => undefined as void;
    const open = () => {
      let s: Stage;
      try {
        s = new Stage(el, first.current, lookOf(first.current.seen.room));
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
        drag: (dx, dy) => s.drag(dx, dy),
        drop: (isUndone) => s.drop(isUndone),
        turn: (dx, dy, twist, times) => s.look2(dx, dy, twist, times),
        wheel: (times) => s.look2(0, 0, 0, times),
        tap: (x, y) => s.tap(x, y),
      });
      let id = 0;
      let last = 0;
      const tick = (now: number) => {
        id = requestAnimationFrame(tick);
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
        last = now;
        if (document.visibilityState === "hidden") return;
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
      if (s.look.ready) s.look.ready.then(come, () => setIsBroken(true));
      else come();
      close = () => {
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
    queueMicrotask(() => {
      if (!isGone) open();
    });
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
    setOwn(portraits(s.gl, s.look, play.seen.hand));
    setOn(play);
  }, [play, isIn]);

  return { stage, booth, isReady: on === play, isBroken, own, listen };
}
