import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { arenaArt } from "../art/art";
import Picture from "../art/Picture";
import type { DamageLevel } from "./walkerDamage";
import WalkerFire from "./WalkerFire";

interface ArenaProps {
  /** Whose Walker stands over the far rows; none in a guide or a test. */
  foe: CommanderId | null;
  /** The class that sets their light (`--hp-neon`). */
  foeNeon: string;
  /** Your faction: the light on your side. */
  faction: FactionId;
  /** How far your Walker is rebuilt. */
  stage?: WalkerStageId;
  /** A Walker was just hit: it shudders. */
  isFoeHit?: boolean;
  isOwnHit?: boolean;
  /** How broken each one looks, from its hull (0.33.0). */
  foeDamage?: DamageLevel;
  ownDamage?: DamageLevel;
}

/**
 * The battlefield behind the cards (0.31.0): their Walker towering over the
 * far rows in their light, yours from behind at your feet in your own, and
 * the two lights meeting at the line between you. Pictures only: it takes
 * no taps and says nothing the board doesn't.
 */
export default function Arena({
  foe,
  foeNeon,
  faction,
  stage,
  isFoeHit = false,
  isOwnHit = false,
  foeDamage = 0,
  ownDamage = 0,
}: ArenaProps) {
  return (
    // safe-area-ok: pictures only, they run to the edges of the screen
    <div
      aria-hidden="true"
      data-testid="hp-arena"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-black"
    >
      {/* The light each side throws, to the edges of any screen. */}
      <span
        // safe-area-ok: a picture, nothing touchable
        className={`absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(ellipse_at_50%_20%,var(--hp-neon)_0%,transparent_75%)] opacity-35 ${foeNeon}`}
      />
      {/* safe-area-ok: light only, nothing touchable */}
      <span className="absolute inset-x-0 bottom-0 h-[58%] bg-[radial-gradient(ellipse_at_50%_60%,var(--hp-neon)_0%,transparent_78%)] opacity-40" />
      {/* safe-area-ok: a picture, nothing touchable */}
      <div className="absolute inset-x-0 top-[5%] h-[50%] landscape:top-0 landscape:right-auto landscape:h-[80%] landscape:w-[60%]">
        {foe && (
          <div
            className={`hp-arena-foe h-full w-full ${isFoeHit ? "hp-shake" : ""}`}
          >
            <Picture
              src={arenaArt(foe)}
              width={1200}
              height={1200}
              isPriority
              className={`h-full w-full object-cover object-top ${foeDamage === 3 ? "hp-failing" : ""}`}
            />
          </div>
        )}
        {foe && <WalkerFire who="foe" level={foeDamage} />}
      </div>
      {/* safe-area-ok: a picture, nothing touchable */}
      <div className="absolute inset-x-0 top-[38%] h-[70%] landscape:top-[14%] landscape:left-auto landscape:h-[104%] landscape:w-[64%]">
        <div
          className={`hp-arena-own h-full w-full ${isOwnHit ? "hp-shake" : ""}`}
        >
          <Picture
            src={arenaArt(`you-${faction}`, stage)}
            width={1200}
            height={1200}
            isPriority
            className={`h-full w-full object-cover object-top ${ownDamage === 3 ? "hp-failing" : ""}`}
          />
        </div>
        <WalkerFire who="own" level={ownDamage} />
      </div>
      {/* Dark behind the two bars, so their numbers read. */}
      {/* safe-area-ok: light only, nothing touchable */}
      <span className="absolute inset-x-0 top-0 h-[15%] bg-gradient-to-b from-black/90 via-black/70 to-transparent" />
      {/* safe-area-ok: light only, nothing touchable */}
      <span className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-black/80 via-black/60 to-transparent" />
    </div>
  );
}
