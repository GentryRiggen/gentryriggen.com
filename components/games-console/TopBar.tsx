"use client";

import { CircleUserRound, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import HouseMark from "@/components/game-kit/menu/HouseMark";
import { consoleSound } from "./consoleSound";
import { FOCUS, ROUND } from "./styles";

export const TABS = [
  { id: "home", label: "Home" },
  { id: "all", label: "All games" },
  { id: "stats", label: "Stats" },
] as const;

export type TabId = (typeof TABS)[number]["id"];

interface TopBarProps {
  tab: TabId;
  onTab: (tab: TabId) => void;
  onSound: (isOn: boolean) => void;
}

function subscribeClock(notify: () => void): () => void {
  const timer = window.setInterval(notify, 5000);
  return () => window.clearInterval(timer);
}

const clockNow = () =>
  new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function TopBar({ tab, onTab, onSound }: TopBarProps) {
  const isSoundOn = consoleSound.useValue();
  const clock = useSyncExternalStore(subscribeClock, clockNow, () => "");
  return (
    <header className="flex items-center gap-1 px-2 py-2 min-[375px]:gap-2 min-[375px]:px-3 sm:gap-4 sm:px-8 sm:py-4">
      <Link href="/" aria-label="gentryriggen.com" className={ROUND}>
        <HouseMark className="size-7" />
      </Link>
      <nav aria-label="Console" className="flex min-w-0 flex-1 sm:gap-2">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? "page" : undefined}
            onClick={() => onTab(id)}
            className={`relative min-h-11 rounded-md px-2 text-[15px] font-medium min-[375px]:px-2.5 whitespace-nowrap transition-colors sm:px-4 sm:text-lg ${FOCUS} ${
              tab === id
                ? "text-white after:absolute after:inset-x-2 after:bottom-1 min-[375px]:after:inset-x-2.5 after:h-[3px] after:rounded-full after:bg-[var(--tint)] sm:after:inset-x-4"
                : "text-white/80 hover:text-white sm:text-white/70"
            }`}
          >
            {id === "all" ? (
              <>
                <span className="max-sm:sr-only">All </span>
                <span className="max-sm:capitalize">games</span>
              </>
            ) : (
              label
            )}
          </button>
        ))}
      </nav>
      <button
        type="button"
        role="switch"
        aria-checked={isSoundOn}
        aria-label="Sound"
        onClick={() => onSound(!isSoundOn)}
        className={ROUND}
      >
        {isSoundOn ? (
          <Volume2 aria-hidden="true" className="size-5" />
        ) : (
          <VolumeX aria-hidden="true" className="size-5" />
        )}
      </button>
      <Link href="/account" aria-label="Account" className={ROUND}>
        <CircleUserRound aria-hidden="true" className="size-5" />
      </Link>
      <time className="hidden min-w-20 text-right text-lg text-white/85 tabular-nums sm:block">
        {clock}
      </time>
    </header>
  );
}
