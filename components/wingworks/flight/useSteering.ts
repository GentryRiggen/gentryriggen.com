"use client";

import { useEffect, useState, type RefObject } from "react";
import type { FlightInput } from "@/lib/wingworks/sim/flight";

/** A finger this far from where it went down asks for full bank or pitch. */
export const FULL_PX = 80;

/** Where the steering finger is, for drawing its little guide. */
export interface SteeringTouch {
  x0: number;
  y0: number;
  x: number;
  y: number;
}

export interface Steering {
  /** What the finger (or keys) ask for now, -1..1 each; 0 hands off. */
  read(): FlightInput;
  /** The steering finger, or null with none down. */
  touch(): SteeringTouch | null;
  /** Let go of everything (a new flight, the end card). */
  reset(): void;
}

const clamp1 = (v: number): number => (v < -1 ? -1 : v > 1 ? 1 : v);
/** Keeps -0 out of the answers. */
const tidy = (v: number): number => (v === 0 ? 0 : v);

/**
 * Things that take a press for themselves (the clever buttons' corner
 * too): a touch that starts on one never steers.
 */
const CONTROLS =
  "button, a, input, select, textarea, [role='button'], [data-clever]";

const KEYS: Record<string, "up" | "down" | "left" | "right"> = {
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
};

function createSteering() {
  let finger: (SteeringTouch & { id: number }) | null = null;
  const held = new Set<string>();
  const api: Steering = {
    read() {
      let roll = 0;
      let pitch = 0;
      if (finger) {
        roll = clamp1((finger.x - finger.x0) / FULL_PX);
        // Up the screen is nose up.
        pitch = clamp1((finger.y0 - finger.y) / FULL_PX);
      }
      if (held.has("right")) roll += 1;
      if (held.has("left")) roll -= 1;
      if (held.has("up")) pitch += 1;
      if (held.has("down")) pitch -= 1;
      return { pitch: tidy(clamp1(pitch)), roll: tidy(clamp1(roll)) };
    },
    touch() {
      return finger
        ? { x0: finger.x0, y0: finger.y0, x: finger.x, y: finger.y }
        : null;
    },
    reset() {
      finger = null;
      held.clear();
    },
  };
  const down = (e: PointerEvent) => {
    if (finger) return;
    // A right or middle click never steers.
    if (e.button !== 0) return;
    const t = e.target as Element | null;
    if (t && typeof t.closest === "function" && t.closest(CONTROLS)) return;
    finger = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      x: e.clientX,
      y: e.clientY,
    };
  };
  const move = (e: PointerEvent) => {
    if (!finger || e.pointerId !== finger.id) return;
    finger.x = e.clientX;
    finger.y = e.clientY;
  };
  const up = (e: PointerEvent) => {
    if (finger && e.pointerId === finger.id) finger = null;
  };
  const keyDown = (e: KeyboardEvent) => {
    // Cmd/Ctrl shortcuts (Cmd+A, Ctrl+S) are the browser's, and it never
    // sends their keyups: let go of everything instead of sticking.
    if (e.metaKey || e.ctrlKey || e.altKey) {
      held.clear();
      return;
    }
    const k = KEYS[e.key.toLowerCase()];
    if (!k) return;
    const t = e.target as Element | null;
    if (t && typeof t.closest === "function" && t.closest("input, textarea"))
      return;
    held.add(k);
    if (e.key.startsWith("Arrow")) e.preventDefault();
  };
  const keyUp = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey) {
      held.clear();
      return;
    }
    const k = KEYS[e.key.toLowerCase()];
    if (k) held.delete(k);
  };
  const blur = () => api.reset();
  const visibility = () => {
    if (document.visibilityState === "hidden") api.reset();
  };
  return { api, down, move, up, keyDown, keyUp, blur, visibility };
}

/**
 * The flight's steering. The first pointer that goes down on `layer` (not
 * on a button) owns it until it lifts: its offset from where it went down
 * banks (sideways) and pitches (up is nose up), full at ±80 px. Any other
 * finger is ignored; lifting it lets go (the plane levels itself). On a
 * computer the arrows and WASD steer too.
 */
export default function useSteering(
  layer: RefObject<HTMLElement | null>
): Steering {
  const [s] = useState(createSteering);
  useEffect(() => {
    const el = layer.current;
    if (!el) return;
    el.addEventListener("pointerdown", s.down);
    window.addEventListener("pointermove", s.move);
    window.addEventListener("pointerup", s.up);
    window.addEventListener("pointercancel", s.up);
    window.addEventListener("keydown", s.keyDown);
    window.addEventListener("keyup", s.keyUp);
    window.addEventListener("blur", s.blur);
    document.addEventListener("visibilitychange", s.visibility);
    return () => {
      el.removeEventListener("pointerdown", s.down);
      window.removeEventListener("pointermove", s.move);
      window.removeEventListener("pointerup", s.up);
      window.removeEventListener("pointercancel", s.up);
      window.removeEventListener("keydown", s.keyDown);
      window.removeEventListener("keyup", s.keyUp);
      window.removeEventListener("blur", s.blur);
      document.removeEventListener("visibilitychange", s.visibility);
      s.api.reset();
    };
  }, [layer, s]);
  return s.api;
}
