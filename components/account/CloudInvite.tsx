"use client";

import { useEffect, useState } from "react";
import type { AccountGame } from "@/lib/account/games";
import { invitedKey } from "@/lib/account/keys";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import AccountSheet from "./AccountSheet";
import { useAccount } from "./useAccount";
import { BODY, PRIMARY, SECONDARY } from "./look";

interface CloudInviteProps {
  game: AccountGame;
  /** The game reached the milestone worth keeping (a first win, a first ship). */
  isDue: boolean;
  /** The line above the buttons. */
  message?: string;
  /**
   * Drawn in the caller's own flow (under a game's end-of-round buttons)
   * instead of pinned to the bottom of the screen. On a short landscape
   * screen it lies in one row: words, then the buttons.
   */
  isInline?: boolean;
}

function wasInvited(game: AccountGame): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(invitedKey(game)) !== null;
  } catch {
    return true;
  }
}

function markInvited(game: AccountGame): void {
  try {
    window.localStorage.setItem(invitedKey(game), String(Date.now()));
  } catch {
    // Not again this visit, at least.
  }
}

/**
 * One gentle invitation to sign in, at a game's first real milestone: shown
 * at most once per game on a device, never to a player who is signed in, and
 * "Not now" is as big as "Sign in". Nothing pulses.
 */
export default function CloudInvite({
  game,
  isDue,
  message = "Sign in to keep your progress on any device.",
  isInline = false,
}: CloudInviteProps) {
  const { session, isReady } = useAccount();
  /** Read once: shown before, on this device, so never again. */
  const [wasShown] = useState(() => wasInvited(game));
  const [isDismissed, setIsDismissed] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const isEligible = isReady && !session && isDue && !wasShown && !isDismissed;
  // Once it has come and gone, not again this visit either.
  const [phase, setPhase] = useState<"waiting" | "showing" | "done">("waiting");
  if (phase === "waiting" && isEligible) setPhase("showing");
  if (phase === "showing" && !isEligible) setPhase("done");
  const isShown = phase === "showing" && isEligible;

  useEffect(() => {
    if (isShown) markInvited(game);
  }, [game, isShown]);

  if (isSheetOpen) {
    const sheet = (
      <AccountSheet game={game} onClose={() => setIsSheetOpen(false)} />
    );
    // Inline, it may sit in a pointer-events-none layer: take touches again.
    return isInline ? (
      <div className="pointer-events-auto">{sheet}</div>
    ) : (
      sheet
    );
  }
  if (!isShown) return null;

  const card = (
    <div
      {...(isInline
        ? {
            role: "dialog",
            "aria-label": "Keep your progress",
            "data-testid": "cloud-invite",
          }
        : {})}
      className={
        isInline
          ? "pointer-events-auto flex w-[min(28rem,calc(100vw-2rem))] flex-col gap-2 rounded-3xl bg-white p-3 text-slate-900 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:text-slate-50 dark:ring-white/10 [@media(max-height:500px)]:w-[min(40rem,calc(100vw-2rem))] [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:items-center"
          : "pointer-events-auto flex w-full max-w-md flex-col gap-3 rounded-3xl bg-white p-5 text-slate-900 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:text-slate-50 dark:ring-white/10"
      }
    >
      <p
        className={
          isInline
            ? "text-base font-semibold leading-snug text-slate-900 dark:text-slate-50 [@media(max-height:500px)]:flex-1"
            : `${BODY} text-lg font-semibold text-slate-900 dark:text-slate-50`
        }
      >
        {message}
      </p>
      <div
        className={`grid grid-cols-2 ${
          isInline
            ? "gap-2 [@media(max-height:500px)]:w-72 [@media(max-height:500px)]:shrink-0"
            : "gap-3"
        }`}
      >
        <button
          type="button"
          data-testid="cloud-invite-later"
          onClick={() => setIsDismissed(true)}
          className={SECONDARY}
        >
          Not now
        </button>
        <button
          type="button"
          data-testid="cloud-invite-sign-in"
          onClick={() => {
            setIsDismissed(true);
            setIsSheetOpen(true);
          }}
          className={PRIMARY}
        >
          Sign in
        </button>
      </div>
    </div>
  );

  if (isInline) return card;
  return (
    <div
      role="dialog"
      aria-label="Keep your progress"
      data-testid="cloud-invite"
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-[150] flex justify-center ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {card}
    </div>
  );
}
