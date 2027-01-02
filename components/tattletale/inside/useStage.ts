"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { KindId } from "@/lib/tattletale/types";
import { watchFingers } from "./engine/fingers";
import { Booth } from "./engine/booth";
import { portraits } from "./engine/portraits";
import { type Play } from "./engine/play";
import { type Moment, Stage } from "./engine/Stage";
import { lookOf } from "./looks";

export interface Staged {
  stage: RefObject<Stage | null>;
  booth: RefObject<Booth | null>;
  isReady: boolean;
  isBroken: boolean;
  own: readonly { kind: KindId; picture: string }[];
}

/** The picture behind everything, for as long as that round lasts. */
export function useStage(
  canvas: RefObject<HTMLCanvasElement | null>,
  play: Play,
  onMoment: (m: Moment) => void,
  onFrame?: (stage: Stage, dt: number) => void
): Staged {
  const stage = useRef<Stage | null>(null);
  const booth = useRef<Booth | null>(null);
  const isCalm = usePrefersReducedMotion();
  const frame = useRef(onFrame);
  const moment = useRef(onMoment);
  const first = useRef(play);
  const [isReady, setIsReady] = useState(false);
  const [isBroken, setIsBroken] = useState(false);
  const [own, setOwn] = useState<Staged["own"]>([]);

  useEffect(() => {
    frame.current = onFrame;
    moment.current = onMoment;
  });
  useEffect(() => {
    if (stage.current) stage.current.isCalm = isCalm;
  }, [isCalm, isReady]);

  useEffect(() => {
    const el = canvas.current!;
    let s: Stage;
    try {
      s = new Stage(el, first.current, lookOf(first.current.seen.room));
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only the canvas can say
      setIsBroken(true);
      return;
    }
    stage.current = s;
    const b = new Booth(s);
    booth.current = b;
    s.onMoment = (m) => moment.current(m);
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
      frame.current?.(s, dt);
    };
    id = requestAnimationFrame(tick);
    let isGone = false;
    const come = () => {
      if (isGone) return;
      s.isIn = true;
      s.stale();
      setIsReady(true);
    };
    if (s.look.ready) s.look.ready.then(come, () => setIsBroken(true));
    else come();
    return () => {
      isGone = true;
      cancelAnimationFrame(id);
      stop();
      watch.disconnect();
      stage.current = null;
      booth.current = null;
      b.dispose();
      s.dispose();
    };
  }, [canvas]);

  // Another round is the same room: only the things in it are new.
  useEffect(() => {
    const s = stage.current;
    if (!s || !isReady) return;
    if (s.play !== play) s.begin(play);
    setOwn(portraits(s.gl, s.look, play.seen.hand));
  }, [play, isReady]);

  return { stage, booth, isReady, isBroken, own };
}
