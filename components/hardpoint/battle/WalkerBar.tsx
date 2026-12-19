import { RULES } from "@/lib/hardpoint/battle/cards";
import type { OverdriveCountdown } from "@/lib/hardpoint/battle/overdrive";
import type { CardFaction } from "@/lib/hardpoint/battle/types";
import { NEON_FILL, NEON_TEXT, SIDE_NEON } from "../faction/factionStyle";
import { DISPLAY } from "../styles";
import type { Fx } from "./fx";
import FxLayer from "./FxLayer";
import { AFTER_TEXT, LOCK_BORDER, hullAfter, lockTone } from "./LockOn";
import { Corners } from "./Reticle";
import type { Preview } from "./targeting";

interface WalkerBarProps {
  label: string;
  hull: number;
  max: number;
  isEnemy: boolean;
  /** Whose neon it wears; left out, the one set around it. */
  faction?: CardFaction | null;
  /** Ringed as a target (bombard, or the gun ready to pick). */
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
   * The side's trait badge, under the bar and outside its button, so each
   * takes its own taps; beside `under`, never under the gun.
   */
  trait?: React.ReactNode;
  /** The trait's panel, hanging off the bar (when open). */
  panel?: React.ReactNode;
  /** A small decorative face at the bar's left (your leader). */
  portrait?: React.ReactNode;
  /** Your faction's prestige mark (0.21.0), beside the trait. */
  mark?: React.ReactNode;
  /** Under the bar, before the trait: your power, or their card counts. */
  under?: React.ReactNode;
  /** A tablet's bar (0.21.1): taller, with bigger type. */
  isBig?: boolean;
  /** A dragged shot or order is over it, and may land. */
  isHovered?: boolean;
  /**
   * Its Overdrive while waiting or used (0.80.3): waiting, a notch on the
   * line marks the hull it wakes at and a line under the name says how far
   * ("Overdrive in 3 dmg"), so both sides can plan around it; used, it says so
   * quietly. Left out once it is ready (its button or tab takes over) or
   * when it has none.
   */
  countdown?: OverdriveCountdown | null;
}

/** The countdown's colour: muted while far, the side's neon within two. */
const COUNTDOWN_TONE: Record<OverdriveCountdown["tone"], string> = {
  far: "text-[#a9b4c2]",
  near: NEON_TEXT,
  used: "text-[#a9b4c2]/60",
};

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
  available: { text: null, className: "border-white/25 text-white" },
  armed: { text: null, className: "border-white bg-white text-black" },
  used: { text: "Used", className: "border-white/15 text-[#a9b4c2]" },
  fired: { text: "Fired", className: "border-white/15 text-[#a9b4c2]" },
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
  isBig: boolean;
}

function GunChip({ state, damage, testId, isBig }: GunChipProps) {
  const chip = GUN_CHIP[state];
  return (
    <span
      data-testid={testId}
      data-gun={state}
      className={`${DISPLAY} flex shrink-0 flex-col items-center justify-center gap-[3px] rounded-[4px] border leading-none whitespace-nowrap ${
        isBig ? "size-14" : "size-11"
      } ${chip.className}`}
    >
      <span
        className={`font-semibold opacity-70 ${isBig ? "text-sm" : "text-[12px]"}`}
      >
        Gun
      </span>
      <span className={`font-bold ${isBig ? "text-xl" : "text-[16px]"}`}>
        {chip.text ?? `${damage} dmg`}
      </span>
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

/**
 * A Command Walker (0.28.0): its name, its hull as one big number, and the
 * same hull as a thin line of its side's neon. The enemy's is a bombard
 * target. No box round it: the light is the bar.
 */
export default function WalkerBar({
  label,
  hull,
  max,
  isEnemy,
  faction = null,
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
  mark,
  under,
  isBig = false,
  isHovered = false,
  countdown = null,
}: WalkerBarProps) {
  /** A Walker smaller than the standard one (an easy commander's). */
  const isShort = max < RULES.walkerHull;
  const trackWidth = isShort
    ? hullWidth((max / RULES.walkerHull) * 100)
    : "w-full";
  /** Its gun just fired: a moment's light, like the tracer. */
  const isFiring = fx.some((f) => f.kind === "fire");
  /**
   * The row under the bar: your power or their card counts, then the trait.
   * It stays clear of the corner under the gun (the gun's to tap).
   */
  const hasUnder = !!(under || trait || mark);
  /** Under aim (0.78.0): the hull it would be left with, and in what colour. */
  const tone = preview ? lockTone(preview) : null;
  const after = preview ? hullAfter(preview, hull, max) : null;
  /** The bar runs to the larger of now and after; the change is its end. */
  const reach = after === null ? hull : Math.max(hull, after);
  const change = after === null ? 0 : Math.abs(hull - after);
  const percent = Math.max(0, Math.min(100, (reach / max) * 100));
  /** Where on the line the Overdrive notch sits (share of this track). */
  const overdriveAt =
    countdown && countdown.tone !== "used" ? countdown.at : null;
  const notch =
    overdriveAt !== null && overdriveAt > 0 && overdriveAt < max
      ? hullWidth((overdriveAt / max) * 100)
      : null;
  return (
    <div
      data-side={isEnemy ? "enemy" : "player"}
      className={`relative flex min-w-0 flex-1 flex-col ${isBig ? "gap-2" : "gap-1.5"} ${
        faction ? SIDE_NEON[faction] : ""
      }`}
    >
      <button
        ref={placeRef}
        type="button"
        data-testid={testId}
        aria-label={`${label}: ${hull} of ${max} hull${countdown ? `, ${countdown.name}: ${countdown.text}${notch ? ` (wakes at ${overdriveAt} hull)` : ""}` : ""}${isShort ? `, a smaller Walker than your ${RULES.walkerHull}` : ""}${isTarget ? ", target" : ""}${gun ? `, ${GUN_WORDS[gun]}` : ""}`}
        onClick={(event) => {
          event.stopPropagation();
          onTap();
        }}
        className={`relative flex min-w-0 touch-manipulation items-center rounded-[6px] text-left transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
          isBig ? "min-h-14 gap-3" : "min-h-11 gap-2"
        } ${isTarget ? `hp-target ${preview ? "hp-locked" : ""}` : ""} ${isActive ? "hp-ready" : ""} ${
          isDimmed ? "opacity-40" : ""
        } ${isHovered ? "brightness-125" : ""} ${isFiring ? "hp-gunner" : ""}`}
      >
        {portrait}
        <span className="flex min-w-0 flex-1 flex-col justify-end">
          <span className="flex min-w-0 items-end justify-between gap-2">
            <span className="flex min-w-0 flex-col">
              <span
                className={`${DISPLAY} -mb-1 min-w-0 truncate pb-1 leading-none font-semibold text-white ${isBig ? "text-[28px]" : "text-[21px]"}`}
              >
                {label}
              </span>
              {/* Its Overdrive in words, over the line it counts down:
                  a fact, never lit, pulsing or moving. */}
              {countdown && (
                <span
                  aria-hidden="true"
                  data-testid={`${testId}-overdrive-count`}
                  data-tone={countdown.tone}
                  className={`${DISPLAY} mt-[3px] min-w-0 truncate leading-none font-semibold tabular-nums ${
                    isBig ? "text-[15px]" : "text-[12px]"
                  } ${COUNTDOWN_TONE[countdown.tone]}`}
                >
                  {countdown.text}
                </span>
              )}
            </span>
            {preview && tone && after === null && (
              <span
                data-testid={`${testId}-lock-word`}
                className={`${DISPLAY} hp-pop mb-0.5 shrink-0 rounded-[4px] bg-white px-1.5 py-[3px] leading-none font-bold whitespace-nowrap text-black ${isBig ? "text-lg" : "text-[15px]"}`}
              >
                {preview.main}
                {preview.back && (
                  <span className="font-semibold opacity-70">
                    {" "}
                    {preview.back}
                  </span>
                )}
              </span>
            )}
            <span
              data-testid={after === null ? undefined : `${testId}-lock-hull`}
              className={`${DISPLAY} shrink-0 leading-[0.82] font-bold tabular-nums ${isBig ? "text-[44px]" : "text-[34px]"} ${after === null ? NEON_TEXT : ""}`}
            >
              {after !== null && tone ? (
                <>
                  <span className="text-[0.6em] text-[#a9b4c2]">{hull}</span>
                  <span className="mx-[3px] text-[0.5em] text-[#a9b4c2]">
                    →
                  </span>
                  <span className={AFTER_TEXT[tone]}>{after}</span>
                </>
              ) : (
                hull
              )}
              <span className="text-[0.48em] font-semibold text-[#a9b4c2]">
                /{max}
              </span>
            </span>
          </span>
          {/* A smaller Walker's line is shorter: the dotted stretch is what
              a full one would have. */}
          <span className={`flex items-center ${isBig ? "mt-2" : "mt-1.5"}`}>
            <span
              data-testid={`${testId}-track`}
              className={`relative block bg-white/15 ${isBig ? "h-1" : "h-[3px]"} ${trackWidth}`}
            >
              <span
                className={`relative block h-full shadow-[0_0_10px_var(--hp-neon,#f2c14e)] transition-[width] duration-500 ${NEON_FILL} ${hullWidth(percent)}`}
              >
                {/* The chunk a hit would take off its end, or a repair add. */}
                {change > 0 && tone && (
                  <span
                    data-testid={`${testId}-lock-chunk`}
                    className={`absolute inset-y-0 right-0 ${
                      tone === "heal" ? "bg-[#9b7bff]" : "bg-white"
                    } ${hullWidth((change / reach) * 100)}`}
                  />
                )}
              </span>
              {/* The Overdrive notch: at or under it, this Walker's
                  Overdrive is ready. A solid post standing well clear of the
                  line, edged in black so it reads on any neon; never lit or
                  moving. */}
              {notch && (
                <span
                  aria-hidden="true"
                  data-testid={`${testId}-overdrive-notch`}
                  className={`pointer-events-none absolute left-0 ${
                    isBig ? "-inset-y-[7px]" : "-inset-y-[5px]"
                  } ${notch}`}
                >
                  <span className="absolute inset-y-0 right-0 w-[2px] translate-x-1/2 rounded-[1px] bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.85)]" />
                </span>
              )}
            </span>
            {isShort && (
              <span
                aria-hidden="true"
                className="ml-1 block min-w-0 flex-1 border-t border-dotted border-white/25"
              />
            )}
          </span>
        </span>
        {gun && (
          <GunChip
            state={gun}
            damage={gunDamage}
            testId={`${testId}-gun`}
            isBig={isBig}
          />
        )}
        {preview && tone && (
          <Corners
            size="lock"
            className={`hp-lock -inset-[3px] drop-shadow-[0_0_1.5px_#000] ${LOCK_BORDER[tone]}`}
          />
        )}
        <FxLayer fx={fx} />
        {/* Your gun's tap reaches down over the row beneath it, which
            keeps that corner clear, so a thumb a little low still fires. */}
        {gun && hasUnder && !isEnemy && (
          <span
            aria-hidden="true"
            data-testid={`${testId}-gun-reach`}
            className={`absolute top-full right-0 ${isBig ? "h-9 w-14" : "h-7 w-11"}`}
          />
        )}
      </button>
      {hasUnder && (
        <span
          className={`flex items-center gap-3 ${isBig ? "h-7" : under ? "h-[22px]" : "h-[18px]"} ${
            gun ? (isBig ? "pr-[4.25rem]" : "pr-[3.25rem]") : ""
          }`}
        >
          <span className="flex min-w-0 items-center">{under}</span>
          <span className="flex shrink-0 items-center gap-1.5">
            {mark}
            {trait}
          </span>
        </span>
      )}
      {panel}
    </div>
  );
}
