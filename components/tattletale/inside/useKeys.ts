"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import type { Stage } from "./engine/Stage";

export interface Does {
  peek: () => void;
  click: () => void;
  /** The next of the ten, or the one before. */
  other: (by: 1 | -1) => void;
  back: () => void;
  /** Into the room, or out of it. */
  inOut: () => void;
}

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};
/** Radians a second, and how far a stick is pushed before it counts. */
const SPIN = 1.7;
const DEAD = 0.18;

const isWriting = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement &&
  Boolean(e.target.closest("input, textarea, [role=slider], dialog"));

/**
 * Everything a finger does, by keys or by a controller. Arrows (or a stick)
 * push you along as a finger would, and with Shift (or the cross) by a hair.
 */
export function useKeys(
  stage: RefObject<Stage | null>,
  does: Does
): (s: Stage, dt: number) => void {
  const held = useRef(new Set<string>());
  const was = useRef<readonly boolean[]>([]);
  const wait = useRef(0);
  const isSteering = useRef(false);
  const latest = useRef(does);
  useEffect(() => {
    latest.current = does;
  });

  useEffect(() => {
    const keys = held.current;
    const onDown = (e: KeyboardEvent) => {
      if (isWriting(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const s = stage.current;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const arrow = ARROWS[key];
      if (arrow) {
        e.preventDefault();
        if (e.shiftKey) s?.nudge(...arrow);
        else keys.add(key);
        return;
      }
      if (key === "q" || key === "e") keys.add(key);
      if (e.repeat) return;
      if (key === "p") latest.current.peek();
      if (key === "h") latest.current.inOut();
      if (key === "Escape") latest.current.back();
      if (key === "]" || key === "[")
        latest.current.other(key === "]" ? 1 : -1);
      if (key === "+" || key === "=") s?.look2(0, 0, 0, 0.8);
      if (key === "-") s?.look2(0, 0, 0, 1.25);
      // A button that has the focus is pressed by these already.
      if ((key === " " || key === "Enter") && e.target === document.body) {
        e.preventDefault();
        latest.current.click();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    const onBlur = () => keys.clear();
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [stage]);

  return useCallback((s: Stage, dt: number) => {
    let [x, y] = [0, 0];
    let spin = 0;
    for (const key of held.current) {
      const arrow = ARROWS[key];
      if (arrow) {
        x += arrow[0];
        y += arrow[1];
      }
      if (key === "q") spin -= 1;
      if (key === "e") spin += 1;
    }
    const pad =
      typeof navigator.getGamepads === "function"
        ? navigator.getGamepads().find((p) => p?.mapping === "standard")
        : null;
    if (pad) {
      const axis = (i: number) => {
        const v = pad.axes[i] ?? 0;
        return Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD);
      };
      const on = pad.buttons.map((b) => b.pressed);
      const isNew = (i: number) => on[i] && !was.current[i];
      // Slow near the middle, for care.
      const ease = (v: number) => v * Math.abs(v);
      x += ease(axis(0));
      y += ease(axis(1));
      const [lx, ly] = [axis(2), axis(3)];
      const zoom = (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0);
      if (lx || ly || zoom)
        s.look2(-lx * 420 * dt, ly * 320 * dt, 0, Math.exp(-zoom * 1.6 * dt));
      if (on[4]) spin -= 1;
      if (on[5]) spin += 1;
      wait.current -= dt;
      for (const [i, dx, dy] of [
        [12, 0, -1],
        [13, 0, 1],
        [14, -1, 0],
        [15, 1, 0],
      ]) {
        if (!on[i] || (!isNew(i) && wait.current > 0)) continue;
        s.nudge(dx, dy);
        wait.current = isNew(i) ? 0.3 : 0.055;
      }
      if (isNew(0)) latest.current.click();
      if (isNew(1)) latest.current.back();
      if (isNew(2)) latest.current.other(1);
      if (isNew(3)) latest.current.peek();
      if (isNew(11)) latest.current.inOut();
      was.current = on;
    }
    s.steer.x = x;
    s.steer.y = y;
    const isNow = x !== 0 || y !== 0;
    if (isSteering.current && !isNow) s.drop(false);
    isSteering.current = isNow;
    if (spin) s.turnBy(spin * SPIN * dt);
  }, []);
}
