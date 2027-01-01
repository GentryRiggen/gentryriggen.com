import Image from "next/image";
import { coverUrl } from "@/lib/game-kit/covers";
import { CONSOLE_GAMES } from "@/lib/games-console/catalog";
import { GAMES } from "../games";
import type { ShippedRelease } from "../releases";
import { FEATURED_GAME_IDS, GAME_CARDS } from "./games";

interface GameGalleryProps {
  latest: readonly ShippedRelease[];
}

export default function GameGallery({ latest }: GameGalleryProps) {
  const featured = FEATURED_GAME_IDS.flatMap((id) => {
    const game = GAMES.find((g) => g.id === id);
    return game ? [game] : [];
  });
  const more = GAMES.filter((g) => !FEATURED_GAME_IDS.includes(g.id));
  return (
    <>
      <p className="max-w-3xl text-lg leading-relaxed text-term-text">
        I build these with AI agents for my two boys, who are also my QA team.
        Each one is a home-screen app on their iPads, with its own version
        number and a changelog a kid can follow.
      </p>
      <ConsoleLink />
      <ul className="mt-10 grid gap-6 sm:grid-cols-2">
        {featured.map((game) => {
          const card = GAME_CARDS[game.id];
          if (!card) return null;
          const release = latest.find((r) => r.gameId === game.id);
          return (
            <li key={game.id}>
              <a
                href={game.href}
                className="group flex h-full flex-col overflow-hidden rounded-xl border border-term-border bg-term-bg transition duration-300 hover:-translate-y-1 hover:border-term-accent/60 hover:shadow-[0_0_30px_color-mix(in_srgb,var(--term-accent)_20%,transparent)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div className="relative aspect-[8/5] overflow-hidden bg-term-bar">
                  <Image
                    src={card.image}
                    alt=""
                    width={800}
                    height={500}
                    unoptimized
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[11px] text-white backdrop-blur-sm">
                    v{game.version}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-semibold text-term-fg">
                    <span aria-hidden="true">{game.emoji}</span> {game.name}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-term-text">
                    {card.description}
                  </p>
                  {release && (
                    <p className="mt-4 truncate font-mono text-xs text-term-muted">
                      <span className="text-term-ok">✓</span> latest:{" "}
                      {release.title}
                    </p>
                  )}
                  <p className="mt-3 font-semibold text-term-accent">
                    Play{" "}
                    <span
                      aria-hidden="true"
                      className="inline-block transition group-hover:translate-x-1 motion-reduce:transition-none"
                    >
                      →
                    </span>
                  </p>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
      {more.length > 0 && (
        <p className="mt-6 text-sm text-term-muted">
          More games:{" "}
          {more.map((game, i) => (
            <span key={game.id}>
              {i > 0 && " · "}
              <a
                href={game.href}
                className="font-semibold text-term-accent underline-offset-4 hover:underline"
              >
                {game.name}
              </a>
            </span>
          ))}
        </p>
      )}
      <p className="mt-3 text-sm text-term-muted">
        One sign-in keeps every game&apos;s progress on any device:{" "}
        <a
          href="/account"
          className="font-semibold text-term-accent underline-offset-4 hover:underline"
        >
          Account
        </a>
      </p>
    </>
  );
}

/** The way to /games: every game's picture, side by side. */
function ConsoleLink() {
  return (
    <a
      href="/games"
      data-testid="console-link"
      className="group mt-8 block overflow-hidden rounded-xl border border-term-border bg-term-bg transition duration-300 hover:border-term-accent/60 hover:shadow-[0_0_30px_color-mix(in_srgb,var(--term-accent)_20%,transparent)]"
    >
      <span aria-hidden="true" className="flex h-28 gap-0.5 sm:h-40">
        {GAMES.map((game) => (
          <span
            key={game.id}
            className="min-w-0 flex-1 overflow-hidden transition-[flex-grow] duration-500 hover:grow-[3] motion-reduce:transition-none"
          >
            <Image
              src={coverUrl(game.id)}
              alt=""
              width={960}
              height={600}
              unoptimized
              className={`h-full w-full object-cover ${CONSOLE_GAMES[game.id]?.focus ?? ""}`}
            />
          </span>
        ))}
      </span>
      <span className="flex items-center justify-between gap-4 p-5">
        <span className="text-lg font-semibold text-term-fg">
          All {GAMES.length} games on one console
        </span>
        <span className="shrink-0 font-semibold text-term-accent">
          Turn it on{" "}
          <span
            aria-hidden="true"
            className="inline-block transition group-hover:translate-x-1 motion-reduce:transition-none"
          >
            →
          </span>
        </span>
      </span>
    </a>
  );
}
