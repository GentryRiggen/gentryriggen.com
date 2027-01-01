"use client";

import { useMemo, useSyncExternalStore } from "react";
import { markOf, orderShelf } from "@/lib/games-console/order";
import {
  PLAYED_KEY,
  parsePlayed,
  type Played,
  type PlayedMap,
} from "@/lib/games-console/played";
import { hasSave } from "@/lib/games-console/progress";
import type { ShelfGame } from "@/lib/games-console/shelf";

const DAY_MS = 86_400_000;

interface Device {
  day: number;
  played: PlayedMap;
}

/** What this device says, as text so it only changes when it really does. */
function readDevice(shelf: readonly ShelfGame[]): string {
  const day = Math.floor(Date.now() / DAY_MS);
  try {
    const noted = parsePlayed(localStorage.getItem(PLAYED_KEY));
    const played: Record<string, Played> = {};
    for (const { id } of shelf) {
      if (noted[id]) played[id] = noted[id];
      // Played before the console kept count.
      else if (hasSave(id, localStorage)) played[id] = { at: 0, version: null };
    }
    return JSON.stringify({ day, played });
  } catch {
    return JSON.stringify({ day, played: {} });
  }
}

function subscribe(notify: () => void): () => void {
  window.addEventListener("storage", notify);
  window.addEventListener("pageshow", notify);
  document.addEventListener("visibilitychange", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("pageshow", notify);
    document.removeEventListener("visibilitychange", notify);
  };
}

export interface ShelfEntry {
  game: ShelfGame;
  isPlayed: boolean;
  mark: "New" | "Updated" | null;
}

/** The shelf in this player's order, with its marks. */
export function useShelf(shelf: readonly ShelfGame[]): {
  entries: ShelfEntry[];
  hasPlayed: boolean;
} {
  const text = useSyncExternalStore(
    subscribe,
    () => readDevice(shelf),
    () => ""
  );
  return useMemo(() => {
    const device = text ? (JSON.parse(text) as Device) : null;
    const played = device?.played ?? {};
    return {
      entries: orderShelf(shelf, played).map((game) => ({
        game,
        isPlayed: played[game.id] !== undefined,
        mark: device
          ? markOf(game, played[game.id], device.day * DAY_MS)
          : null,
      })),
      hasPlayed: Object.keys(played).length > 0,
    };
  }, [shelf, text]);
}
