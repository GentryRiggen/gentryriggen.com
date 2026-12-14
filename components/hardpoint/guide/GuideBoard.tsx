import { useId } from "react";
import type { Side, UnitId } from "@/lib/hardpoint/battle/types";
import CardBack from "../battle/CardBack";
import MechCard from "../battle/MechCard";
import PreviewBadge from "../battle/PreviewBadge";
import type { Preview } from "../battle/targeting";
import WakingBadge from "../battle/WakingBadge";
import WalkerBar, { type GunState } from "../battle/WalkerBar";
import { DISPLAY } from "../styles";

/** How a guide card is lit, matching the battle's own glows. */
export type GuideGlow = "target" | "ready" | "selected" | "dim" | "shooter";

export type GuideCell =
  | null
  | {
      unit: UnitId;
      glow?: GuideGlow;
      isWaking?: boolean;
      preview?: Preview;
    }
  | { cost: number; glow?: GuideGlow; preview?: Preview };

export type GuideRow =
  | { kind: "cards"; side: Side; cells: readonly GuideCell[] }
  | {
      kind: "walker";
      side: Side;
      label: string;
      hull: number;
      max: number;
      isTarget?: boolean;
      gun?: GunState;
      preview?: Preview;
    }
  | { kind: "line" };

/**
 * A shot drawn on the mini board: row index and lane. On a Walker row the
 * lane only picks the x (lane 2 sits over the gun chip).
 */
export interface GuideArrow {
  from: readonly [number, number];
  to: readonly [number, number];
  tone: "player" | "enemy" | "gun";
  label?: string;
}

interface GuideBoardProps {
  rows: readonly GuideRow[];
  arrows?: readonly GuideArrow[];
}

/** Row heights in px, so the arrows can find each row's middle. */
const HEIGHT = { cards: 76, walker: 64, line: 10 } as const;
const GAP = 6;

const GLOW: Record<GuideGlow, string> = {
  target: "hp-target",
  ready: "hp-ready",
  selected: "z-10 -translate-y-1 scale-[1.04] shadow-[0_0_0_3px_#7dd3fc]",
  dim: "opacity-35",
  shooter: "shadow-[0_0_0_3px_#ef4444,0_0_18px_rgba(239,68,68,.7)]",
};

const ARROW_TONE = {
  player: { glow: "stroke-[#ffc145]/50", core: "stroke-[#fff7d6]" },
  enemy: { glow: "stroke-[#ef4444]/50", core: "stroke-[#fecaca]" },
  gun: { glow: "stroke-transparent", core: "stroke-[#7dd3fc]" },
} as const;

function rowCentres(rows: readonly GuideRow[]): number[] {
  let y = 0;
  return rows.map((row) => {
    const h = HEIGHT[row.kind];
    const centre = y + h / 2;
    y += h + GAP;
    return centre;
  });
}

/** A lane's middle, in percent of the board's width. */
function laneX(lane: number): number {
  return ((lane + 0.5) / 3) * 100;
}

/** Arrows start and stop this far inside a row's edge, clear of its text. */
const EDGE_INSET = 10;

interface CellProps {
  cell: GuideCell;
  side: Side;
}

function Cell({ cell, side }: CellProps) {
  const glow = cell?.glow ? GLOW[cell.glow] : "";
  return (
    <div className={`relative min-w-0 flex-1 rounded-xl ${glow}`}>
      {cell === null ? (
        <span
          className={`block h-full w-full rounded-xl border-2 border-dashed ${
            side === "enemy"
              ? "border-[#7f1d1d]/50 bg-[#1a0f12]/40"
              : "border-[#7c4204]/60 bg-[#1a1408]/30"
          }`}
        />
      ) : "cost" in cell ? (
        <CardBack cost={cell.cost} faction="quiet" />
      ) : (
        <MechCard unit={cell.unit} lane={1} isEnemy={side === "enemy"} />
      )}
      {cell && "unit" in cell && cell.isWaking && <WakingBadge />}
      {cell?.preview && <PreviewBadge preview={cell.preview} />}
    </div>
  );
}

/**
 * A small, still slice of a battle for the How to play guide, drawn with the
 * battle's own cards, badges and Walker bars. Shots are arrows.
 */
export default function GuideBoard({ rows, arrows = [] }: GuideBoardProps) {
  const markerId = useId();
  const centres = rowCentres(rows);
  return (
    <div className="relative mx-auto flex w-full max-w-[340px] flex-col gap-1.5">
      {rows.map((row, i) => {
        if (row.kind === "line") {
          return (
            <div
              key={i}
              className="h-2.5 shrink-0 rounded-full bg-[repeating-linear-gradient(135deg,#f59e0b_0_10px,#1a2028_10px_20px)] opacity-80"
            />
          );
        }
        if (row.kind === "walker") {
          return (
            <div key={i} className="flex h-16">
              <WalkerBar
                label={row.label}
                hull={row.hull}
                max={row.max}
                isEnemy={row.side === "enemy"}
                isTarget={!!row.isTarget}
                gun={row.gun}
                preview={row.preview ?? null}
                fx={[]}
                onTap={() => {}}
                placeRef={() => {}}
                testId={`hp-guide-walker-${row.side}`}
              />
            </div>
          );
        }
        return (
          <div key={i} className="flex h-[76px] gap-1.5">
            {row.cells.map((cell, lane) => (
              <Cell key={lane} cell={cell} side={row.side} />
            ))}
          </div>
        );
      })}
      {arrows.length > 0 && (
        <svg className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible">
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX={5}
              refY={5}
              markerWidth={4}
              markerHeight={4}
              orient="auto-start-reverse"
            >
              <path d="M0 0 L10 5 L0 10 Z" className="fill-[#e6edf0]" />
            </marker>
          </defs>
          {arrows.map((a, i) => {
            const x1 = laneX(a.from[1]);
            const x2 = laneX(a.to[1]);
            // From the shooter's edge to the target's edge, facing each other.
            const dir = Math.sign(centres[a.to[0]] - centres[a.from[0]]);
            const half = (row: number) =>
              HEIGHT[rows[row].kind] / 2 - EDGE_INSET;
            const y1 = centres[a.from[0]] + dir * half(a.from[0]);
            const y2 = centres[a.to[0]] - dir * half(a.to[0]);
            const tone = ARROW_TONE[a.tone];
            const isGun = a.tone === "gun";
            return (
              <g key={i}>
                <line
                  x1={`${x1}%`}
                  y1={y1}
                  x2={`${x2}%`}
                  y2={y2}
                  strokeWidth={7}
                  strokeLinecap="round"
                  className={tone.glow}
                />
                <line
                  x1={`${x1}%`}
                  y1={y1}
                  x2={`${x2}%`}
                  y2={y2}
                  strokeWidth={isGun ? 2.5 : 3}
                  strokeLinecap="round"
                  strokeDasharray={isGun ? "5 6" : undefined}
                  markerEnd={`url(#${markerId})`}
                  className={tone.core}
                />
                {a.label && (
                  <text
                    x={`${(x1 + x2) / 2}%`}
                    y={(y1 + y2) / 2 - 6}
                    textAnchor="middle"
                    className={`${DISPLAY} fill-[#e0f2fe] stroke-[#0b0f14] text-[12px] font-bold tracking-wide uppercase [paint-order:stroke] [stroke-width:4px]`}
                  >
                    {a.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
