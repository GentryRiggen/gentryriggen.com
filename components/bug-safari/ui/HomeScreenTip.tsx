"use client";

import { useSyncExternalStore } from "react";
import Icon from "./icons";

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
      className="flex items-center gap-3 rounded-3xl bg-[#e9f4d8] px-5 py-3 text-base leading-snug font-medium short:col-span-2"
    >
      <Icon id="share" className="size-8 text-[#5fae3a]" />
      <span>
        <strong className="block font-semibold">
          Add it to the Home Screen
        </strong>
        In Safari, tap Share, then Add to Home Screen.
      </span>
    </p>
  );
}
