"use client";

import { useRef, useState } from "react";
import type { Drops } from "@/lib/floodgate/types";
import type { Item } from "./ui/hud/NewsLine";

/** As long as `fg-news` in globals.css. */
const NEWS_MS = 3200;
/** How long the bar that says where to go next stays. */
const OFFER_MS = 25_000;
/** A look at what happened before the bar comes. */
const END_MS = 1400;

export type End =
  | {
      readonly kind: "hold";
      readonly held: number;
      readonly best: number;
      readonly isBest: boolean;
    }
  | { readonly kind: "won"; readonly swipes: number; readonly drops: Drops }
  | { readonly kind: "lost"; readonly why: string };

/** The lines and bars that come by themselves; most of them go so too. */
export function useNotices() {
  const [news, setNews] = useState<(Item & { n: number }) | null>(null);
  const [isAwake, setIsAwake] = useState(false);
  const [end, setEnd] = useState<End | null>(null);
  const count = useRef(0);
  const newsTimer = useRef(0);
  const barTimer = useRef(0);
  const later = (ms: number, work: () => void) => {
    window.clearTimeout(barTimer.current);
    barTimer.current = window.setTimeout(work, ms);
  };
  return {
    news,
    isAwake,
    end,
    tell: (item: Item) => {
      count.current += 1;
      setNews({ ...item, n: count.current });
      window.clearTimeout(newsTimer.current);
      newsTimer.current = window.setTimeout(() => setNews(null), NEWS_MS);
    },
    /** Once the news of the last place has gone. */
    offerNext: () =>
      later(NEWS_MS, () => {
        setIsAwake(true);
        later(OFFER_MS, () => setIsAwake(false));
      }),
    stay: () => setIsAwake(false),
    showEnd: (what: End, onShown?: () => void) =>
      later(END_MS, () => {
        setEnd(what);
        onShown?.();
      }),
    clear: () => {
      window.clearTimeout(newsTimer.current);
      window.clearTimeout(barTimer.current);
      setNews(null);
      setIsAwake(false);
      setEnd(null);
    },
  };
}
