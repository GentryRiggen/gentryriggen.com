import type { CleverKind } from "@/lib/wingworks/parts/catalog";
import type { FlightState } from "@/lib/wingworks/sim/flight";

/** What the clever buttons show (from the flight, a few times a second). */
export interface CleverView {
  /** The balloon is full or filling (its button lets it down). */
  balloonOn: boolean;
  /**
   * Buttons that can do nothing more: the booster once fired (lit, burnt
   * out or dropped), the parachute once open, a balloon torn off.
   */
  spent: CleverKind[];
  /**
   * Buttons that can't do anything yet: the parachute until the plane has
   * been in the air (the flight ignores it on the takeoff roll).
   */
  waiting: CleverKind[];
}

/** The buttons' view of a flight. */
export function cleverView(s: FlightState): CleverView {
  const c = s.clever;
  const spent: CleverKind[] = [];
  if (!s.parts.some((p) => p.def.balloon)) spent.push("balloon");
  // Pressing again does nothing once no booster is left unlit.
  if (!s.parts.some((p) => p.def.booster && !(p.placed.uid in c.boosterLeft)))
    spent.push("booster");
  if (c.chuteOpen || !s.parts.some((p) => p.def.chute)) spent.push("parachute");
  const waiting: CleverKind[] =
    !s.airborneOnce && !spent.includes("parachute") ? ["parachute"] : [];
  return { balloonOn: c.balloonOn, spent, waiting };
}

/** Two views show the same buttons. */
export function sameView(a: CleverView, b: CleverView): boolean {
  return (
    a.balloonOn === b.balloonOn &&
    a.spent.length === b.spent.length &&
    a.spent.every((k, i) => b.spent[i] === k) &&
    a.waiting.length === b.waiting.length &&
    a.waiting.every((k, i) => b.waiting[i] === k)
  );
}

/** Clever buttons pressed between frames, for the flight's next step. */
export interface Presses {
  press(kind: CleverKind): void;
  /** Everything pressed since the last take (undefined: nothing). */
  take(): CleverKind[] | undefined;
  clear(): void;
}

export function createPresses(): Presses {
  let queue: CleverKind[] = [];
  return {
    press(kind) {
      queue.push(kind);
    },
    take() {
      if (queue.length === 0) return undefined;
      const out = queue;
      queue = [];
      return out;
    },
    clear() {
      queue = [];
    },
  };
}
