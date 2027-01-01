"use client";

import { useEffect, useRef, useState } from "react";
import type { Drops, Rank } from "@/lib/floodgate/types";
import type { Grew, Item } from "./ui/hud/NewsLine";

/** As long as `fg-news`, `fg-news-long` and `fg-rank` in globals.css. */
const NEWS_MS = 3200;
const LONG_MS = 5200;
const RANK_MS = 4600;
/** A milestone with no news before it waits for the first of its buildings. */
const RANK_AFTER_MS = 1000;
/** How long the bar that says where to go next stays. */
const OFFER_MS = 25_000;
/** A look at what happened before the bar comes. */
const END_MS = 1400;
/** What a villager says, written. */
const SAID_MS = 2600;
/** More than this waiting, and what is only asked for goes unsaid. */
const MOST_WAITING = 3;

/** What a dare or a flood held has done for the town. */
export interface TownGain {
  readonly name: string;
  readonly more: number;
  /** A milestone it got past. */
  readonly rank: Rank | null;
}
export type End = { readonly town?: TownGain } & (
  | {
      readonly kind: "hold";
      readonly held: number;
      readonly best: number;
      readonly isBest: boolean;
    }
  | { readonly kind: "won"; readonly swipes: number; readonly drops: Drops }
  | { readonly kind: "lost"; readonly why: string }
);

const lasts = (item: Item): number => {
  if (item.kind === "rank") return RANK_MS;
  return item.kind === "wish" || item.grew ? LONG_MS : NEWS_MS;
};

/** The lines and bars that come by themselves; most of them go so too. */
export function useNotices() {
  const [news, setNews] = useState<(Item & { n: number }) | null>(null);
  const [isAwake, setIsAwake] = useState(false);
  const [end, setEnd] = useState<End | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const count = useRef(0);
  const queue = useRef<Item[]>([]);
  /** The bar for after the last place comes when all the news is out. */
  const isOffering = useRef(false);
  const newsTimer = useRef(0);
  const barTimer = useRef(0);
  const saidTimer = useRef(0);
  const later = (ms: number, work: () => void) => {
    window.clearTimeout(barTimer.current);
    barTimer.current = window.setTimeout(work, ms);
  };

  /** One at a time: the next as soon as the one before has gone. */
  const next = () => {
    newsTimer.current = 0;
    const [first] = queue.current;
    if (!first) {
      setNews(null);
      if (!isOffering.current) return;
      isOffering.current = false;
      setIsAwake(true);
      later(OFFER_MS, () => setIsAwake(false));
      return;
    }
    queue.current.shift();
    count.current += 1;
    setNews({ ...first, n: count.current });
    newsTimer.current = window.setTimeout(next, lasts(first));
  };
  /** What belongs to it (`grew`) is told in the same breath: a moment later. */
  const start = (ms = 0) => {
    if (!newsTimer.current) newsTimer.current = window.setTimeout(next, ms);
  };
  useEffect(
    () => () => {
      for (const timer of [newsTimer, barTimer, saidTimer])
        window.clearTimeout(timer.current);
    },
    []
  );

  return {
    news,
    isAwake,
    end,
    said,
    tell: (item: Item) => {
      if (queue.current.length >= MOST_WAITING)
        queue.current = queue.current.filter((one) => one.kind !== "wish");
      queue.current.push(item);
      start(item.kind === "rank" ? RANK_AFTER_MS : 0);
    },
    /** What the last thing told has done for the town. */
    grew: (grew: Grew) => {
      const last = queue.current.pop();
      if (!last) return;
      const isOf = last.kind !== "wish" && last.kind !== "rank";
      queue.current.push(isOf ? { ...last, grew } : last);
    },
    /** Once all the news of the last place has gone. */
    offerNext: () => {
      isOffering.current = true;
      start();
    },
    stay: () => setIsAwake(false),
    /** Written where the narrator's words are, and not spoken. */
    say: (line: string) => {
      setSaid(line);
      window.clearTimeout(saidTimer.current);
      saidTimer.current = window.setTimeout(() => setSaid(null), SAID_MS);
    },
    showEnd: (what: End, onShown?: () => void) =>
      later(END_MS, () => {
        setEnd(what);
        onShown?.();
      }),
    clear: () => {
      for (const timer of [newsTimer, barTimer, saidTimer]) {
        window.clearTimeout(timer.current);
        timer.current = 0;
      }
      queue.current = [];
      isOffering.current = false;
      setNews(null);
      setIsAwake(false);
      setEnd(null);
      setSaid(null);
    },
  };
}
