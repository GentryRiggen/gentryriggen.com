/**
 * A scene told in beats (0.64.0), like a story on a phone: a fixed list of
 * parts, each tap ends the one playing and starts the next, so tap, tap,
 * tap gets through all of it. The last beat is the one with the buttons.
 */

export interface Beat {
  id: string;
  /** Moves on by itself this long after it starts. */
  ms?: number;
  /**
   * Roughly how long it takes when it ends itself (`done`), for the bar
   * only: a line being said.
   */
  about?: number;
  /** A choice: only the scene moves it on, never a tap. */
  isHeld?: boolean;
}

/** What a tap or a key on one of these does itself, never ends a beat. */
export const CONTROLS =
  "button, a, input, select, textarea, label, [role='button'], [role='radio']";

/** Whether a tap (or a key) landed on something with its own job. */
export function isOnControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(CONTROLS) !== null;
}

/**
 * Plays every motion under `el` to its end at once (a beat cut short):
 * CSS animations and transitions, and anything `animate`d. Endless ones
 * (a glow, a breath) carry on.
 */
export function snapMotion(el: Element): void {
  if (typeof el.getAnimations !== "function") return;
  for (const motion of el.getAnimations({ subtree: true })) {
    if (motion.effect?.getTiming().iterations === Infinity) continue;
    try {
      motion.finish();
    } catch {
      // Not finishable (playing backwards with no end): leave it.
    }
  }
}
