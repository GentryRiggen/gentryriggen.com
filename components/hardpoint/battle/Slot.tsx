import { COMBO_RULES, laneOf } from "@/lib/hardpoint/battle/cards";
import type { FactionId, Side, SlotIndex } from "@/lib/hardpoint/battle/types";
import { type SeenMech, isHidden } from "@/lib/hardpoint/battle/view";
import { DISPLAY } from "../styles";
import CardBack from "./CardBack";
import { cardName } from "./cardName";
import type { Fx, SlideFrom } from "./fx";
import FxLayer from "./FxLayer";
import { BootIcon } from "./LegsBadge";
import MechCard from "./MechCard";
import LockOn from "./LockOn";
import Reticle from "./Reticle";
import StatusBadge from "./StatusBadge";
import type { Preview } from "./targeting";

interface SlotProps {
  side: Side;
  slot: SlotIndex;
  mech: SeenMech | null;
  /** A face-up mech's attack right now (a Chain Gun's climbs). */
  atk?: number;
  isTarget: boolean;
  /**
   * A target draws its own ring; false when the board outlines the whole
   * lane instead (Barrage, Scan).
   */
  isRinged?: boolean;
  /** An empty slot of yours the selected mech can step to (Legs). */
  isMoveTarget?: boolean;
  isDimmed: boolean;
  isReady: boolean;
  /** Fired this turn: dimmed and grey, with a tick and the word. */
  isSpent: boolean;
  /** Deployed this turn: dimmed, with a clock and the words. */
  isWaking: boolean;
  isSelected: boolean;
  preview: Preview | null;
  /** An order aimed at this (empty-looking) slot: its name, not "Deploy". */
  targetLabel?: string | null;
  /** The side's faction: a face-down card wears its back. */
  faction?: FactionId | null;
  fx: Fx[];
  onTap: () => void;
  /** A dragged card or shot is over it, and may land. */
  isHovered?: boolean;
  /** Starts a drag from it (one of yours that can act). */
  onPress?: (event: React.PointerEvent) => void;
  placeRef: (el: HTMLElement | null) => void;
}

function describe(side: Side, slot: SlotIndex, mech: SeenMech | null): string {
  const where = `${side === "player" ? "Your" : "Enemy"} ${slot < 3 ? "front" : "back"} ${["left", "middle", "right"][laneOf(slot)]}`;
  if (!mech) return `${where}, empty`;
  const marked = mech.marked ? ", marked" : "";
  if (isHidden(mech)) {
    return `${where}, cloaked mech costing ${mech.cost}${marked}`;
  }
  const jammed = mech.jammed ? ", jammed" : "";
  const rigged = mech.rigged ? ", rigged" : "";
  return `${where}, ${cardName(mech)} ${mech.hull} hull${jammed}${marked}${rigged}`;
}

/** A moved card's slide in, by where it came from (keyframes in globals.css). */
const SLIDE: Record<SlideFrom, string> = {
  left: "hp-slide-from-left",
  right: "hp-slide-from-right",
  above: "hp-slide-from-above",
  below: "hp-slide-from-below",
};

/** One board slot: empty, a card face or a cloaked card back. */
export default function Slot({
  side,
  slot,
  mech,
  atk,
  isTarget,
  isRinged = true,
  isMoveTarget = false,
  isDimmed,
  isReady,
  isSpent,
  isWaking,
  isSelected,
  preview,
  targetLabel = null,
  faction = null,
  fx,
  onTap,
  isHovered = false,
  onPress,
  placeRef,
}: SlotProps) {
  const isEnemy = side === "enemy";
  const isRevealing = fx.some((f) => f.kind === "reveal");
  /** Fade turned it face-down: the same flip, the other way. */
  const isFading = fx.some((f) => f.kind === "fade");
  const isFiring = fx.some((f) => f.kind === "fire");
  const arrived = fx.find((f) => f.kind === "move");
  const slide = arrived?.kind === "move" ? SLIDE[arrived.from] : "";
  // No minimum height: the row sets it, so on a short phone the cards
  // shrink rather than spill over the next row or your Walker.
  return (
    <button
      ref={placeRef}
      type="button"
      data-testid={`hp-slot-${side}-${slot}`}
      aria-label={describe(side, slot, mech)}
      onPointerDown={onPress}
      onClick={(event) => {
        event.stopPropagation();
        onTap();
      }}
      className={`relative min-h-0 min-w-0 flex-1 ${onPress ? "touch-none select-none" : "touch-manipulation"} rounded-[6px] transition-[opacity,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        isDimmed ? "opacity-30" : ""
      } ${isSelected ? "hp-picked z-10" : ""} ${
        isTarget
          ? isRinged
            ? `hp-target ${preview ? "hp-locked" : ""}`
            : ""
          : isReady
            ? "hp-ready"
            : isFiring && isEnemy
              ? "hp-shooter"
              : ""
      } ${isFiring || fx.length > 0 ? "z-10" : ""} ${isHovered ? "z-10 motion-safe:scale-[1.06] brightness-125" : ""}`}
    >
      {!mech && isMoveTarget ? (
        <span className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-[6px] border border-white/60 text-white">
          <BootIcon className="size-4 sm:size-5" />
          <span
            className={`${DISPLAY} text-[17px] leading-none font-semibold sm:text-xl`}
          >
            Move
          </span>
        </span>
      ) : !mech ? (
        <span
          className={`relative flex h-full w-full items-center justify-center rounded-[6px] ${
            isTarget ? "bg-[#0a1017]/70" : "bg-[#0a1017]/40"
          }`}
        >
          {!isTarget && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-[6px] border border-[var(--hp-neon,#fff)] opacity-35"
            />
          )}
          {isTarget && (
            <span
              className={`${DISPLAY} text-[17px] leading-none font-semibold text-white sm:text-xl`}
            >
              {targetLabel ?? "Deploy"}
            </span>
          )}
        </span>
      ) : isHidden(mech) ? (
        <CardBack
          cost={mech.cost}
          faction={faction}
          className={isFading ? "hp-flip" : slide}
        />
      ) : (
        <MechCard
          unit={mech.unit}
          hull={mech.hull}
          atk={atk}
          lane={laneOf(slot)}
          isEnemy={isEnemy}
          isCloaked={!isEnemy && !mech.revealed}
          isDark={!isEnemy && !!mech.dark}
          isFound={mech.revealed}
          isWaking={isWaking}
          isSpent={isSpent}
          wakingTestId={`hp-waking-${slot}`}
          className={`${isRevealing || isFading ? "hp-flip" : slide} ${
            mech.dark && !isSpent && !isWaking ? "brightness-[.4]" : ""
          }`}
        />
      )}
      {mech && !isHidden(mech) && mech.jammed && (
        <StatusBadge kind="jammed" testId={`hp-jammed-${side}-${slot}`} />
      )}
      {mech && !isHidden(mech) && mech.boost > 0 && !mech.jammed && (
        <StatusBadge
          kind="charged"
          amount={mech.boost}
          testId={`hp-charged-${slot}`}
        />
      )}
      {mech &&
        !isHidden(mech) &&
        mech.shielded &&
        !mech.jammed &&
        mech.boost === 0 && (
          <StatusBadge kind="shielded" testId={`hp-shielded-${side}-${slot}`} />
        )}
      {mech &&
        !isHidden(mech) &&
        mech.rigged &&
        !mech.jammed &&
        !mech.shielded &&
        mech.boost === 0 && (
          <StatusBadge kind="rigged" testId={`hp-rigged-${slot}`} />
        )}
      {mech &&
        !isHidden(mech) &&
        (isWaking || isSpent) &&
        !mech.jammed &&
        !mech.shielded &&
        !mech.rigged &&
        mech.boost === 0 && (
          <StatusBadge
            kind={isWaking ? "next" : "fired"}
            testId={`hp-${isWaking ? "next" : "fired"}-${slot}`}
          />
        )}
      {mech && (mech.marked || (!isHidden(mech) && mech.lit)) && (
        <Reticle
          amount={
            (mech.marked ? COMBO_RULES.markDamage : 0) +
            (!isHidden(mech) && mech.lit ? COMBO_RULES.litAtk : 0)
          }
          testId={`hp-marked-${side}-${slot}`}
        />
      )}
      {preview && (
        <LockOn
          preview={preview}
          hull={mech && !isHidden(mech) ? mech.hull : null}
          maxHull={mech && !isHidden(mech) ? mech.maxHull : undefined}
        />
      )}
      <FxLayer fx={fx} isEnemy={isEnemy} />
    </button>
  );
}
