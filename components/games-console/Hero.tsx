"use client";

import { Dices, Play } from "lucide-react";
import { CONSOLE_GAMES } from "@/lib/games-console/catalog";
import type { Figure } from "@/lib/games-console/progress";
import type { ShelfGame } from "@/lib/games-console/shelf";
import { shortDay } from "@/lib/games-console/weeks";
import { FOCUS } from "./styles";

interface HeroProps {
  game: ShelfGame;
  isPlayed: boolean;
  figures: readonly Figure[];
  /** A plain click on Play; a new-tab click is left to the browser. */
  onPlay: (event: React.MouseEvent) => void;
  onSurprise: () => void;
  /** Say each new game aloud: not while it shows itself off. */
  isSpoken: boolean;
  /** Names flick past too fast to rise into place. */
  isSpinning: boolean;
}

export const figureLabel = (f: Figure): string =>
  f.value === 1 && f.one ? f.one : f.label;

export const figureText = (value: number | string): string =>
  typeof value === "number" ? value.toLocaleString("en-US") : value;

/** "dig a valley" as it starts a line. */
export const sentence = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** The chosen game: its name in its own letters, what it is, and Play. */
export default function Hero({
  game,
  isPlayed,
  figures,
  onPlay,
  onSurprise,
  isSpoken,
  isSpinning,
}: HeroProps) {
  return (
    <section
      aria-label={game.name}
      aria-live={isSpoken ? "polite" : "off"}
      // safe-area-ok: a shade behind the words; GamesConsole pads the page.
      className="relative isolate px-5 pb-5 before:absolute before:inset-x-0 before:-top-20 before:bottom-0 before:-z-10 before:bg-[linear-gradient(to_bottom,transparent,rgba(7,9,12,.7)_38%,#07090c_82%)] sm:px-10 sm:pb-8 sm:before:hidden short:pb-2"
    >
      <div
        key={game.id}
        className={
          isSpinning
            ? ""
            : "animate-[gc-rise_.45s_cubic-bezier(.2,.8,.2,1)_both] motion-reduce:animate-none"
        }
      >
        <h1
          className={`text-balance text-white drop-shadow-[0_2px_18px_rgba(0,0,0,.45)] short:text-5xl ${CONSOLE_GAMES[game.id]?.title ?? "text-6xl font-bold"}`}
        >
          {game.name}
        </h1>
        <p className="mt-3 max-w-[34rem] text-base leading-relaxed text-white/85 max-sm:[@media(max-height:44rem)]:hidden sm:mt-5 sm:text-lg short:hidden">
          {game.description}
        </p>
        {/* No room for all of that (a phone in Safari, or on its side). */}
        <p className="mt-2 hidden max-w-[34rem] text-base leading-snug text-white/90 max-sm:[@media(max-height:44rem)]:block short:block">
          {sentence(game.tagline)}.
        </p>
        {figures.length > 0 && (
          <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-2 short:hidden">
            {figures.map((f) => (
              <div key={f.label} className="flex items-baseline gap-2">
                <dt className="order-2 text-sm text-white/70">
                  {figureLabel(f)}
                </dt>
                <dd className="text-xl font-semibold text-[var(--tint)] tabular-nums">
                  {figureText(f.value)}
                  {f.of !== undefined && (
                    <span className="text-base font-normal text-white/60">
                      {" "}
                      of {f.of}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-3 sm:mt-7 short:mt-3">
        <a
          href={game.href}
          onClick={onPlay}
          data-testid="console-play"
          className={`inline-flex min-h-13 items-center gap-2.5 rounded-full bg-[var(--tint)] px-4.5 text-base font-semibold text-[#0b0d10] transition-transform duration-150 hover:scale-[1.04] active:scale-95 motion-reduce:transition-none sm:px-9 sm:text-lg short:min-h-11 short:text-base ${FOCUS}`}
        >
          <Play aria-hidden="true" className="size-5 fill-current" />
          {isPlayed ? "Continue" : "Play"}
        </a>
        <button
          type="button"
          onClick={onSurprise}
          className={`inline-flex min-h-13 items-center gap-2.5 rounded-full bg-white/12 px-4.5 text-base font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:px-5 sm:text-lg short:min-h-11 short:text-base ${FOCUS}`}
        >
          <Dices aria-hidden="true" className="size-5" />
          <span className="max-[359px]:sr-only">Surprise me</span>
        </button>
        {game.news && (
          <a
            href={`${game.href}/versions`}
            className={`group min-w-0 basis-full rounded-md text-sm leading-snug text-white/75 hover:text-white lg:ml-4 lg:max-w-md lg:basis-auto max-sm:[@media(max-height:44rem)]:hidden short:hidden ${FOCUS}`}
          >
            <span className="text-white/70">
              What&apos;s new, {shortDay(game.latestDay)}
            </span>
            <span className="block truncate font-medium underline-offset-4 group-hover:underline">
              {game.news}
            </span>
          </a>
        )}
      </div>
    </section>
  );
}
