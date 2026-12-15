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
      className={`${DISPLAY} flex min-h-11 touch-manipulation items-center justify-center gap-1.5 rounded-[4px] border border-[#c99a3e]/80 bg-[#2a1d08] px-3 text-lg font-black text-[#ffd400] transition-colors active:bg-[#3b2a0c] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2] disabled:border-[#3a414c] disabled:bg-[#08090c] disabled:text-[#98a2b0] disabled:opacity-60`}
    >
      <ScrapIcon className="size-5" />
      {cost}
    </button>
  );
}
