"use client";

import { useEffect } from "react";
import { CONSOLE_GAMES } from "@/lib/games-console/catalog";
import type { ShelfGame } from "@/lib/games-console/shelf";

interface LaunchProps {
  game: ShelfGame;
  onGiveUp: () => void;
}

/** Until the curtain has closed. */
export const LAUNCH_MS = 780;
/** If the game never comes (no network), the console comes back. */
const GIVE_UP_MS = 9000;

/** The game's light floods the screen, then its name alone, then the game. */
export default function Launch({ game, onGiveUp }: LaunchProps) {
  const { href } = game;
  useEffect(() => {
    const go = window.setTimeout(() => window.location.assign(href), LAUNCH_MS);
    const back = window.setTimeout(onGiveUp, GIVE_UP_MS);
    return () => {
      window.clearTimeout(go);
      window.clearTimeout(back);
    };
  }, [href, onGiveUp]);

  return (
    <div
      role="status"
      data-testid="console-launch"
      className="fixed inset-0 z-50 flex items-center justify-center pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="absolute inset-0 animate-[gc-iris_.5s_cubic-bezier(.5,0,.3,1)_both] bg-[var(--tint)]" />
      <div className="absolute inset-0 animate-[gc-iris_.5s_cubic-bezier(.5,0,.3,1)_.16s_both] bg-[#07090c]" />
      <p
        className={`relative animate-[gc-rise_.4s_cubic-bezier(.2,.8,.2,1)_.34s_both] px-6 text-center text-balance text-white ${CONSOLE_GAMES[game.id]?.title ?? "text-6xl font-bold"}`}
      >
        <span className="sr-only">Starting </span>
        {game.name}
      </p>
    </div>
  );
}
