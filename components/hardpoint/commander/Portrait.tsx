import type { Expression } from "@/lib/hardpoint/commander/chatter";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import { faceArt } from "../art/art";
import Picture from "../art/Picture";

/**
 * A portrait filling its tile, cut from the top so the head always shows.
 * Decorative: taps go to whatever holds it.
 */
export const PORTRAIT_FILL =
  "absolute inset-0 h-full w-full object-cover object-top";

const TILE = "bg-[#0b1118]";

/** The tile behind a portrait: black, like the picture's own ground. */
export const PORTRAIT_TILE: Record<CommanderId, string> = {
  brix: TILE,
  okoro: TILE,
  rook: TILE,
  harrow: TILE,
  varga: TILE,
  kessra: TILE,
  vane: TILE,
  rattle: TILE,
  wren: TILE,
  pell: TILE,
  ratchet: TILE,
  teller: TILE,
  odell: TILE,
  imre: TILE,
  gristle: TILE,
  hollis: TILE,
};

interface PortraitProps {
  id: CommanderId;
  expression?: Expression;
  className?: string;
}

/** A commander's rendered bust (0.28.0), wearing `expression`. */
export default function Portrait({
  id,
  expression = "smug",
  className = "",
}: PortraitProps) {
  return (
    <span data-expression={expression} className="contents">
      <Picture
        src={faceArt(id, expression)}
        width={480}
        height={600}
        className={`object-cover object-top ${className}`}
      />
    </span>
  );
}
