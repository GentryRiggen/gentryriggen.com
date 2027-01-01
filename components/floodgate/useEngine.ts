"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Session, SessionEvent, Tool, ToyId } from "@/lib/floodgate/types";
import type { Engine } from "./engine/Engine";
import type { Frames, Taps } from "./ui/hud/frames";

interface EngineOptions {
  canvas: RefObject<HTMLCanvasElement | null>;
  onEvents: (events: readonly SessionEvent[], s: Session) => void;
  onBeat: (s: Session) => void;
  /** The bridge was tapped. */
  onBridge: () => void;
  /** Work to do with each picture, without React. */
  frames: Frames;
  /** What stands over the land and can be tapped, while a swipe goes through. */
  taps: Taps;
  /** It is there: open the first valley in it. */
  onReady: () => void;
  /** Kept as they are here. */
  tool: Tool;
  toy: ToyId;
  isLooking: boolean;
  isDepths: boolean;
  isCalm: boolean;
  isPaused: boolean;
  isShow: boolean;
}

/**
 * The engine: loaded after the page, one for the whole visit. What it tells
 * always reaches the newest callbacks.
 */
export function useEngine(options: EngineOptions) {
  const engine = useRef<Engine | null>(null);
  const [state, setState] = useState<"waiting" | "ready" | "none">("waiting");
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    let isGone = false;
    let made: Engine | null = null;
    let sized: ResizeObserver | null = null;
    const boot = async () => {
      const node = latest.current.canvas.current!;
      const { Engine: Make } = await import("./engine/Engine");
      if (isGone) return;
      made = new Make(node, {
        onEvents: (e, s) => latest.current.onEvents(e, s),
        onBeat: (s) => latest.current.onBeat(s),
        onBridge: () => latest.current.onBridge(),
        onFrame: (dt) => {
          if (made) for (const work of latest.current.frames) work(made, dt);
        },
        tapAt: (x, y) => {
          for (const find of latest.current.taps) {
            const press = find(x, y);
            if (press) return press;
          }
          return null;
        },
      });
      engine.current = made;
      latest.current.onReady();
      setState("ready");
      sized = new ResizeObserver(() => made?.resize());
      sized.observe(node);
    };
    boot().catch((error: unknown) => {
      if (isGone) return;
      // An old browser with no WebGL 2, or a lost connection.
      console.error(error);
      setState("none");
    });
    return () => {
      isGone = true;
      sized?.disconnect();
      made?.dispose();
      engine.current = null;
    };
  }, []);
  const { tool, toy, isLooking, isCalm, isPaused, isShow, isDepths } = options;
  useEffect(() => {
    if (engine.current)
      Object.assign(engine.current, {
        tool,
        toy,
        isLooking,
        isCalm,
        isPaused,
        isShow,
        isDepths,
      });
  }, [tool, toy, isLooking, isCalm, isPaused, isShow, isDepths, state]);
  return { engine, state };
}
