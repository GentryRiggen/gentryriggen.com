import { laneOf } from "@/lib/hardpoint/battle/cards";
import type { Side, SlotIndex } from "@/lib/hardpoint/battle/types";
import { type SeenMech, isHidden } from "@/lib/hardpoint/battle/view";
import { DISPLAY } from "../styles";
import CardBack from "./CardBack";
import { cardName } from "./cardName";
import type { Fx } from "./fx";
import FxLayer from "./FxLayer";
import MechCard from "./MechCard";
import type { Preview } from "./targeting";

interface SlotProps {
  side: Side;
  slot: SlotIndex;
  mech: SeenMech | null;
  isTarget: boolean;
  isDimmed: boolean;
  isReady: boolean;
  /** Fired this turn: dimmed. */
  isSpent: boolean;
  /** Deployed this turn: a clock badge, ready next turn. */
  isWaking: boolean;
  isSelected: boolean;
  preview: Preview | null;
  fx: Fx[];
  onTap: () => void;
  placeRef: (el: HTMLElement | null) => void;
}

function describe(side: Side, slot: SlotIndex, mech: SeenMech | null): string {
  const where = `${side === "player" ? "Your" : "Enemy"} ${slot < 3 ? "front" : "back"} ${["left", "middle", "right"][laneOf(slot)]}`;
  if (!mech) return `${where}, empty`;
  if (isHidden(mech)) return `${where}, cloaked mech costing ${mech.cost}`;
  return `${where}, ${cardName(mech)} ${mech.hull} hull`;
}

/** One board slot: empty, a card face or a cloaked card back. */
export default function Slot({
  side,
  slot,
  mech,
  isTarget,
  isDimmed,
  isReady,
  isSpent,
  isWaking,
  isSelected,
  preview,
  fx,
  onTap,
  placeRef,
}: SlotProps) {
  const isEnemy = side === "enemy";
  const isHit = fx.some((f) => f.kind === "hit");
  const isRevealing = fx.some((f) => f.kind === "reveal");
  const isDeploying = fx.some((f) => f.kind === "deploy");
  const isFiring = fx.some((f) => f.kind === "fire");
  return (
    <button
      ref={placeRef}
      type="button"
      data-testid={`hp-slot-${side}-${slot}`}
      aria-label={describe(side, slot, mech)}
      onClick={(event) => {
        event.stopPropagation();
        onTap();
      }}
      className={`relative min-h-20 min-w-0 flex-1 [@media(max-height:700px)]:min-h-16 touch-manipulation rounded-xl transition-[opacity,transform] duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
        isDimmed ? "opacity-35" : ""
      } ${isSelected ? "z-10 -translate-y-1 scale-[1.04]" : ""} ${
        isTarget ? "hp-target" : isReady ? "hp-ready" : ""
      } ${isHit ? "hp-shake" : ""} ${isFiring ? "scale-[1.06]" : ""}`}
    >
      {!mech ? (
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
              Deploy
            </span>
          )}
        </span>
      ) : isHidden(mech) ? (
        <CardBack
          cost={mech.cost}
          guns={mech.guns}
          plating={mech.plating}
          className={isDeploying ? "hp-pop" : ""}
        />
      ) : (
        <MechCard
          unit={mech.unit}
          guns={mech.guns}
          plating={mech.plating}
          hull={mech.hull}
          lane={laneOf(slot)}
          isEnemy={isEnemy}
          isCloaked={!isEnemy && !mech.revealed}
          className={`${isRevealing ? "hp-flip" : isDeploying ? "hp-pop" : ""} ${
            isSpent ? "brightness-75 grayscale-[60%]" : ""
          }`}
        />
      )}
      {isWaking && mech && (
        <span
          data-testid={`hp-waking-${slot}`}
          className="pointer-events-none absolute top-[40%] left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-full border-2 border-[#7dd3fc] bg-[#0b141a]/90 px-1.5 py-px whitespace-nowrap shadow-[0_2px_6px_rgba(0,0,0,.6)]"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
            <circle
              cx={8}
              cy={8}
              r={6.5}
              strokeWidth={2}
              className="fill-none stroke-[#7dd3fc]"
            />
            <path
              d="M8 4.5 V8 L10.5 9.5"
              strokeWidth={1.8}
              strokeLinecap="round"
              className="fill-none stroke-[#7dd3fc]"
            />
          </svg>
          <span
            className={`${DISPLAY} text-[9px] leading-none font-bold tracking-wide text-[#7dd3fc] uppercase`}
          >
            Next turn
          </span>
        </span>
      )}
      {preview && (
        <span className="hp-pop pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-0.5 rounded-xl bg-[#0b0f14]/70">
          <span
            className={`${DISPLAY} text-center leading-none font-bold drop-shadow-[0_2px_0_#000] ${
              preview.main === "DESTROYED"
                ? "text-sm text-[#ffc145] sm:text-base"
                : "text-xl text-[#fca5a5]"
            }`}
          >
            {preview.main}
          </span>
          {preview.back && (
            <span
              className={`text-[11px] leading-tight font-bold ${
                preview.isRisky ? "text-[#f87171]" : "text-[#e6edf0]"
              }`}
            >
              {preview.back}
            </span>
          )}
        </span>
      )}
      <FxLayer fx={fx} isEnemy={isEnemy} />
    </button>
  );
}
