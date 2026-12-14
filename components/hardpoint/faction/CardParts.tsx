import type { CardFaction } from "@/lib/hardpoint/battle/types";
import { DISPLAY } from "../styles";
import { FACTION_FOIL, factionCard } from "./factionStyle";

/**
 * The parts every card face shares (0.14.0 art pass): the cost gem, the
 * attack and hull plates, the corner marks inside the art window and the
 * faction crest behind the art and on the backs. Kept small and flat so a
 * full board (12 cards plus the hand) stays light.
 */

export type PartSize = "hand" | "board" | "large";

interface IconProps {
  className?: string;
}

/** Power: the bolt every cost wears. */
export function BoltIcon({ className = "" }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 14" className={className}>
      <path d="M6.4 0.5 1 8h3.4L3.3 13.5 9 5.6H5.5z" className="fill-current" />
    </svg>
  );
}

/** Attack: a gunsight. */
function SightIcon({ className = "" }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className={className}>
      <circle
        cx={6}
        cy={6}
        r={3.6}
        strokeWidth={1.4}
        className="fill-none stroke-current"
      />
      <path
        d="M6 0.5v3M6 8.5v3M0.5 6h3M8.5 6h3"
        strokeWidth={1.4}
        className="stroke-current"
      />
    </svg>
  );
}

/** Hull: a plate. */
function HullIcon({ className = "" }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className={className}>
      <path
        d="M6 0.6 11 2.4v3.4c0 2.9-2.1 4.7-5 5.6-2.9-.9-5-2.7-5-5.6V2.4z"
        className="fill-current"
      />
    </svg>
  );
}

const GEM_TEXT: Record<PartSize, string> = {
  hand: "text-[11px] gap-px px-1",
  board: "text-xs gap-px px-1 sm:text-sm",
  large: "text-sm gap-0.5 px-1.5 sm:text-base",
};

const GEM_ICON: Record<PartSize, string> = {
  hand: "h-[9px] w-[7px]",
  board: "h-[10px] w-[7px] sm:h-3 sm:w-[9px]",
  large: "h-3 w-[9px] sm:h-3.5 sm:w-2.5",
};

interface CostGemProps {
  cost: number;
  faction: CardFaction;
  size: PartSize;
}

/** The card's cost: a bolt and the number on a dark plate. */
export function CostGem({ cost, faction, size }: CostGemProps) {
  return (
    <span
      className={`${DISPLAY} inline-flex shrink-0 items-center rounded-[5px] border leading-tight font-bold text-[#ffc145] shadow-[inset_0_1px_0_rgba(255,255,255,.08)] ${factionCard(faction).plate} ${GEM_TEXT[size]}`}
    >
      <BoltIcon className={`shrink-0 ${GEM_ICON[size]}`} />
      {cost}
    </span>
  );
}

const PLATE_TEXT: Record<PartSize, string> = {
  hand: "text-[13px] gap-px px-1",
  board: "text-base gap-0.5 px-1 sm:text-xl sm:px-1.5",
  large: "text-lg gap-0.5 px-1 sm:text-xl sm:px-1.5",
};

const PLATE_ICON: Record<PartSize, string> = {
  hand: "size-[8px]",
  board: "size-[9px] sm:size-3",
  large: "size-3 sm:size-3.5",
};

interface StatPlateProps {
  kind: "atk" | "hull";
  value: number;
  /** The hull's full value, shown small after it. */
  max?: number;
  faction: CardFaction;
  size: PartSize;
}

/**
 * Attack (amber, a gunsight) or hull (white, a plate; red once damaged) on
 * a dark plate that reads over any art.
 */
export function StatPlate({ kind, value, max, faction, size }: StatPlateProps) {
  const isAtk = kind === "atk";
  const isDamaged = max !== undefined && value < max;
  return (
    <span
      className={`${DISPLAY} inline-flex items-center rounded-[5px] border leading-none font-bold shadow-[0_1px_3px_rgba(0,0,0,.6)] ${factionCard(faction).plate} ${PLATE_TEXT[size]} ${
        isAtk
          ? "text-[#fbbf5a]"
          : isDamaged
            ? "text-[#f87171]"
            : "text-[#f1f5f9]"
      }`}
    >
      {isAtk ? (
        <SightIcon className={`shrink-0 opacity-80 ${PLATE_ICON[size]}`} />
      ) : (
        <HullIcon className={`shrink-0 opacity-70 ${PLATE_ICON[size]}`} />
      )}
      <span className="py-[2px]">
        {value}
        {max !== undefined && (
          <span className="text-[0.62em] opacity-60">/{max}</span>
        )}
      </span>
    </span>
  );
}

interface CrestProps {
  faction: CardFaction;
  /** One colour (currentColor): the watermark behind the art. */
  isMono?: boolean;
  className?: string;
}

/**
 * A faction's crest, bigger and finer than its emblem: Brass a crenellated
 * heater shield with a chevron, the Rattlers a bolt in a hazard ring, the
 * Quiet a faceted diamond with one teal slit, Overwatch a radar dish on a
 * mast in an institutional badge (0.19.1, no longer a sight), Neutral a hex
 * nut.
 */
export function FactionCrest({
  faction,
  isMono = false,
  className = "",
}: CrestProps) {
  const c = (full: string) => (isMono ? "fill-current" : full);
  const s = (full: string) => (isMono ? "stroke-current" : full);
  return (
    <svg aria-hidden="true" viewBox="0 0 40 44" className={className}>
      {faction === "brass" && (
        <>
          <path
            d="M5 9V2h5v3h4V2h4v3h4V2h4v3h4V2h5v7 13c0 10-7 16-15 20C12 38 5 32 5 22z"
            className={c("fill-[#c9a24a]")}
          />
          <path
            d="M8 11h24v11c0 8-5.4 13-12 16.4C13.4 35 8 30 8 22z"
            className={c("fill-[#5a1621]")}
            opacity={isMono ? 0.45 : 1}
          />
          <path
            d="M11 28l9-8 9 8v4l-9-8-9 8z"
            className={c("fill-[#e8c872]")}
          />
          <circle cx={20} cy={15.5} r={2} className={c("fill-[#e8c872]")} />
        </>
      )}
      {faction === "rattlers" && (
        <>
          <circle
            cx={20}
            cy={22}
            r={17}
            strokeWidth={4}
            strokeDasharray="5 3.9"
            className={`fill-none ${s("stroke-[#ea580c]")}`}
          />
          <circle
            cx={20}
            cy={22}
            r={14}
            className={c("fill-[#1c1714]")}
            opacity={isMono ? 0.35 : 1}
          />
          <path
            d="M23.5 6 11 25h7.5L15.5 38 29 18.5h-7.5z"
            className={c("fill-[#f97316]")}
          />
          <path
            d="M23.5 6 11 25h7.5"
            strokeWidth={1.2}
            className={`fill-none ${s("stroke-[#e5e7eb]")}`}
          />
        </>
      )}
      {faction === "quiet" && (
        <>
          <path d="M20 2l14 20-14 20L6 22z" className={c("fill-[#33434a]")} />
          <path
            d="M20 2 6 22l14 20z"
            className={c("fill-[#1c262b]")}
            opacity={isMono ? 0.5 : 1}
          />
          <path
            d="M11 22h18"
            strokeWidth={1.6}
            strokeLinecap="round"
            className={s("stroke-[#2dd4bf]")}
          />
        </>
      )}
      {faction === "overwatch" && (
        <>
          <path
            d="M20 2 37 8v15c0 10-7.5 16.5-17 20C10.5 39.5 3 33 3 23V8z"
            strokeWidth={2.2}
            strokeLinejoin="round"
            className={`${c("fill-[#1e3a5f]")} ${s("stroke-[#e2e8f0]")}`}
            fillOpacity={isMono ? 0.25 : 1}
          />
          <path d="M9 15.5Q10.5 29 26.5 27z" className={c("fill-[#e2e8f0]")} />
          <path
            d="M17 23.5 24.5 16"
            strokeWidth={1.6}
            strokeLinecap="round"
            className={s("stroke-[#3b82f6]")}
          />
          <rect
            x={15.5}
            y={27.5}
            width={3}
            height={7.5}
            className={c("fill-[#e2e8f0]")}
          />
          <rect
            x={11.5}
            y={34.5}
            width={11}
            height={2.4}
            rx={0.6}
            className={c("fill-[#e2e8f0]")}
          />
          <path
            d="M27.5 12.5a6 6 0 0 1 3 5.5M29.5 7.5a11 11 0 0 1 5 9"
            strokeWidth={1.7}
            strokeLinecap="round"
            className={`fill-none ${s("stroke-[#3b82f6]")}`}
          />
          <circle cx={25} cy={15.5} r={2.4} className={c("fill-[#f59e0b]")} />
        </>
      )}
      {faction === "neutral" && (
        <>
          <path
            d="M20 4l16 9.5v19L20 42 4 32.5v-19z"
            className={c("fill-[#64748b]")}
          />
          <circle
            cx={20}
            cy={23}
            r={7}
            className={isMono ? "fill-black/40" : "fill-[#1c232a]"}
          />
        </>
      )}
    </svg>
  );
}

interface CornersProps {
  faction: CardFaction;
  size: PartSize;
  /** The right corner holds the Arsenal's mark instead (0.22.0). */
  isLeftOnly?: boolean;
}

const CORNER_SIZE: Record<PartSize, string> = {
  hand: "size-2",
  board: "size-2.5 sm:size-3",
  large: "size-3.5",
};

/**
 * Marks in the art window's top corners, each faction its own: brass
 * brackets with a rivet, the Rattlers' chrome bolts on a welded gusset,
 * Overwatch's registration ticks. The Quiet and Neutral keep them bare.
 */
export function WindowCorners({
  faction,
  size,
  isLeftOnly = false,
}: CornersProps) {
  if (faction === "quiet" || faction === "neutral") return null;
  const box = `pointer-events-none absolute top-[3px] ${CORNER_SIZE[size]}`;
  return (
    <>
      <Corner faction={faction} className={`${box} left-[3px]`} />
      {!isLeftOnly && (
        <Corner
          faction={faction}
          className={`${box} right-[3px] -scale-x-100`}
        />
      )}
    </>
  );
}

interface CornerProps {
  faction: "brass" | "rattlers" | "overwatch";
  className: string;
}

function Corner({ faction, className }: CornerProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 10" className={className}>
      {faction === "brass" && (
        <>
          <path
            d="M1 9V1h8"
            strokeWidth={1.4}
            className="fill-none stroke-[#c9a24a]"
          />
          <circle cx={3.6} cy={3.6} r={1.1} className="fill-[#e8c872]" />
        </>
      )}
      {faction === "rattlers" && (
        <>
          <path d="M0 0h8L0 8z" className="fill-[#2a1d17]" />
          <path d="M8 0 0 8" strokeWidth={0.9} className="stroke-[#ea580c]" />
          <circle cx={2.4} cy={2.4} r={1.2} className="fill-[#c9ced3]" />
        </>
      )}
      {faction === "overwatch" && (
        <path
          d="M1 6V1h5"
          strokeWidth={1}
          className="fill-none stroke-[#93c5fd]/80"
        />
      )}
    </svg>
  );
}

const MARK_SIZE: Record<PartSize, string> = {
  hand: "size-[11px]",
  board: "size-3 sm:size-3.5",
  large: "size-4",
};

interface ArsenalMarkProps {
  faction: CardFaction;
  size: PartSize;
  className?: string;
}

/**
 * The Arsenal's mark (0.22.0): a four-point star on a diamond in the
 * faction's metal, in the art window's top-right corner of every unique
 * card (where the faction's corner mark would be).
 */
export function ArsenalMark({
  faction,
  size,
  className = "",
}: ArsenalMarkProps) {
  const foil = FACTION_FOIL[faction];
  return (
    <svg
      aria-hidden="true"
      data-testid="hp-arsenal-mark"
      viewBox="0 0 14 14"
      className={`${MARK_SIZE[size]} ${className}`}
    >
      <path d="M7 0.2 13.8 7 7 13.8 0.2 7z" className="fill-black/70" />
      <path d="M7 1.2 12.8 7 7 12.8 1.2 7z" className={foil.markEdge} />
      <path d="M7 2.9 11.1 7 7 11.1 2.9 7z" className={foil.markPlate} />
      <path
        d="M7 3.6 7.8 6.2 10.4 7 7.8 7.8 7 10.4 6.2 7.8 3.6 7 6.2 6.2z"
        className={foil.markStar}
      />
    </svg>
  );
}
