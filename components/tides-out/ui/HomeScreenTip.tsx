"use client";

import { Share } from "lucide-react";
import { useSyncExternalStore } from "react";

/** On an iPhone or iPad, and not opened from the Home Screen already. */
function canBeAdded(): boolean {
  const { userAgent, platform, maxTouchPoints } = window.navigator;
  // An iPad says it is a Mac; only its touch screen gives it away.
  const isApple =
    /iPhone|iPad|iPod/.test(userAgent) ||
    (platform === "MacIntel" && maxTouchPoints > 1);
  const isAdded =
    (window.navigator as { standalone?: boolean }).standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches;
  return isApple && !isAdded;
}
const never = () => () => {};

/** For a parent: how to make it an app on the iPad. No web page can do it. */
export default function HomeScreenTip() {
  const isShown = useSyncExternalStore(never, canBeAdded, () => false);
  if (!isShown) return null;
  return (
    <p
      data-testid="home-screen-tip"
      className="flex items-center gap-3 border-y-4 border-[#12343b] bg-[#d8f0ec] px-4 py-3 text-base leading-snug"
    >
      <Share
        className="size-8 shrink-0 text-[#d8430c]"
        strokeWidth={2.5}
        aria-hidden="true"
      />
      <span>
        <strong className="block">Add it to the Home Screen</strong>
        In Safari, tap Share, then Add to Home Screen.
      </span>
    </p>
  );
}
