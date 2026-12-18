import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import Ground from "../ground/Ground";
import type { GroundId } from "../ground/grounds";
import type { DamageLevel } from "./walkerDamage";

interface ArenaProps {
  /** Whose ground it is: the foe's faction, or your farm. */
  ground?: GroundId;
  /** Whose Walker stands over the far rows; none in a guide or a test. */
  foe: CommanderId | null;
  /** The class that sets their light (`--hp-neon`). */
  foeNeon: string;
  /** Your faction: the light on your side. */
  faction: FactionId;
  /** How far your Walker is rebuilt. */
  stage?: WalkerStageId;
  /** A Walker was just hit: the ground shudders. */
  isFoeHit?: boolean;
  isOwnHit?: boolean;
  /** How broken each one looks, from its hull (0.33.0). */
  foeDamage?: DamageLevel;
  ownDamage?: DamageLevel;
}

/**
 * The battlefield behind the cards (0.66.0, the Reset): the foe's own
 * ground, a landscape under smoked glass, with a thin line of each side's
 * light where the two halves meet. Pictures only: it takes no taps and
 * says nothing the board doesn't.
 */
export default function Arena({
  ground = "farm",
  foeNeon,
  isFoeHit = false,
  isOwnHit = false,
}: ArenaProps) {
  return (
    <>
      <Ground
        ground={ground}
        veil="board"
        className={isFoeHit || isOwnHit ? "hp-shake" : ""}
      />
      {/* safe-area-ok: light only, nothing touchable */}
      <div
        aria-hidden="true"
        data-testid="hp-arena"
        className={`pointer-events-none fixed inset-0 -z-10 ${foeNeon}`}
      />
    </>
  );
}
