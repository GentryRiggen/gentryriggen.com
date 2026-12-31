"use client";

import { useRef, useState } from "react";
import type { HoldEnd } from "./ui/HoldCards";
import type { Item } from "./ui/News";

const NEWS_MS = 3600;
/** How long the plate that says where to go next hangs there. */
const OFFER_MS = 25_000;
/** A look at the wet town before the card. */
const END_MS = 1400;

/** The plates that come by themselves, and most of them go so too. */
export function useNotices() {
  const [news, setNews] = useState<(Item & { n: number }) | null>(null);
  const [isAwake, setIsAwake] = useState(false);
  const [end, setEnd] = useState<HoldEnd | null>(null);
  const count = useRef(0);
  const newsTimer = useRef(0);
  const cardTimer = useRef(0);
  const later = (ms: number, work: () => void) => {
    window.clearTimeout(cardTimer.current);
    cardTimer.current = window.setTimeout(work, ms);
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
    showEnd: (card: HoldEnd, onShown: () => void) =>
      later(END_MS, () => {
        setEnd(card);
        onShown();
      }),
    clear: () => {
      window.clearTimeout(newsTimer.current);
      window.clearTimeout(cardTimer.current);
      setNews(null);
      setIsAwake(false);
      setEnd(null);
    },
  };
}
