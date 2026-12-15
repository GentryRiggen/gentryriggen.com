"use client";

import { useEffect, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { defeatSpeech } from "@/lib/hardpoint/commander/chatter";
import {
  surnameOf,
  type Commander,
} from "@/lib/hardpoint/commander/commanders";
import { playSound } from "../audio/sound";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";
import BestChain, { type BestChainProps } from "../battle/BestChain";
import TopExit from "../menu/TopExit";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "./Portrait";
import { useTypewriter } from "./useTypewriter";

interface CommanderDefeatProps {
  commander: Commander;
  rounds: number;
  /** What the button after the stamp says (Back to battles, See your rank). */
  doneLabel: string;
  onDone: () => void;
  /** Your best chain of the battle, if you made one (0.26.0). */
  bestChain?: BestChainProps["best"];
}

/** How long they hold on, angry, before the face glitches out. */
const GLITCH_MS = 650;
/** Their last words start once the glitch has played out. */
const TALK_MS = GLITCH_MS + 600;
/** The stamp lands this long after the last word. */
const STAMP_MS = 300;

/**
 * Their Walker is down: the portrait glitches to defeated, the last words
 * type out, then a DEFEATED stamp slams on. The first tap skips to the end,
 * the next carries on. The Warlord's is the biggest. On an iPad (0.22.3)
 * the whole scene grows.
 */
export default function CommanderDefeat({
  commander,
  rounds,
  doneLabel,
  onDone,
  bestChain = null,
}: CommanderDefeatProps) {
  const isBoss = commander.isBoss;
  const isReduced = usePrefersReducedMotion();
  const speech = defeatSpeech(commander.id).join("\n");
  const [isTalking, setIsTalking] = useState(false);
  const typed = useTypewriter(speech, 34, isTalking);
  const [isBroken, setIsBroken] = useState(false);
  const [isStamped, setIsStamped] = useState(false);
  const isFaceDown = isBroken || isReduced;

  useEffect(() => {
    const broken = window.setTimeout(() => setIsBroken(true), GLITCH_MS);
    const talking = window.setTimeout(() => setIsTalking(true), TALK_MS);
    return () => {
      window.clearTimeout(broken);
      window.clearTimeout(talking);
    };
  }, []);

  useEffect(() => {
    if (!typed.isDone || isStamped) return;
    const timer = window.setTimeout(() => setIsStamped(true), STAMP_MS);
    return () => window.clearTimeout(timer);
  }, [typed.isDone, isStamped]);

  useEffect(() => {
    if (isStamped) playSound("stamp");
  }, [isStamped]);

  const handleTap = () => {
    if (!isStamped) {
      typed.finish();
      setIsBroken(true);
      setIsStamped(true);
      return;
    }
    onDone();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-defeat-stamp"
      data-testid="hp-defeat"
      data-boss={isBoss}
      onClick={handleTap}
      className={`fixed inset-0 z-50 flex touch-manipulation flex-col items-center justify-center overflow-hidden bg-[#0b0f14]/85 px-6 backdrop-blur-[2px] ${SAFE_INSETS}`}
    >
      {/* safe-area-ok: decorative fire glow, nothing touchable */}
      <div
        aria-hidden="true"
        className={`hp-flash pointer-events-none absolute inset-0 ${
          isBoss
            ? "bg-[radial-gradient(circle_at_50%_35%,rgba(255,193,69,.45),rgba(220,38,38,.25)_40%,transparent_70%)]"
            : "bg-[radial-gradient(circle_at_50%_35%,rgba(255,193,69,.3),transparent_60%)]"
        }`}
      />
      <TopExit label="Back" testId="hp-defeat-back" onClick={onDone} />
      <div className="relative flex w-full max-w-sm flex-col items-center gap-4 text-center hp-big:max-w-xl hp-big:gap-6">
        <div
          className={`relative overflow-hidden rounded-3xl ring-4 shadow-[0_24px_60px_rgba(0,0,0,.6)] ${
            isBoss
              ? "size-44 ring-[#dc2626] hp-big:size-72"
              : "size-36 ring-[#7f1d1d] hp-big:size-64"
          } ${PORTRAIT_TILE[commander.id]} ${isFaceDown ? "grayscale-[.35]" : ""}`}
        >
          <span
            key={isFaceDown ? "down" : "up"}
            className={`absolute inset-0 block ${isFaceDown ? "hp-glitch" : "hp-shake"}`}
          >
            <Portrait
              id={commander.id}
              expression={isFaceDown ? "defeated" : "angry"}
              className={PORTRAIT_FILL}
            />
          </span>
        </div>
        <p
          data-testid="hp-defeat-speech"
          aria-label={speech}
          className={`${DISPLAY} relative min-h-[5.5rem] text-lg leading-snug font-bold whitespace-pre-line text-[#e6edf0] hp-big:min-h-[8rem] hp-big:text-2xl`}
        >
          {typed.shown}
        </p>
        <div
          className={`relative grid w-full place-items-center ${isBoss ? "min-h-[9.5rem] hp-big:min-h-[13rem]" : "min-h-[7rem] hp-big:min-h-[10rem]"}`}
        >
          {isStamped && (
            <h2
              id="hp-defeat-stamp"
              data-testid="hp-defeat-stamp"
              className={`${DISPLAY} hp-stamp -rotate-6 rounded-xl border-4 px-4 py-1 hp-big:rounded-2xl hp-big:border-[6px] hp-big:px-6 hp-big:py-2 leading-none font-black tracking-wider uppercase ${
                isBoss
                  ? "border-[#ffc145] text-[#ffc145] shadow-[0_0_40px_rgba(255,193,69,.45)]"
                  : "border-[#ef4444] text-[#f87171]"
              }`}
            >
              <span
                className={`block ${isBoss ? "text-6xl hp-big:text-8xl" : "text-5xl hp-big:text-7xl"}`}
              >
                {isBoss ? "WARLORD" : surnameOf(commander)}
              </span>
              <span
                className={`block ${isBoss ? "text-4xl hp-big:text-6xl" : "text-3xl hp-big:text-5xl"}`}
              >
                defeated
              </span>
            </h2>
          )}
        </div>
        <p className="text-sm text-[#e6edf0]/75 hp-big:text-lg">
          {isBoss
            ? `The last fortress falls after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`
            : `Command Walker down after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`}
        </p>
        <BestChain best={bestChain} />
        <button
          type="button"
          data-testid="hp-end-done"
          tabIndex={isStamped ? 0 : -1}
          onClick={(event) => {
            event.stopPropagation();
            onDone();
          }}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full text-xl font-bold transition-opacity hp-big:min-h-16 hp-big:max-w-md hp-big:text-2xl ${
            isStamped ? "" : "pointer-events-none opacity-0"
          }`}
        >
          {doneLabel}
        </button>
      </div>
    </div>
  );
}
