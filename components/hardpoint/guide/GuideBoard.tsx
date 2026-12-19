import { useId } from "react";
import { UNITS } from "@/lib/hardpoint/battle/cards";
import type { Side, UnitId } from "@/lib/hardpoint/battle/types";
import CardBack from "../battle/CardBack";
import MechCard from "../battle/MechCard";
import LockOn from "../battle/LockOn";
import StatusBadge from "../battle/StatusBadge";
import type { Preview } from "../battle/targeting";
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
const HEIGHT = { cards: 88, walker: 44, line: 10 } as const;
const GAP = 6;

const GLOW: Record<GuideGlow, string> = {
  target: "hp-target",
  ready: "hp-ready",
  selected: "hp-picked z-10",
  dim: "opacity-30",
  shooter: "shadow-[0_0_0_2px_#ff5a4e,0_0_18px_#ff5a4e]",
};

const ARROW_TONE = {
  player: "stroke-[var(--hp-neon,#f2c14e)]",
  enemy: "stroke-[#ff5a4e]",
  gun: "stroke-transparent",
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
    <div className={`relative min-w-0 flex-1 rounded-[6px] ${glow}`}>
      {cell === null ? (
        <span className="block h-full w-full rounded-[6px] border border-white/[.13]" />
      ) : "cost" in cell ? (
        <CardBack cost={cell.cost} faction="quiet" />
      ) : (
        <MechCard
          unit={cell.unit}
          lane={1}
          isEnemy={side === "enemy"}
          isWaking={cell.isWaking}
        />
      )}
      {cell && "unit" in cell && cell.isWaking && <StatusBadge kind="next" />}
      {cell?.preview && (
        <LockOn
          preview={cell.preview}
          hull={"unit" in cell ? UNITS[cell.unit].hull : null}
        />
      )}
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
            <div key={i} className="flex h-2.5 shrink-0 items-center">
              <span className="block h-px w-full bg-white shadow-[0_0_12px_1px_rgba(255,255,255,.45)]" />
            </div>
          );
        }
        if (row.kind === "walker") {
          return (
            <div key={i} className="flex h-11">
              <WalkerBar
                label={row.label}
                hull={row.hull}
                max={row.max}
                isEnemy={row.side === "enemy"}
                faction={row.side === "enemy" ? "quiet" : null}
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
          <div key={i} className="flex h-[88px] gap-1.5">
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
              markerWidth={5}
              markerHeight={5}
              orient="auto-start-reverse"
            >
              <path d="M0 0 L10 5 L0 10 Z" className="fill-white" />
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
                  strokeWidth={6}
                  strokeLinecap="round"
                  className={`opacity-60 ${tone}`}
                />
                <line
                  x1={`${x1}%`}
                  y1={y1}
                  x2={`${x2}%`}
                  y2={y2}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeDasharray={isGun ? "5 6" : undefined}
                  markerEnd={`url(#${markerId})`}
                  className="stroke-white"
                />
                {a.label && (
                  <text
                    x={`${(x1 + x2) / 2}%`}
                    y={(y1 + y2) / 2 - 6}
                    textAnchor="middle"
                    className={`${DISPLAY} fill-white stroke-black text-[17px] font-semibold [paint-order:stroke] [stroke-width:5px]`}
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
