import {
  AMBER_BUTTON,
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
  /** Nothing is lost by saying yes (0.95.0): no warning colour, and first. */
  isSafe?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Are you sure? The safe choice is the big, first one. */
export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  cancelLabel,
  isSafe = false,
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
        <div
          className={`mt-6 flex gap-2 ${isSafe ? "flex-col-reverse" : "flex-col"}`}
        >
          <button
            type="button"
            autoFocus={!isSafe}
            onClick={onCancel}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 text-2xl`}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            data-testid="hp-confirm"
            autoFocus={isSafe}
            onClick={onConfirm}
            className={
              isSafe
                ? `${AMBER_BUTTON} ${DISPLAY} min-h-14 text-2xl`
                : `${DANGER_BUTTON} min-h-12 text-xl`
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
