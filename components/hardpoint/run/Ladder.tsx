"use client";

import { useState } from "react";
import { COMMANDERS } from "@/lib/hardpoint/run/commanders";
import { MODULES, type ModuleId } from "@/lib/hardpoint/run/modules";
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
import ModuleIcon from "./ModuleIcon";
import ModuleStrip from "./ModuleStrip";

interface LadderProps {
  run: RunState;
  onFight: () => void;
  onViewDeck: () => void;
  onTitle: () => void;
}

type NodeState = "done" | "current" | "locked";

/**
 * The run map: six commanders, the boss at the top (elites marked with a
 * skull, each commander's module beside their hull), your Walker, modules
 * and deck below, and the button into the next fight.
 */
export default function Ladder({
  run,
  onFight,
  onViewDeck,
  onTitle,
}: LadderProps) {
  const current = COMMANDERS[run.stage];
  const [reading, setReading] = useState<ModuleId | null>(null);
  const nodes = COMMANDERS.map((commander, i) => ({
    commander,
    index: i,
    state: (i < run.stage
      ? "done"
      : i === run.stage
        ? "current"
        : "locked") as NodeState,
  })).reverse();
  return (
    <div
      data-testid="hp-ladder"
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3">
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
            Battle {run.stage + 1} of {COMMANDERS.length}
          </p>
        </div>

        <ol className="flex min-h-0 flex-1 flex-col justify-center gap-1.5 overflow-y-auto py-1">
          {nodes.map(({ commander, index, state }) => (
            <li key={commander.name} className="relative">
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-2 left-[1.95rem] h-3 w-1 rounded-full ${
                    state === "locked" ? "bg-[#334155]" : "bg-[#d97706]"
                  }`}
                />
              )}
              <div
                data-testid={`hp-node-${index}`}
                data-state={state}
                className={`relative flex items-center gap-3 rounded-2xl border-2 px-2.5 py-1.5 ${
                  state === "current"
                    ? "hp-ready border-[#ffc145] bg-[#2a2310]"
                    : state === "done"
                      ? "border-[#7c4204]/70 bg-[#1a1408]/70"
                      : "border-[#334155] bg-[#141b22]/80"
                } ${commander.isBoss && state !== "current" ? "border-[#7f1d1d]" : ""} ${
                  commander.isElite && state === "locked"
                    ? "border-[#7f1d1d]/70"
                    : ""
                }`}
                data-elite={commander.isElite}
              >
                {commander.isElite && <EliteMark isDim={state === "locked"} />}
                <span
                  className={`relative block size-11 shrink-0 rounded-xl ${
                    state === "locked"
                      ? "bg-[#1f2731]"
                      : PORTRAIT_TILE[commander.id]
                  }`}
                >
                  <span className="absolute inset-0 block overflow-hidden rounded-xl">
                    <Portrait
                      id={commander.id}
                      expression={state === "done" ? "defeated" : "smug"}
                      className={`${PORTRAIT_FILL} ${state === "locked" ? "opacity-30 brightness-0 invert" : ""}`}
                    />
                  </span>
                  {state === "done" && (
                    <span className="absolute -right-1.5 -bottom-1.5 grid size-5 place-items-center rounded-full border-2 border-[#1a1408] bg-[#22c55e] text-xs font-black text-[#052e16]">
                      ✓
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`${DISPLAY} block truncate text-base leading-tight font-bold ${
                      state === "locked"
                        ? "text-[#e6edf0]/45"
                        : commander.isBoss
                          ? "text-[#fca5a5]"
                          : "text-[#e6edf0]"
                    }`}
                  >
                    {commander.name}
                  </span>
                  <span
                    className={`block truncate text-xs ${
                      state === "locked"
                        ? "text-[#e6edf0]/35"
                        : "text-[#e6edf0]/70"
                    }`}
                  >
                    {commander.isBoss ? "Boss · " : ""}
                    {commander.isElite ? "Elite · " : ""}
                    {commander.title}
                  </span>
                </span>
                {commander.modules.map((id) => (
                  <span
                    key={id}
                    role="img"
                    aria-label={`Module: ${MODULES[id].name}`}
                    className={`grid size-8 shrink-0 place-items-center rounded-lg border border-[#7f1d1d] bg-[#0b0f14]/60 ${
                      state === "locked" ? "opacity-40" : ""
                    }`}
                  >
                    <ModuleIcon id={id} className="size-6" />
                  </span>
                ))}
                <span
                  className={`${DISPLAY} shrink-0 text-right text-xs leading-tight font-bold ${
                    state === "locked" ? "text-[#e6edf0]/35" : "text-[#fca5a5]"
                  }`}
                >
                  <span className="block text-base">{commander.walker}</span>
                  hull
                </span>
              </div>
            </li>
          ))}
        </ol>

        <p
          data-testid="hp-taunt"
          className="text-center text-sm text-[#e6edf0]/80 italic"
        >
          “{current.taunt}”
        </p>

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
          data-testid="hp-fight"
          onClick={onFight}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-6 text-xl font-bold`}
        >
          Fight {current.name}
        </button>
      </div>
    </div>
  );
}
