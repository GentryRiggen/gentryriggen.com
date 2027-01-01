"use client";

import { useEffect, useRef } from "react";
import Cover from "@/components/game-kit/menu/Cover";
import Mark from "./Mark";
import type { ShelfEntry } from "./useShelf";

interface RailProps {
  entries: readonly ShelfEntry[];
  selected: string;
  /** Move the keyboard's focus with the choice (arrow keys). */
  isKeyed: boolean;
  isStill: boolean;
  onSelect: (id: string) => void;
  onLaunch: (id: string) => void;
}

/**
 * The shelf. The first tap on a game shows it, the next one plays it; with
 * the keyboard, being on it shows it and Enter plays it.
 */
export default function Rail({
  entries,
  selected,
  isKeyed,
  isStill,
  onSelect,
  onLaunch,
}: RailProps) {
  const rail = useRef<HTMLUListElement>(null);
  /** What was chosen before this tap: focus arrives first and chooses. */
  const before = useRef(selected);

  useEffect(() => {
    const list = rail.current;
    const tile = list?.querySelector<HTMLElement>(`[data-game="${selected}"]`);
    if (!list || !tile) return;
    if (isKeyed) tile.focus({ preventScroll: true });
    const item = tile.parentElement ?? tile;
    list.scrollTo?.({
      left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2,
      behavior: isStill ? "auto" : "smooth",
    });
  }, [selected, isKeyed, isStill]);

  return (
    <nav aria-label="Games">
      <ul
        ref={rail}
        data-testid="console-rail"
        className="relative flex items-end gap-3 overflow-x-auto scroll-smooth px-5 pt-3 pb-4 [scrollbar-width:none] sm:gap-4 sm:px-10 sm:pb-6 short:pb-2 [&::-webkit-scrollbar]:hidden"
      >
        {entries.map(({ game, isPlayed, mark }) => {
          const isOn = game.id === selected;
          return (
            <li
              key={game.id}
              className={`min-w-0 shrink-0 transition-[width,flex-grow] duration-300 ease-out motion-reduce:transition-none lg:min-w-28 lg:shrink lg:basis-0 ${
                isOn
                  ? "w-40 sm:w-52 lg:grow-[1.75] short:w-32"
                  : "w-28 sm:w-36 lg:grow short:w-24"
              }`}
            >
              <a
                href={game.href}
                data-game={game.id}
                aria-current={isOn ? "true" : undefined}
                onPointerDown={() => {
                  before.current = selected;
                }}
                onFocus={() => {
                  if (!isOn) onSelect(game.id);
                }}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  // detail 0: a key or a screen reader, which means "go".
                  if (event.detail === 0 || before.current === game.id)
                    onLaunch(game.id);
                  else onSelect(game.id);
                }}
                className="group block rounded-2xl outline-none"
              >
                <span
                  className={`relative block overflow-hidden rounded-2xl transition-shadow duration-200 ${
                    isOn
                      ? "shadow-[0_10px_40px_-8px_var(--tint)] ring-[3px] ring-white ring-offset-[3px] ring-offset-[#07090c]"
                      : "ring-1 ring-white/15 group-hover:ring-2 group-hover:ring-white/70"
                  }`}
                >
                  <Cover
                    slug={game.id}
                    className="aspect-[8/5] w-full bg-white/10 object-cover"
                    isEager
                  />
                  {mark && <Mark mark={mark} />}
                </span>
                <span
                  className={`mt-2.5 block truncate text-sm sm:text-[15px] short:mt-1.5 ${
                    isOn ? "font-semibold text-white" : "text-white/75"
                  }`}
                >
                  {game.name}
                  {isPlayed && <span className="sr-only">, played here</span>}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
