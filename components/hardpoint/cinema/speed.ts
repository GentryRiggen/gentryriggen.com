/**
 * How fast a battle's last scenes play (0.62.0): a tap anywhere on one goes
 * 1x, 1.5x, 2x and round again. It carries from the fall to the face after
 * it, and to the next battle's, until the page goes.
 */

import { useSyncExternalStore } from "react";

export const SPEEDS = [1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];

let speed: Speed = 1;
const listeners = new Set<() => void>();

/** The speed now, for a clock that runs a frame at a time. */
export function sceneSpeed(): Speed {
  return speed;
}

export function setSceneSpeed(next: Speed): void {
  speed = next;
  listeners.forEach((listener) => listener());
}

export function nextSceneSpeed(): void {
  setSceneSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]);
}

/** A tap on a scene with buttons in it: anywhere but on one of them. */
export function tapForSpeed(event: { target: EventTarget }): void {
  if (event.target instanceof Element && !event.target.closest("button, a"))
    nextSceneSpeed();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSceneSpeed(): Speed {
  return useSyncExternalStore(subscribe, sceneSpeed, () => 1 as const);
}
