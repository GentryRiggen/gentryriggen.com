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
  /** One line on what it gives (a Clearance's caps). */
  detail?: string;
  cost: number;
  /** The faction's Scrap before the buy. */
  scrap: number;
  factionShort: string;
  /** What you're buying, shown above the question (a unique card). */
  preview?: React.ReactNode;
  onBuy: () => void;
  onCancel: () => void;
}

/** Spend Scrap? One tap more, so a stray tap never spends it. */
export default function BuyDialog({
  name,
  detail,
  cost,
  scrap,
  factionShort,
  preview,
  onBuy,
  onCancel,
}: BuyDialogProps) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="hp-buy-title"
      aria-describedby="hp-buy-body"
      data-testid="hp-buy-dialog"
      className={`${BACKDROP} items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${SHEET} hp-rise max-h-full w-full max-w-sm overflow-y-auto`}
      >
        {preview && <div className="mb-4">{preview}</div>}
        <h2 id="hp-buy-title" className={`${HEADING} text-3xl`}>
          Buy {name}?
        </h2>
        <p
          id="hp-buy-body"
          className="mt-3 flex items-center gap-2 text-base tabular-nums"
        >
          <ScrapIcon className="size-5" />
          {scrap} → {scrap - cost} {factionShort} Scrap
        </p>
        {detail && (
          <p
            data-testid="hp-buy-detail"
            className={`mt-2 text-sm leading-relaxed ${MUTED}`}
          >
            {detail}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            data-testid="hp-buy-confirm"
            onClick={onBuy}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 text-2xl font-semibold`}
          >
            Buy for {cost}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl`}
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
