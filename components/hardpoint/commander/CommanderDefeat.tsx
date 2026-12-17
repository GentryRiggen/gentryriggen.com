"use client";

import { type ReactNode, useEffect, useState } from "react";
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
import SceneSpeed from "../cinema/SceneSpeed";
import { sceneSpeed, useSceneSpeed } from "../cinema/speed";
import { useTapGuard } from "../cinema/useTapGuard";
import { dealFace, FACE_SOUND, rememberFace } from "../cinema/face/ways";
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

/**
 * Their Walker is down: their face, the size of the screen, goes one of many
 * ways (0.57.0, cinema/face) to defeated, the last words are said, then
 * their name and "defeated" land. Skip jumps to the end; a tap anywhere else
 * only plays it faster (0.62.0). The Warlord's is the biggest. On an iPad (0.22.3)
 * the whole scene grows.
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
  const [isTalking, setIsTalking] = useState(false);
  const speed = useSceneSpeed();
  const spoken = useSpokenLine(commander.id, speech, {
    isRunning: isTalking,
    msPerChar: 34,
    speed,
  });
  const [isBroken, setIsBroken] = useState(false);
  const [isStamped, setIsStamped] = useState(false);
  const canTap = useTapGuard(isStamped);
  /** The buttons: there from the start, so nothing moves. */
  const hidden = `${isStamped ? "" : "opacity-0"} ${canTap ? "" : "pointer-events-none"}`;
  const isFaceDown = isBroken || isReduced;
  const [way] = useState(() => dealFace("goodbye", commander.faction));

  useEffect(() => rememberFace("goodbye", way), [way]);

  useEffect(() => {
    if (isBroken && !isReduced) playSound(FACE_SOUND[way]);
  }, [isBroken, isReduced, way]);

  useEffect(() => {
    const by = sceneSpeed();
    const broken = window.setTimeout(() => setIsBroken(true), BREAK_MS / by);
    const talking = window.setTimeout(() => setIsTalking(true), TALK_MS / by);
    return () => {
      window.clearTimeout(broken);
      window.clearTimeout(talking);
    };
  }, []);

  useEffect(() => {
    if (!spoken.isDone || isStamped) return;
    const timer = window.setTimeout(
      () => setIsStamped(true),
      STAMP_MS / sceneSpeed()
    );
    return () => window.clearTimeout(timer);
  }, [spoken.isDone, isStamped]);

  useEffect(() => {
    if (isStamped) playSound("stamp");
  }, [isStamped]);

  const handleSkip = () => {
    spoken.finish();
    setIsBroken(true);
    setIsStamped(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-defeat-stamp"
      data-testid="hp-defeat"
      data-boss={isBoss}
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
      {!isStamped && <SceneSpeed />}
      {!isStamped && (
        <TopExit
          label="Skip"
          testId="hp-defeat-skip"
          isRight
          onClick={handleSkip}
        />
      )}
      <div className={POSTER_WORDS}>
        <p
          data-testid="hp-defeat-speech"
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
