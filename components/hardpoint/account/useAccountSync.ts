"use client";

import { useEffect } from "react";
import type { SaveData } from "@/lib/hardpoint/save";
import type { Duels } from "@/lib/hardpoint/duel/record";
import {
  adoptHardpointSave,
  hardpointSaveText,
  hearOfDamage,
} from "../useHardpointSave";
import {
  adoptKept,
  checkRequest,
  keptNow,
  loadAccount,
  setDevice,
  syncAccount,
  useAccount,
} from "./accountStore";

/** Let a change settle before it goes up. */
const SETTLE_MS = 3000;
/** Battle moves don't re-render the page, so look now and then as well. */
const LOOK_EVERY_MS = 20_000;
/** While a link is waited for; after that, only on coming back. */
const CHECK_EVERY_MS = 3000;
const CHECK_FOR_MS = 15 * 60_000;

/**
 * Keeps the game here and the game online the same while this tab plays
 * (`isPlaying`: the save is read and no other tab has it).
 */
export function useAccountSync(
  isPlaying: boolean,
  save: SaveData,
  duels: Duels
): void {
  const { account, request } = useAccount();
  const uid = account?.uid;

  useEffect(() => {
    if (!isPlaying) return;
    setDevice({
      read: () => keptNow(hardpointSaveText()),
      adopt: (kept) => adoptKept(kept, adoptHardpointSave),
      wasDamaged: hearOfDamage,
    });
    loadAccount();
    syncAccount("open");
    void checkRequest();
    const look = () => {
      if (document.visibilityState === "visible") {
        syncAccount("open");
        void checkRequest();
      } else {
        syncAccount("leave");
      }
    };
    document.addEventListener("visibilitychange", look);
    window.addEventListener("online", look);
    return () => {
      window.removeEventListener("online", look);
      document.removeEventListener("visibilitychange", look);
      setDevice(null);
    };
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying || !uid) return;
    const timer = window.setTimeout(() => syncAccount("change"), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [isPlaying, uid, save, duels]);

  useEffect(() => {
    if (!isPlaying || !uid) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") syncAccount("change");
    }, LOOK_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, uid]);

  useEffect(() => {
    if (!isPlaying || !request) return;
    const until = Date.now() + CHECK_FOR_MS;
    const timer = window.setInterval(() => {
      if (Date.now() > until) window.clearInterval(timer);
      else if (document.visibilityState === "visible") void checkRequest();
    }, CHECK_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, request]);
}
