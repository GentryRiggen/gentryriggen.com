"use client";

import { useState, useSyncExternalStore } from "react";
import { BUG_SAFARI_VERSION } from "@/lib/bug-safari/version";

/** The release this device last read about. Not part of the save. */
const KEY = "bug-safari:news";

const never = () => () => undefined;

function lastRead(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return BUG_SAFARI_VERSION;
  }
}

/** Whether something came out since they last looked; never on a first visit. */
export function useNews(hasPlayed: boolean) {
  const stored = useSyncExternalStore(
    never,
    lastRead,
    () => BUG_SAFARI_VERSION
  );
  const [isRead, setIsRead] = useState(false);
  return {
    hasNews: hasPlayed && !isRead && stored !== BUG_SAFARI_VERSION,
    read: () => {
      setIsRead(true);
      try {
        localStorage.setItem(KEY, BUG_SAFARI_VERSION);
      } catch {
        // It will say "new" again next time.
      }
    },
  };
}
