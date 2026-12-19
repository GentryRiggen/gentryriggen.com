"use client";

import { useEffect } from "react";
import type { CloudGame } from "@/lib/account/cloudGame";
import {
  type AccountState,
  addBeforeSignOut,
  checkRequest,
  loadAccount,
  useAccountState,
} from "./accountStore";
import { flushCloudSaves, startCloudSync, syncCloud } from "./cloudSync";

/** While a link is waited for; after that, only on coming back. */
const CHECK_EVERY_MS = 3000;
const CHECK_FOR_MS = 15 * 60_000;
/** How often a game's storage is looked at for something new to put up. */
const LOOK_EVERY_MS = 15_000;

/**
 * The site's account on this page: who is signed in, and a waiting link
 * picked up as soon as it is opened elsewhere. Any page that shows the
 * account uses this (the button, the sheet, the account page).
 */
export function useAccount(): AccountState {
  const state = useAccountState();
  const { request } = state;

  useEffect(() => {
    loadAccount();
    void checkRequest();
    const look = () => {
      if (document.visibilityState === "visible") {
        loadAccount();
        void checkRequest();
      }
    };
    document.addEventListener("visibilitychange", look);
    window.addEventListener("online", look);
    window.addEventListener("pageshow", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("online", look);
      window.removeEventListener("pageshow", look);
    };
  }, []);

  useEffect(() => {
    if (!request) return;
    const until = Date.now() + CHECK_FOR_MS;
    const timer = window.setInterval(() => {
      if (Date.now() > until) window.clearInterval(timer);
      else if (document.visibilityState === "visible") void checkRequest();
    }, CHECK_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [request]);

  return state;
}

export interface CloudSaveOptions {
  /**
   * False while this tab may not speak for the device's game (another tab
   * holds the game's tab lock). Default: always.
   */
  isPlaying?: boolean;
  /**
   * Replaces the game being played with what storage now holds, after the
   * account's game was taken. Default: reload the page.
   */
  reload?: () => void;
}

/**
 * Keeps `game` on this device and in the account the same while this page
 * plays it: when it opens or comes back, a few seconds after a change, and
 * as it is hidden. Signed out, it does nothing.
 */
export function useCloudSave(
  game: CloudGame,
  { isPlaying = true, reload }: CloudSaveOptions = {}
): AccountState {
  const state = useAccount();
  const uid = state.session?.uid ?? null;
  const { slug } = game;

  useEffect(() => {
    if (!isPlaying) return;
    const stop = startCloudSync(game, {
      isPlaying: () => isPlaying,
      ...(reload ? { reload } : {}),
    });
    const stopFlush = addBeforeSignOut(flushCloudSaves);
    const look = () => {
      if (document.visibilityState === "visible") void syncCloud(slug, "open");
      // After the game's own save as it hides.
      else window.setTimeout(() => void syncCloud(slug, "leave"), 0);
    };
    const leave = () => void syncCloud(slug, "leave");
    const online = () => void syncCloud(slug, "open");
    document.addEventListener("visibilitychange", look);
    window.addEventListener("pagehide", leave);
    window.addEventListener("online", online);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible")
        void syncCloud(slug, "change");
    }, LOOK_EVERY_MS);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("online", online);
      stopFlush();
      stop();
    };
    // The game is a module constant; `reload` is read once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, slug]);

  useEffect(() => {
    if (isPlaying && uid) void syncCloud(slug, "open");
  }, [isPlaying, uid, slug]);

  return state;
}
