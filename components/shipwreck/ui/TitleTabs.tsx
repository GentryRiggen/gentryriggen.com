"use client";

import { SAFE_BOTTOM } from "@/lib/game-kit/safeArea";
import Icon, { type IconName } from "./Icon";
import { FOCUS } from "./styles";

/**
 * The start screen's three places: the ships and what happens to them, the
 * other games, and what the player has collected.
 */
export type TitleTab = "ships" | "games" | "things";

const TABS: readonly { id: TitleTab; word: string; icon: IconName }[] = [
  { id: "ships", word: "Ships", icon: "boat" },
  { id: "games", word: "Games", icon: "duck" },
  { id: "things", word: "My things", icon: "sticker" },
];

interface TitleTabsProps {
  tab: TitleTab;
  onTab: (tab: TitleTab) => void;
}

/** Along the bottom of an upright screen; in the top bar of one on its side
 *  (`lg`, or `short`, a phone), where height is dear. */
export default function TitleTabs({ tab, onTab }: TitleTabsProps) {
  return (
    <nav
      aria-label="Places"
      data-testid="shipwreck-tabs"
      className={`pointer-events-auto z-10 grid shrink-0 grid-cols-3 gap-1.5 border-t border-white/15 bg-slate-950 px-3 pt-2 ${SAFE_BOTTOM} lg:absolute lg:left-1/2 lg:top-[max(0.75rem,env(safe-area-inset-top))] lg:-translate-x-1/2 lg:border-0 lg:p-0 short:absolute short:left-1/2 short:top-[max(0.375rem,env(safe-area-inset-top))] short:-translate-x-1/2 short:border-0 short:p-0`}
    >
      {TABS.map(({ id, word, icon }) => (
        <button
          key={id}
          type="button"
          aria-current={tab === id ? "page" : undefined}
          data-testid={`shipwreck-tab-${id}`}
          onClick={() => onTab(id)}
          className={`flex min-h-12 touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-xl px-2 text-base font-bold active:scale-95 motion-reduce:active:scale-100 sm:min-h-14 sm:text-lg lg:min-h-12 lg:px-5 short:min-h-12 short:px-3 short:text-sm ${
            tab === id
              ? "bg-sky-300 text-slate-950"
              : "text-slate-300 hover:bg-white/10"
          } ${FOCUS}`}
        >
          <Icon name={icon} className="size-6 shrink-0 short:size-5" />
          {word}
        </button>
      ))}
    </nav>
  );
}
