"use client";

import { useState, useSyncExternalStore } from "react";
import { TIDES_OUT_VERSION } from "@/lib/tides-out/version";

/** The release this device last read about. Not part of the save. */
const KEY = "tides-out:news";

const never = () => () => undefined;

function lastRead(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return TIDES_OUT_VERSION;
  }
}

/** Whether something came out since they last looked; never on a first visit. */
export function useNews(hasPlayed: boolean) {
  const stored = useSyncExternalStore(never, lastRead, () => TIDES_OUT_VERSION);
  const [isRead, setIsRead] = useState(false);
  return {
    hasNews: hasPlayed && !isRead && stored !== TIDES_OUT_VERSION,
    read: () => {
      setIsRead(true);
      try {
        localStorage.setItem(KEY, TIDES_OUT_VERSION);
      } catch {
        // It will say "new" again next time.
      }
    },
  };
}
