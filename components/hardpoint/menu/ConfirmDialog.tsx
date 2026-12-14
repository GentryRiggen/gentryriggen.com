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
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#0b0f14]/80 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="hp-rise w-full max-w-sm rounded-3xl border-2 border-[#b91c1c] bg-[#1a232d] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,.6)]">
        <h2
          id="hp-confirm-title"
          className={`${DISPLAY} text-2xl font-black text-[#fca5a5]`}
        >
          {title}
        </h2>
        <p id="hp-confirm-body" className="mt-2 text-base text-[#e6edf0]/85">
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
            className={`${DISPLAY} min-h-12 touch-manipulation rounded-2xl bg-[#7f1d1d] text-base font-bold text-[#fecaca] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
