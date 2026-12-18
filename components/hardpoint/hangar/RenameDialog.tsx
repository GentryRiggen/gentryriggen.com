"use client";

import { useEffect, useState } from "react";
import {
  cleanWalkerName,
  WALKER_NAME_MAX,
  YOUR_WALKER,
} from "@/lib/hardpoint/walker/names";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { BACKDROP, HEADING, MUTED, SHEET } from "../menu/look";

interface RenameDialogProps {
  /** The name it has ("" for the one it came with). */
  name: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}

/**
 * Names your Walker (0.42.0). Near the top of the screen, so a phone's
 * keyboard never covers it. Empty goes back to Old Thunder.
 */
export default function RenameDialog({
  name,
  onSave,
  onCancel,
}: RenameDialogProps) {
  const [draft, setDraft] = useState(name || YOUR_WALKER);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-rename-title"
      data-testid="hp-rename"
      className={`${BACKDROP} items-start overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const clean = cleanWalkerName(draft);
          onSave(clean === YOUR_WALKER ? "" : clean);
        }}
        className={`${SHEET} hp-rise mt-[6vh] w-full max-w-sm [@media(max-height:480px)]:mt-0 [@media(max-height:480px)]:p-4`}
      >
        <label
          id="hp-rename-title"
          htmlFor="hp-rename-input"
          className={`${HEADING} block text-3xl`}
        >
          Name your Walker
        </label>
        <input
          id="hp-rename-input"
          data-testid="hp-rename-input"
          type="text"
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={WALKER_NAME_MAX}
          value={draft}
          placeholder={YOUR_WALKER}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => setDraft(event.target.value)}
          className={`${DISPLAY} mt-4 w-full rounded-[4px] border border-white/25 bg-[#0b1118] px-3 py-2 text-3xl font-semibold text-white select-text placeholder:text-[#6b7480] focus:border-white focus:outline-none`}
        />
        <p className={`mt-2 text-sm ${MUTED}`}>
          Up to {WALKER_NAME_MAX} characters. It stays on this device.
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 flex-1 text-xl`}
          >
            Cancel
          </button>
          <button
            type="submit"
            data-testid="hp-rename-save"
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-12 flex-1 text-xl font-semibold`}
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
