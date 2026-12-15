import { FOCUS } from "../menu/look";
import { DISPLAY } from "../styles";
import ScrapIcon from "./ScrapIcon";

interface PriceProps {
  cost: number;
  isBlocked: boolean;
  label: string;
  onBuy: () => void;
  testId: string;
}

/** A static price on a button: dimmed when you can't buy it yet. */
export default function Price({
  cost,
  isBlocked,
  label,
  onBuy,
  testId,
}: PriceProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={isBlocked}
      aria-label={label}
      onClick={onBuy}
      className={`${DISPLAY} ${FOCUS} flex min-h-11 min-w-20 touch-manipulation items-center justify-center gap-2 rounded-[2px] border border-[var(--hp-neon,#ffd400)]/70 px-3 text-2xl leading-none font-semibold text-[#eef2f7] tabular-nums transition-colors active:bg-[#12151b] disabled:border-[#262b33] disabled:text-[#98a2b0] disabled:[&_svg]:stroke-[#98a2b0]`}
    >
      <ScrapIcon className="size-[1.125rem]" />
      {cost}
    </button>
  );
}
