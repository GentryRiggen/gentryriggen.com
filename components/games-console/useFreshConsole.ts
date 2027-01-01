"use client";

import { useEffect } from "react";
import { useStaleChunkRecovery } from "@/components/update/useStaleChunkRecovery";
import { useUpdateCheck } from "@/components/update/useUpdateCheck";
import { CONSOLE_VERSION } from "@/lib/games-console/version";

const KEY = "gr:console:fresh";
/** One try per this long: an old page from a cache must never loop. */
const AGAIN_MS = 10 * 60_000;

const nothingToSave = () => {};

/**
 * A console left open, or pinned to a home screen, reloads itself when any
 * game has had a release. There is nothing here to lose, so it doesn't ask;
 * it only waits while the player is in the middle of something.
 */
export function useFreshConsole(isBusy: boolean): void {
  const { isUpdateReady } = useUpdateCheck({
    versionUrl: "/games/version.json",
    current: CONSOLE_VERSION,
  });
  useStaleChunkRecovery(nothingToSave);
  useEffect(() => {
    if (!isUpdateReady || isBusy) return;
    try {
      const last = Number(sessionStorage.getItem(KEY));
      if (Date.now() - last < AGAIN_MS) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      return;
    }
    window.location.reload();
  }, [isUpdateReady, isBusy]);
}
