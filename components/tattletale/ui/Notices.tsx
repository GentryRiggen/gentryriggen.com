"use client";

import CloudInvite from "@/components/account/CloudInvite";
import UpdatePill from "@/components/update/UpdatePill";
import { SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { TEXT } from "./style";

interface NoticesProps {
  /** Null while a round is on: nothing is said. */
  screen: "title" | "done" | null;
  /** By the menu or the notebook: both wait behind, and aren't used up. */
  isCovered: boolean;
  isUpdateReady: boolean;
  onUpdate: () => void;
  /** There is something worth keeping. */
  isWorthKeeping: boolean;
}

/**
 * Under the name on the title, above the words when a round is over: over the
 * house, where there is nothing to press. The houses, the nights, Play and the buttons
 * that end a round are all at the bottom, the menu is at the top right and the way
 * out at the top left. On a phone on its side the houses are at the left, so
 * this is at the right.
 */
const PLACE = {
  title:
    "top-[calc(env(safe-area-inset-top)+clamp(5rem,13vmin+2rem,9rem))] max-sm:top-[calc(env(safe-area-inset-top)+7.5rem)] short:top-[calc(env(safe-area-inset-top)+3.75rem)] short:justify-end",
  done: "top-[calc(env(safe-area-inset-top)+4.25rem)] sm:top-[calc(env(safe-area-inset-top)+0.75rem)] short:left-16 short:justify-start",
};

/** What the site has to say, between rounds and out of the way. */
export default function Notices({
  screen,
  isCovered,
  isUpdateReady,
  onUpdate,
  isWorthKeeping,
}: NoticesProps) {
  // No z-index: the sign-in sheet opens from in here, over everything.
  const place =
    screen && !isCovered
      ? `pointer-events-none absolute inset-x-0 flex justify-center ${TEXT} ${SAFE_SIDES} ${PLACE[screen]}`
      : "hidden";
  return (
    <>
      {/* Kept and only hidden during a round, so Later is for the visit. */}
      {isUpdateReady && (
        <UpdatePill
          onUpdate={onUpdate}
          className={place}
          accentClassName="bg-[#ffb64a] text-[#2c1a16] hover:bg-[#ffc56e] focus-visible:ring-amber-200"
        />
      )}
      <div className={place}>
        <CloudInvite
          game="tattletale"
          isInline
          isDue={screen === "title" && isWorthKeeping && !isUpdateReady}
          message="Sign in to keep your marks on any device."
        />
      </div>
    </>
  );
}
