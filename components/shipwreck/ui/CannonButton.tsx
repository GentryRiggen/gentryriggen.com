"use client";

import { useStore } from "zustand";
import { cannonStore, fireCannons } from "@/lib/shipwreck/cannons/store";
import Icon from "./Icon";
import { BIG_BUTTON } from "./styles";

/**
 * "Fire the cannons!" (the Queen Anne's Revenge): there whenever enough of
 * her guns are over the water, dimmed while a broadside rolls. It never
 * asks to be pressed.
 */
export default function CannonButton() {
  const isReady = useStore(cannonStore, (s) => s.isReady);
  const isBusy = useStore(cannonStore, (s) => s.isBusy);
  if (!isReady) return null;
  return (
    <button
      type="button"
      data-testid="shipwreck-cannons"
      aria-label="Fire the cannons!"
      aria-disabled={isBusy}
      onClick={fireCannons}
      className={`${BIG_BUTTON} border border-amber-200/70 bg-amber-600/90 px-6 text-white short:min-h-12 short:px-4 short:text-base dark:bg-amber-600/90 ${
        isBusy ? "opacity-60" : ""
      }`}
    >
      <Icon name="cannon" className="size-8 shrink-0 short:size-6" />
      {/* (A phone held upright has three buttons to fit here.) */}
      <span className="whitespace-nowrap max-sm:hidden">Fire the cannons!</span>
      <span className="whitespace-nowrap sm:hidden">Fire!</span>
    </button>
  );
}
