"use client";

import { useEffect, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { speechOf } from "@/lib/hardpoint/commander/chatter";
import {
  surnameOf,
  type Commander,
} from "@/lib/hardpoint/commander/commanders";
import { hushLine, speakLine } from "../audio/commanderVoice";
import { playSound } from "../audio/sound";
import BestChain, { type BestChainProps } from "../battle/BestChain";
import FacePoster, { POSTER_WORDS } from "../menu/FacePoster";
import { HEADING, MUTED } from "../menu/look";
import TopExit from "../menu/TopExit";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { dealFace, FACE_SOUND, rememberFace } from "../cinema/face/ways";
import { useTypewriter } from "./useTypewriter";

interface CommanderDefeatProps {
  commander: Commander;
  rounds: number;
  /** What the button after the stamp says (Back to battles, See your rank). */
  doneLabel: string;
  onDone: () => void;
  /** Fight them again (Practice). */
  onAgain?: () => void;
  /** Your best chain of the battle, if you made one (0.26.0). */
  bestChain?: BestChainProps["best"];
}

/** How long they hold on, angry, before the picture goes. */
const BREAK_MS = 650;
/** Their last words start once most of that has played out. */
const TALK_MS = BREAK_MS + 1000;
/** The stamp lands this long after the last word. */
const STAMP_MS = 300;

/**
 * Their Walker is down: their face, the size of the screen, goes one of many
 * ways (0.57.0, cinema/face) to defeated, the last words type out, then their name and "defeated" land. The first tap skips to the end,
 * the next carries on. The Warlord's is the biggest. On an iPad (0.22.3)
 * the whole scene grows.
 */
export default function CommanderDefeat({
  commander,
  rounds,
  doneLabel,
  onDone,
  onAgain,
  bestChain = null,
}: CommanderDefeatProps) {
  const isBoss = commander.isBoss;
  const isReduced = usePrefersReducedMotion();
  const speech = speechOf(commander.id);
  const [isTalking, setIsTalking] = useState(false);
  const typed = useTypewriter(speech, 34, isTalking);
  const [isBroken, setIsBroken] = useState(false);
  const [isStamped, setIsStamped] = useState(false);
  const isFaceDown = isBroken || isReduced;
  const [way] = useState(() => dealFace("goodbye", commander.faction));

  useEffect(() => rememberFace("goodbye", way), [way]);

  useEffect(() => {
    if (isBroken && !isReduced) playSound(FACE_SOUND[way]);
  }, [isBroken, isReduced, way]);

  useEffect(() => {
    const broken = window.setTimeout(() => setIsBroken(true), BREAK_MS);
    const talking = window.setTimeout(() => setIsTalking(true), TALK_MS);
    return () => {
      window.clearTimeout(broken);
      window.clearTimeout(talking);
    };
  }, []);

  useEffect(() => {
    if (!isTalking) return;
    speakLine(commander.id, speech);
    return hushLine;
  }, [commander.id, isTalking, speech]);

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
      className={`fixed inset-0 z-50 flex touch-manipulation justify-center overflow-hidden bg-black ${SAFE_BOTTOM} ${SAFE_SIDES} ${SAFE_TOP}`}
    >
      <FacePoster
        who={commander.id}
        expression={isFaceDown ? "defeated" : "angry"}
        motion={isFaceDown ? "" : "hp-shake"}
        film={
          isReduced
            ? null
            : { way, from: "angry", to: "defeated", isOn: isBroken }
        }
      />
      <TopExit label="Back" testId="hp-defeat-back" onClick={onDone} />
      <div className={POSTER_WORDS}>
        <p
          data-testid="hp-defeat-speech"
          aria-label={speech}
          className={`${HEADING} min-h-[5.5rem] text-2xl font-semibold whitespace-pre-line [text-shadow:0_0_12px_#000] hp-big:min-h-[8rem] hp-big:text-4xl`}
        >
          {typed.shown}
        </p>
        <div
          className={
            isBoss
              ? "min-h-[10.5rem] [@media(min-height:481px)_and_(max-height:700px)]:min-h-[8rem] [@media(max-height:480px)]:min-h-12 hp-big:min-h-[18rem]"
              : "min-h-[7.5rem] [@media(min-height:481px)_and_(max-height:700px)]:min-h-[6rem] [@media(max-height:480px)]:min-h-12 hp-big:min-h-[12.5rem]"
          }
        >
          {isStamped && (
            <h2
              id="hp-defeat-stamp"
              data-testid="hp-defeat-stamp"
              className={`${HEADING} hp-land leading-[.86] ${
                isBoss
                  ? "text-[5.5rem] [@media(min-height:481px)_and_(max-height:700px)]:text-[4.5rem] [@media(max-height:480px)]:text-[3.5rem] hp-big:text-[10rem]"
                  : "text-[4.25rem] [@media(min-height:481px)_and_(max-height:700px)]:text-[3.5rem] [@media(max-height:480px)]:text-[3.5rem] hp-big:text-[7rem]"
              }`}
            >
              <span className="block [@media(max-height:480px)]:inline">
                {isBoss ? "Warlord" : surnameOf(commander)}
              </span>{" "}
              <span className="block text-[var(--hp-neon,#e4ff1a)] [@media(max-height:480px)]:inline">
                defeated
              </span>
            </h2>
          )}
        </div>
        <p className={`text-sm hp-big:text-lg ${MUTED}`}>
          {isBoss
            ? `The last fortress falls after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`
            : `Command Walker down after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`}
        </p>
        <div className="empty:hidden [&>p]:mt-0 [&>p]:justify-start">
          <BestChain best={bestChain} />
        </div>
        <button
          type="button"
          data-testid="hp-end-done"
          tabIndex={isStamped ? 0 : -1}
          onClick={(event) => {
            event.stopPropagation();
            onDone();
          }}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full shrink-0 text-[1.75rem] font-semibold hp-big:min-h-16 hp-big:max-w-md hp-big:text-3xl ${
            isStamped ? "" : "pointer-events-none opacity-0"
          }`}
        >
          {doneLabel}
        </button>
        {onAgain && (
          <button
            type="button"
            data-testid="hp-end-again"
            tabIndex={isStamped ? 0 : -1}
            onClick={(event) => {
              event.stopPropagation();
              onAgain();
            }}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 w-full shrink-0 bg-black/60 text-xl hp-big:min-h-14 hp-big:max-w-md hp-big:text-2xl ${
              isStamped ? "" : "pointer-events-none opacity-0"
            }`}
          >
            Rematch
          </button>
        )}
      </div>
    </div>
  );
}
