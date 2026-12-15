import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface ConfirmDialogProps {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Are you sure? The safe choice is the big, first one. */
export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="hp-confirm-title"
      aria-describedby="hp-confirm-body"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/80 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="hp-rise w-full max-w-sm rounded-[4px] border border-[#b3123d] bg-[#08090c] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,.6)]">
        <h2
          id="hp-confirm-title"
          className={`${DISPLAY} text-2xl font-black text-[#ff5c86]`}
        >
          {title}
        </h2>
        <p id="hp-confirm-body" className="mt-2 text-base text-[#eef2f7]/85">
          {body}
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className={`${GHOST_BUTTON} min-h-14 text-lg`}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            data-testid="hp-confirm"
            onClick={onConfirm}
            className={`${DISPLAY} min-h-12 touch-manipulation rounded-[4px] bg-[#5c0b20] text-base font-bold text-[#fecaca] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2]`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
