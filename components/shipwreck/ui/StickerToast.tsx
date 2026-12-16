"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { getShip } from "@/lib/shipwreck/ships";
import { fullNameOf } from "@/lib/shipwreck/ships/names";
import { stickerOf } from "@/lib/shipwreck/stickers";
import StickerBadge from "./StickerBadge";
import { FOCUS, PANEL } from "./styles";

/** How long each new sticker stays (ms). */
export const STICKER_TOAST_MS = 3200;

interface StickerToastProps {
  /** Stickers earned and not shown yet, oldest first. */
  queue: readonly string[];
  /** The first one has been shown (timed out or tapped away). */
  onDone: () => void;
  /** It slaps on: its sound. */
  onSlap?: () => void;
}

/**
 * A new sticker slapped on at the top of the screen, wherever it was
 * earned (the end card, a dive, the style studio): it drops in big and
 * tilted, lands with a little bounce, says what it is, and goes after a
 * few seconds or a tap. With reduced motion it fades in instead. One at a
 * time; the rest wait their turn. On the body, above everything (the
 * style studio is there too); top left from an upright iPad up, clear of
 * the studio on the right. On a phone held sideways (`short:`) it is
 * small, in the middle under the top bar's row, clear of the back button,
 * the clock and the buttons down each side.
 */
export default function StickerToast({
  queue,
  onDone,
  onSlap,
}: StickerToastProps) {
  const id = queue[0];
  const sticker = id ? stickerOf(id) : undefined;
  const done = useRef(onDone);
  const slap = useRef(onSlap);
  useEffect(() => {
    done.current = onDone;
    slap.current = onSlap;
  });
  useEffect(() => {
    if (!id) return;
    // An id this build's book does not have is skipped at once.
    if (!stickerOf(id)) {
      done.current();
      return;
    }
    slap.current?.();
    const t = setTimeout(() => done.current(), STICKER_TOAST_MS);
    return () => clearTimeout(t);
  }, [id]);
  if (!sticker || typeof document === "undefined") return null;
  const ship = sticker.ship ? getShip(sticker.ship) : null;
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3 sm:justify-start short:justify-center short:pt-[calc(max(0.75rem,env(safe-area-inset-top))+4.75rem)] ${SAFE_TOP} ${SAFE_SIDES}`}
    >
      <button
        key={sticker.id}
        type="button"
        data-testid="shipwreck-sticker-toast"
        data-sticker={sticker.id}
        aria-label={`New sticker! ${sticker.label}${ship ? `, ${fullNameOf(ship)}` : ""}. It is in your sticker book.`}
        onClick={() => done.current()}
        className={`${PANEL} pointer-events-auto flex max-w-md touch-manipulation items-center gap-3 border-pink-300/60 py-2 pl-2 pr-5 text-left short:max-w-[15rem] short:gap-2 short:py-1 short:pl-1 short:pr-4 motion-safe:animate-[sw-pop-in_0.3s_ease-out_both] motion-reduce:animate-[shipwreck-fade-in_0.3s_ease-out_both] ${FOCUS}`}
      >
        <span className="sw-sticker-slap block">
          <StickerBadge
            sticker={sticker}
            earned
            noLabel
            className="w-20 sm:w-24 short:w-11"
          />
        </span>
        <span className="flex min-w-0 flex-col items-start gap-0.5">
          <span className="rounded-full bg-pink-500 px-2.5 py-0.5 text-sm font-extrabold text-white short:px-2 short:py-0 short:text-xs">
            New sticker!
          </span>
          <span className="text-2xl font-black leading-tight text-white short:text-lg">
            {sticker.label}
          </span>
          <span className="text-sm font-semibold text-slate-300 short:hidden">
            {ship ? `${fullNameOf(ship)} · ` : ""}in your sticker book
          </span>
        </span>
      </button>
    </div>,
    document.body
  );
}
