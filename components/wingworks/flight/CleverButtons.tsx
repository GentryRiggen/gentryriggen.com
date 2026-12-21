"use client";

import { useEffect, useRef } from "react";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import type { CleverKind } from "@/lib/wingworks/parts/catalog";
import Icon, { type IconName } from "../look/icons";
import { PART_LABEL } from "../look/labels";
import { GLASS } from "../look/palette";
import type { CleverView } from "./cleverView";

/** The kinds with a button, in order (floats work by themselves). */
const WITH_BUTTON: readonly CleverKind[] = ["balloon", "booster", "parachute"];

/** Each button's colour: the part's own accent. */
const DISC: Record<Exclude<CleverKind, "floats">, string> = {
  balloon: "bg-[#ff7a3d] text-white",
  booster: "bg-[#2f7fd8] text-white",
  parachute: "bg-[#1fa6a0] text-white",
};

interface CleverButtonsProps {
  /** The clever kinds on the plane (`cleverKinds`), in button order. */
  kinds: readonly CleverKind[];
  state: CleverView;
  onPress: (kind: CleverKind) => void;
}

/**
 * One big round picture button per clever part on the plane (mirrored
 * twins share one), bottom right: the balloon lets down or fills again
 * (its picture shows which), the booster fires them all, the parachute
 * opens. A spent one greys out, and so does the parachute until the plane
 * has flown (a tap on the takeoff roll does nothing). Keys 1, 2 and 3
 * press them in order (a grey one's key does nothing). A touch that starts
 * on them never steers (`data-clever`).
 */
export default function CleverButtons({
  kinds,
  state,
  onPress,
}: CleverButtonsProps) {
  const shown = WITH_BUTTON.filter((k) => kinds.includes(k));
  const latest = useRef({ shown, state, onPress });
  useEffect(() => {
    latest.current = { shown, state, onPress };
  });
  /** Spent, or not usable yet (the parachute before the first flight). */
  const off = (st: CleverView, kind: CleverKind) =>
    st.spent.includes(kind) || st.waiting.includes(kind);
  const press = (kind: CleverKind) => {
    if (off(latest.current.state, kind)) return;
    latest.current.onPress(kind);
  };
  /**
   * The last Enter or Space on a button was a held key's repeat: the click
   * the browser makes from it is ignored, as the 1/2/3 keys ignore theirs.
   */
  const repeating = useRef(false);

  const count = shown.length;
  useEffect(() => {
    if (count === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as Element | null;
      if (t && typeof t.closest === "function" && t.closest("input, textarea"))
        return;
      const i = ["1", "2", "3"].indexOf(e.key);
      const kind = latest.current.shown[i];
      if (!kind) return;
      e.preventDefault();
      if (!off(latest.current.state, kind)) latest.current.onPress(kind);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count]);

  if (count === 0) return null;
  return (
    <div
      className={`pointer-events-none absolute right-0 bottom-0 z-20 flex justify-end ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        data-clever
        data-testid="clever-buttons"
        className="pointer-events-auto flex touch-none gap-3 select-none"
      >
        {shown.map((kind) => {
          const k = kind as Exclude<CleverKind, "floats">;
          const spent = state.spent.includes(kind);
          const waiting = !spent && state.waiting.includes(kind);
          const disabled = spent || waiting;
          const full = kind === "balloon" ? state.balloonOn : undefined;
          const icon: IconName =
            kind === "balloon" && !state.balloonOn ? "balloon-empty" : k;
          const disc = disabled
            ? "bg-slate-300 text-white"
            : kind === "balloon" && !state.balloonOn
              ? "bg-white text-[#ff7a3d] ring-2 ring-[#ff7a3d]/45 ring-inset"
              : DISC[k];
          return (
            <button
              key={kind}
              type="button"
              data-kind={kind}
              data-spent={spent ? "true" : undefined}
              data-waiting={waiting ? "true" : undefined}
              data-full={full === undefined ? undefined : String(full)}
              aria-label={PART_LABEL[kind]}
              aria-disabled={disabled || undefined}
              aria-pressed={kind === "balloon" ? state.balloonOn : undefined}
              onPointerDown={(e) => {
                // A right or middle click does nothing.
                if (!(e.button > 0)) press(kind);
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                repeating.current = e.repeat;
                if (e.repeat) e.preventDefault();
              }}
              onKeyUp={() => {
                repeating.current = false;
              }}
              onClick={(e) => {
                // Enter or Space (a tap already pressed on pointer down);
                // never a held key's repeat.
                if (e.detail === 0 && !repeating.current) press(kind);
              }}
              className={`${GLASS} grid size-[72px] place-items-center rounded-full transition duration-200 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none ${
                disabled ? "opacity-60" : "active:scale-90"
              }`}
            >
              <span
                className={`grid size-14 place-items-center rounded-full shadow-[inset_0_-3px_0_rgba(0,0,0,0.1),0_4px_10px_rgba(20,40,70,0.18)] transition-colors duration-300 ${disc}`}
              >
                <Icon name={icon} className="size-8" weight={2} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
