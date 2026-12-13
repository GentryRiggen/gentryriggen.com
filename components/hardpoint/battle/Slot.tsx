import { laneOf } from "@/lib/hardpoint/battle/cards";
import type { Side, SlotIndex } from "@/lib/hardpoint/battle/types";
import { type SeenMech, isHidden } from "@/lib/hardpoint/battle/view";
import { DISPLAY } from "../styles";
import CardBack from "./CardBack";
import { cardName } from "./cardName";
import type { Fx, SlideFrom } from "./fx";
import FxLayer from "./FxLayer";
import { BootIcon } from "./LegsBadge";
import MechCard from "./MechCard";
import PreviewBadge from "./PreviewBadge";
import StatusBadge from "./StatusBadge";
import WakingBadge from "./WakingBadge";
import type { Preview } from "./targeting";

interface SlotProps {
  side: Side;
  slot: SlotIndex;
  mech: SeenMech | null;
  isTarget: boolean;
  /** An empty slot of yours the selected mech can step to (Legs). */
  isMoveTarget?: boolean;
  isDimmed: boolean;
  isReady: boolean;
  /** Fired this turn: dimmed. */
  isSpent: boolean;
  /** Deployed this turn: a clock badge, ready next turn. */
  isWaking: boolean;
  isSelected: boolean;
  preview: Preview | null;
  /** An order aimed at this (empty-looking) slot: its name, not "Deploy". */
  targetLabel?: string | null;
  /**
   * In the lane an Intel Feed watches (0.10.0): a steady eye in the corner
   * (a mech that enters it is revealed).
   */
  isWatched?: boolean;
  fx: Fx[];
  onTap: () => void;
  placeRef: (el: HTMLElement | null) => void;
}

function describe(
  side: Side,
  slot: SlotIndex,
  mech: SeenMech | null,
  isWatched: boolean
): string {
  const watchedWords = isWatched ? ", watched by an Intel Feed" : "";
  const where = `${side === "player" ? "Your" : "Enemy"} ${slot < 3 ? "front" : "back"} ${["left", "middle", "right"][laneOf(slot)]}`;
  if (!mech) return `${where}, empty${watchedWords}`;
  if (isHidden(mech)) {
    const legs = mech.legs > 0 ? ", with Legs" : "";
    return `${where}, cloaked mech costing ${mech.cost}${legs}`;
  }
  const jammed = mech.jammed ? ", jammed" : "";
  return `${where}, ${cardName(mech)} ${mech.hull} hull${jammed}`;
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
  isTarget,
  isMoveTarget = false,
  isDimmed,
  isReady,
  isSpent,
  isWaking,
  isSelected,
  preview,
  targetLabel = null,
  isWatched = false,
  fx,
  onTap,
  placeRef,
}: SlotProps) {
  const isEnemy = side === "enemy";
  const isHit = fx.some((f) => f.kind === "hit");
  const isRevealing = fx.some((f) => f.kind === "reveal");
  const isDeploying = fx.some((f) => f.kind === "deploy");
  const isFiring = fx.some((f) => f.kind === "fire");
  const arrived = fx.find((f) => f.kind === "move");
  const slide = arrived?.kind === "move" ? SLIDE[arrived.from] : "";
  return (
    <button
      ref={placeRef}
      type="button"
      data-testid={`hp-slot-${side}-${slot}`}
      aria-label={describe(side, slot, mech, isWatched)}
      onClick={(event) => {
        event.stopPropagation();
        onTap();
      }}
      className={`relative min-h-20 min-w-0 flex-1 [@media(max-height:700px)]:min-h-16 touch-manipulation rounded-xl transition-[opacity,transform] duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
        isDimmed ? "opacity-35" : ""
      } ${isSelected ? "z-10 -translate-y-1 scale-[1.04]" : ""} ${
        isTarget
          ? "hp-target"
          : isReady
            ? "hp-ready"
            : isFiring && isEnemy
              ? "hp-shooter"
              : ""
      } ${isHit ? "hp-shake" : ""} ${isFiring ? "z-10 motion-safe:scale-[1.06]" : ""}`}
    >
      {!mech && isMoveTarget ? (
        <span className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed border-[#7dd3fc] bg-[#0b2130]/60 text-[#7dd3fc]">
          <BootIcon className="size-5" />
          <span
            className={`${DISPLAY} text-xs font-bold tracking-wide uppercase`}
          >
            Move
          </span>
        </span>
      ) : !mech ? (
        <span
          className={`flex h-full w-full items-center justify-center rounded-xl border-2 border-dashed ${
            isTarget
              ? "border-[#7dd3fc] bg-[#7dd3fc]/15"
              : isEnemy
                ? "border-[#7f1d1d]/50 bg-[#1a0f12]/40"
                : "border-[#7c4204]/60 bg-[#1a1408]/30"
          }`}
        >
          {isTarget && (
            <span
              className={`${DISPLAY} text-xs font-bold tracking-wide text-[#7dd3fc] uppercase`}
            >
              {targetLabel ?? "Deploy"}
            </span>
          )}
        </span>
      ) : isHidden(mech) ? (
        <CardBack
          cost={mech.cost}
          guns={mech.guns}
          plating={mech.plating}
          legs={mech.legs}
          className={isDeploying ? "hp-pop" : slide}
        />
      ) : (
        <MechCard
          unit={mech.unit}
          guns={mech.guns}
          plating={mech.plating}
          legs={mech.legs}
          hull={mech.hull}
          lane={laneOf(slot)}
          isEnemy={isEnemy}
          isCloaked={!isEnemy && !mech.revealed}
          isFound={mech.revealed}
          className={`${isRevealing ? "hp-flip" : isDeploying ? "hp-pop" : slide} ${
            isSpent ? "brightness-75 grayscale-[60%]" : ""
          }`}
        />
      )}
      {isWaking && mech && <WakingBadge testId={`hp-waking-${slot}`} />}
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
      {isWatched && (
        <span
          data-testid={`hp-watched-${side}-${slot}`}
          aria-hidden="true"
          className="pointer-events-none absolute top-0.5 left-0.5 grid size-5 place-items-center rounded-md bg-[#0b0f14]/80"
        >
          <svg viewBox="0 0 16 16" className="size-4">
            <path d="M1 8 Q8 2 15 8 Q8 14 1 8 Z" className="fill-[#7dd3fc]" />
            <circle cx={8} cy={8} r={2.2} className="fill-[#0b0f14]" />
          </svg>
        </span>
      )}
      {preview && <PreviewBadge preview={preview} />}
      <FxLayer fx={fx} isEnemy={isEnemy} />
    </button>
  );
}
