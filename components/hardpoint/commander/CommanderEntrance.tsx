"use client";

import { useEffect, useRef, useState } from "react";
import { RULES } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import {
  type Commander,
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
import { type DuelistWho, duelistArt } from "../art/art";
import DeckCover from "../deck/DeckCover";
import { factionStyle, NEON_VAR } from "../faction/factionStyle";
import {
  type Arrivals,
  cuesOf,
  dealArrivals,
  rememberArrivals,
  WAKES_AT,
} from "../matchup/arrivals";
import Ground from "../ground/Ground";
import { useBoarding } from "../matchup/useBoarding";
import WalkerStage from "../matchup/WalkerStage";
import Duelist from "../matchup/Duelist";
import {
  dealPilotWay,
  type PilotWay,
  pilotCuesOf,
  rememberPilotWay,
} from "../matchup/pilots";
import ShowdownLight from "../matchup/ShowdownLight";
import Chevron from "../menu/Chevron";
import TopExit from "../menu/TopExit";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";
import type { Pilot } from "../duel/pilot";
import SpokenText from "./SpokenText";
import { useSpokenLine } from "./useSpokenLine";

/** The deck you bring, as the matchup shows it (0.82.0). */
export interface MatchupDeck {
  name: string;
  faction: FactionId;
  /** Its cover card (`coverOf`). */
  cover: CardId | null;
}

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
  /** What `drillTitle` is part of: "Training" unless said (0.89.0). */
  drillHead?: string;
  /** Leave without fighting (training): a Back at the top. */
  onBack?: () => void;
  /** Your rank on this ladder, under your pilot; "You" without one. */
  yourRank?: string;
  /** A ranked fight's hardpoint (0.78.0), named over your pilot. */
  taking?: string | null;
  /** Your deck (0.82.0), by Fight; left out in training. */
  deck?: MatchupDeck | null;
  /** Opens the deck picker; left out where the deck can't change. */
  onChangeDeck?: () => void;
}

/**
 * Both arrivals' sounds on their beats, and the pilots' hit of light if
 * theirs has one, until they are cut short.
 */
function useArrivalSounds(
  isOn: boolean,
  arrivals: Arrivals,
  pilotWay: PilotWay
) {
  const { theirs, yours } = arrivals;
  useEffect(() => {
    if (!isOn) return;
    const cues = [
      ...cuesOf(theirs, WAKES_AT.theirs),
      ...cuesOf(yours, WAKES_AT.yours),
      ...pilotCuesOf(pilotWay),
    ];
    const timers = cues.map(({ at, sound, weight }) =>
      window.setTimeout(
        () => playSound(sound, weight ? { weight } : {}),
        Math.max(0, at) * 1000
      )
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [isOn, theirs, yours, pilotWay]);
}

/** Both Walkers lit, both pilots squared up and named, from when boarding starts. */
const ARRIVE_MS = 3600;

/**
 * Where the Walkers stand, off in the distance: their feet behind their
 * pilots' shoulders (a pilot is `PILOT_SIZE` wide, 16:9 tall, standing at
 * 21%), so they stand on the ground at any height of phone. On its side
 * there is room beside the pilots instead. Their feet go into the haze.
 */
const WALKER_FEET =
  "bottom-[calc(21%_+_min(62vw,35dvh))] landscape:top-[22%] landscape:bottom-auto [mask-image:linear-gradient(to_bottom,#000_66%,transparent_97%)] [-webkit-mask-image:linear-gradient(to_bottom,#000_66%,transparent_97%)]";
/** The pilots: half the width, or less on a tall phone. */
const PILOT_SIZE =
  "w-[min(50%,28dvh)] landscape:w-[min(36%,40dvh)] bottom-[21%] landscape:bottom-[15%]";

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

interface DeckChipProps {
  deck: MatchupDeck;
  /** Opens the deck picker: the whole chip is the button then. */
  onChange?: () => void;
  className?: string;
}

/**
 * The deck you bring, at the matchup: its cover and name. Where it can
 * change, the whole chip is the Change button (a chevron says it opens).
 */
function DeckChip({ deck, onChange, className = "" }: DeckChipProps) {
  const body = (
    <>
      <DeckCover
        card={deck.cover}
        faction={deck.faction}
        className="h-10 w-8 shrink-0 overflow-hidden rounded-[3px] hp-big:h-12 hp-big:w-10"
      />
      <span className="flex min-w-0 flex-1 flex-col text-left leading-tight">
        <span className="text-xs text-[#a9b4c2] hp-big:text-sm">
          {onChange ? "Change deck" : "Your deck"}
        </span>
        <span
          data-testid="hp-entrance-deck-name"
          className={`${DISPLAY} truncate text-xl leading-none font-bold text-white hp-big:text-2xl`}
        >
          {deck.name}
        </span>
      </span>
      {onChange && <Chevron className="mr-1.5 size-3.5 shrink-0" />}
    </>
  );
  const look = `flex min-h-14 items-center gap-2.5 rounded-[4px] border bg-[#0a1017]/65 py-1 pr-1 pl-1.5 backdrop-blur-sm hp-big:min-h-16 ${factionStyle(deck.faction).border} ${className}`;
  if (!onChange) {
    return (
      <div
        data-testid="hp-entrance-deck"
        data-faction={deck.faction}
        className={look}
      >
        {body}
      </div>
    );
  }
  return (
    <button
      type="button"
      data-testid="hp-entrance-deck"
      data-faction={deck.faction}
      aria-label={`Your deck: ${deck.name}. Change.`}
      onClick={(event) => {
        event.stopPropagation();
        onChange();
      }}
      className={`${look} w-full touch-manipulation transition-colors active:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
    >
      {body}
    </button>
  );
}

/**
 * The matchup (0.28.0), a showdown since 0.80.0: the two pilots in front,
 * yours on the left and theirs on the right, squared up in the middle and
 * found by the light, never moved (matchup/pilots.ts, ShowdownLight.tsx;
 * the camera is `hp-cam-*`), with their Walkers off in the haze behind
 * them, each turning up in its own way (matchup/arrivals.ts): it drops in,
 * wakes in the dark, comes out of haze, is built by a scan or strides out
 * of fog, and its lights come on. A thin light runs between the two sides,
 * and the scene pushes in slowly. Fight works from the first frame, and is
 * what starts the battle. Three beats (0.64.0): the arrivals, their line,
 * then Fight on its own. A tap anywhere else ends the arrivals; on their
 * line the first tap shows it whole and the next moves on (0.65.3). Skip
 * goes to the last.
 */
export default function CommanderEntrance({
  commander,
  pilot = null,
  faction,
  stage,
  walkerName = YOUR_WALKER,
  hull,
  line,
  onDone,
  drillTitle,
  drillHead = "Training",
  onBack,
  yourRank,
  taking = null,
  deck = null,
  onChangeDeck,
}: CommanderEntranceProps) {
  const isBoss = !pilot && commander.isBoss;
  const theirFaction = pilot?.faction ?? commander.faction;
  const who = pilot?.who ?? commander.id;
  const you = `you-${faction}` as const;
  // Another player is never shown as anyone: one faceless pilot.
  const theirPilot: DuelistWho = pilot ? `them-${theirFaction}` : commander.id;
  const yourPilot: DuelistWho = "you";
  const isReady = useBoarding(
    who,
    you,
    stage,
    pilot?.stage,
    duelistArt(theirPilot),
    duelistArt(yourPilot)
  );
  // Dealt once, as the matchup opens: never the same way on both sides.
  const [arrivals] = useState(() =>
    dealArrivals({ theirs: theirFaction, yours: faction, isBoss })
  );
  // The pilots come the same way as each other: one standoff.
  const [pilotWay] = useState(() => dealPilotWay(isBoss));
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
  const isBoarding = isReady && !isArriveCut;
  useArrivalSounds(isBoarding, arrivals, pilotWay);
  useEffect(() => {
    if (!isReady) return;
    rememberArrivals(arrivals);
    rememberPilotWay(pilotWay);
  }, [isReady, arrivals, pilotWay]);
  /** Whose voice, if anyone's. */
  const id = pilot ? null : commander.id;
  useEffect(() => (id ? loadLines(id, [line]) : undefined), [id, line]);
  const spoken = useSpokenLine(id, line, { isRunning: isReady });
  // Said while they arrive: its beat shows it whole on a tap, and ends
  // once it is said.
  useLineCues(spoken, line.length, useBeatLine(beats, "line"));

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
      data-way={pilotWay}
      ref={scene}
      onClick={beats.onClick}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-[#0b1118] text-[#eef2f7] ${SAFE_INSETS} ${
        isReady ? "hp-boarding" : "hp-board-wait"
      }`}
    >
      {/* Far: both grounds, split by the light, and the Walkers standing
          off in the haze behind their pilots. */}
      {/* safe-area-ok: the pictures run to the edges; the text below pads */}
      <div className="hp-push-far absolute inset-0">
        <div
          data-beat="arrive"
          className={`${arrive} hp-cam hp-cam-far absolute inset-0`}
        >
          <div
            data-beat="arrive"
            className={`${arrive} absolute inset-0 [clip-path:polygon(0_0,54%_0,46%_100%,0_100%)]`}
          >
            <Ground ground={faction} veil="clear" />
            <WalkerStage
              who={you}
              stage={stage}
              entry={arrivals.yours}
              className={`hp-board-second absolute left-[-5%] h-[29%] hp-tall:left-[2%] landscape:left-[4%] landscape:h-[38%] ${WALKER_FEET}`}
            />
          </div>
          <div
            data-beat="arrive"
            className={`${arrive} absolute inset-0 [clip-path:polygon(54%_0,100%_0,100%_100%,46%_100%)]`}
          >
            <Ground ground={theirFaction} veil="clear" />
            <WalkerStage
              who={who}
              stage={pilot?.stage}
              entry={arrivals.theirs}
              className={`absolute right-[-5%] h-[32%] hp-tall:right-[2%] landscape:right-[4%] landscape:h-[41%] ${WALKER_FEET}`}
            />
          </div>
          {/* The distance: haze over the Walkers' feet and the far ground. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_18%,rgba(196,206,218,.26)_40%,rgba(160,172,186,.2)_52%,transparent_70%)] landscape:bg-[linear-gradient(to_bottom,transparent_20%,rgba(196,206,218,.26)_46%,rgba(160,172,186,.18)_58%,transparent_76%)]"
          />
          {/* The light between them. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <path
              d="M 54 0 L 46 100"
              vectorEffect="non-scaling-stroke"
              className="stroke-white/70 stroke-[1.5]"
            />
            <path
              d="M 54 0 L 46 100"
              vectorEffect="non-scaling-stroke"
              className="stroke-white/10 stroke-[9]"
            />
          </svg>
          <ShowdownLight way={pilotWay} layer="back" />
        </div>
      </div>
      {/* Near: the two pilots, squared up in the middle. */}
      {/* safe-area-ok: pictures only */}
      <div className="hp-push-near pointer-events-none absolute inset-0">
        <div
          data-beat="arrive"
          className={`${arrive} hp-cam hp-cam-near absolute inset-0`}
        >
          <Duelist
            who={yourPilot}
            side="yours"
            way={pilotWay}
            className={`hp-board-second absolute left-[calc(31%_-_min(25%,14dvh))] landscape:left-[calc(38%_-_min(18%,20dvh))] ${PILOT_SIZE}`}
          />
          <Duelist
            who={theirPilot}
            side="theirs"
            way={pilotWay}
            className={`absolute right-[calc(31%_-_min(25%,14dvh))] landscape:right-[calc(38%_-_min(18%,20dvh))] ${PILOT_SIZE}`}
          />
        </div>
      </div>
      {/* The air in front of them: the black, the dark, the smoke. */}
      {/* safe-area-ok: decorative */}
      <div
        data-beat="arrive"
        className={`${arrive} pointer-events-none absolute inset-0 overflow-hidden`}
      >
        <ShowdownLight way={pilotWay} layer="front" />
      </div>
      {/* Smoked glass where the words sit, so they read on snow. */}
      {/* safe-area-ok: decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,10,15,.7),rgba(6,10,15,.15)_22%,transparent_34%,transparent_62%,rgba(6,10,15,.7)_80%,rgba(6,10,15,.92))] landscape:bg-[linear-gradient(to_bottom,rgba(6,10,15,.62),transparent_28%,transparent_58%,rgba(6,10,15,.85))]"
      />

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

      <div className="relative flex h-full flex-col justify-between p-4 hp-big:p-8">
        <div
          className={`max-w-[70%] hp-big:max-w-[46%] landscape:max-w-[30%] hp-wide:max-w-[28%] ${onBack ? "pt-14" : ""}`}
        >
          {drillTitle ? (
            <p
              data-testid="hp-drill-title"
              className="text-sm leading-snug font-medium text-[#a9b4c2] hp-big:text-lg"
            >
              <span className="block text-white">{drillHead}</span>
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
          <p
            data-testid="hp-entrance-line"
            aria-label={line}
            className="mt-2 min-h-[4.25rem] text-[0.95rem] leading-snug font-medium hp-big:min-h-[6rem] hp-big:text-2xl landscape:min-h-[2.75rem]"
          >
            <SpokenText text={line} shown={spoken.shown} />
          </p>
        </div>

        <div>
          {/* Who stands where: theirs on the right, yours on the left. */}
          <div className="flex flex-row-reverse items-end justify-between gap-3 landscape:px-2">
            <div
              data-beat="arrive"
              className={`${arrive} hp-board-name min-w-0 text-right [--hp-from:40px]`}
            >
              {isBoss && (
                <p
                  data-testid="hp-entrance-warlord"
                  className={`${DISPLAY} text-xl leading-none font-bold text-[#ff5a4e] hp-big:text-3xl`}
                >
                  Warlord
                </p>
              )}
              <h2
                id="hp-entrance-name"
                className={`${DISPLAY} text-[2.1rem] leading-[0.9] font-bold hp-big:text-6xl`}
              >
                {!isBoss && (
                  <span className="block text-lg leading-none font-semibold text-[#e8eef6] hp-big:text-3xl">
                    {pilot ? rankName(pilot.rank) : rankOf(commander)}
                  </span>
                )}
                {pilot?.name ?? surnameOf(commander)}
              </h2>
              {(!pilot || pilot.wears) && (
                <p className="mt-0.5 text-[0.8rem] leading-snug text-[#a9b4c2] hp-big:text-lg">
                  {pilot ? pilot.wears : WALKER_NAMES[commander.id]}
                </p>
              )}
              <div className="flex justify-end">
                <Hull
                  hull={commander.walkerHull}
                  testId="hp-entrance-hull"
                  barClass={theirs.bar}
                  isRight
                />
              </div>
            </div>
            <div
              data-beat="arrive"
              className={`${arrive} ${NEON_VAR[faction]} hp-board-name hp-board-second min-w-0 text-left [--hp-from:-40px]`}
            >
              {taking && (
                <p
                  data-testid="hp-entrance-taking"
                  className="mb-1 text-sm text-[#c3cad4] hp-big:text-lg"
                >
                  Taking <span className="text-white">{taking}</span>
                </p>
              )}
              <p
                className={`text-lg leading-none font-semibold hp-big:text-3xl ${DISPLAY} ${factionStyle(faction).text}`}
              >
                {yourRank ?? "You"}
              </p>
              <p
                className={`${DISPLAY} text-[2.1rem] leading-[0.9] font-bold hp-big:text-6xl`}
              >
                {walkerName}
              </p>
              <p className="mt-0.5 text-[0.8rem] leading-snug text-[#a9b4c2] hp-big:text-lg">
                Your Walker
              </p>
              <Hull hull={hull} barClass={factionStyle(faction).stripe} />
            </div>
          </div>
          {/* Your deck (0.82.0): beside Fight on a phone held upright, so
              the pilots keep their room; above it on an iPad or on its
              side. */}
          <div
            className={
              deck
                ? "mt-4 flex items-stretch gap-2 portrait:hp-big:block landscape:block"
                : ""
            }
          >
            {deck && (
              <DeckChip
                deck={deck}
                onChange={onChangeDeck}
                className="min-w-0 flex-1 portrait:hp-big:mx-auto portrait:hp-big:mb-3 portrait:hp-big:max-w-xl landscape:max-w-[34%]"
              />
            )}
            <button
              type="button"
              data-testid="hp-entrance-go"
              onClick={onDone}
              className={`${AMBER_BUTTON} ${DISPLAY} block min-h-14 text-2xl font-bold hp-big:mx-auto hp-big:min-h-16 hp-big:max-w-xl hp-big:text-3xl landscape:absolute landscape:bottom-4 landscape:left-1/2 landscape:mt-0 landscape:w-[24%] landscape:-translate-x-1/2 hp-wide:bottom-8 ${
                deck ? "w-[44%] shrink-0 portrait:hp-big:w-full" : "mt-4 w-full"
              }`}
            >
              Fight
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
