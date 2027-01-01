"use client";

import CloudInvite from "@/components/account/CloudInvite";
import UpdatePill from "@/components/update/UpdatePill";
import { SAFE_SIDES } from "@/lib/game-kit/safeArea";

interface NoticesProps {
  /** Null while a round is on, or the notebook is open: nothing is said. */
  on: "title" | "done" | null;
  isUpdateReady: boolean;
  onUpdate: () => void;
  /** There is something worth keeping. */
  isWorthKeeping: boolean;
}

/**
 * Under the name on the title, above the words when a round is over: over the
 * house, where there is nothing to press. The nights, Play and the buttons
 * that end a round are all at the bottom, the menu is at the top right.
 */
const PLACE = {
  title:
    "top-[calc(env(safe-area-inset-top)+clamp(5rem,13vmin+2rem,9rem))] short:top-[calc(env(safe-area-inset-top)+4.25rem)] short:justify-start",
  done: "top-[calc(env(safe-area-inset-top)+4.25rem)] sm:top-[calc(env(safe-area-inset-top)+0.75rem)] short:justify-start",
};

/** What the site has to say, between rounds and out of the way. */
export default function Notices({
  on,
  isUpdateReady,
  onUpdate,
  isWorthKeeping,
}: NoticesProps) {
  const place = `pointer-events-none absolute inset-x-0 z-10 flex justify-center ${SAFE_SIDES} ${PLACE[on ?? "title"]}`;
  return (
    <>
      {/* Kept and only hidden during a round, so Later is for the visit. */}
      {isUpdateReady && (
        <UpdatePill
          onUpdate={onUpdate}
          className={on ? place : "hidden"}
          accentClassName="bg-[#ffb64a] text-[#2c1a16] hover:bg-[#ffc56e] focus-visible:ring-amber-200"
        />
      )}
      <div className={place}>
        <CloudInvite
          game="tattletale"
          isInline
          isDue={on === "title" && isWorthKeeping && !isUpdateReady}
          message="Sign in to keep your marks on any device."
        />
      </div>
    </>
  );
}
