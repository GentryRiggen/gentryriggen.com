"use client";

import { useEffect } from "react";
import { RULES } from "@/lib/hardpoint/battle/cards";
import {
  type Commander,
  rankOf,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import { playSound } from "../audio/sound";
import FactionBadge from "../faction/FactionBadge";
import TopExit from "../menu/TopExit";
import { factionStyle } from "../faction/factionStyle";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "./Portrait";
import { useTypewriter } from "./useTypewriter";

interface CommanderEntranceProps {
  commander: Commander;
  /** What they say as they arrive (typed out). */
  line: string;
  onDone: () => void;
  /**
   * A Proving Grounds drill's title card (0.16.0): "Drill 2: Open Door"
   * in place of their faction and trait (a drill plays without traits).
   */
  drillTitle?: string;
  /** Leave without fighting (a drill): a Back at the top. */
  onBack?: () => void;
}

/** Hazard stripes, for the Warlord's warning bands. */
const STRIPES =
  "bg-[repeating-linear-gradient(135deg,#f59e0b_0_14px,#1a2028_14px_28px)]";

/**
 * Before each battle the commander slides in: portrait, rank and name,
 * title, tagline, their faction and trait, their Walker (smaller than
 * yours for the first commanders, in plain sight), and a line typed out. One
 * tap anywhere goes straight to the fight. The Warlord arrives with warning
 * stripes and a WARLORD banner. On an iPad (0.22.3) it all grows, and on its
 * side the portrait stands beside the rest.
 */
export default function CommanderEntrance({
  commander,
  line,
  onDone,
  drillTitle,
  onBack,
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
      {onBack ? (
        <TopExit label="Back" testId="hp-entrance-back" onClick={onBack} />
      ) : (
        <TopExit
          label="Skip"
          testId="hp-entrance-skip"
          isRight
          onClick={onDone}
        />
      )}
      <div className="relative flex w-full max-w-sm flex-col items-center gap-3 text-center hp-big:max-w-xl hp-big:gap-5 hp-wide:grid hp-wide:max-w-5xl hp-wide:grid-cols-[auto_minmax(0,1fr)] hp-wide:items-center hp-wide:justify-items-start hp-wide:gap-x-14 hp-wide:gap-y-5 hp-wide:text-left">
        {drillTitle ? (
          <p
            data-testid="hp-drill-title"
            className={`${DISPLAY} hp-slam rounded-xl border-2 border-[#d97706] bg-[#1a1203]/90 px-4 py-1 text-2xl hp-big:px-6 hp-big:py-2 hp-big:text-4xl hp-wide:col-start-2 font-black tracking-wide text-[#ffc145] uppercase shadow-[0_8px_24px_rgba(0,0,0,.5)]`}
          >
            {drillTitle}
          </p>
        ) : (
          <p
            data-testid="hp-entrance-faction"
            className="hp-rise flex items-center gap-1.5 hp-big:origin-center hp-big:scale-125 hp-wide:col-start-2 hp-wide:origin-left"
          >
            <FactionBadge faction={commander.faction} isFull />
            <span
              className={`${DISPLAY} text-xs font-bold tracking-wide uppercase ${factionStyle(commander.faction).text}`}
            >
              {FACTIONS[commander.faction].traitName}
            </span>
          </p>
        )}
        {isBoss && (
          <p
            data-testid="hp-entrance-warlord"
            className={`${DISPLAY} hp-slam -my-1 text-6xl hp-big:text-8xl hp-wide:col-start-2 font-black tracking-[0.12em] text-[#ef4444] drop-shadow-[0_4px_0_#450a0a]`}
          >
            WARLORD
          </p>
        )}
        <div
          className={`hp-enter relative overflow-hidden rounded-3xl ring-4 shadow-[0_24px_60px_rgba(0,0,0,.6)] ${
            isBoss
              ? "size-48 ring-[#dc2626] hp-big:size-80 hp-wide:size-[26rem]"
              : "size-40 ring-[#d97706] hp-big:size-72 hp-wide:size-96"
          } hp-wide:col-start-1 hp-wide:row-span-6 hp-wide:row-start-1 hp-wide:self-center ${PORTRAIT_TILE[commander.id]}`}
        >
          <Portrait id={commander.id} className={PORTRAIT_FILL} />
        </div>
        <div className="hp-enter relative [animation-delay:120ms] hp-wide:col-start-2">
          {!isBoss && (
            <p
              className={`${DISPLAY} text-sm font-bold tracking-[0.25em] text-[#ffc145] uppercase hp-big:text-xl`}
            >
              {rankOf(commander)}
            </p>
          )}
          <h2
            id="hp-entrance-name"
            className={`${DISPLAY} text-5xl leading-none font-black tracking-wide uppercase hp-big:text-8xl ${
              isBoss
                ? "text-[#fca5a5] drop-shadow-[0_3px_0_#450a0a]"
                : "text-[#e6edf0] drop-shadow-[0_3px_0_#0b0f14]"
            }`}
          >
            {surnameOf(commander)}
          </h2>
          <p className="mt-1 text-sm font-semibold text-[#7dd3fc] hp-big:mt-2 hp-big:text-xl">
            {commander.title}
          </p>
          {!drillTitle && (
            <p className="mt-1 text-sm text-[#e6edf0]/70 italic hp-big:text-lg">
              “{commander.taunt}”
            </p>
          )}
        </div>
        <div className="hp-enter relative mt-1 w-full rounded-2xl border-2 border-[#fca5a5] bg-[#fff7ed] px-4 py-3 text-left text-[#1a2028] shadow-[0_10px_30px_rgba(0,0,0,.5)] [animation-delay:220ms] hp-big:rounded-3xl hp-big:px-6 hp-big:py-5 hp-wide:col-start-2">
          <span
            aria-hidden="true"
            className="absolute -top-2 left-1/2 block size-3.5 -translate-x-1/2 rotate-45 border-t-2 border-l-2 border-[#fca5a5] bg-[#fff7ed] hp-wide:left-12"
          />
          <p
            data-testid="hp-entrance-line"
            aria-label={line}
            className={`${DISPLAY} min-h-[3rem] text-lg leading-snug font-bold hp-big:min-h-[4.5rem] hp-big:text-2xl`}
          >
            {typed.shown}
            {!typed.isDone && (
              <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-[#1a2028]/70 align-middle" />
            )}
          </p>
        </div>
        <div className="hp-enter flex w-full items-center gap-3 [animation-delay:320ms] hp-big:gap-4 hp-wide:col-start-2">
          <span
            className={`${DISPLAY} shrink-0 text-xs font-bold tracking-wide text-[#fca5a5] uppercase hp-big:text-base`}
          >
            Walker
          </span>
          <span className="flex h-3 flex-1 overflow-hidden rounded-full bg-[#0b0f14] ring-1 ring-[#7f1d1d] hp-big:h-4">
            {/* One segment per hull point, against a full-size Walker, so
                a smaller one shows as plainly shorter. */}
            {Array.from({ length: RULES.walkerHull }, (_, i) => (
              <span
                key={i}
                className={`block h-full flex-1 ${
                  i < commander.walkerHull ? "bg-[#dc2626]" : "bg-transparent"
                }`}
              />
            ))}
          </span>
          <span
            data-testid="hp-entrance-hull"
            className={`${DISPLAY} shrink-0 text-lg leading-none font-bold text-[#e6edf0] hp-big:text-2xl`}
          >
            {commander.walkerHull}
            <span className="text-xs opacity-60 hp-big:text-base"> hull</span>
          </span>
        </div>
        <button
          type="button"
          data-testid="hp-entrance-go"
          onClick={(event) => {
            event.stopPropagation();
            onDone();
          }}
          className={`${AMBER_BUTTON} ${DISPLAY} hp-enter mt-2 min-h-14 w-full text-xl font-bold [animation-delay:400ms] hp-big:min-h-16 hp-big:text-2xl hp-wide:col-start-2`}
        >
          Fight!
        </button>
      </div>
    </div>
  );
}
