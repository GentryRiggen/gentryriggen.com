import type { Dare } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import spots from "./dareSpots.json";
import Mark from "./hud/Mark";
import type { Pin } from "./hud/Pins";
import { darePins } from "./hud/pinsOf";
import { useIsPhone } from "./hud/useIsPhone";
import Picture from "./Picture";
import { darePicture } from "./pictures";

/** Where a sign's foot is in the picture, 0 to 1 across and down. */
const SPOTS: Readonly<
  Record<string, Readonly<Record<string, readonly number[]>> | undefined>
> = spots;

/**
 * The place itself, with the very signs on it that stand there on the board:
 * for one who can't read yet, that is the dare.
 */
export default function DarePicture({ dare }: { dare: Dare }) {
  const isPhone = useIsPhone();
  const sign = (pin: Pin) => (
    <Mark
      look={pin.look}
      of={pin.of}
      icon={pin.icon}
      hasBadge={!pin.isWater && !pin.isLoose}
      isWater={pin.isWater}
      isSmall={isPhone}
      className={isPhone ? "size-6" : "size-10"}
    />
  );
  return (
    <span className="relative block">
      <Picture
        src={darePicture(dare.id)}
        className="aspect-[8/5] w-full rounded-2xl bg-[#f4eee0]/10 short:rounded-xl"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,.3),inset_0_0_0_1px_rgba(255,255,255,.1)] short:rounded-xl"
      />
      {darePins(VALLEYS[dare.valley], dare).map((pin) => {
        if (pin.isLoose)
          return (
            <span
              key={pin.id}
              className="absolute top-2 left-2 sm:top-3 sm:left-3"
            >
              {sign(pin)}
            </span>
          );
        const at = SPOTS[dare.id]?.[pin.id];
        if (!at) return null;
        return (
          <span
            key={pin.id}
            style={{ left: `${at[0] * 100}%`, top: `${at[1] * 100}%` }}
            className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center"
          >
            {sign(pin)}
            <span
              aria-hidden="true"
              className={`w-0.5 rounded-full bg-[#f4eee0] shadow-[0_0_4px_rgba(8,10,12,.7)] ${isPhone ? "h-1.5" : "h-2.5"}`}
            />
          </span>
        );
      })}
    </span>
  );
}
