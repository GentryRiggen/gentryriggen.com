/**
 * A scene told in beats (0.64.0): a fixed list of parts, and taps move it
 * on. A part with no words (a film, a face breaking) ends on one tap. A
 * line works like a game's text box (0.65.3): while it is still coming out
 * a tap shows it whole (the voice carries on), and the next tap moves on.
 * The last beat is the one with the buttons.
 */

export interface Beat {
  id: string;
  /** Moves on by itself this long after it starts. */
  ms?: number;
  /**
   * Words coming out: the first tap shows them whole, unless they are out
   * already (`shown`); the next moves on.
   */
  isLine?: boolean;
  /** A choice: only the scene moves it on, never a tap. */
  isHeld?: boolean;
  /**
   * Buttons come up with it: they, and the keys that press them, wait a
   * moment after it starts (`GUARD_MS` in useBeats), so a finger or a key
   * moving the scene on fast never presses one by mistake.
   */
  hasButtons?: boolean;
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
