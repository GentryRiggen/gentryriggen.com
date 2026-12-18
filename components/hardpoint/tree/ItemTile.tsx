import type { ReactNode } from "react";
import { DISPLAY } from "../styles";
import { FOCUS, HEADING, MUTED } from "../menu/look";

interface ItemTileProps {
  testId: string;
  isOwned: boolean;
  isWorn: boolean;
  /** Out of reach for now: the whole tile is dimmed. */
  isDim: boolean;
  /** "paint", "trim" or "banner". */
  kind: string;
  name: string;
  blurb: string;
  /** The picture: it fills a square. */
  children: ReactNode;
  /** Over the picture's corner (the mark it needs). */
  badge?: ReactNode;
  /** Wear, the price, or what it waits for. */
  action: ReactNode;
}

/** Three across on a phone, so the whole row of looks stays short. */
export const LOOKS_GRID = "grid grid-cols-3 gap-2 md:gap-3 lg:grid-cols-5";

/** A look on sale or in your locker: its picture, its name, one button. */
export default function ItemTile({
  testId,
  isOwned,
  isWorn,
  isDim,
  kind,
  name,
  blurb,
  children,
  badge,
  action,
}: ItemTileProps) {
  return (
    <li
      data-testid={testId}
      data-owned={isOwned}
      data-worn={isWorn}
      className={`flex flex-col overflow-hidden rounded-[6px] border bg-[#0b1118] ${
        isWorn ? "border-[var(--hp-neon,#f2c14e)]" : "border-white/15"
      } ${isDim ? "opacity-55" : ""}`}
    >
      <span className="relative flex aspect-square items-center sm:aspect-[5/4] justify-center overflow-hidden">
        {children}
        {badge}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-2 sm:p-3 sm:pt-2">
        <span className={`text-xs ${MUTED}`}>
          {kind.charAt(0).toUpperCase() + kind.slice(1)}
        </span>
        <span className={`${HEADING} text-lg sm:text-xl`}>{name}</span>
        <span className={`hidden pb-2 text-xs leading-snug sm:block ${MUTED}`}>
          {blurb}
        </span>
        <span className="mt-auto flex flex-col pt-1">{action}</span>
      </span>
    </li>
  );
}

interface WearButtonProps {
  isWorn: boolean;
  testId: string;
  onClick: () => void;
}

/** Puts an owned look on, or takes it off. */
export function WearButton({ isWorn, testId, onClick }: WearButtonProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={isWorn}
      onClick={onClick}
      className={`${DISPLAY} ${FOCUS} min-h-11 touch-manipulation rounded-[4px] border text-lg font-semibold sm:text-xl transition-colors active:bg-white/10 ${
        isWorn
          ? "border-transparent bg-white/10 text-[var(--hp-neon,#f2c14e)]"
          : "border-white/25 text-[#eef2f7]"
      }`}
    >
      {isWorn ? "✓ Wearing" : "Wear"}
    </button>
  );
}
