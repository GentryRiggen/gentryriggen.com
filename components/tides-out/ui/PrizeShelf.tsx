import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import type { CarId } from "@/lib/tides-out/cars";
import { isLandOpen, landAt, LANDS, type PlaceId } from "@/lib/tides-out/lands";
import {
  flagsFor,
  hasCar,
  landFor,
  PRIZE_FLAGS,
  PRIZES,
  prizeWords,
  type PrizeId,
} from "@/lib/tides-out/lands/prizes";
import { CARS } from "@/lib/tides-out/looks";
import type { Progress } from "@/lib/tides-out/progress";
import { bitPicture } from "../pictures";
import { Push } from "./kit";
import { Flag } from "./LandCards";
import { Head, Tile, Tiles } from "./tiles";

interface PrizeShelfProps {
  progress: Progress;
  onCar: (car: CarId) => void;
  /** She wants one she hasn't won: what to say about it. */
  onLocked: (words: string) => void;
  onLand: (to: PlaceId) => void;
}

/** A car for every land, won with all of its flags. */
export default function PrizeShelf({
  progress,
  onCar,
  onLocked,
  onLand,
}: PrizeShelfProps) {
  const [asked, setAsked] = useState<PrizeId | null>(null);
  const land = asked && landFor(asked);
  const isAwake = !!land && isLandOpen(progress, land);
  const wordsOf = (id: PrizeId) => {
    const at = landFor(id)!;
    return prizeWords(landAt(at)!.name, isLandOpen(progress, at));
  };
  const where = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (asked) where.current?.scrollIntoView({ block: "nearest" });
  }, [asked]);
  return (
    <div className="mt-4" data-testid="prize-shelf">
      <Head>Win every flag</Head>
      <Tiles>
        {LANDS.map(({ id: at }) => {
          const id = PRIZES[at];
          const isMine = hasCar(progress, id);
          const n = `${flagsFor(progress, at)} of ${PRIZE_FLAGS}`;
          return (
            <li key={id} className="relative">
              <Tile
                isOn={isMine ? progress.car === id : asked === id}
                name={isMine ? CARS[id].name : n}
                label={isMine ? undefined : `${CARS[id].name}: ${n} flags`}
                src={bitPicture("car", id)}
                isDim={!isMine}
                onClick={() => {
                  setAsked(isMine ? null : id);
                  if (isMine) onCar(id);
                  else onLocked(wordsOf(id));
                }}
                testId={`car-${id}`}
              />
              {!isMine && (
                // safe-area-ok: on the tile's picture.
                <span className="pointer-events-none absolute top-2.5 right-2.5">
                  <Flag isOn className="size-7" />
                </span>
              )}
            </li>
          );
        })}
      </Tiles>
      {asked && land && (
        <div
          ref={where}
          data-testid="where-prize"
          className="to-rise mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-4 border-[#12343b] bg-[#fffaf0] p-3"
        >
          <p className="min-w-44 flex-1 text-lg leading-tight font-bold">
            {wordsOf(asked)}
          </p>
          <Push
            tone="gold"
            size="sm"
            testId="go-prize"
            onClick={() => onLand(isAwake ? land : "middle")}
          >
            <MapPin className="size-6" strokeWidth={2.75} aria-hidden="true" />
            Take me there!
          </Push>
        </div>
      )}
    </div>
  );
}
