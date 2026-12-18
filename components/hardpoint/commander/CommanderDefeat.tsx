"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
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
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { useBeats } from "../cinema/useBeats";
import { dealFace, FACE_SOUND, rememberFace } from "../cinema/face/ways";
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
}

/** What an ordinary ranked win did, and the way on from it. */
export interface NextFight {
  summary: ReactNode;
  onNext: () => void;
  onMenu: () => void;
}

/** How long they hold on, angry, before the picture goes. */
const BREAK_MS = 400;
/** Their last words start while it is still going (0.59.0: no dead air). */
const TALK_MS = BREAK_MS + 350;
/** The stamp lands this long after the last word. */
const STAMP_MS = 300;
/** How long a letter takes without a voice. */
const MS_PER_CHAR = paced(34);

/**
 * Their Walker is down: their face, the size of the screen, goes one of many
 * ways (0.57.0, cinema/face) to defeated, the last words are said, then
 * their name and "defeated" land. Three beats (0.64.0): a tap anywhere but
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
}: CommanderDefeatProps) {
  const isBoss = commander.isBoss;
  const isReduced = usePrefersReducedMotion();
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
  /** Cut short: the face is simply beaten, and the words all there. */
  const isFilmCut = beats.isCut("break") || beats.isCut("words");
  const isWordsCut = beats.isCut("words");
  const spoken = useSpokenLine(commander.id, speech, {
    isRunning: isTalking,
    msPerChar: MS_PER_CHAR,
  });
  const { finish, reveal } = spoken;
  const [hasBroken, setHasBroken] = useState(false);
  const isBroken = hasBroken || beats.isPast("break");
  const canTap = beats.isLive("stamp");
  /** The buttons: there from the start, so nothing moves. */
  const hidden = `${isStamped ? "" : "opacity-0"} ${canTap ? "" : "pointer-events-none"}`;
  const isFaceDown = isBroken || isReduced;
  const [way] = useState(() => dealFace("goodbye", commander.faction));

  useEffect(() => rememberFace("goodbye", way), [way]);

  useEffect(() => {
    // As it breaks; not when a tap cut the film (that only ever stops it).
    if (isBroken && !isReduced && !isFilmCut) playSound(FACE_SOUND[way]);
  }, [isBroken, isFilmCut, isReduced, way]);

  useEffect(() => {
    const broken = window.setTimeout(() => setHasBroken(true), BREAK_MS);
    return () => window.clearTimeout(broken);
  }, []);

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
    if (isStamped) playSound("stamp");
  }, [isStamped]);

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
      className={`fixed inset-0 z-50 flex touch-manipulation justify-center overflow-hidden bg-black ${SAFE_BOTTOM} ${SAFE_SIDES} ${SAFE_TOP}`}
    >
      <FacePoster
        who={commander.id}
        expression={isFaceDown ? "defeated" : "angry"}
        beat="break words"
        motion={isFaceDown ? "" : "hp-shake"}
        film={
          isReduced || isFilmCut
            ? null
            : { way, from: "angry", to: "defeated", isOn: isBroken }
        }
      />
      {!isStamped && (
        <TopExit
          label="Skip"
          testId="hp-defeat-skip"
          isRight
          onClick={beats.skip}
        />
      )}
      <div className={POSTER_WORDS}>
        <p
          data-testid="hp-defeat-speech"
          data-beat="words"
          aria-label={speech}
          className={`${HEADING} min-h-[5.5rem] text-2xl font-semibold whitespace-pre-line [text-shadow:0_0_12px_#000] hp-big:min-h-[8rem] hp-big:text-4xl`}
        >
          <SpokenText text={speech} shown={spoken.shown} />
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
              className={`${HEADING} hp-land leading-[.86] ${
                // One line: the rank and the next fight need the room.
                nextFight
                  ? "text-[3.25rem] whitespace-nowrap hp-big:text-[5rem] [&>span]:inline"
                  : isBoss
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
        <p
          className={`text-sm hp-big:text-lg ${MUTED} ${
            nextFight ? "[@media(max-height:480px)]:hidden" : ""
          }`}
        >
          {isBoss
            ? `The last fortress falls after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`
            : `Command Walker down after ${rounds} ${rounds === 1 ? "round" : "rounds"}.`}
        </p>
        <div className="empty:hidden [&>p]:mt-0 [&>p]:justify-start">
          <BestChain best={bestChain} record={record} />
        </div>
        {/* Its room is kept from the start, so the words never jump. */}
        {nextFight && (
          <div
            key={String(isStamped)}
            className={isStamped ? "" : "invisible"}
            aria-hidden={!isStamped}
          >
            {nextFight.summary}
          </div>
        )}
        <div
          className={
            nextFight
              ? "flex flex-col gap-[inherit] [@media(max-height:480px)]:grid [@media(max-height:480px)]:grid-cols-[3fr_2fr] [@media(max-height:480px)]:gap-3"
              : "contents"
          }
        >
          <button
            type="button"
            data-testid="hp-end-done"
            tabIndex={isStamped ? 0 : -1}
            onClick={nextFight ? nextFight.onNext : onDone}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full shrink-0 text-[1.75rem] font-semibold hp-big:min-h-16 hp-big:max-w-md hp-big:text-3xl ${hidden}`}
          >
            {nextFight ? "Next battle" : doneLabel}
          </button>
          {onAgain && (
            <button
              type="button"
              data-testid="hp-end-again"
              tabIndex={isStamped ? 0 : -1}
              onClick={onAgain}
              className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 w-full shrink-0 bg-black/60 text-xl hp-big:min-h-14 hp-big:max-w-md hp-big:text-2xl ${hidden}`}
            >
              Rematch
            </button>
          )}
          {nextFight && (
            <button
              type="button"
              data-testid="hp-end-menu"
              tabIndex={isStamped ? 0 : -1}
              onClick={nextFight.onMenu}
              className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 w-full shrink-0 bg-black/60 text-xl hp-big:min-h-14 hp-big:max-w-md hp-big:text-2xl ${hidden}`}
            >
              Main menu
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
