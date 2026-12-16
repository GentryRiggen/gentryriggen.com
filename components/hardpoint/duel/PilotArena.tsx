import { stageArt } from "../art/art";
import Picture from "../art/Picture";
import type { DamageLevel } from "../battle/walkerDamage";
import WalkerFire from "../battle/WalkerFire";
import type { Pilot } from "./pilot";

interface PilotArenaProps {
  pilot: Pilot;
  /** How broken it looks, from its hull. */
  damage: DamageLevel;
  isHit: boolean;
}

/**
 * Another player's Walker over the far rows of the battlefield (0.48.0),
 * where `Arena` puts a commander's. There is no battlefield picture of a
 * player's Walker from the front, so it is the matchup's.
 */
export default function PilotArena({ pilot, damage, isHit }: PilotArenaProps) {
  return (
    // safe-area-ok: pictures only, they run to the edges of the screen
    <div
      aria-hidden="true"
      data-testid="hp-pilot-arena"
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      {/* safe-area-ok: a picture, nothing touchable */}
      <div className="absolute inset-x-0 top-[5%] h-[50%] landscape:top-0 landscape:right-auto landscape:h-[80%] landscape:w-[60%]">
        <div
          className={`hp-arena-foe h-full w-full opacity-60 [-webkit-mask-image:linear-gradient(to_top,transparent,#000_30%)] [mask-image:linear-gradient(to_top,transparent,#000_30%)] ${isHit ? "hp-shake" : ""}`}
        >
          <Picture
            src={stageArt(pilot.who, true, pilot.stage)}
            width={1040}
            height={1120}
            isPriority
            className={`h-full w-full object-cover object-top ${damage === 3 ? "hp-failing" : ""}`}
          />
        </div>
        <WalkerFire who="foe" level={damage} />
      </div>
      {/* Dark behind their bar, so its numbers read. */}
      {/* safe-area-ok: light only, nothing touchable */}
      <span className="absolute inset-x-0 top-0 h-[15%] bg-gradient-to-b from-black/90 via-black/70 to-transparent" />
    </div>
  );
}
