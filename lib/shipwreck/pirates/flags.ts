import { createStore } from "zustand/vanilla";
import { hasOwn } from "@/lib/game-kit/compat";

/**
 * "Pick her flag" (1.90, the Queen Anne's Revenge): five black flags of our
 * own. Nobody knows what Blackbeard's looked like. The choice is the save's
 * optional `flag`; here is what flies now, which the button sets and her
 * flag reads each frame (outside the playback store: no part of a run).
 */
export const FLAG_NAMES = {
  skull: "Skull",
  bones: "Skull and bones",
  hourglass: "Skull and hourglass",
  octopus: "Skull and octopus",
  duck: "Skull and rubber duck",
} as const;
export type FlagId = keyof typeof FLAG_NAMES;
export const FLAG_IDS = Object.keys(FLAG_NAMES) as FlagId[];
export const DEFAULT_FLAG: FlagId = "skull";

export function flagOf(raw: unknown): FlagId {
  return typeof raw === "string" && hasOwn(FLAG_NAMES, raw)
    ? (raw as FlagId)
    : DEFAULT_FLAG;
}

export const flagStore = createStore<{ flag: FlagId }>(() => ({
  flag: DEFAULT_FLAG,
}));

export function flyFlag(flag: FlagId): void {
  if (flagStore.getState().flag !== flag) flagStore.setState({ flag });
}
