"use client";

import { offlineWords } from "@/lib/hardpoint/offline/plan";
import ProgressBar from "../contracts/ProgressBar";
import { TEXT_BUTTON } from "../menu/look";
import { startOfflineSave, useOfflineState } from "./offlineSave";

/**
 * Offline play in the settings (0.85.0): whether every picture and voice
 * is saved on this device yet, and how far along. A quiet line, a thin
 * bar while it saves, Try again if some didn't. Nothing in a dev build.
 */
export default function OfflineLine() {
  const state = useOfflineState();
  const words = offlineWords(state);
  if (!words) return null;
  const progress =
    state.kind === "saving" || state.kind === "waiting" ? state : null;
  return (
    <div
      data-testid="hp-offline"
      data-state={state.kind}
      className="flex flex-col gap-2 border-t border-white/15 pt-3"
    >
      <p className="flex items-start gap-2 text-sm leading-snug text-[#a9b4c2]">
        {state.kind === "ready" && (
          <span
            aria-hidden="true"
            className="mt-[0.3rem] size-2 shrink-0 rounded-full bg-[var(--hp-neon,#f2c14e)]"
          />
        )}
        <span aria-live="polite">{words}</span>
      </p>
      {progress && progress.total > 0 && (
        <ProgressBar
          progress={progress.done}
          target={progress.total}
          label="Saved for offline play"
        />
      )}
      {state.kind === "failed" && (
        <button
          type="button"
          data-testid="hp-offline-retry"
          onClick={startOfflineSave}
          className={`${TEXT_BUTTON} -ml-2 min-h-11 self-start px-2 text-base`}
        >
          Try again
        </button>
      )}
    </div>
  );
}
