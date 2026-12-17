import { SCRAP_RULES } from "@/lib/hardpoint/tree/scrap";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { BACKDROP, HEADING, MUTED, SHEET } from "../menu/look";
import ScrapIcon from "./ScrapIcon";

interface BuyDialogProps {
  name: string;
  /** One line on what it gives. */
  detail?: string;
  cost: number;
  /** Your Scrap before the buy. */
  scrap: number;
  /** What you're buying, shown above the question (a special card). */
  preview?: React.ReactNode;
  onBuy: () => void;
  onCancel: () => void;
}

/**
 * Spend Scrap? One tap more, so a stray tap never spends it. Short of the
 * price (a special card tapped in the deck builder), it says by how much.
 */
export default function BuyDialog({
  name,
  detail,
  cost,
  scrap,
  preview,
  onBuy,
  onCancel,
}: BuyDialogProps) {
  const short = cost - scrap;
  const isShort = short > 0;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="hp-buy-title"
      aria-describedby="hp-buy-body"
      data-testid="hp-buy-dialog"
      data-short={isShort}
      className={`${BACKDROP} items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${SHEET} hp-rise max-h-full w-full max-w-sm overflow-y-auto`}
      >
        {preview && <div className="mb-4">{preview}</div>}
        <h2 id="hp-buy-title" className={`${HEADING} text-3xl`}>
          {isShort ? name : `Buy ${name}?`}
        </h2>
        <p
          id="hp-buy-body"
          className="mt-3 flex items-center gap-2 text-base tabular-nums"
        >
          <ScrapIcon className="size-5" />
          {isShort
            ? `${cost} Scrap. You have ${scrap}: ${short} more to go.`
            : `${scrap} → ${scrap - cost} Scrap`}
        </p>
        <p
          data-testid="hp-buy-detail"
          className={`mt-2 text-sm leading-relaxed ${MUTED}`}
        >
          {isShort
            ? `Ranked battles pay ${SCRAP_RULES.win} for a win, ${SCRAP_RULES.loss} for a loss.`
            : detail}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          {!isShort && (
            <button
              type="button"
              data-testid="hp-buy-confirm"
              onClick={onBuy}
              className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 text-2xl font-semibold`}
            >
              Buy for {cost}
            </button>
          )}
          <button
            type="button"
            autoFocus
            data-testid="hp-buy-cancel"
            onClick={onCancel}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl`}
          >
            {isShort ? "Close" : "Not now"}
          </button>
        </div>
      </div>
    </div>
  );
}
