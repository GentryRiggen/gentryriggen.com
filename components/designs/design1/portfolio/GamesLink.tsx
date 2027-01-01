"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { coverUrl } from "@/lib/game-kit/covers";
import { CONSOLE_GAMES } from "@/lib/games-console/catalog";
import { GAMES } from "../games";
import type { ShippedRelease } from "../releases";
import { TEXT_LINK } from "./styles";

interface GamesLinkProps {
  latest?: ShippedRelease;
}

/** How long each game's picture is up. */
const SHOW_MS = 3200;

/**
 * The way to /games: a small one of it, showing the games off one by one.
 * All of it is one link. Dark in both themes, like the page it opens.
 */
export default function GamesLink({ latest }: GamesLinkProps) {
  const isStill = usePrefersReducedMotion();
  const [at, setAt] = useState(0);
  const showNext = useEffectEvent(() => {
    if (document.visibilityState === "visible")
      setAt((now) => (now + 1) % GAMES.length);
  });
  useEffect(() => {
    if (isStill) return;
    const timer = window.setInterval(() => showNext(), SHOW_MS);
    return () => window.clearInterval(timer);
  }, [isStill]);
  const game = GAMES[at];

  return (
    <section aria-label="Games" className="mx-auto max-w-6xl px-3 sm:px-8">
      <a
        href="/games"
        data-testid="games-link"
        className={`group relative isolate flex flex-col overflow-hidden rounded-3xl bg-[#07090c] text-white shadow-[0_24px_60px_-28px_var(--tint)] ring-1 ring-black/10 transition-shadow duration-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-term-accent dark:ring-white/15 sm:min-h-[30rem] sm:justify-end ${CONSOLE_GAMES[game.id]?.tint ?? ""}`}
      >
        <span
          aria-hidden="true"
          className="relative -z-10 block aspect-[8/6] w-full sm:absolute sm:inset-0 sm:aspect-auto"
        >
          {GAMES.map(({ id }, i) => (
            <Image
              key={id}
              src={coverUrl(id)}
              alt=""
              width={960}
              height={600}
              unoptimized
              className={`absolute inset-0 size-full object-cover transition-[opacity,scale] duration-1000 motion-reduce:transition-none ${CONSOLE_GAMES[id]?.focus ?? ""} ${i === at ? "scale-100 opacity-100" : "scale-105 opacity-0"}`}
            />
          ))}
          <span className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_45%,#07090c_100%)] sm:bg-[linear-gradient(to_bottom,transparent_30%,rgba(7,9,12,.94)_100%),linear-gradient(75deg,rgba(7,9,12,.85)_0%,transparent_60%)]" />
        </span>

        <span className="-mt-12 block px-5 pb-5 sm:mt-0 sm:px-8 sm:pb-8">
          <span className="block text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
            All my games in one place
          </span>
          <span className="mt-2 block max-w-md text-base leading-relaxed text-white/80 sm:text-lg">
            {GAMES.length} of them, free in your browser.
          </span>
          <span className="mt-5 flex flex-col gap-5 sm:mt-7 sm:items-start lg:flex-row-reverse lg:items-end lg:justify-between">
            <span aria-hidden="true" className="flex gap-1.5 sm:gap-2">
              {GAMES.map(({ id }, i) => (
                <span
                  key={id}
                  className={`relative aspect-square min-w-0 flex-1 overflow-hidden rounded-lg transition-[box-shadow,opacity] duration-500 sm:size-12 sm:flex-none sm:rounded-xl ${i === at ? "shadow-[0_0_0_2px_#07090c,0_0_0_4px_#fff]" : "opacity-65"}`}
                >
                  <Image
                    src={coverUrl(id)}
                    alt=""
                    width={960}
                    height={600}
                    unoptimized
                    className={`size-full object-cover ${CONSOLE_GAMES[id]?.focus ?? ""}`}
                  />
                </span>
              ))}
            </span>
            <span className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-white px-8 text-lg font-semibold text-[#0b0d10] transition-transform duration-200 group-hover:scale-[1.03] group-active:scale-95 motion-reduce:transition-none sm:shrink-0">
              Pick a game
              <span
                aria-hidden="true"
                className="inline-block transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
              >
                →
              </span>
            </span>
          </span>
        </span>
      </a>
      <p className="mt-5 px-2 leading-relaxed text-term-muted sm:px-0">
        {latest && (
          <>
            Just shipped:{" "}
            <a href={latest.href} className={TEXT_LINK}>
              {latest.gameName}, {latest.title}
            </a>
            .{" "}
          </>
        )}
        <a href="/account" className={TEXT_LINK}>
          One sign-in
        </a>{" "}
        keeps your games on every device.
      </p>
    </section>
  );
}
