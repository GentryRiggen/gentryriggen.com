import { AMBER_BUTTON, DISPLAY, GHOST_BUTTON, SAFE_INSETS } from "../styles";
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
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/80 px-6 ${SAFE_INSETS}`}
    >
      <div className="hp-rise max-h-full w-full max-w-sm overflow-y-auto rounded-[4px] border border-[#c99a3e] bg-[#08090c] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,.6)]">
        {preview && <div className="mb-4">{preview}</div>}
        <h2
          id="hp-buy-title"
          className={`${DISPLAY} text-2xl font-black text-[#ffd400]`}
        >
          Buy {name}?
        </h2>
        <p
          id="hp-buy-body"
          className="mt-2 flex items-center justify-center gap-1.5 text-base text-[#eef2f7]/85"
        >
          <ScrapIcon className="size-5" />
          {scrap} → {scrap - cost} {factionShort} Scrap
        </p>
        {detail && (
          <p
            data-testid="hp-buy-detail"
            className="mt-2 text-sm leading-snug text-[#eef2f7]/70"
          >
            {detail}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            data-testid="hp-buy-confirm"
            onClick={onBuy}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 text-xl font-bold`}
          >
            Buy for {cost}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className={`${GHOST_BUTTON} min-h-12 text-base`}
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
