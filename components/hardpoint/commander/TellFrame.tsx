import type { ReactNode } from "react";
import type { Gesture } from "@/lib/hardpoint/commander/tells";
import type { ShownTell, TellPace } from "./useTell";

interface TellFrameProps {
  tell: ShownTell | null;
  /** The framed portrait. */
  children: ReactNode;
}

/** The movements, in app/globals.css (reduced motion: light only). */
const GESTURE_CLASS: Readonly<Record<Gesture, string>> = {
  leanIn: "hp-tell hp-tell-lean-in",
  leanBack: "hp-tell hp-tell-lean-back",
  aside: "hp-tell hp-tell-aside",
  chinUp: "hp-tell hp-tell-chin-up",
  duck: "hp-tell hp-tell-duck",
  tilt: "hp-tell hp-tell-tilt",
  nod: "hp-tell hp-tell-nod",
  twitch: "hp-tell hp-tell-twitch",
  still: "hp-tell hp-tell-still",
  flicker: "hp-tell hp-tell-flicker",
};

/** `TELL_MS[pace].move` (./useTell.ts). */
const PACE_CLASS: Readonly<Record<TellPace, string>> = {
  normal: "[--hp-tell:1000ms]",
  quick: "[--hp-tell:640ms]",
  fast: "[--hp-tell:380ms]",
};

/**
 * Moves a commander's framed portrait for a tell (0.27.0), from outside:
 * the portrait itself is never touched. A fake's second movement plays on
 * the inner frame, once the first is over. No key: a remount would replay
 * the face's own bump.
 */
export default function TellFrame({ tell, children }: TellFrameProps) {
  return (
    <span
      className={`absolute inset-0 block ${
        tell ? `${PACE_CLASS[tell.pace]} ${GESTURE_CLASS[tell.gesture]}` : ""
      }`}
    >
      <span
        className={`absolute inset-0 block ${
          tell?.flourish ? `hp-tell-after ${GESTURE_CLASS[tell.flourish]}` : ""
        }`}
      >
        {children}
      </span>
    </span>
  );
}
