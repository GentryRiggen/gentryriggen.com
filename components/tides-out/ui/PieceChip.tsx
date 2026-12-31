import { Puzzle } from "lucide-react";
import { PIECES, piecesOf, type PiecesGot } from "@/lib/tides-out/far/pieces";
import { FAR, type FarId } from "@/lib/tides-out/far/places";
import { CARS } from "@/lib/tides-out/looks";

/** How many pieces of this place's car she has: five dots, filled or not. */
export function PieceDots({
  n,
  className = "size-3",
}: {
  n: number;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className="flex justify-center gap-1">
      {Array.from({ length: PIECES }, (_, i) => (
        <span
          key={i}
          className={`rounded-full border-2 border-[#12343b] ${i < n ? "bg-[#f2571a]" : "bg-[#fff3dc]"} ${className}`}
        />
      ))}
    </span>
  );
}

/** While she is in a far place whose car isn't whole yet. */
export default function PieceChip({
  place,
  got,
}: {
  place: FarId;
  got: PiecesGot;
}) {
  const { car } = FAR[place];
  const n = piecesOf(got, car);
  if (n === PIECES) return null;
  return (
    <p
      data-testid="piece-chip"
      aria-label={`${n} of ${PIECES} pieces of ${CARS[car].name}`}
      className="to-rise flex items-center gap-2 rounded-full border-2 border-[#fff3dc] bg-[#ffb52e] px-4 py-1 text-xl font-extrabold tabular-nums shadow-[0_3px_14px_rgba(6,20,26,.35)]"
    >
      <Puzzle className="size-7" strokeWidth={2.75} aria-hidden="true" />
      {n}/{PIECES}
      <PieceDots n={n} className="size-4" />
    </p>
  );
}
