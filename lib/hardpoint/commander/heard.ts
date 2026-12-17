/**
 * How many of a commander's lines about each moment you have heard (0.62.0),
 * so they go through all of them before one comes round again. Kept on this
 * device only, beside the save: losing it costs nothing but an old joke.
 */

import { COMMANDER_VOICES, type Trigger } from "./commanderLines";
import type { CommanderId } from "./commanders";

export const HEARD_KEY = "hardpoint:heard:v1";

/** By `commander.moment`. */
export type Heard = Readonly<Record<string, number>>;

const keyOf = (id: CommanderId, trigger: Trigger) => `${id}.${trigger}`;

export function readHeard(): Heard {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(HEARD_KEY) ?? "{}");
    if (typeof stored !== "object" || stored === null) return {};
    return Object.fromEntries(
      Object.entries(stored).filter(
        ([, count]) => Number.isSafeInteger(count) && count >= 0
      )
    );
  } catch {
    return {};
  }
}

/** One more line heard. */
export function withHeard(
  heard: Heard,
  id: CommanderId,
  trigger: Trigger
): Heard {
  const key = keyOf(id, trigger);
  return { ...heard, [key]: (heard[key] ?? 0) + 1 };
}

export function writeHeard(heard: Heard): void {
  try {
    localStorage.setItem(HEARD_KEY, JSON.stringify(heard));
  } catch {
    // Full or blocked: they may repeat themselves, no more.
  }
}

/** The next line about this moment, or the one `ahead` of it. */
export function nextUp(
  heard: Heard,
  id: CommanderId,
  trigger: Trigger,
  ahead = 0
): string {
  const lines = COMMANDER_VOICES[id].lines[trigger];
  return lines[((heard[keyOf(id, trigger)] ?? 0) + ahead) % lines.length];
}
