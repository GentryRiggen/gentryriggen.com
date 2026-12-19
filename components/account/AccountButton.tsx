"use client";

import { useState } from "react";
import type { AccountGame } from "@/lib/account/games";
import AccountSheet from "./AccountSheet";
import { useCloudStatus } from "./cloudSync";
import { useAccount } from "./useAccount";
import { FOCUS } from "./look";

interface AccountButtonProps {
  game: AccountGame;
  /** Placement and colours from the game (the button brings no position). */
  className?: string;
  /** Show the words beside the icon (default), or the icon alone. */
  isCompact?: boolean;
  /** Square corners (a pixel-art game), not a pill. */
  isSquare?: boolean;
}

/** A person in a circle; a tick when signed in. */
interface PersonIconProps {
  isSignedIn: boolean;
}

function PersonIcon({ isSignedIn }: PersonIconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0">
      <circle cx="12" cy="8" r="4" fill="currentColor" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" fill="currentColor" />
      {isSignedIn && (
        <g>
          <circle cx="19" cy="17" r="5" fill="#16a34a" />
          <path
            d="m16.6 17.1 1.6 1.6 3.2-3.3"
            fill="none"
            stroke="#fff"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}

/**
 * The account's button, the same in every game: "Sign in", or who is signed
 * in at a glance. It opens the account sheet over the game. The game places
 * it (where its settings or title screen are) and colours it.
 */
export default function AccountButton({
  game,
  className = "",
  isCompact = false,
  isSquare = false,
}: AccountButtonProps) {
  const { session, isReady } = useAccount();
  const status = useCloudStatus(game);
  const [isOpen, setIsOpen] = useState(false);
  const label = session
    ? status === "saving"
      ? "Saving…"
      : "Signed in"
    : "Sign in";

  return (
    <>
      <button
        type="button"
        data-testid="account-button"
        data-signed-in={session ? "yes" : "no"}
        aria-label={session ? "Your account (signed in)" : "Sign in"}
        onClick={() => setIsOpen(true)}
        className={`inline-flex min-h-12 min-w-12 items-center justify-center gap-2 ${isSquare ? "rounded-none" : "rounded-full"} px-3 text-base font-semibold ${FOCUS} ${isReady ? "" : "invisible"} ${className}`}
      >
        <PersonIcon isSignedIn={session !== null} />
        {!isCompact && <span>{label}</span>}
      </button>
      {isOpen && <AccountSheet game={game} onClose={() => setIsOpen(false)} />}
    </>
  );
}
