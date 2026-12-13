"use client";

import { useEffect } from "react";
import { rankOf, surnameOf } from "@/lib/hardpoint/run/commanders";
import { RUN } from "@/lib/hardpoint/run/run";
import type { Commander } from "@/lib/hardpoint/run/commanders";
import { MODULES } from "@/lib/hardpoint/run/modules";
import ModuleIcon from "../run/ModuleIcon";
import { playSound } from "../audio/sound";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "./Portrait";
import { useTypewriter } from "./useTypewriter";

interface CommanderEntranceProps {
  commander: Commander;
  /** 0-based map row. */
  stage: number;
  /** What they say as they arrive (typed out). */
  line: string;
  onDone: () => void;
}

/** Hazard stripes, for the Warlord's warning bands. */
const STRIPES =
  "bg-[repeating-linear-gradient(135deg,#f59e0b_0_14px,#1a2028_14px_28px)]";

/**
 * Before each battle the commander slides in: portrait, rank and name,
 * title, tagline, their Walker, and a line typed out. One tap anywhere goes
 * straight to the fight. The Warlord arrives with warning stripes and a
 * WARLORD banner; an elite with a skull tab. Their modules are listed.
 */
export default function CommanderEntrance({
  commander,
  stage,
  line,
  onDone,
}: CommanderEntranceProps) {
  const isBoss = commander.isBoss;
  const typed = useTypewriter(line);

  useEffect(() => {
    playSound(isBoss ? "warlord" : "sting");
  }, [isBoss]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-entrance-name"
      data-testid="hp-entrance"
      data-boss={isBoss}
      onClick={onDone}
      className={`fixed inset-0 z-50 flex touch-manipulation flex-col items-center justify-center overflow-hidden bg-[#0b0f14]/90 px-5 backdrop-blur-[2px] ${SAFE_INSETS}`}
    >
      {isBoss && (
        <>
          {/* safe-area-ok: decorative warning flash and stripes, nothing touchable */}
          <div
            aria-hidden="true"
            className="hp-warn pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(220,38,38,.45),transparent_65%)]"
          />
          <div
            aria-hidden="true"
            className={`hp-stripes pointer-events-none absolute inset-x-0 top-0 h-5 opacity-90 ${STRIPES}`}
          />
          <div
            aria-hidden="true"
            className={`hp-stripes pointer-events-none absolute inset-x-0 bottom-0 h-5 opacity-90 ${STRIPES}`}
          />
        </>
      )}
      <div className="relative flex w-full max-w-sm flex-col items-center gap-3 text-center">
        <p
          className={`${DISPLAY} hp-rise text-xs font-bold tracking-[0.3em] text-[#7dd3fc] uppercase`}
        >
          Row {stage + 1} of {RUN.rows}
        </p>
        {commander.isElite && (
          <p
            data-testid="hp-entrance-elite"
            className={`${DISPLAY} hp-rise -mt-1 flex items-center gap-1.5 rounded-md border border-[#450a0a] bg-[repeating-linear-gradient(135deg,#b91c1c_0_8px,#450a0a_8px_16px)] px-2 py-0.5 text-xs font-bold tracking-[0.2em] text-[#fff7ed] uppercase`}
          >
            ☠ Elite · beat them for a module
          </p>
        )}
        {isBoss && (
          <p
            data-testid="hp-entrance-warlord"
            className={`${DISPLAY} hp-slam -my-1 text-6xl font-black tracking-[0.12em] text-[#ef4444] drop-shadow-[0_4px_0_#450a0a]`}
          >
            WARLORD
          </p>
        )}
        <div
          className={`hp-enter relative overflow-hidden rounded-3xl ring-4 shadow-[0_24px_60px_rgba(0,0,0,.6)] ${
            isBoss ? "size-48 ring-[#dc2626]" : "size-40 ring-[#d97706]"
          } ${PORTRAIT_TILE[commander.id]}`}
        >
          <Portrait id={commander.id} className={PORTRAIT_FILL} />
        </div>
        <div className="hp-enter relative [animation-delay:120ms]">
          {!isBoss && (
            <p
              className={`${DISPLAY} text-sm font-bold tracking-[0.25em] text-[#ffc145] uppercase`}
            >
              {rankOf(commander)}
            </p>
          )}
          <h2
            id="hp-entrance-name"
            className={`${DISPLAY} text-5xl leading-none font-black tracking-wide uppercase ${
              isBoss
                ? "text-[#fca5a5] drop-shadow-[0_3px_0_#450a0a]"
                : "text-[#e6edf0] drop-shadow-[0_3px_0_#0b0f14]"
            }`}
          >
            {surnameOf(commander)}
          </h2>
          <p className="mt-1 text-sm font-semibold text-[#7dd3fc]">
            {commander.title}
          </p>
          <p className="mt-1 text-sm text-[#e6edf0]/70 italic">
            “{commander.taunt}”
          </p>
        </div>
        <div className="hp-enter relative mt-1 w-full rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] px-4 py-3 text-left text-[#1a2028] shadow-[0_10px_30px_rgba(0,0,0,.5)] [animation-delay:220ms]">
          <span
            aria-hidden="true"
            className="absolute -top-2 left-1/2 block size-3.5 -translate-x-1/2 rotate-45 border-t-2 border-l-2 border-[#fca5a5] bg-[#fff7ed]"
          />
          <p
            data-testid="hp-entrance-line"
            aria-label={line}
            className={`${DISPLAY} min-h-[3rem] text-lg leading-snug font-bold`}
          >
            {typed.shown}
            {!typed.isDone && (
              <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-[#1a2028]/70 align-middle" />
            )}
          </p>
        </div>
        <div className="hp-enter flex w-full items-center gap-3 [animation-delay:320ms]">
          <span
            className={`${DISPLAY} shrink-0 text-xs font-bold tracking-wide text-[#fca5a5] uppercase`}
          >
            Walker
          </span>
          <span className="block h-3 flex-1 overflow-hidden rounded-full bg-[#0b0f14] ring-1 ring-[#7f1d1d]">
            <span className="block h-full w-full rounded-full bg-gradient-to-r from-[#b91c1c] to-[#ef4444]" />
          </span>
          <span
            data-testid="hp-entrance-hull"
            className={`${DISPLAY} shrink-0 text-lg leading-none font-bold text-[#e6edf0]`}
          >
            {commander.walker}
            <span className="text-xs opacity-60"> hull</span>
          </span>
        </div>
        {commander.modules.length > 0 && (
          <ul
            data-testid="hp-entrance-modules"
            className="hp-enter flex w-full flex-col gap-1.5 [animation-delay:360ms]"
          >
            {commander.modules.map((id) => (
              <li
                key={id}
                className="flex items-center gap-2 rounded-xl border border-[#7f1d1d] bg-[#1a0f12]/80 px-2 py-1.5 text-left"
              >
                <ModuleIcon id={id} className="size-8 shrink-0" />
                <span className="min-w-0 text-xs leading-snug text-[#e6edf0]/85">
                  <span
                    className={`${DISPLAY} font-bold text-[#fca5a5] uppercase`}
                  >
                    {MODULES[id].name}
                  </span>{" "}
                  {MODULES[id].effect}
                </span>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          data-testid="hp-entrance-go"
          onClick={(event) => {
            event.stopPropagation();
            onDone();
          }}
          className={`${AMBER_BUTTON} ${DISPLAY} hp-enter mt-2 min-h-14 w-full text-xl font-bold [animation-delay:400ms]`}
        >
          Fight!
        </button>
      </div>
    </div>
  );
}
