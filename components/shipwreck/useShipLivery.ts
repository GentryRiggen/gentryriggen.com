import { useEffect } from "react";
import { playback } from "@/lib/shipwreck/playback";
import { getShip } from "@/lib/shipwreck/ships";
import { resolveLivery, type ShipId } from "@/lib/shipwreck/ships/types";

/**
 * Her paint as the save chose it (`saved`; none in an older save, or an
 * id she does not have: her default), put on the stage whenever the ship
 * or the choice changes. Returns the livery shown (null: one paint).
 * `isWaiting`: another ship is still on the stage (the start screen's
 * quick taps), so her paint waits with her.
 */
export function useShipLivery(
  ship: ShipId,
  saved: string | null,
  isWaiting = false
): string | null {
  const livery = resolveLivery(getShip(ship), saved);
  useEffect(() => {
    if (!isWaiting) playback.getState().setLivery(livery);
  }, [ship, livery, isWaiting]);
  return livery;
}
