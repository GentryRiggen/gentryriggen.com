import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  commanderById,
  isCommanderId,
} from "@/lib/hardpoint/commander/commanders";
import type { WalkerWho } from "../art/art";
import { SHOT_LOOK } from "./impact/looks";

/** A Walker's own light, as a colour: its side's neon. */
export function lightOfWalker(who: WalkerWho): string {
  const faction: FactionId = isCommanderId(who)
    ? commanderById(who).faction
    : (who.split("-")[1] as FactionId);
  return SHOT_LOOK[faction].color;
}
