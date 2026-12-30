"use client";

import { useStore } from "zustand";
import { cannonStore, fireCannons } from "@/lib/shipwreck/cannons/store";
import type { KrakenDefence } from "@/lib/shipwreck/kraken/ships";
import Icon, { type IconName } from "./Icon";
import { BIG_BUTTON } from "./styles";

/** (The Ice Cream Ship's cannons are only for fun.) */
type Defence = KrakenDefence | "sprinkles";

/** What she fights with: the button's picture, its words, and the few that
 *  fit on a phone held upright. */
const WORDS: Record<Defence, { icon: IconName; label: string; short: string }> =
  {
    cannons: { icon: "cannon", label: "Fire the cannons!", short: "Fire!" },
    rockets: { icon: "rocket", label: "Fire the rockets!", short: "Rockets!" },
    sprinkles: {
      icon: "sparkle",
      label: "Fire the sprinkles!",
      short: "Sprinkles!",
    },
    hoses: { icon: "hose", label: "Spray the hoses!", short: "Spray!" },
  };

/**
 * "Fire the cannons!" (the Queen Anne's Revenge), or what a ship has
 * against the kraken: there whenever she can use it, dimmed while she does.
 * It never asks to be pressed.
 */
export default function CannonButton({
  defence = "cannons",
}: {
  defence?: Defence;
}) {
  const isReady = useStore(cannonStore, (s) => s.isReady);
  const isBusy = useStore(cannonStore, (s) => s.isBusy);
  if (!isReady) return null;
  const { icon, label, short } = WORDS[defence];
  return (
    <button
      type="button"
      data-testid="shipwreck-cannons"
      aria-label={label}
      aria-disabled={isBusy}
      onClick={fireCannons}
      className={`${BIG_BUTTON} border border-amber-200/70 bg-amber-600/90 px-6 text-white short:min-h-12 short:px-4 short:text-base dark:bg-amber-600/90 ${
        isBusy ? "opacity-60" : ""
      }`}
    >
      <Icon name={icon} className="size-8 shrink-0 short:size-6" />
      {/* (A phone held upright has three buttons to fit here.) */}
      <span className="whitespace-nowrap max-sm:hidden">{label}</span>
      <span className="whitespace-nowrap sm:hidden">{short}</span>
    </button>
  );
}
