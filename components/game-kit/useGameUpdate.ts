"use client";

import { useCallback, useEffect } from "react";
import { useServiceWorkerUpdate } from "@/components/update/useServiceWorkerUpdate";
import { useStaleChunkRecovery } from "@/components/update/useStaleChunkRecovery";
import { useUpdateCheck } from "@/components/update/useUpdateCheck";
import { GAMES } from "@/components/designs/design1/games";
import { notePlayed } from "@/lib/games-console/played";

interface GameUpdateOptions {
  /** Saves the game; runs before every reload this hook causes. */
  saveNow: () => void;
  /**
   * The game's own release version, its `<GAME>_VERSION` constant (the one
   * its `app/<slug>/version.json` route serves). The card appears only when
   * the deployed version differs, so another game's release never raises it.
   */
  version: string;
  /**
   * True when the game registers its own service worker: the player's tap
   * then lets a waiting worker take over before the page reloads.
   */
  serviceWorker?: boolean;
}

/**
 * The one update mechanism every game uses, with <UpdatePill>:
 *
 * - polls `/<slug>/version.json` (every 60 s while visible, since an idle
 *   iPad fires no visibility events, 846091b7) and reports an update only
 *   when its `version` is not this page's `version`. Every deploy changes the
 *   site's build id, so the build id is never compared: a game is prompted
 *   only for its own releases;
 * - with `serviceWorker`, watches the game's worker so `update` can hand
 *   over to a waiting one. A new worker alone never raises the card;
 * - recovers from a stale chunk after any deploy (a failed chunk load saves
 *   and reloads), so an unprompted game keeps working.
 *
 * It also notes on the device that this game was opened, and at which version,
 * for the games console (/games): Continue, and what is new since.
 * Only for a game on the site's list: Dunno is unlisted, and its parent's page
 * promises to leave nothing behind.
 *
 * `update` is for the player's tap; nothing reloads on its own mid-play
 * except the stale-chunk case, where the page is already broken.
 */
export function useGameUpdate(
  slug: string,
  { saveNow, version, serviceWorker = false }: GameUpdateOptions
): { isUpdateReady: boolean; update: () => void } {
  const versionCheck = useUpdateCheck({
    versionUrl: `/${slug}/version.json`,
    current: version,
  });
  const worker = useServiceWorkerUpdate({
    enabled: serviceWorker && isServiceWorkerActive(),
  });
  useStaleChunkRecovery(saveNow);
  useEffect(() => {
    if (GAMES.some((game) => game.id === slug)) notePlayed(slug, version);
  }, [slug, version]);

  const { applyUpdate } = worker;
  const update = useCallback(() => {
    saveNow();
    applyUpdate();
  }, [saveNow, applyUpdate]);

  return { isUpdateReady: versionCheck.isUpdateReady, update };
}

/** Matches the games' registration rule: real builds only, no e2e. */
function isServiceWorkerActive(): boolean {
  return (
    process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_E2E !== "1"
  );
}
