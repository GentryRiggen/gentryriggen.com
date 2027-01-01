import {
  ALL_FOLK,
  FOLK,
  MOST_HELD,
  RANK_AT,
  RANK_NAMES,
  toNext,
} from "@/lib/floodgate/town";
import type { TownView } from "./views";
import { PersonIcon, Press } from "./hud/kit";
import { WishIcon } from "./hud/pinsOf";

interface TownPartProps {
  town: TownView;
  onOtherWish: () => void;
}

/** How big the town is, what made it so, and what it would like next. */
export default function TownPart({ town, onOtherWish }: TownPartProps) {
  const { folk, had, wish } = town;
  const from = [
    ["Places", had.goals.length * FOLK.goal],
    ["Wishes", had.wishes.length * FOLK.wish],
    ["Dug up", had.finds * FOLK.find],
    ["Dares", had.drops * FOLK.drop],
    ["Hold it!", Math.min(MOST_HELD, had.held) * FOLK.held],
  ] as const;
  return (
    <section
      aria-label="The town"
      className="mx-auto mb-3 flex w-full max-w-4xl flex-col gap-3 sm:mb-5 sm:gap-4 short:gap-2"
    >
      <Road folk={folk} />
      <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 text-sm leading-tight font-semibold sm:gap-x-6 sm:text-base short:text-sm">
        {from.map(([name, n]) => (
          <span
            key={name}
            className={`flex items-center gap-1 whitespace-nowrap ${n ? "" : "opacity-50"}`}
          >
            {name}
            <PersonIcon className="ml-0.5 size-3" />
            <span className="tabular-nums">{n}</span>
          </span>
        ))}
      </p>
      {had.wishes.length < town.wishes && (
        <div className="flex items-center gap-3 border-t border-[#f4eee0]/15 px-1 pt-2 sm:gap-4 sm:px-2 sm:pt-3 short:pt-1">
          <WishIcon
            wants={wish?.wants ?? { kind: "dry", at: { x: 0, z: 0, r: 0 } }}
            className="size-7 shrink-0 sm:size-9 short:size-6"
          />
          <p className="min-w-0 flex-1" data-testid="wish">
            <span className="block text-lg leading-tight font-bold sm:text-xl short:text-base">
              {wish?.ask ?? "Nobody has asked for anything yet."}
            </span>
            <span className="block text-sm leading-tight font-semibold text-[#f4eee0]/75 sm:text-base short:text-sm">
              {had.wishes.length} of {town.wishes} wishes granted
            </span>
          </p>
          {wish && town.wishes - had.wishes.length > 1 && (
            <Press testId="other-wish" onClick={onOtherWish} className="!px-3">
              Something else
            </Press>
          )}
        </div>
      )}
    </section>
  );
}

/** From nobody to everybody: five stops on one line, filled as far as it is. */
function Road({ folk }: { folk: number }) {
  const stops = RANK_AT.slice(1);
  const rank = stops.filter((at) => folk >= at).length;
  const part = rank === 5 ? 1 : (rank + toNext(folk)) / 5;
  return (
    <div
      role="img"
      aria-label={`${folk} of ${ALL_FOLK} live here. ${RANK_NAMES[rank]}`}
      data-testid="town-road"
      className="relative px-4 pt-7 pb-12 sm:px-10 sm:pt-9 sm:pb-15 short:pt-6 short:pb-8"
    >
      <div className="relative h-[3px] rounded-full bg-[#f4eee0]/25">
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-[#7cc4dc]"
          style={{ width: `${part * 100}%` }}
        />
        {/* Where it is now. */}
        <span
          className="absolute bottom-2 flex -translate-x-1/2 items-center gap-1 text-lg leading-none font-bold sm:text-2xl short:text-lg"
          style={{ left: `${part * 100}%` }}
        >
          <PersonIcon className="size-3.5 sm:size-4" />
          {folk}
        </span>
        {stops.map((at, i) => (
          <span
            key={at}
            className="absolute top-1/2"
            style={{ left: `${(i + 1) * 20}%` }}
          >
            <span
              className={`absolute size-3 -translate-1/2 rounded-full ring-2 ${i < rank ? "bg-[#7cc4dc] ring-[#7cc4dc]" : "bg-[#15181a] ring-[#f4eee0]/50"}`}
            />
            <span
              className={`absolute top-3.5 flex -translate-x-1/2 flex-col items-center text-center text-sm leading-tight font-semibold sm:text-lg sm:whitespace-nowrap short:text-sm short:whitespace-nowrap ${i < rank ? "" : "opacity-65"}`}
            >
              {RANK_NAMES[i + 1]}
              <span className="text-sm opacity-80 fg-phone:hidden">{at}</span>
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
