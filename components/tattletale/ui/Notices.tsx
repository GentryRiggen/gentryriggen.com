"use client";

import { useEffect, useRef } from "react";
import CloudInvite from "@/components/account/CloudInvite";
import UpdatePill from "@/components/update/UpdatePill";
import { SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { TEXT } from "./style";

interface NoticesProps {
  /** Null while a round is on: nothing is said. */
  screen: "title" | "nights" | "done" | null;
  /** By the menu or the notebook: both wait behind, and aren't used up. */
  isCovered: boolean;
  isUpdateReady: boolean;
  onUpdate: () => void;
  /** There is something worth keeping. */
  isWorthKeeping: boolean;
  /** How tall the card is, or 0: the title makes room for it. */
  onTall: (px: number) => void;
}

/**
 * Where there is nothing to press: over the name on the title, over the lit
 * house with the nights, and above the words when a round is over. The menu is
 * at the top right of all three, and the way out at the top left.
 */
const PLACE = {
  title:
    "top-[calc(env(safe-area-inset-top)+0.75rem)] max-sm:top-[calc(env(safe-area-inset-top)+4rem)] short:justify-start",
  nights:
    "top-[calc(env(safe-area-inset-top)+5rem)] short:top-[calc(env(safe-area-inset-top)+3.25rem)]",
  done: "top-[calc(env(safe-area-inset-top)+4.25rem)] sm:top-[calc(env(safe-area-inset-top)+0.75rem)] short:left-16 short:justify-start",
};

/** What the site has to say, between rounds and out of the way. */
export default function Notices({
  screen,
  isCovered,
  isUpdateReady,
  onUpdate,
  isWorthKeeping,
  onTall,
}: NoticesProps) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Its own hold on the card: it can be told once more after it has gone.
    const it = card.current;
    if (!it) return;
    const size = new ResizeObserver(() => onTall(it.offsetHeight));
    size.observe(it);
    return () => size.disconnect();
  }, [onTall]);
  // No z-index: the sign-in sheet opens from in here, over everything.
  const place =
    screen && !isCovered
      ? `pointer-events-none absolute inset-x-0 flex justify-center ${TEXT} ${SAFE_SIDES} ${PLACE[screen]}`
      : "hidden";
  return (
    <>
      {/* Kept and only hidden during a round, so Later is for the visit. */}
      <div ref={card} className={place}>
        {isUpdateReady && (
          <UpdatePill
            onUpdate={onUpdate}
            className="contents"
            accentClassName="bg-[#ffb64a] text-[#2c1a16] hover:bg-[#ffc56e] focus-visible:ring-amber-200"
          />
        )}
      </div>
      <div className={place}>
        <CloudInvite
          game="tattletale"
          isInline
          isDue={screen === "nights" && isWorthKeeping && !isUpdateReady}
          message="Sign in to keep your marks on any device."
        />
      </div>
    </>
  );
}
