"use client";

import { useEffect, useState } from "react";
import {
  fetchDuelDecks,
  removeDuelDeck,
  type AdminDuelDeck,
} from "@/lib/firebase/client";
import { CALLSIGNS } from "@/lib/hardpoint/duel/callsigns";
import { rankName } from "@/lib/hardpoint/ranked/ranks";

const dangerClass =
  "rounded-md border px-2 py-1 disabled:opacity-50 border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950";

/**
 * Decks shared for Hardpoint duels: the latest changed, to take down or to
 * ban. What a deck says was written by a player, so it is shown as text.
 */
export default function DuelDeckAdmin() {
  const [decks, setDecks] = useState<AdminDuelDeck[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    fetchDuelDecks()
      .then((rows) => {
        if (!isCancelled) setDecks(rows);
      })
      .catch(() => {
        if (!isCancelled) setError("Couldn't load the shared decks.");
      });
    return () => {
      isCancelled = true;
    };
  }, []);

  const nameOf = (deck: AdminDuelDeck) =>
    CALLSIGNS[deck.callsign] ?? "Unknown callsign";

  const handleRemove = async (deck: AdminDuelDeck, isBanned: boolean) => {
    const message = isBanned
      ? `Ban ${nameOf(deck)}? Their deck is deleted and they can't share again.`
      : `Delete ${nameOf(deck)}'s deck? It comes back if they change their deck while sharing is on.`;
    if (!window.confirm(message)) return;
    setBusy(true);
    setError(null);
    try {
      await removeDuelDeck(deck.id, isBanned);
      setDecks((rows) => rows?.filter((r) => r.id !== deck.id) ?? null);
    } catch {
      setError("Couldn't save that change.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby="duel-deck-admin"
      className="rounded-lg border border-gray-200 p-4 dark:border-gray-800"
    >
      <h2
        id="duel-deck-admin"
        className="text-sm font-medium text-gray-600 dark:text-gray-400"
      >
        Hardpoint shared decks
      </h2>
      {error && (
        <p role="alert" className="mt-2 text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {!decks && !error && (
        <p className="mt-2 text-gray-600 dark:text-gray-400">Loading…</p>
      )}
      {decks?.length === 0 && (
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          No shared decks yet.
        </p>
      )}
      {decks && decks.length > 0 && (
        <ul className="mt-2 divide-y divide-gray-200 dark:divide-gray-800">
          {decks.map((deck) => (
            <li
              key={deck.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm"
            >
              <span className="min-w-0 flex-1 truncate font-medium text-gray-900 dark:text-gray-100">
                {nameOf(deck)}
              </span>
              <span>{deck.faction}</span>
              <span>{rankName(deck.rank)}</span>
              <span className="text-gray-600 dark:text-gray-400">
                {deck.day}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRemove(deck, false)}
                className={dangerClass}
              >
                Delete
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRemove(deck, true)}
                className={dangerClass}
              >
                Delete and ban
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
