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

/** A Colour on sale or in your locker: its picture, its name, one button. */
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
      className={`flex flex-col overflow-hidden rounded-[4px] border bg-black ${
        isWorn ? "border-[var(--hp-neon,#ffd400)]" : "border-[#262b33]"
      } ${isDim ? "opacity-55" : ""}`}
    >
      <span className="relative flex aspect-[5/4] items-center justify-center overflow-hidden">
        {children}
        {badge}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-3 pt-2">
        <span className={`text-xs ${MUTED}`}>
          {kind.charAt(0).toUpperCase() + kind.slice(1)}
        </span>
        <span className={`${HEADING} text-xl`}>{name}</span>
        <span className={`pb-2 text-xs leading-snug ${MUTED}`}>{blurb}</span>
        <span className="mt-auto flex flex-col">{action}</span>
      </span>
    </li>
  );
}

interface WearButtonProps {
  isWorn: boolean;
  testId: string;
  onClick: () => void;
}

/** Puts an owned Colour on, or takes it off. */
export function WearButton({ isWorn, testId, onClick }: WearButtonProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={isWorn}
      onClick={onClick}
      className={`${DISPLAY} ${FOCUS} min-h-11 touch-manipulation rounded-[2px] border text-xl font-semibold transition-colors active:bg-[#12151b] ${
        isWorn
          ? "border-transparent bg-[#12151b] text-[var(--hp-neon,#ffd400)]"
          : "border-[#3a414c] text-[#eef2f7]"
      }`}
    >
      {isWorn ? "✓ Wearing" : "Wear"}
    </button>
  );
}
