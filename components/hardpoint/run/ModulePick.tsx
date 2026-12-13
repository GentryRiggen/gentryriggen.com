"use client";

import { useState } from "react";
import { MODULES, type ModuleId } from "@/lib/hardpoint/run/modules";
import { commanderFor, moduleSource, nodeAt } from "@/lib/hardpoint/run/run";
import type { RunState } from "@/lib/hardpoint/run/types";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import ModuleIcon from "./ModuleIcon";
import ModuleStrip from "./ModuleStrip";

interface ModulePickProps {
  run: RunState;
  onTake: (id: ModuleId) => void;
}

const TILE =
  "flex w-full touch-manipulation items-center gap-3 rounded-2xl border-2 p-3 text-left transition-[transform,border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]";
const TILE_IDLE = "border-[#334155] bg-[#1a232d]/90 active:scale-[0.98]";
const TILE_PICKED =
  "border-[#ffc145] bg-[#2a2310] shadow-[0_0_0_3px_rgba(255,193,69,.35),0_10px_30px_rgba(0,0,0,.5)]";

/** The kicker, heading and line, by where the pick came from. */
function wordsFor(run: RunState) {
  const source = moduleSource(run);
  if (source === "start") {
    return {
      kicker: "Before the first fight",
      title: "Fit a module",
      line: "It stays with your Walker for the whole run.",
    };
  }
  if (source === "event") {
    return {
      kicker: "The deserter's crate",
      title: "Pick a module",
      line: "He kept his side of the deal.",
    };
  }
  const row = run.stage - 1;
  const beaten = commanderFor(nodeAt(run, row)?.kind ?? "elite", row);
  return {
    kicker: "Elite salvage",
    title: "Pick a module",
    line: `${beaten.name}'s Walker had something worth taking.`,
  };
}

/**
 * A module pick, in the reward style: one of two to start a run, one of
 * three after beating an elite, one of two from the deserter. Tap one,
 * then fit it.
 */
export default function ModulePick({ run, onTake }: ModulePickProps) {
  const [picked, setPicked] = useState<ModuleId | null>(null);
  const [reading, setReading] = useState<ModuleId | null>(null);
  const offer = run.moduleOffer ?? [];
  const isStart = moduleSource(run) === "start";
  const words = wordsFor(run);
  return (
    <div
      data-testid="hp-module-pick"
      data-start={isStart}
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3">
        <div className="hp-rise text-center">
          <p
            className={`${DISPLAY} text-xs font-bold tracking-[0.25em] text-[#7dd3fc] uppercase`}
          >
            {words.kicker}
          </p>
          <h1
            className={`${DISPLAY} text-3xl font-black tracking-wide text-[#ffc145] drop-shadow-[0_3px_0_#7c4204]`}
          >
            {words.title}
          </h1>
          <p className="text-sm text-[#e6edf0]/75">{words.line}</p>
        </div>
        <ul className="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto px-1 py-1">
          {offer.map((id, i) => {
            const def = MODULES[id];
            const isPicked = picked === id;
            return (
              <li key={id} className="hp-rise flex [animation-delay:120ms]">
                <button
                  type="button"
                  data-testid={`hp-module-offer-${i}`}
                  aria-pressed={isPicked}
                  aria-label={`${def.name}: ${def.effect}`}
                  onClick={() => setPicked(id)}
                  className={`${TILE} ${isPicked ? TILE_PICKED : TILE_IDLE}`}
                >
                  <span className="grid size-16 shrink-0 place-items-center rounded-xl border-2 border-[#7c4204] bg-[#0b0f14]/70">
                    <ModuleIcon id={id} className="size-12" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`${DISPLAY} block text-lg leading-tight font-bold text-[#e6edf0]`}
                    >
                      {def.name}
                    </span>
                    <span className="block text-sm leading-snug text-[#e6edf0]/80">
                      {def.effect}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {run.modules.length > 0 && (
          <div className="flex flex-col items-center gap-1">
            <p className="text-xs tracking-wide text-[#e6edf0]/60 uppercase">
              Fitted
            </p>
            <ModuleStrip
              modules={run.modules}
              selected={reading}
              onTap={(id) => setReading(reading === id ? null : id)}
            />
            <p
              data-testid="hp-module-read"
              className="min-h-5 text-center text-xs text-[#e6edf0]/80"
            >
              {reading
                ? `${MODULES[reading].name}: ${MODULES[reading].effect}`
                : ""}
            </p>
          </div>
        )}
        <button
          type="button"
          data-testid="hp-take-module"
          disabled={!picked}
          onClick={() => picked && onTake(picked)}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-6 text-xl font-bold disabled:opacity-40`}
        >
          {picked ? `Fit ${MODULES[picked].name}` : "Tap a module"}
        </button>
      </div>
    </div>
  );
}
