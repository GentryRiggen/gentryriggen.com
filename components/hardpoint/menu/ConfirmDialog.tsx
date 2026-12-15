import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { BACKDROP, DANGER_BUTTON, HEADING, MUTED, SHEET } from "./look";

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
      className={`${BACKDROP} items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className={`${SHEET} hp-rise w-full max-w-sm`}>
        <h2 id="hp-confirm-title" className={`${HEADING} text-3xl`}>
          {title}
        </h2>
        <p
          id="hp-confirm-body"
          className={`mt-3 text-base leading-relaxed ${MUTED}`}
        >
          {body}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 text-2xl`}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            data-testid="hp-confirm"
            onClick={onConfirm}
            className={`${DANGER_BUTTON} min-h-12 text-xl`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
