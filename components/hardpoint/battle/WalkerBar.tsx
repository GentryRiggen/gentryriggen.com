import { RULES } from "@/lib/hardpoint/battle/cards";
import { DISPLAY } from "../styles";
import type { Fx } from "./fx";
import FxLayer from "./FxLayer";
import type { Preview } from "./targeting";

interface WalkerBarProps {
  label: string;
  /** A shorter name for a phone ("You"), where the bar is narrow. */
  shortLabel?: string;
  hull: number;
  max: number;
  isEnemy: boolean;
  /** Glows as a target (bombard, or the gun ready to pick). */
  isTarget: boolean;
  isActive?: boolean;
  isDimmed?: boolean;
  preview: Preview | null;
  fx: Fx[];
  onTap: () => void;
  placeRef: (el: HTMLElement | null) => void;
  testId: string;
  /** The Walker's gun chip; left out for a bar with no gun (the guide). */
  gun?: GunState;
  /** What the gun hits for (Watchtower makes it 2). */
  gunDamage?: number;
  /**
   * The side's trait badge: a tab on the bar's top edge, outside the bar's
   * own button so each takes its own taps.
   */
  trait?: React.ReactNode;
  /** The trait's panel, hanging off the bar (when open). */
  panel?: React.ReactNode;
  /** A small decorative face at the bar's left (your leader). */
  portrait?: React.ReactNode;
}

/**
 * The Walker gun chip, state only (no glow asking to be used). available: it
 * hasn't fired this turn; armed: you tapped it and are picking a target;
 * used: it fired this turn (its own side's turn); fired: it fired on its
 * side's last turn and is ready again on the next (seen during the other
 * side's turn).
 */
export type GunState = "available" | "armed" | "used" | "fired";

const GUN_CHIP: Record<GunState, { text: string | null; className: string }> = {
  /** `null`: the gun's damage. */
  available: {
    text: null,
    className: "border-[#7c4204] bg-[#0b0f14]/60 text-[#ffc145]",
  },
  armed: {
    text: null,
    className: "border-[#7dd3fc] bg-[#0b2130] text-[#7dd3fc]",
  },
  used: {
    text: "used",
    className: "border-[#475569] bg-[#0b0f14]/60 text-[#94a3b8]",
  },
  fired: {
    text: "fired",
    className: "border-[#7c4204]/70 bg-[#0b0f14]/60 text-[#e6edf0]/75",
  },
};

const GUN_WORDS: Record<GunState, string> = {
  available: "gun available",
  armed: "gun aiming",
  used: "gun used this turn",
  fired: "gun fired last turn, ready again next turn",
};

interface GunChipProps {
  state: GunState;
  damage: number;
  testId: string;
}

function GunChip({ state, damage, testId }: GunChipProps) {
  const chip = GUN_CHIP[state];
  return (
    <span
      data-testid={testId}
      data-gun={state}
      className={`${DISPLAY} flex min-h-11 min-w-11 shrink-0 flex-col items-center justify-center rounded-lg border-2 px-1 text-[10px] leading-tight font-bold whitespace-nowrap uppercase ${chip.className}`}
    >
      <span className="flex items-center gap-0.5">
        <span
          aria-hidden="true"
          className={state === "used" ? "grayscale" : ""}
        >
          🎯
        </span>
        Gun
      </span>
      <span>{chip.text ?? `${damage} dmg`}</span>
    </span>
  );
}

/** Bar widths in 5% steps, written out so Tailwind keeps every class. */
const WIDTHS = [
  "w-0",
  "w-[5%]",
  "w-[10%]",
  "w-[15%]",
  "w-[20%]",
  "w-[25%]",
  "w-[30%]",
  "w-[35%]",
  "w-[40%]",
  "w-[45%]",
  "w-[50%]",
  "w-[55%]",
  "w-[60%]",
  "w-[65%]",
  "w-[70%]",
  "w-[75%]",
  "w-[80%]",
  "w-[85%]",
  "w-[90%]",
  "w-[95%]",
  "w-full",
] as const;

/** The nearest 5% step, never empty while any hull is left. */
export function hullWidth(percent: number): string {
  const step = Math.round(percent / 5);
  return WIDTHS[percent > 0 ? Math.max(1, step) : 0];
}

/** A Command Walker's hull bar. The enemy's is a bombard target. */
export default function WalkerBar({
  label,
  shortLabel,
  hull,
  max,
  isEnemy,
  isTarget,
  isActive = false,
  isDimmed = false,
  preview,
  fx,
  onTap,
  placeRef,
  testId,
  gun,
  gunDamage = RULES.gunDamage,
  trait,
  panel,
  portrait,
}: WalkerBarProps) {
  const percent = Math.max(0, Math.min(100, (hull / max) * 100));
  const isHit = fx.some((f) => f.kind === "hit");
  /** Its gun just fired: a sky-blue glow, like the tracer. */
  const isFiring = fx.some((f) => f.kind === "fire");
  const fill =
    percent > 50
      ? isEnemy
        ? "bg-gradient-to-r from-[#b91c1c] to-[#ef4444]"
        : "bg-gradient-to-r from-[#d97706] to-[#ffc145]"
      : percent > 25
        ? "bg-gradient-to-r from-[#c2410c] to-[#f97316]"
        : "bg-gradient-to-r from-[#7f1d1d] to-[#dc2626]";
  return (
    <div className="relative flex min-w-0 flex-1">
      <button
        ref={placeRef}
        type="button"
        data-testid={testId}
        aria-label={`${label}: ${hull} of ${max} hull${isTarget ? ", target" : ""}${gun ? `, ${GUN_WORDS[gun]}` : ""}`}
        onClick={(event) => {
          event.stopPropagation();
          onTap();
        }}
        className={`relative flex min-h-16 min-w-0 flex-1 touch-manipulation items-center gap-2 rounded-xl border-2 bg-[#1a232d] text-left ${portrait ? "pr-3 pl-1.5" : "px-3"} transition-opacity focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
          isEnemy ? "border-[#7f1d1d]" : "border-[#7c4204]"
        } ${isTarget ? "hp-target" : ""} ${isActive ? "hp-ready" : ""} ${
          isDimmed ? "opacity-50" : ""
        } ${isHit ? "hp-shake" : ""} ${isFiring ? "hp-gunner" : ""}`}
      >
        {portrait}
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
          <span
            className={`${DISPLAY} truncate text-xs font-bold tracking-wide uppercase ${
              isEnemy ? "text-[#fca5a5]" : "text-[#ffc145]"
            }`}
          >
            {shortLabel ? (
              <>
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </>
            ) : (
              label
            )}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="block h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-[#0b0f14] ring-1 ring-black/60">
              <span
                className={`block h-full rounded-full transition-[width] duration-500 ${fill} ${hullWidth(percent)}`}
              />
            </span>
            <span
              className={`${DISPLAY} shrink-0 text-base leading-none font-bold text-[#e6edf0]`}
            >
              {hull}
              <span className="text-xs opacity-60">/{max}</span>
            </span>
          </span>
        </span>
        {gun && (
          <GunChip state={gun} damage={gunDamage} testId={`${testId}-gun`} />
        )}
        {preview && (
          <span className="hp-pop pointer-events-none absolute inset-0 grid place-items-center rounded-xl bg-[#0b0f14]/60">
            <span
              className={`${DISPLAY} text-2xl font-bold drop-shadow-[0_2px_0_#000] ${
                preview.tone === "heal" ? "text-[#86efac]" : "text-[#fca5a5]"
              }`}
            >
              {preview.main}
            </span>
          </span>
        )}
        <FxLayer fx={fx} />
      </button>
      {panel}
      {trait && (
        // A tab on the bar's top edge, so the name and hull keep their room.
        <span className="absolute -top-2 right-2 z-10 flex">{trait}</span>
      )}
    </div>
  );
}
