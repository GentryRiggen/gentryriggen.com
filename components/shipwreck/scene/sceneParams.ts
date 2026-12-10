import { defaultWreckOf } from "@/lib/shipwreck/ships";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";

/**
 * Whether the checking scene (`/shipwreck?scene`) runs "Like the …" (the
 * story's own ship's sinking replayed, `createStoryReplayRunner`) or her own
 * physics (Surprise!). `&like=1` / `&like=0` pin it; with neither it does
 * what the game does for a fresh player: a save's `likeStory` is missing,
 * so "Like the …" (`likeStoryOf`), which only counts in another ship's
 * story. That makes a ship with no wreck of her own (`ShipSpec.noWreck`)
 * "Like the …" in any story, her default one included, and a ship in her
 * own story always physics. The playback ignores it in her own story and in
 * a ram run either way.
 */
export function sceneLikeStory(
  params: URLSearchParams,
  ship: ShipId,
  wreck: WreckId | null
): boolean {
  const like = params.get("like");
  if (like === "1") return true;
  if (like === "0") return false;
  const story = !wreck || wreck === ship ? defaultWreckOf(ship) : wreck;
  return story !== ship;
}
