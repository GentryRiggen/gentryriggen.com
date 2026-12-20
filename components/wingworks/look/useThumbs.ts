"use client";

import { useSyncExternalStore } from "react";
import { onThumbs, thumbsVersion } from "./partThumbs";

/** Re-renders when new part or plane pictures are ready. */
export default function useThumbs(): number {
  return useSyncExternalStore(onThumbs, thumbsVersion, () => 0);
}
