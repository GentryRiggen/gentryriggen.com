"use client";

import { useEffect } from "react";
import { flushRecords, holdRecords } from "@/lib/hardpoint/telemetry/report";

/** Long enough after the game opens, or a battle ends, to be out of the way. */
const SETTLE_MS = 8_000;
/** Between one few and the next, while they go through. */
const NEXT_MS = 20_000;

/**
 * Sends the battle records a lost signal left waiting (0.95.0): a few when
 * the game opens, when the signal or the player comes back and after a
 * battle, and never while one is being played (`isIdle` false then, or while
 * another tab plays). A battle's own record goes as it ends (`reportBattle`).
 */
export function useWaitingRecords(isIdle: boolean): void {
  useEffect(() => {
    holdRecords(!isIdle);
    if (!isIdle) return;
    let timer = 0;
    let isOver = false;
    const plan = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        const isMore = await flushRecords();
        if (isMore && !isOver) plan(NEXT_MS);
      }, ms);
    };
    const soon = () => plan(SETTLE_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") soon();
    };
    soon();
    window.addEventListener("online", soon);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      isOver = true;
      window.clearTimeout(timer);
      window.removeEventListener("online", soon);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isIdle]);
}
