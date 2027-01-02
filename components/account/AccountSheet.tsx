"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { type AccountGame, GAME_NAMES, isCloudSlug } from "@/lib/account/games";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { signOut } from "./accountStore";
import { type CloudStatus, useCloudStatus } from "./cloudSync";
import SignInPanel from "./SignInPanel";
import { useAccount } from "./useAccount";
import { useAccountSkin } from "./skin";

interface AccountSheetProps {
  game: AccountGame;
  onClose: () => void;
}

const STATUS_WORDS: Record<CloudStatus, string> = {
  idle: "Your progress here will be saved to your account.",
  saving: "Saving your progress…",
  saved: "Your progress is saved to your account.",
  offline:
    "Offline: your progress is safe here and saves when you're back online.",
  stale:
    "This game was played in another tab, so this one isn't saving. Come back to it and it reads the game again.",
  update: "This game needs updating before it can use your saved progress.",
  tooBig:
    "This game is too big to save to your account. It's kept on this device.",
  elsewhere:
    "The game on this device was saved by someone else's account, so it isn't saved to yours. To make it yours, open your account page.",
};

/** The account over a game: sign in, or who is signed in and how saving goes. */
export default function AccountSheet({ game, onClose }: AccountSheetProps) {
  const { session } = useAccount();
  const status = useCloudStatus(game);
  const skin = useAccountSkin();
  const [isLeaving, setIsLeaving] = useState(false);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    // On the way down: the menu it opens from stops keys on their way back up.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your account"
      data-testid="account-sheet"
      className={`fixed inset-0 z-[200] flex items-end justify-center overflow-y-auto sm:items-center ${skin.veil} ${SAFE_INSETS}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={`${skin.card} m-3 flex flex-col gap-4`}>
        <div className="flex justify-end">
          <button
            ref={close}
            type="button"
            aria-label="Close"
            data-testid="account-close"
            onClick={onClose}
            className={`grid size-12 place-items-center rounded-full text-2xl ${skin.close}`}
          >
            ×
          </button>
        </div>
        {session ? (
          <div className="flex flex-col gap-4" data-testid="account-signed-in">
            <h2 className={skin.heading}>You&apos;re signed in</h2>
            <p className={skin.body}>
              Signed in as{" "}
              <strong className="break-all" data-testid="account-email-shown">
                {session.email}
              </strong>
            </p>
            {isCloudSlug(game) && (
              <p
                className={skin.body}
                data-testid="account-status"
                data-status={status}
              >
                {STATUS_WORDS[status]}
              </p>
            )}
            <p className={skin.small}>
              The same sign-in keeps your progress in every game on this site.
            </p>
            <Link href="/account" className={skin.link}>
              Your account and all your games
            </Link>
            <button
              type="button"
              data-testid="account-sign-out"
              disabled={isLeaving}
              onClick={async () => {
                setIsLeaving(true);
                await signOut();
                setIsLeaving(false);
              }}
              className={skin.secondary}
            >
              {isLeaving ? "Signing out…" : "Sign out"}
            </button>
          </div>
        ) : (
          <SignInPanel
            from={game}
            intro={`Sign in to keep your ${GAME_NAMES[game]} progress on any device. No password: we email you a link.`}
          />
        )}
      </div>
    </div>
  );
}
