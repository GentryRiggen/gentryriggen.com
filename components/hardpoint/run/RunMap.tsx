"use client";

import { useEffect, useRef, useState } from "react";
import { EVENTS } from "@/lib/hardpoint/run/events";
import {
  type MapNode,
  type NodeKind,
  isFight,
  reachableNodes,
} from "@/lib/hardpoint/run/map";
import { MODULES, type ModuleId } from "@/lib/hardpoint/run/modules";
import { surnameOf } from "@/lib/hardpoint/run/commanders";
import { RUN, commanderFor } from "@/lib/hardpoint/run/run";
import type { RunState } from "@/lib/hardpoint/run/types";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import EliteMark from "./EliteMark";
import HullBar from "./HullBar";
import MapNodeIcon from "./MapNodeIcon";
import ModuleIcon from "./ModuleIcon";
import ModuleStrip from "./ModuleStrip";

interface RunMapProps {
  run: RunState;
  /** Goes to node `index` of the next row. */
  onGo: (index: number) => void;
  onViewDeck: () => void;
  onTitle: () => void;
}

/**
 * - `done`: taken earlier on your path; `current`: the last one taken.
 * - `reachable`: a next stop you can take (a steady outline).
 * - `ahead`: further up, out of reach for now (dimmed, still readable).
 * - `passed`: a row behind you that you didn't take (faint).
 */
type NodeState = "done" | "current" | "reachable" | "ahead" | "passed";

/** Where each node sits across its row (classes, and the same in %). */
const X_CLASS: Record<number, readonly string[]> = {
  1: ["left-1/2"],
  2: ["left-[30%]", "left-[70%]"],
  3: ["left-[17%]", "left-1/2", "left-[83%]"],
};
const X_PCT: Record<number, readonly number[]> = {
  1: [50],
  2: [30, 70],
  3: [17, 50, 83],
};

const KIND_WORD: Record<NodeKind, string> = {
  battle: "Battle",
  elite: "Elite",
  depot: "Depot",
  cache: "Cache",
  event: "Event",
  boss: "Boss",
};

interface Selected {
  row: number;
  index: number;
}

function stateOf(
  run: RunState,
  reachable: readonly number[],
  row: number,
  index: number
): NodeState {
  const taken = run.path[row];
  if (taken !== undefined) {
    if (taken !== index) return "passed";
    return row === run.path.length - 1 ? "current" : "done";
  }
  if (row === run.path.length && reachable.includes(index)) return "reachable";
  return "ahead";
}

/** What a node is, in a line or two, for the preview card. */
function NodePreview({
  node,
  row,
  isReachable,
}: {
  node: MapNode;
  row: number;
  isReachable: boolean;
}) {
  const reach = isReachable ? null : (
    <span className="mt-1 block text-xs text-[#fca5a5]/90">
      Out of reach from here.
    </span>
  );
  if (isFight(node.kind)) {
    const commander = commanderFor(node.kind, row);
    return (
      <div className="flex items-center gap-3">
        <span
          className={`relative block size-14 shrink-0 overflow-hidden rounded-xl ${PORTRAIT_TILE[commander.id]}`}
        >
          <Portrait id={commander.id} className={PORTRAIT_FILL} />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={`${DISPLAY} block truncate text-base leading-tight font-bold ${
              commander.isBoss ? "text-[#fca5a5]" : "text-[#e6edf0]"
            }`}
          >
            {commander.name}
          </span>
          <span className="block truncate text-xs text-[#e6edf0]/75">
            {commander.isBoss ? "Boss · " : commander.isElite ? "Elite · " : ""}
            {commander.title}
          </span>
          <span className="block text-xs text-[#e6edf0]/75">
            {commander.isElite
              ? "Tougher. Beat them for a module too."
              : commander.isBoss
                ? "The last fight of the run."
                : "Win for a reward."}
          </span>
          {reach}
        </span>
        {commander.modules.map((id) => (
          <span
            key={id}
            role="img"
            aria-label={`Module: ${MODULES[id].name}`}
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#7f1d1d] bg-[#0b0f14]/60"
          >
            <ModuleIcon id={id} className="size-6" />
          </span>
        ))}
        <span
          className={`${DISPLAY} shrink-0 text-right text-xs leading-tight font-bold text-[#fca5a5]`}
        >
          <span className="block text-base">{commander.walker}</span>
          hull
        </span>
      </div>
    );
  }
  const words =
    node.kind === "depot"
      ? {
          title: "Depot",
          line: `Choose one: repair your Walker +${RUN.depotRepair}, upgrade a card, or remove a card.`,
        }
      : node.kind === "cache"
        ? {
            title: "Supply cache",
            line: "A free reward, no fight. Pick 1 of 2.",
          }
        : {
            title: node.event ? EVENTS[node.event].title : "Event",
            line: "Something on the road. A choice, each side with a cost.",
          };
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-14 shrink-0 place-items-center rounded-xl border-2 border-[#7c4204] bg-[#0b0f14]/70">
        <MapNodeIcon
          kind={node.kind as "depot" | "cache" | "event"}
          className="size-10"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`${DISPLAY} block text-base leading-tight font-bold text-[#e6edf0]`}
        >
          {words.title}
        </span>
        <span className="block text-xs leading-snug text-[#e6edf0]/75">
          {words.line}
        </span>
        {reach}
      </span>
    </div>
  );
}

function goLabel(node: MapNode, row: number): string {
  if (isFight(node.kind)) return `Fight ${commanderFor(node.kind, row).name}`;
  if (node.kind === "depot") return "Go to the depot";
  if (node.kind === "cache") return "Open the cache";
  return "Go there";
}

/**
 * The run map (0.11.0): six rows climbing to Warlord Kessra, bottom to top.
 * Your path so far is solid amber; the stops you can take next have a
 * steady outline. Tap any stop ahead to read it, then go. Your Walker, deck
 * and modules sit below. No stop is ever marked as the one to take.
 */
export default function RunMap({
  run,
  onGo,
  onViewDeck,
  onTitle,
}: RunMapProps) {
  const [selected, setSelected] = useState<Selected | null>(null);
  const [reading, setReading] = useState<ModuleId | null>(null);
  const nextRowRef = useRef<HTMLDivElement | null>(null);
  const rows = run.map.rows;
  const nextRow = run.path.length;
  const reachable = reachableNodes(run.map, run.path);
  const picked =
    selected !== null ? (rows[selected.row]?.[selected.index] ?? null) : null;
  const isPickedReachable =
    selected !== null &&
    selected.row === nextRow &&
    reachable.includes(selected.index);

  useEffect(() => {
    nextRowRef.current?.scrollIntoView?.({ block: "center" });
  }, [nextRow]);

  /** The SVG's y for a row's middle (rows are 100 tall, bottom up). */
  const yOf = (row: number) => (rows.length - 1 - row) * 100 + 50;
  const xOf = (row: number, index: number) =>
    X_PCT[rows[row].length]?.[index] ?? 50;

  const links = rows.flatMap((row, r) =>
    row.flatMap((node, i) =>
      node.next.map((j) => {
        const isWalked = run.path[r] === i && run.path[r + 1] === j;
        const isOpen =
          r === nextRow - 1 && run.path[r] === i && reachable.includes(j);
        const isBehind = r < nextRow - 1 || (r === nextRow - 1 && !isOpen);
        return {
          key: `${r}-${i}-${j}`,
          x1: xOf(r, i),
          y1: yOf(r),
          x2: xOf(r + 1, j),
          y2: yOf(r + 1),
          tone: isWalked
            ? "walked"
            : isOpen
              ? "open"
              : isBehind
                ? "behind"
                : "ahead",
        };
      })
    )
  );

  return (
    <div
      data-testid="hp-map"
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onTitle}
            className={`${GHOST_BUTTON} min-h-11 px-3 text-sm`}
          >
            ‹ Title
          </button>
          <p
            className={`${DISPLAY} text-sm font-bold tracking-[0.2em] text-[#7dd3fc] uppercase`}
          >
            Row {Math.min(nextRow + 1, rows.length)} of {rows.length}
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border-2 border-[#334155]/70 bg-[#0b0f14]/45 bg-[repeating-linear-gradient(0deg,transparent_0_23px,rgba(125,211,252,.05)_23px_24px),repeating-linear-gradient(90deg,transparent_0_23px,rgba(125,211,252,.05)_23px_24px)]">
          <div className="relative flex min-h-full flex-col-reverse py-2">
            <svg
              aria-hidden="true"
              viewBox={`0 0 100 ${rows.length * 100}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 inset-y-2 h-[calc(100%-1rem)] w-full"
            >
              {links.map((link) => (
                <line
                  key={link.key}
                  x1={link.x1}
                  y1={link.y1}
                  x2={link.x2}
                  y2={link.y2}
                  data-tone={link.tone}
                  className={`[vector-effect:non-scaling-stroke] ${
                    link.tone === "walked"
                      ? "stroke-[#f59e0b] [stroke-width:4]"
                      : link.tone === "open"
                        ? "stroke-[#ffc145]/80 [stroke-dasharray:6_5] [stroke-width:2.5]"
                        : link.tone === "behind"
                          ? "stroke-[#334155]/50 [stroke-width:2]"
                          : "stroke-[#475569]/80 [stroke-width:2]"
                  }`}
                />
              ))}
            </svg>
            {rows.map((row, r) => (
              <div
                key={r}
                ref={r === nextRow ? nextRowRef : undefined}
                data-testid={`hp-map-row-${r}`}
                className="relative min-h-[4.75rem] flex-1"
              >
                {row.map((node, i) => {
                  const state = stateOf(run, reachable, r, i);
                  const isSelected =
                    selected?.row === r && selected.index === i;
                  const isTappable = state === "reachable" || state === "ahead";
                  const fight = isFight(node.kind);
                  const commander = fight ? commanderFor(node.kind, r) : null;
                  const label = commander
                    ? surnameOf(commander)
                    : KIND_WORD[node.kind];
                  return (
                    <button
                      key={i}
                      type="button"
                      data-testid={`hp-map-node-${r}-${i}`}
                      data-state={state}
                      data-kind={node.kind}
                      data-elite={node.kind === "elite"}
                      aria-pressed={isSelected}
                      aria-label={`${label}, ${KIND_WORD[node.kind]}${
                        state === "reachable" ? ", you can go here" : ""
                      }${state === "done" || state === "current" ? ", taken" : ""}`}
                      disabled={!isTappable}
                      onClick={() =>
                        setSelected(isSelected ? null : { row: r, index: i })
                      }
                      className={`absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 touch-manipulation flex-col items-center gap-0.5 rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                        X_CLASS[row.length]?.[i] ?? "left-1/2"
                      } ${
                        state === "passed"
                          ? "opacity-25"
                          : state === "ahead"
                            ? "opacity-55"
                            : ""
                      }`}
                    >
                      <span
                        className={`relative block rounded-2xl border-2 ${
                          node.kind === "boss" ? "size-16" : "size-14"
                        } ${
                          isSelected
                            ? "hp-target border-[#7dd3fc]"
                            : state === "reachable"
                              ? "hp-ready border-[#ffc145]"
                              : state === "done" || state === "current"
                                ? "border-[#d97706]"
                                : node.kind === "boss" || node.kind === "elite"
                                  ? "border-[#7f1d1d]"
                                  : "border-[#334155]"
                        } ${commander ? PORTRAIT_TILE[commander.id] : "bg-[#1a232d]"}`}
                      >
                        {commander ? (
                          <span className="absolute inset-0 block overflow-hidden rounded-[0.85rem]">
                            <Portrait
                              id={commander.id}
                              expression={
                                state === "done" || state === "current"
                                  ? "defeated"
                                  : "smug"
                              }
                              className={PORTRAIT_FILL}
                            />
                          </span>
                        ) : (
                          <span className="grid size-full place-items-center">
                            <MapNodeIcon
                              kind={node.kind as "depot" | "cache" | "event"}
                              className="size-9"
                            />
                          </span>
                        )}
                        {node.kind === "elite" && (
                          <EliteMark isDim={state !== "reachable"} />
                        )}
                        {(state === "done" || state === "current") && (
                          <span className="absolute -right-1.5 -bottom-1.5 grid size-5 place-items-center rounded-full border-2 border-[#1a1408] bg-[#22c55e] text-xs font-black text-[#052e16]">
                            ✓
                          </span>
                        )}
                      </span>
                      <span
                        className={`${DISPLAY} max-w-20 truncate rounded bg-[#0b0f14]/70 px-1 text-[11px] leading-tight font-bold ${
                          node.kind === "boss"
                            ? "text-[#fca5a5]"
                            : state === "current"
                              ? "text-[#ffc145]"
                              : "text-[#e6edf0]/85"
                        }`}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div
          data-testid="hp-node-preview"
          className="flex min-h-[5.25rem] flex-col justify-center rounded-2xl border-2 border-[#334155] bg-[#1a232d]/90 px-3 py-2"
        >
          {picked && selected ? (
            <NodePreview
              node={picked}
              row={selected.row}
              isReachable={isPickedReachable}
            />
          ) : (
            <p className="text-center text-sm text-[#e6edf0]/75">
              {nextRow === 0
                ? "Where to first? Tap a stop to see what's there."
                : "Pick your next stop. Tap one to see what's there."}
            </p>
          )}
        </div>

        {run.modules.length > 0 && (
          <div className="flex items-center gap-2">
            <ModuleStrip
              modules={run.modules}
              selected={reading}
              onTap={(id) => setReading(reading === id ? null : id)}
            />
            <p
              data-testid="hp-module-read"
              className="min-w-0 flex-1 text-xs leading-snug text-[#e6edf0]/80"
            >
              {reading
                ? `${MODULES[reading].name}: ${MODULES[reading].effect}`
                : "Your modules. Tap one to read it."}
            </p>
          </div>
        )}

        <div className="flex items-stretch gap-2">
          <HullBar
            label="Your Walker"
            hull={run.walker}
            max={run.walkerMax}
            className="flex-1"
          />
          <button
            type="button"
            data-testid="hp-view-deck"
            onClick={onViewDeck}
            className={`${GHOST_BUTTON} ${DISPLAY} flex min-h-14 shrink-0 flex-col items-center justify-center px-3 leading-tight`}
          >
            <span className="text-lg font-bold">{run.deck.length}</span>
            <span className="text-xs">View deck</span>
          </button>
        </div>

        <button
          type="button"
          data-testid="hp-go"
          disabled={!isPickedReachable}
          onClick={() => {
            if (selected && isPickedReachable) onGo(selected.index);
          }}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-6 text-xl font-bold disabled:opacity-40`}
        >
          {picked && selected && isPickedReachable
            ? goLabel(picked, selected.row)
            : "Tap a stop"}
        </button>
      </div>
    </div>
  );
}
