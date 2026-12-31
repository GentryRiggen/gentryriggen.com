import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import type { CarId } from "@/lib/tides-out/cars";
import { piecesOf, placeOf, PIECES } from "@/lib/tides-out/far/pieces";
import type { EarnedId, FarId } from "@/lib/tides-out/far/places";
import { lockedWords } from "@/lib/tides-out/far/words";
import { hasCar } from "@/lib/tides-out/lands/prizes";
import { CARS, EARNED_CARS } from "@/lib/tides-out/looks";
import type { Progress } from "@/lib/tides-out/progress";
import { bitPicture } from "../pictures";
import { Push } from "./kit";
import { PieceDots } from "./PieceChip";
import { Head, Tile, Tiles } from "./tiles";

interface EarnedShelfProps {
  progress: Progress;
  onCar: (car: CarId) => void;
  /** She wants one she hasn't got: what to say about it. */
  onLocked: (words: string) => void;
  onGo: (place: FarId) => void;
}

/** The cars that have to be found: her own, and the ones still in pieces. */
export default function EarnedShelf({
  progress,
  onCar,
  onLocked,
  onGo,
}: EarnedShelfProps) {
  const [asked, setAsked] = useState<EarnedId | null>(null);
  const place = asked && placeOf(asked);
  const where = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (asked) where.current?.scrollIntoView({ block: "nearest" });
  }, [asked]);
  return (
    <div className="mt-4">
      <Head>Find all five pieces</Head>
      <Tiles>
        {EARNED_CARS.map((id) => {
          const isMine = hasCar(progress, id);
          const n = piecesOf(progress.pieces, id);
          return (
            <li key={id} className="relative">
              <Tile
                isOn={isMine ? progress.car === id : asked === id}
                name={isMine ? CARS[id].name : `${n} of ${PIECES}`}
                label={
                  isMine
                    ? undefined
                    : `${CARS[id].name}: ${n} of ${PIECES} pieces`
                }
                src={bitPicture("car", id)}
                isDim={!isMine}
                onClick={() => {
                  setAsked(isMine ? null : id);
                  if (isMine) onCar(id);
                  else onLocked(lockedWords(placeOf(id)));
                }}
                testId={`car-${id}`}
              />
              {!isMine && (
                // safe-area-ok: on the tile's picture.
                <span className="pointer-events-none absolute inset-x-0 top-2.5">
                  <PieceDots n={n} className="size-3.5" />
                </span>
              )}
            </li>
          );
        })}
      </Tiles>
      {asked && place && (
        <div
          ref={where}
          data-testid="where-pieces"
          className="to-rise mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-4 border-[#12343b] bg-[#fffaf0] p-3"
        >
          <p className="min-w-44 flex-1 text-lg leading-tight font-bold">
            {lockedWords(place)}
          </p>
          <Push
            tone="gold"
            size="sm"
            testId="go-pieces"
            onClick={() => onGo(place)}
          >
            <MapPin className="size-6" strokeWidth={2.75} aria-hidden="true" />
            Take me there!
          </Push>
        </div>
      )}
    </div>
  );
}
