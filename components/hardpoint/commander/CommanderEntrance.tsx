"use client";

import { useEffect, useRef, useState } from "react";
import { RULES } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  type Commander,
  type CommanderId,
  rankOf,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import { WALKER_NAMES, YOUR_WALKER } from "@/lib/hardpoint/walker/names";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { loadLines } from "../audio/commanderVoice";
import { playSound } from "../audio/sound";
import { useBeats } from "../cinema/useBeats";
import { useBeatLine, useLineCues } from "../cinema/useLineCues";
import { factionStyle, NEON_VAR } from "../faction/factionStyle";
import {
  type Arrivals,
  type Entries,
  cuesOf,
  dealArrivals,
  rememberArrivals,
} from "../matchup/arrivals";
import Ground from "../ground/Ground";
import { useBoarding } from "../matchup/useBoarding";
import { useWake, WAKES_AT } from "../matchup/useWake";
import WalkerStage from "../matchup/WalkerStage";
import TopExit from "../menu/TopExit";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";
import type { Pilot } from "../duel/pilot";
import SpokenText from "./SpokenText";
import { useSpokenLine } from "./useSpokenLine";

interface CommanderEntranceProps {
  commander: Commander;
  /**
   * A duel (0.48.0): another player's deck, with their callsign, rank and
   * Walker in the commander's place. `line` is plain facts, never spoken.
   */
  pilot?: Pilot | null;
  /** Your faction: the light your Walker wears. */
  faction: FactionId;
  /** How far your Walker is rebuilt. */
  stage?: WalkerStageId;
  /** The commander whose part it wears. */
  trophy?: CommanderId | null;
  /** What you call it. */
  walkerName?: string;
  /** Your Walker's hull. */
  hull: number;
  /** What they say as they arrive (spoken if recorded, typed out if not). */
  line: string;
  onDone: () => void;
  /**
   * A training fight's title card (0.16.0): "Lesson 2: The Wall" in place
   * of their faction and trait.
   */
  drillTitle?: string;
  /** Leave without fighting (training): a Back at the top. */
  onBack?: () => void;
}

/** Both arrivals' sounds on their beats, until they are cut short. */
function useArrivalSounds(isOn: boolean, arrivals: Arrivals) {
  const { theirs, yours } = arrivals;
  useEffect(() => {
    if (!isOn) return;
    const cues = [
      ...cuesOf(theirs, WAKES_AT.theirs),
      ...cuesOf(yours, WAKES_AT.yours),
    ];
    const timers = cues.map(({ at, sound, weight }) =>
      window.setTimeout(
        () => playSound(sound, weight ? { weight } : {}),
        Math.max(0, at) * 1000
      )
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [isOn, theirs, yours]);
}

/** Both Walkers there and lit, from when boarding starts. */
const ARRIVE_MS = 3200;
/** The pictures, with no 3D (0.71.0): the 3D arrivals stay closed. */
const PAINTED_ENTRIES: Entries = { theirs: "rope", yours: "rope" };

/** Dark behind the words, so they read over glowing paint. */
const POOL =
  "relative isolate before:absolute before:-inset-x-8 before:-inset-y-6 before:-z-10 before:bg-[radial-gradient(closest-side,rgba(0,0,0,.9)_35%,transparent)] before:content-[''] portrait:before:hidden";

interface HullProps {
  hull: number;
  testId?: string;
  barClass: string;
  isRight?: boolean;
}

/** Hull as a thin bar against a full-size Walker, and the number. */
function Hull({ hull, testId, barClass, isRight = false }: HullProps) {
  return (
    <div
      className={`mt-2 flex items-center gap-2.5 ${isRight ? "flex-row-reverse" : ""}`}
    >
      <span
        data-testid={testId}
        className={`${DISPLAY} text-2xl leading-none font-bold hp-big:text-4xl`}
      >
        {hull}
        <span className="text-base font-semibold text-[#a9b4c2] hp-big:text-xl">
          {" "}
          hull
        </span>
      </span>
      <span
        className={`flex h-[3px] w-24 bg-white/15 hp-big:w-44 ${isRight ? "flex-row-reverse" : ""}`}
      >
        {Array.from({ length: RULES.walkerHull }, (_, i) => (
          <span
            key={i}
            className={`h-full flex-1 ${i < hull ? barClass : ""}`}
          />
        ))}
      </span>
    </div>
  );
}

/**
 * The matchup (0.28.0): two Walkers, a thin light between them, and each
 * turning up in its own way (matchup/arrivals.ts): it drops in, wakes in
 * the dark, comes out of haze, is built by a scan or strides out of fog,
 * and its lights come on. Their side is
 * the top half (the right on its side), yours the bottom (the left). Fight
 * works from the first frame, and is what starts the battle. Three beats
 * (0.64.0): the arrivals, their line, then Fight on its own. A tap anywhere
 * else ends the arrivals; on their line the first tap shows it whole and
 * the next moves on (0.65.3). Skip goes to the last.
 */
export default function CommanderEntrance({
  commander,
  pilot = null,
  faction,
  stage,
  trophy = null,
  walkerName = YOUR_WALKER,
  hull,
  line,
  onDone,
  drillTitle,
  onBack,
}: CommanderEntranceProps) {
  const isBoss = !pilot && commander.isBoss;
  const theirFaction = pilot?.faction ?? commander.faction;
  const who = pilot?.who ?? commander.id;
  const you = `you-${faction}` as const;
  const isReady = useBoarding(who, you, stage, pilot?.stage);
  // Dealt once, as the matchup opens: never the same way on both sides.
  const [arrivals] = useState(() =>
    dealArrivals({ theirs: theirFaction, yours: faction, isBoss })
  );
  const scene = useRef<HTMLDivElement>(null);
  const beats = useBeats(
    [
      { id: "arrive", ms: ARRIVE_MS },
      { id: "line", isLine: true },
      // Fight works from the first frame; its keys wait for the guard.
      { id: "fight", hasButtons: true },
    ],
    // On the last beat, Enter (or Escape, where there is Skip) fights.
    {
      isOn: isReady,
      canSkip: !onBack,
      onGo: onDone,
      onClose: onBack,
      root: scene,
    }
  );
  const { isLast } = beats;
  const isArriveCut = beats.isCut("arrive");
  /** The arrivals' pictures and names, at their end once cut. */
  const arrive = isArriveCut ? "hp-beat-cut" : "";
  // The Walkers are painted now (0.71.0): the 3D arrivals stay closed.
  const wake = useWake(
    { who, stage: pilot?.stage, trophy: pilot?.trophy },
    { who: you, stage, trophy },
    false,
    PAINTED_ENTRIES,
    {
      // The Quiet make no noise about it.
      move: (side) => {
        if (side !== "quiet") playSound("stomp");
      },
      sound: playSound,
    }
  );
  const { rush } = wake;
  const isBoarding = isReady && !isArriveCut;
  useArrivalSounds(isBoarding, arrivals);
  useEffect(() => {
    if (isReady) rememberArrivals(arrivals);
  }, [isReady, arrivals]);
  /** Whose voice, if anyone's. */
  const id = pilot ? null : commander.id;
  useEffect(() => (id ? loadLines(id, [line]) : undefined), [id, line]);
  const spoken = useSpokenLine(id, line, { isRunning: isReady });
  // Said while they arrive: its beat shows it whole on a tap, and ends
  // once it is said.
  useLineCues(spoken, line.length, useBeatLine(beats, "line"));

  useEffect(() => {
    if (isArriveCut) rush();
  }, [isArriveCut, rush]);

  const theirs = isBoss
    ? { text: "text-[#ff5a4e]", bar: "bg-[#ff5a4e]" }
    : {
        text: factionStyle(theirFaction).text,
        bar: factionStyle(theirFaction).stripe,
      };

  useEffect(() => {
    playSound(isBoss ? "warlord" : "sting");
  }, [isBoss]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-entrance-name"
      data-testid="hp-entrance"
      data-boss={isBoss}
      data-beat-at={beats.id}
      ref={scene}
      onClick={beats.onClick}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-[#0b1118] text-[#eef2f7] ${SAFE_INSETS} ${
        isReady ? "hp-boarding" : "hp-board-wait"
      }`}
    >
      <div
        data-beat="arrive"
        // safe-area-ok: the pictures run to the edges; the text below pads
        className={`${arrive} absolute inset-x-0 top-0 h-[52%] [clip-path:polygon(0_0,100%_0,100%_84%,0_100%)] landscape:inset-y-0 landscape:right-0 landscape:left-[46%] landscape:h-full landscape:[clip-path:polygon(16%_0,100%_0,100%_100%,0_100%)]`}
      >
        <Ground ground={theirFaction} veil="clear" />
        <WalkerStage
          who={who}
          stage={pilot?.stage}
          canvas={wake.theirs}
          isLive={wake.isTheirsLive}
          entry={arrivals.theirs}
          className="absolute top-0 right-[-16%] h-[97%] hp-tall:right-[3%] hp-tall:h-[94%] landscape:top-[4%] landscape:right-1/2 landscape:h-[88%] landscape:translate-x-1/2"
        />
      </div>
      <div
        data-beat="arrive"
        // safe-area-ok: pictures only
        className={`${arrive} absolute inset-x-0 bottom-0 h-[56.4%] [clip-path:polygon(0_14.8%,100%_0,100%_100%,0_100%)] landscape:inset-y-0 landscape:right-[46%] landscape:left-0 landscape:h-full landscape:[clip-path:polygon(0_0,100%_0,84%_100%,0_100%)]`}
      >
        <Ground ground={faction} veil="clear" />
        <WalkerStage
          who={you}
          stage={stage}
          canvas={wake.yours}
          isLive={wake.areYoursLive}
          entry={arrivals.yours}
          className="hp-board-second absolute top-[4%] left-[-16%] h-[86%] hp-tall:left-[3%] landscape:top-[4%] landscape:left-1/2 landscape:h-[88%] landscape:-translate-x-1/2"
        />
      </div>
      {/* Smoked glass on the side the words sit, so they read on snow. */}
      {/* safe-area-ok: decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,rgba(6,10,15,.62),rgba(6,10,15,.2)_45%,transparent_65%)] landscape:bg-[linear-gradient(to_top,rgba(6,10,15,.6),transparent_45%)]"
      />
      {/* The light between them. */}
      {/* safe-area-ok: decorative */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M 0 52 L 100 43.7"
          vectorEffect="non-scaling-stroke"
          className="stroke-white stroke-[1.5] landscape:hidden"
        />
        <path
          d="M 0 52 L 100 43.7"
          vectorEffect="non-scaling-stroke"
          className="stroke-white/15 stroke-[9] landscape:hidden"
        />
        <path
          d="M 54.3 0 L 45.7 100"
          vectorEffect="non-scaling-stroke"
          className="stroke-white stroke-[1.5] portrait:hidden"
        />
        <path
          d="M 54.3 0 L 45.7 100"
          vectorEffect="non-scaling-stroke"
          className="stroke-white/15 stroke-[9] portrait:hidden"
        />
      </svg>

      {onBack ? (
        <TopExit label="Back" testId="hp-entrance-back" onClick={onBack} />
      ) : (
        !isLast && (
          <TopExit
            label="Skip"
            testId="hp-entrance-skip"
            isRight
            onClick={beats.skip}
          />
        )
      )}

      <div className="relative flex h-full flex-col justify-between p-4 hp-big:p-8 landscape:flex-row-reverse landscape:items-end">
        <div
          className={`${POOL} max-w-[62%] hp-big:max-w-[46%] landscape:max-w-[32%] landscape:pt-0 landscape:text-right ${onBack ? "pt-14" : ""}`}
        >
          {drillTitle ? (
            <p
              data-testid="hp-drill-title"
              className="text-sm leading-snug font-medium text-[#a9b4c2] hp-big:text-lg"
            >
              <span className="block text-white">Training</span>
              {drillTitle}
            </p>
          ) : (
            <p
              data-testid="hp-entrance-faction"
              className={`text-sm font-medium hp-big:text-lg ${theirs.text}`}
            >
              {FACTIONS[theirFaction].name}
              <span className="text-[#a9b4c2]">
                {" "}
                · {FACTIONS[theirFaction].traitName}
              </span>
            </p>
          )}
          <div data-beat="arrive" className={`${arrive} hp-board-name`}>
            {isBoss && (
              <p
                data-testid="hp-entrance-warlord"
                className={`${DISPLAY} text-2xl leading-none font-bold text-[#ff5a4e] hp-big:text-4xl`}
              >
                Warlord
              </p>
            )}
            <h2
              id="hp-entrance-name"
              className={`${DISPLAY} text-[2.75rem] leading-[0.88] font-bold hp-big:text-7xl`}
            >
              {!isBoss && (
                <span className="block text-2xl leading-none font-semibold text-[#e8eef6] hp-big:text-4xl">
                  {pilot ? rankName(pilot.rank) : rankOf(commander)}
                </span>
              )}
              {pilot?.name ?? surnameOf(commander)}
            </h2>
            {(!pilot || pilot.wears) && (
              <p className="mt-1 text-sm text-[#a9b4c2] hp-big:text-lg">
                {pilot ? pilot.wears : WALKER_NAMES[commander.id]}
              </p>
            )}
            <div className="landscape:flex landscape:justify-end">
              <Hull
                hull={commander.walkerHull}
                testId="hp-entrance-hull"
                barClass={theirs.bar}
              />
            </div>
          </div>
          <p
            data-testid="hp-entrance-line"
            aria-label={line}
            className="mt-3 min-h-[4.5rem] max-w-[10.5rem] landscape:min-h-[2.75rem] landscape:max-w-[16rem] text-[0.95rem] leading-snug font-medium hp-big:max-w-sm hp-big:text-2xl hp-wide:min-h-[4.25rem] landscape:ml-auto"
          >
            <SpokenText text={line} shown={spoken.shown} />
          </p>
        </div>

        <div className={NEON_VAR[faction]}>
          <div
            data-beat="arrive"
            className={`${arrive} ${POOL} hp-board-name hp-board-second ml-auto w-fit text-right [--hp-from:60px] landscape:mr-auto landscape:ml-0 landscape:text-left`}
          >
            <p
              className={`text-sm font-medium hp-big:text-lg ${factionStyle(faction).text}`}
            >
              Your Walker
            </p>
            <p
              className={`${DISPLAY} text-[2.75rem] leading-[0.88] font-bold hp-big:text-7xl`}
            >
              {walkerName}
            </p>
            <div className="flex justify-end landscape:justify-start">
              <Hull hull={hull} barClass={factionStyle(faction).stripe} />
            </div>
          </div>
          <button
            type="button"
            data-testid="hp-entrance-go"
            onClick={onDone}
            className={`${AMBER_BUTTON} ${DISPLAY} mt-5 block min-h-14 w-full text-2xl font-bold hp-big:mx-auto hp-big:min-h-16 hp-big:max-w-xl hp-big:text-3xl landscape:absolute landscape:bottom-4 landscape:left-1/2 landscape:mt-0 landscape:w-[26%] landscape:-translate-x-1/2 hp-wide:bottom-8`}
          >
            Fight
          </button>
        </div>
      </div>
    </div>
  );
}
