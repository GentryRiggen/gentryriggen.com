import { FOCUS, MUTED } from "../menu/look";
import { DISPLAY } from "../styles";
import ScrapIcon from "./ScrapIcon";

interface PriceProps {
  name: string;
  cost: number;
  /** You have the Scrap for it. */
  isAffordable: boolean;
  onBuy: () => void;
  testId: string;
}

/** A button when you can pay for it, and only its price when you can't. */
export default function Price({
  name,
  cost,
  isAffordable,
  onBuy,
  testId,
}: PriceProps) {
  if (!isAffordable) {
    return (
      <span
        data-testid={`${testId}-price`}
        className={`${DISPLAY} flex min-h-11 items-center gap-1.5 text-lg leading-none font-semibold tabular-nums ${MUTED} [&_svg]:stroke-[#98a2b0]`}
      >
        <ScrapIcon className="size-4" />
        {cost} Scrap
      </span>
    );
  }
  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={`Buy ${name} for ${cost} Scrap`}
      onClick={onBuy}
      className={`${DISPLAY} ${FOCUS} flex min-h-11 w-full touch-manipulation items-center justify-center gap-1.5 rounded-[2px] border border-[var(--hp-neon,#e4ff1a)]/70 px-2 text-xl leading-none font-semibold text-[#eef2f7] tabular-nums transition-colors active:bg-[#12151b]`}
    >
      Buy · {cost}
      <ScrapIcon className="size-4" />
    </button>
  );
}
