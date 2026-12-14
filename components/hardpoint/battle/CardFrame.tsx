import type { CardFaction, Side } from "@/lib/hardpoint/battle/types";
import {
  FactionCrest,
  type PartSize,
  WindowCorners,
} from "../faction/CardParts";
import { OWNER_RING, factionCard } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface CardFrameProps {
  faction: CardFaction;
  /** Whose card: the outer ring. Null: no ring (the deck builder). */
  owner: Side | null;
  size: PartSize;
  /** The header band's contents (cost, name, pattern). */
  header: React.ReactNode;
  /** Below the art window (a hand card's nameplate). */
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  testId?: string;
}

/**
 * Any card face's shell in its faction's frame: the frame border, the
 * header band and its rule, then the body. Brass adds an inner hairline
 * (a double frame); the Quiet one cold line down the left edge. Whose
 * card it is shows as a separate outer ring.
 */
export default function CardFrame({
  faction,
  owner,
  size,
  header,
  footer = null,
  children,
  className = "",
  testId,
}: CardFrameProps) {
  const look = factionCard(faction);
  const isLarge = size === "large";
  return (
    <div
      data-testid={testId}
      data-card-faction={faction}
      data-owner={owner ?? "none"}
      className={`relative flex h-full w-full flex-col overflow-hidden rounded-lg border-2 ${look.frame} ${look.body} ${
        owner ? OWNER_RING[owner] : ""
      } ${className}`}
    >
      <div
        className={`relative z-[1] flex shrink-0 items-center justify-between gap-0.5 ${look.header} ${look.name} ${
          isLarge ? "px-1.5 py-1" : "px-[3px] py-[2px]"
        }`}
      >
        {header}
      </div>
      <span
        aria-hidden="true"
        data-testid="hp-card-stripe"
        className={`block h-[2px] shrink-0 ${look.rule}`}
      />
      {children}
      {footer}
      {/* A trim from the faction tree (0.17.0) draws an inner line too;
          without one the variable is unset and nothing shows. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2px] z-20 rounded-[5px] border border-[var(--hp-trim-line,transparent)]"
      />
      {faction === "brass" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[2px] z-20 rounded-[5px] border border-[#e8c872]/30"
        />
      )}
      {faction === "quiet" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[22%] bottom-[12%] left-0 z-20 w-px bg-gradient-to-b from-transparent via-[#2dd4bf] to-transparent"
        />
      )}
    </div>
  );
}

interface ArtWindowProps {
  faction: CardFaction;
  size: PartSize;
  children: React.ReactNode;
}

/** The art's window: the faction's backdrop, texture, crest and corners. */
export function ArtWindow({ faction, size, children }: ArtWindowProps) {
  const look = factionCard(faction);
  return (
    <div className={`relative min-h-0 flex-1 ${look.window}`}>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${look.texture}`}
      />
      <FactionCrest
        faction={faction}
        isMono
        className={`pointer-events-none absolute top-1/2 left-1/2 h-[78%] -translate-x-1/2 -translate-y-1/2 ${look.watermark}`}
      />
      <WindowCorners faction={faction} size={size} />
      {children}
    </div>
  );
}

interface NameplateProps {
  faction: CardFaction;
  name: string;
  /** hand: small type; large: the deck builder's bigger band. */
  size?: "hand" | "large";
}

/** The card's full name on a band in the header's colours. */
export function Nameplate({ faction, name, size = "hand" }: NameplateProps) {
  const look = factionCard(faction);
  return (
    <p
      className={`${DISPLAY} relative z-[1] shrink-0 truncate border-t border-black/40 text-center leading-tight font-bold tracking-tight ${look.header} ${look.name} ${
        size === "large"
          ? "px-1.5 py-0.5 text-sm sm:text-base"
          : "px-1 py-px text-[10px]"
      }`}
    >
      {name}
    </p>
  );
}
