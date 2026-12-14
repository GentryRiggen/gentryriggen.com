"use client";

import { useEffect, useRef, useState } from "react";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import {
  shareOrSavePhoto,
  shareSheetLikely,
} from "@/lib/shipwreck/photo/share";
import Icon from "@/components/shipwreck/ui/Icon";
import { PRIMARY, SECONDARY } from "@/components/shipwreck/ui/styles";
import type { Snap } from "./usePhotoSnap";
import { useReturnFocus } from "./useReturnFocus";

/** What the card says after Share or Save: the home-screen app saves by
 *  a long press on the picture, which stays on the card. */
export function sharedWords(
  result: "share" | "save" | "hold" | "cancelled"
): string | null {
  if (result === "save") return "Saved!";
  if (result === "share") return "Done!";
  if (result === "hold")
    return "Press and hold the picture, then tap Save Image.";
  return null;
}

/** The camera buttons (HUD, dive, movie bar), to hand focus back to. */
export const CAMERA_BUTTONS = 'button[aria-label="Snap a photo"]';

interface PhotoCardProps {
  snap: Snap;
  onClose: () => void;
}

/**
 * The photo just taken (1.59), as a postcard, with Share (or Save where
 * the browser has no share sheet) and Close. The night waits behind it.
 */
export default function PhotoCard({ snap, onClose }: PhotoCardProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const [said, setSaid] = useState<string | null>(null);
  const [canShare] = useState(() => shareSheetLikely());
  useReturnFocus(CAMERA_BUTTONS);
  useEffect(() => {
    closeRef.current?.focus();
    // Captured first, so Escape closes only the card (not the movie too).
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onCloseRef.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const share = async () => {
    if (snap.status !== "ready") return;
    // Straight from the tap: the share sheet needs the touch.
    const result = await shareOrSavePhoto(snap.blob, snap.fileName);
    setSaid(sharedWords(result));
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-slate-950/85 p-3 dark:bg-slate-950/85 ${SAFE_INSETS}`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Photo of the ${snap.facts.name}`}
        data-testid="shipwreck-photo-card"
        data-status={snap.status}
        onClick={(e) => e.stopPropagation()}
        className="flex min-h-0 w-full max-w-5xl flex-1 flex-col items-center justify-center gap-4"
      >
        <div className="flex min-h-0 w-full flex-1 items-center justify-center">
          {snap.status === "ready" ? (
            // eslint-disable-next-line @next/next/no-img-element -- a blob: URL made on the device
            <img
              src={snap.url}
              alt={`${snap.facts.name}, ${snap.facts.when}: ${snap.facts.caption}`}
              data-testid="shipwreck-photo-image"
              className="max-h-full max-w-full select-auto rounded-md [-webkit-touch-callout:default] object-contain shadow-2xl shadow-black/70 motion-safe:animate-[shipwreck-fade-in_300ms_ease-out_both]"
            />
          ) : (
            <p
              role="status"
              className="rounded-2xl bg-slate-900/80 px-6 py-4 text-xl font-semibold text-slate-100"
            >
              {snap.status === "taking"
                ? "Taking the photo…"
                : "That photo did not come out. Try again!"}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-3">
          {snap.status === "ready" && (
            <button
              type="button"
              data-testid="shipwreck-photo-share"
              onClick={share}
              className={PRIMARY}
            >
              <Icon name={canShare ? "share" : "down"} className="size-7" />
              {canShare ? "Share or save" : "Save"}
            </button>
          )}
          <button
            ref={closeRef}
            type="button"
            data-testid="shipwreck-photo-close"
            onClick={onClose}
            className={SECONDARY}
          >
            <Icon name="close" className="size-7" />
            Close
          </button>
          <span
            role="status"
            data-testid="shipwreck-photo-said"
            className="min-w-[4rem] text-lg font-semibold text-emerald-300"
          >
            {said}
          </span>
          {snap.status === "ready" && snap.notKept && !said && (
            <p
              role="status"
              data-testid="shipwreck-photo-not-kept"
              className="w-full text-center text-lg font-semibold text-amber-200"
            >
              This photo could not go into My photos. Save it now if you want to
              keep it!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
