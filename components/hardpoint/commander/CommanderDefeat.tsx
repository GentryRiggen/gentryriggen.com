"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { speechOf } from "@/lib/hardpoint/commander/chatter";
import {
  surnameOf,
  type Commander,
} from "@/lib/hardpoint/commander/commanders";
import { playSound } from "../audio/sound";
import BestChain, { type BestChainProps } from "../battle/BestChain";
import FacePoster, { POSTER_WORDS } from "../menu/FacePoster";
import { HEADING, MUTED } from "../menu/look";
import TopExit from "../menu/TopExit";
import WatchBack from "../watch/WatchBack";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
  THIN,
} from "../styles";
import { useBeats } from "../cinema/useBeats";
import CountUp from "../battle/CountUp";
import Ground from "../ground/Ground";
import { paced } from "@/lib/hardpoint/voice/pace";
import SpokenText from "./SpokenText";
import { useSpokenLine } from "./useSpokenLine";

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
  /** The longest you had made against them before. */
  record?: BestChainProps["record"];
  /** How often you have beaten them before: other last words (0.59.0). */
  beaten?: number;
  /** An ordinary ranked win: straight on to the next fight (0.59.0). */
  nextFight?: NextFight | null;
  /**
   * Opens the battle again to step through it (0.98.0). `nextFight`'s own
   * summary has its button, but on a phone on its side.
   */
  onWatch?: () => void;
  /** A line for the top corner, once the buttons are there (0.99.0). */
  note?: ReactNode;
}

/** What an ordinary ranked win did, and the way on from it. */
export interface NextFight {
  summary: ReactNode;
  onNext: () => void;
  onMenu: () => void;
}

/** Their face, beaten, before the last words start (0.59.0: no dead air). */
const TALK_MS = 750;
/** The stamp lands this long after the last word. */
const STAMP_MS = 300;
/** How long a letter takes without a voice. */
const MS_PER_CHAR = paced(34);
/**
 * With a way on: a column, the words above and the bar of buttons at the
 * foot; the words pad by the top and sides, the bar by the bottom and sides.
 */
const NEXT_FRAME = "flex-col";
/** The result's pane: smoked glass, so it reads over the face. */
const SHEET =
  "rounded-[8px] border border-white/15 bg-[#070b11]/75 px-4 shadow-[0_18px_40px_-20px_rgba(0,0,0,.9)] backdrop-blur-md";

/**
 * Their Walker is down (0.66.0, the Reset): on their own ground, drained,
 * their face comes up on a pane of glass, the last words are said, then a
 * clean title (Victory) and the debrief. Three beats (0.64.0): a tap anywhere but
 * on a button ends the face; on their words the first tap shows them whole
 * and the next moves on (0.65.3). Skip jumps to the stamp. The Warlord's
 * is the biggest. On an iPad (0.22.3) the whole scene grows.
 */
export default function CommanderDefeat({
  commander,
  rounds,
  doneLabel,
  onDone,
  onAgain,
  bestChain = null,
  record = null,
  beaten = 0,
  nextFight = null,
  onWatch,
  note = null,
}: CommanderDefeatProps) {
  const isBoss = commander.isBoss;
  // Kept from when it came up: the win counts while they are still talking.
  const [speech] = useState(() => speechOf(commander.id, beaten));
  const scene = useRef<HTMLDivElement>(null);
  const beats = useBeats(
    [
      { id: "break", ms: TALK_MS },
      { id: "words", isLine: true },
      { id: "stamp", hasButtons: true },
    ],
    { canSkip: true, root: scene }
  );
  const { done, shown } = beats;
  const isWordsWhole = beats.isWhole("words");
  const isTalking = beats.has("words");
  const isStamped = beats.has("stamp");
  const isWordsCut = beats.isCut("words");
  const spoken = useSpokenLine(commander.id, speech, {
    isRunning: isTalking,
    msPerChar: MS_PER_CHAR,
  });
  const { finish, reveal } = spoken;
  const canTap = beats.isLive("stamp");
  /** The buttons: there from the start, so nothing moves. */
  const hidden = `${isStamped ? "" : "opacity-0"} ${canTap ? "" : "pointer-events-none"}`;

  useEffect(() => {
    if (isWordsCut) finish();
  }, [finish, isWordsCut]);

  // A first tap shows their words whole; the voice carries on.
  useEffect(() => {
    if (isWordsWhole) reveal();
  }, [isWordsWhole, reveal]);

  useEffect(() => {
    if (spoken.shown >= speech.length) shown("words");
  }, [shown, speech.length, spoken.shown]);

  useEffect(() => {
    if (!isTalking || !spoken.isDone) return;
    const timer = window.setTimeout(() => done("words"), STAMP_MS);
    return () => window.clearTimeout(timer);
  }, [done, isTalking, spoken.isDone]);

  useEffect(() => {
    if (isStamped) playSound("blip");
  }, [isStamped]);

  const hasChain = bestChain !== null && bestChain.count >= 2;
  const roundsLine = (
    <>
      {isBoss
        ? "The last fortress falls after "
        : "Hardpoint held. Their Walker went down after "}
      <span className="text-[#eef2f7]">
        <CountUp to={rounds} delayMs={300} />
      </span>
      {rounds === 1 ? " round." : " rounds."} Pilot clear.
    </>
  );

  const words = (
    <div className={POSTER_WORDS}>
      <p
        data-testid="hp-defeat-speech"
        data-beat="words"
        aria-label={speech}
        className={`${HEADING} min-h-[5.5rem] text-2xl font-semibold whitespace-pre-line [text-shadow:0_1px_14px_rgba(0,0,0,.7)] hp-big:min-h-[8rem] hp-big:text-4xl`}
      >
        {/* Smoked glass behind them, so they read over the face; it comes up with the first letter, all at once. */}
        <span
          className={`inline-block rounded-[10px] border border-white/15 bg-[#070b11]/45 px-3 py-1.5 backdrop-blur-xl backdrop-saturate-150 transition-opacity duration-200 ${spoken.shown > 0 ? "" : "opacity-0"}`}
        >
          <SpokenText text={speech} shown={spoken.shown} />
        </span>
      </p>
      <div
        className={
          nextFight
            ? "min-h-[3.25rem] hp-big:min-h-[5rem]"
            : isBoss
              ? "min-h-[10.5rem] [@media(min-height:481px)_and_(max-height:700px)]:min-h-[8rem] [@media(max-height:480px)]:min-h-12 hp-big:min-h-[18rem]"
              : "min-h-[7.5rem] [@media(min-height:481px)_and_(max-height:700px)]:min-h-[6rem] [@media(max-height:480px)]:min-h-12 hp-big:min-h-[12.5rem]"
        }
      >
        {isStamped && (
          <h2
            id="hp-defeat-stamp"
            data-testid="hp-defeat-stamp"
            className="hp-fade flex flex-col gap-2"
          >
            <span
              className={`${THIN} block border-y border-white/20 bg-[#0a1017]/55 py-2 pl-[.4em] text-center tracking-[.4em] text-white backdrop-blur-md [text-shadow:0_0_18px_rgba(255,255,255,.45)] ${
                isBoss
                  ? "text-[2.6rem] hp-big:text-[4rem]"
                  : "text-[2.2rem] hp-big:text-[3.4rem]"
              } [@media(max-height:480px)]:text-[1.6rem]`}
            >
              Victory
            </span>
            <span
              className={`${DISPLAY} block text-center text-2xl leading-none font-semibold text-[#eef2f7] [text-shadow:0_1px_3px_rgba(0,0,0,.9),0_0_18px_rgba(0,0,0,.8)] hp-big:text-4xl`}
            >
              {isBoss ? "Warlord" : surnameOf(commander)}{" "}
              <span className="text-[var(--hp-neon-text,var(--hp-neon,#f2c14e))]">
                defeated
              </span>
            </span>
          </h2>
        )}
      </div>
      {!nextFight && (
        <>
          <p className="text-sm leading-snug hp-big:text-lg">
            {/* On smoked glass like the speech: it can sit over the poster. */}
            <span className="inline-block rounded-[8px] border border-white/10 bg-[#070b11]/55 px-2.5 py-1 text-[#dbe3ec] backdrop-blur-xl backdrop-saturate-150">
              {roundsLine}
            </span>
          </p>
          <div className="empty:hidden [&>p]:mt-0 [&>p]:justify-start">
            <BestChain best={bestChain} record={record} />
          </div>
          <button
            type="button"
            data-testid="hp-end-done"
            tabIndex={isStamped ? 0 : -1}
            onClick={onDone}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full shrink-0 text-[1.75rem] font-semibold hp-big:min-h-16 hp-big:max-w-md hp-big:text-3xl ${hidden}`}
          >
            {doneLabel}
          </button>
          {onAgain && (
            <button
              type="button"
              data-testid="hp-end-again"
              tabIndex={isStamped ? 0 : -1}
              onClick={onAgain}
              className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 w-full shrink-0 bg-[#0a1017]/60 backdrop-blur-sm text-xl hp-big:min-h-14 hp-big:max-w-md hp-big:text-2xl ${hidden}`}
            >
              Rematch
            </button>
          )}
          {onWatch && (
            <WatchBack
              onWatch={onWatch}
              isHidden={!isStamped}
              className={`-my-1 w-full hp-big:max-w-md ${hidden}`}
            />
          )}
        </>
      )}
      {/* The result on a pane of glass, so it reads over the face as it
            scrolls; its room is kept from the start, so the words never
            jump. */}
      {nextFight && (
        <div
          key={String(isStamped)}
          data-testid="hp-defeat-sheet"
          className={`${SHEET} ${isStamped ? "hp-rise" : "invisible"} ${canTap ? "" : "pointer-events-none"}`}
          aria-hidden={!isStamped}
        >
          <div
            className={`flex flex-col gap-1 border-b border-white/15 py-3 [&>p]:mt-0 [&>p]:justify-start ${
              // On a short phone the result and its debrief need the room.
              hasChain ? "" : "[@media(max-height:700px)]:hidden"
            }`}
          >
            <p
              className={`text-sm leading-snug hp-big:text-base [@media(max-height:700px)]:hidden ${MUTED}`}
            >
              {roundsLine}
            </p>
            <BestChain best={bestChain} record={record} />
          </div>
          {nextFight.summary}
        </div>
      )}
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-defeat-stamp"
      data-testid="hp-defeat"
      data-boss={isBoss}
      data-beat-at={beats.id}
      ref={scene}
      onClick={beats.onClick}
      className={`fixed inset-0 z-50 flex touch-manipulation overflow-hidden ${nextFight ? NEXT_FRAME : `justify-center ${SAFE_BOTTOM} ${SAFE_SIDES} ${SAFE_TOP}`}`}
    >
      {/* Their ground, the wreck's smoke still on it: quiet, drained. */}
      <Ground
        ground={commander.faction}
        veil="menu"
        className="[filter:saturate(.55)_brightness(.85)]"
      />
      <FacePoster
        who={commander.id}
        // Beaten from the first frame (0.74.2): no angry flash first.
        expression="defeated"
        beat="break words"
      />
      {!isStamped && (
        <TopExit
          label="Skip"
          testId="hp-defeat-skip"
          isRight
          onClick={beats.skip}
        />
      )}
      {/* On its side a phone has no room for it in the summary. */}
      {nextFight && onWatch && isStamped && (
        <WatchBack
          onWatch={onWatch}
          testId="hp-watch-back-side"
          className="absolute top-[max(0.5rem,env(safe-area-inset-top))] right-1/2 z-10 hidden px-2 [@media(max-height:480px)]:block"
        />
      )}
      {/* Skip was in the other corner: no tap meant for it lands here. */}
      {isStamped && (
        <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] z-10">
          {note}
        </div>
      )}
      {nextFight ? (
        <>
          <div
            className={`relative flex min-h-0 w-full flex-1 justify-center ${SAFE_TOP} ${SAFE_SIDES}`}
          >
            {words}
          </div>
          {/* The way on (0.83.1): a bar of glass across the foot of the
              screen, edge to edge and down under the home bar, with the
              result scrolling above it. On its side, under the words. */}
          <div
            data-testid="hp-end-bar"
            className={`relative z-10 w-full shrink-0 border-t pt-3 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] transition-colors duration-300 landscape:w-1/2 landscape:border-transparent landscape:bg-transparent landscape:pt-2 landscape:backdrop-blur-none ${
              isStamped
                ? "border-white/10 bg-[#070b11]/80 backdrop-blur-md"
                : "border-transparent"
            }`}
          >
            <div className="mx-auto grid w-full max-w-md grid-cols-[2fr_3fr] gap-3 landscape:mx-0">
              <button
                type="button"
                data-testid="hp-end-done"
                tabIndex={isStamped ? 0 : -1}
                onClick={nextFight.onNext}
                className={`${AMBER_BUTTON} ${DISPLAY} order-last min-h-14 w-full text-[1.75rem] leading-none font-semibold hp-big:min-h-16 hp-big:text-3xl [@media(max-height:480px)]:min-h-12 [@media(max-height:480px)]:text-2xl ${hidden}`}
              >
                Next battle
              </button>
              <button
                type="button"
                data-testid="hp-end-menu"
                tabIndex={isStamped ? 0 : -1}
                onClick={nextFight.onMenu}
                className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 w-full text-xl leading-none hp-big:min-h-16 hp-big:text-2xl [@media(max-height:480px)]:min-h-12 ${hidden}`}
              >
                Main menu
              </button>
            </div>
          </div>
        </>
      ) : (
        words
      )}
    </div>
  );
}
