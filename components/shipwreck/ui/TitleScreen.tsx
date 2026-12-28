"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import GameMenu from "@/components/game-kit/menu/GameMenu";
import { soundSwitch } from "@/components/game-kit/menu/channelSwitches";
import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { canMeetKraken } from "@/lib/shipwreck/kraken/run";
import { isRamMode } from "@/lib/shipwreck/ram/ramSpec";
import type { RammerKind } from "@/lib/shipwreck/ram/types";
import { defaultWreckOf, getShip, specFor } from "@/lib/shipwreck/ships";
import {
  fullNameOf,
  isGiant,
  SAILING_TODAY,
} from "@/lib/shipwreck/ships/names";
import type { ShipId, ShipSpec, WreckId } from "@/lib/shipwreck/ships/types";
import {
  STORY_SURVIVED,
  isDoriaStory,
  rammerName,
  storyOf,
} from "@/lib/shipwreck/story";
import { isWaveOnly } from "@/lib/shipwreck/whatIf";
import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import { ASKED_ONLY } from "@/lib/shipwreck/people/splashWindow";
import { SHIPWRECK_MENU } from "../menuLook";
import { parentLineFor } from "../parentLine";
import Icon, { type IconName } from "./Icon";
import LiveryButton from "./LiveryButton";
import ModeTiles, { type ModeTilesProps } from "./ModeTiles";
import JumpSwitch from "./JumpSwitch";
import PeopleChoice from "./PeopleChoice";
import RammerPicker from "./RammerPicker";
import ShipPicker, { shipBeside } from "./ShipPicker";
import ShipThumb from "./ShipThumb";
import { SurfingOctopus } from "./StickerBadge";
import { FILM_PICTURE } from "@/lib/shipwreck/thumbs";
import type { ShipStyle } from "@/lib/shipwreck/style";
import { FOCUS, PANEL, PRIMARY, ROUND, SECONDARY } from "./styles";
import { useStageBox } from "./useStageBox";
import WreckPicker, {
  SinkChoice,
  WRECK_FATE,
  WreckButton,
  wreckWords,
} from "./WreckPicker";

interface TitleScreenProps {
  /** The game's sound, switched in the menu. */
  sound?: { isOn: boolean; onToggle: () => void };
  /** The chosen ship. */
  ship: ShipId;
  /** A ship picked: she is on the stage in place (1.64). */
  onShip?: (ship: ShipId) => void;
  /** Her 3D model is on the stage and drawn (until then, her picture). */
  isShipDrawn?: boolean;
  /** The 3D stage, kept over this screen's ship area while it is up. */
  stageRef?: RefObject<HTMLDivElement | null>;
  /** The ship played last, offered once another is on the stage. */
  lastShip?: ShipId | null;
  /** The phone's "All ships" page: it covers the stage. */
  isAllOpen?: boolean;
  onAllOpen?: (open: boolean) => void;
  /** The game's other ways to play. */
  modes?: ModeTilesProps;
  /** A control to give focus to on opening (the way back from a mode). */
  focusTestId?: string | null;
  /** The chosen wreck (her own, or another ship's story) and its picker. */
  wreck?: WreckId;
  onWreck?: (wreck: WreckId) => void;
  /**
   * Another ship's wreck: whether she goes down just like its ship (1.29,
   * default true) and its two buttons in the wreck tray.
   */
  likeStory?: boolean;
  onLikeStory?: (likeStory: boolean) => void;
  /**
   * The Hawke crash's rammer (ram mode, R1): HMS Hawke (default) or a ship
   * of the game, and its row in the wreck tray (shown only for that wreck).
   */
  rammer?: RammerKind;
  onRammer?: (rammer: RammerKind) => void;
  /** A ship crash has been played: its card's "New!" is gone (1.34.1). */
  rammedOnce?: boolean;
  onRealNight: () => void;
  /**
   * "Watch the movie": the same run as Play, filmed by the movie camera
   * with the HUD tucked away until a touch.
   */
  onMovie?: () => void;
  /** The Titanic's last night, the film (1.72): offered on her own story. */
  onFilm?: () => void;
  /** The kraken comes for her (1.94): offered on the ships it knows. */
  onKraken?: () => void;
  /** The Tokio Express's beach, with no need to play her storm first. */
  onBeach?: () => void;
  onWhatIf: () => void;
  /** The chosen ship's livery (null: hers) and the paint button's choice. */
  livery?: string | null;
  onLivery?: (id: string) => void;
  /** Her own style (1.45, "Make her yours") and what changes it. */
  style?: ShipStyle | null;
  onStyle?: (style: ShipStyle | null) => void;
  styledSeen?: boolean;
  onStyledSeen?: () => void;
  /** The people shown (1.78), chosen in the grown-ups' text when it is open. */
  people?: PeopleMode;
  onPeople?: (mode: PeopleMode) => void;
}

/** The What if? button's words and icon, by what sank her. */
const WHAT_IF: Record<
  ShipSpec["cause"],
  {
    label: string;
    icon: IconName;
  }
> = {
  iceberg: {
    label: "What if? Choose where the iceberg opens the hull",
    icon: "iceberg",
  },
  torpedo: { label: "What if? Choose where torpedoes hit", icon: "torpedo" },
  mine: {
    label:
      "What if? Choose where mines hit, and her portholes, doors and engines",
    icon: "mine",
  },
  storm: {
    label: "What if? Choose what lets the lake in, and the storm",
    icon: "storm",
  },
  rocks: {
    label:
      "What if? Choose where the rocks open the hull, and which way the wind blows",
    icon: "rocks",
  },
  wave: {
    label: "What if? Choose what the wave smashes, and how big the wave is",
    icon: "wave",
  },
  collision: {
    label: "What if? Choose where HMS Hawke's bow hits",
    icon: "collision",
  },
  fire: {
    label:
      "What if? Choose how much water the firefighters pour, and her sea cocks",
    icon: "fire",
  },
  bomb: {
    label: "What if? Choose where the big bomb lands, or let it miss",
    icon: "plane",
  },
  // Adrift (the Carnival Triumph): her What if is the fire (R11).
  adrift: {
    label: "What if? Choose whether the fire starts",
    icon: "fire",
  },
  // Crushed (the Endurance): her What if is the ice letting go (R8).
  crushed: {
    label: "What if? Choose whether the ice lets her go",
    icon: "crushed",
  },
  // The wind (the Vasa): her gunports, more ballast, or no gusts (R7).
  gust: {
    label: "What if? Shut her gunports, add more ballast, or calm the gusts",
    icon: "wind",
  },
  // The airstrike (the Lexington): her fuel lines, the torpedoes, the
  // scuttling (her R8).
  airstrike: {
    label:
      "What if? Empty her fuel lines, leave out the torpedoes, or don't sink her",
    icon: "plane",
  },
  // The car fire (the Felicity Ace): the fire, or calm seas on the tow
  // (her R10).
  carfire: {
    label: "What if? Choose whether the fire starts, or calm the seas",
    icon: "fire",
  },
  // Leaky (the $1 Yacht): plug the leaks, or move them (her R7).
  leaky: {
    label: "What if? Plug the leaks, or choose where they are",
    icon: "leaky",
  },
  // The sandbar (the Queen Anne's Revenge): the tide, her speed, her way.
  sandbar: {
    label: "What if? Come in at high tide, slow down, or miss the sandbar",
    icon: "sandbar",
  },
};

/**
 * "Just like" in the grown-ups' line: how the story's own ship went, at
 * the same pace (the American Heritage lay down on her side at her wharf
 * rather than going down).
 */
function goesLike(wreck: WreckId): string {
  const name = getShip(wreck).name;
  if (wreck === "heritage")
    return `she lies down on her side at the wharf just as the ${name} did, at the same pace.`;
  // The Andrea Doria leaned all night and rolled over in the morning.
  if (wreck === "doria")
    return `she leans over through the night and rolls over and sinks in the morning just as the ${name} did, at the same pace.`;
  // The Queen Elizabeth burned all day and rolled over in the night.
  if (wreck === "elizabeth")
    return `she burns and leans over through the night and rolls onto her side just as the ${name} did, at the same pace.`;
  // The Queen Mary's wave heels her far over, and she rolls back upright.
  if (wreck === "mary" || wreck === "tokio")
    return `she leans far over and rolls back upright just as the ${name} did.`;
  // The wind: gusts heel her until the sea pours in at her gunports.
  if (getShip(wreck).cause === "gust")
    return `the gusts lean her over until the sea pours in, and she sinks just as the ${name} did, at the same pace.`;
  // The airstrike: a long afternoon afloat and burning, sunk that evening.
  if (getShip(wreck).cause === "airstrike")
    return `she burns all afternoon and sinks that evening just as the ${name} did, at the same pace.`;
  // The car fire: she burns and drifts for days, then sinks under tow.
  if (getShip(wreck).cause === "carfire")
    return `she burns and drifts for days, then sinks under tow just as the ${name} did, at the same pace.`;
  // Leaky: she fills up through her leaks on a sunny lake.
  if (getShip(wreck).cause === "leaky")
    return `she fills up and goes to the bottom of the lake just as the ${name} did, at the same pace.`;
  // The sandbar: she grounds, leans, and settles in the shallows.
  if (getShip(wreck).cause === "sandbar")
    return `she crunches into the sandbar, leans over and settles in the shallows just as the ${name} did, at the same pace.`;
  // Adrift: nothing opens her hull; she is towed home as the Triumph was.
  if (getShip(wreck).cause === "adrift")
    return `she drifts and is towed home just as the ${name} was.`;
  // Crushed: the ice holds her, squeezes her and lets her go.
  if (getShip(wreck).cause === "crushed")
    return `the ice holds her, crushes her and lets her go just as it did the ${name}, at the same pace.`;
  return `she goes down just as the ${name} did, at the same pace.`;
}

const NO_MODES: ModeTilesProps = {};
const ignore = () => {};

/** The round arrows beside the ship. */
const ARROW = `pointer-events-auto absolute top-1/2 z-[1] grid size-12 -translate-y-1/2 touch-manipulation place-items-center rounded-full border border-white/25 bg-slate-950/65 text-white active:scale-95 sm:size-14 short:size-12 ${FOCUS}`;

/**
 * The start screen (1.64): one screen, no steps. The live 3D ship is always
 * there, big, with her name, Play and her options under her; the picker
 * (`ShipPicker`) is always beside or below her, and a tap there swaps her
 * in place. The other ways to play are a slim row at the top (`ModeTiles`).
 *
 * The 3D stage is the same full-screen canvas the game plays on, shrunk to
 * this screen's ship area (`useStageBox`), so it is never mounted twice and
 * costs less to draw here. Until a ship's model is drawn her picture
 * stands in her place. The wreck cards and the paints open only when asked
 * for.
 *
 * Upright (an iPad, a phone): ship, options, picker from top to bottom. On
 * its side (`lg`, or `short`, a phone): the picker is on the right.
 */
export default function TitleScreen({
  sound,
  ship,
  onShip = ignore,
  isShipDrawn = true,
  stageRef,
  lastShip = null,
  isAllOpen = false,
  onAllOpen = ignore,
  modes = NO_MODES,
  focusTestId = null,
  wreck = defaultWreckOf(ship),
  onWreck,
  likeStory = true,
  onLikeStory,
  rammer = "hawke",
  onRammer,
  rammedOnce = true,
  onRealNight,
  onMovie,
  onFilm,
  onKraken,
  onBeach,
  onWhatIf,
  livery = null,
  onLivery,
  style = null,
  onStyle,
  styledSeen = true,
  onStyledSeen,
  people = ASKED_ONLY.includes(ship) ? "off" : "everyone",
  onPeople,
}: TitleScreenProps) {
  const spec = specFor(ship, wreck);
  // Another ship's wreck (a crossover): the play button says so.
  const crossover = wreck !== ship;
  const story = storyOf(spec);
  // The Hawke crash's waters with another ship bumping in: ram mode.
  const hasRammers = wreck === "olympic" && !!onRammer;
  const ram = hasRammers && isRamMode(ship, rammer) ? getShip(rammer) : null;
  // A collision story names what strikes her (HMS Hawke, the Storstad).
  // The Andrea Doria's fog (her R9) adds how the ships turn and, for her
  // own, her tanks.
  const extra = !isDoriaStory(spec)
    ? ""
    : spec.id === "doria"
      ? ", how the ships turn, and her tanks"
      : ", and how the ships turn";
  const whatIf =
    // The Queen Mary's giant wave (her R8): the wave alone, no spots.
    isWaveOnly(spec)
      ? {
          label: "What if? Choose the wave: how big, and where it comes from",
          icon: "wave" as const,
        }
      : spec.cause === "collision"
        ? {
            ...WHAT_IF.collision,
            label: `What if? Choose where ${rammerName(spec)}'s bow hits${extra}`,
          }
        : // A ship in the Vasa's afternoon has no gunports or stone to
          // add: only the gusts (`gustTogglesFor`).
          spec.cause === "gust" && spec.id !== "vasa"
          ? { ...WHAT_IF.gust, label: "What if? Calm the gusts" }
          : WHAT_IF[spec.cause];
  // She is the story's own rammer, struck instead (the Storstad in the
  // Empress's night, spec R9 of the Empress): her own line, then the swap.
  const swapped = crossover && getShip(wreck).rammer?.kind === ship;
  const [wrecksOpen, setWrecksOpen] = useState(false);
  // The tray was opened by the Ship crash tile (1.63.1): focus starts on
  // the ship bumping into her, and goes back to the tile.
  const fromCrash = useRef(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const lineOf = (id: ShipId) =>
    parentLineFor(id, ship, wreck, { mode: people, isRam: !!ram });
  const areaRef = useRef<HTMLDivElement>(null);
  useStageBox(areaRef, stageRef);
  const trayRef = useRef<HTMLDivElement>(null);
  // The way back from a mode: focus the tile it left from.
  useEffect(() => {
    if (!focusTestId) return;
    document
      .querySelector<HTMLElement>(`[data-testid="${focusTestId}"]`)
      ?.focus();
  }, [focusTestId]);
  // The tray closing with focus inside it (or a tap on the backdrop)
  // leaves focus nowhere: back on what opened it. A choice that moved focus
  // elsewhere (the paint brush) keeps it there.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!wasOpen.current && wrecksOpen && fromCrash.current) {
      const tray = trayRef.current;
      (
        tray?.querySelector<HTMLElement>(
          '[data-testid="shipwreck-rammers"] [role="radio"][aria-checked="true"]'
        ) ?? tray
      )?.focus();
    }
    if (wasOpen.current && !wrecksOpen) {
      const at = document.activeElement;
      if (!at || at === document.body)
        document
          .querySelector<HTMLElement>(
            `[data-testid="${fromCrash.current ? "shipwreck-crash-open" : "shipwreck-wreck-button"}"]`
          )
          ?.focus();
      fromCrash.current = false;
    }
    wasOpen.current = wrecksOpen;
  }, [wrecksOpen]);

  // Another ship: said politely, however she was picked (not on opening).
  const [shownFirst] = useState(ship);
  const [hasChanged, setChanged] = useState(false);
  if (!hasChanged && ship !== shownFirst) setChanged(true);
  const name = getShip(ship).name;
  const fullName = fullNameOf(getShip(ship));

  return (
    <main
      data-testid="shipwreck-screen"
      // The phone's "All ships" page covers all of it: out of reach too.
      className={`pointer-events-none absolute inset-0 flex flex-col ${isAllOpen ? "invisible" : ""}`}
    >
      <p role="status" className="sr-only">
        {hasChanged ? `Now showing: ${fullName}` : ""}
      </p>
      {/* The name, the ways to play and What's new: one row on a wide or
          short screen, two on an upright one. */}
      <header
        className={`pointer-events-auto relative grid shrink-0 grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 bg-slate-950 pb-2 lg:grid-cols-[auto_1fr_auto] short:grid-cols-[auto_1fr_auto] short:pb-1.5 ${SAFE_TOP} ${SAFE_SIDES} short:pt-[max(0.375rem,env(safe-area-inset-top))]`}
      >
        <h1
          data-testid="shipwreck-title"
          className="text-2xl font-semibold tracking-wide text-slate-50 sm:text-3xl short:text-lg"
        >
          Shipwreck
        </h1>
        <div className="order-last col-span-2 min-w-0 lg:order-none lg:col-span-1 short:order-none short:col-span-1">
          <ModeTiles
            {...modes}
            onShipCrash={
              modes.onShipCrash &&
              (() => {
                modes.onShipCrash?.();
                fromCrash.current = true;
                setWrecksOpen(true);
              })
            }
          />
        </div>
        <GameMenu
          look={SHIPWRECK_MENU}
          account="shipwreck"
          switches={sound ? [soundSwitch(sound.isOn, sound.onToggle)] : []}
        />
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row short:flex-row">
        <section
          aria-label={fullName}
          className="flex min-h-0 min-w-0 flex-1 flex-col sm:flex-[7_1_0%] lg:flex-1 short:flex-1"
        >
          {/* The ship: the 3D stage is behind this box, and drags on it
              turn her as ever. */}
          <div
            ref={areaRef}
            data-testid="shipwreck-ship-area"
            data-drawn={isShipDrawn}
            className="relative min-h-0 flex-1 overflow-hidden"
          >
            {/* Her picture until her model is drawn: the sky above it and
                the sea below go on in its own colours. */}
            <div
              aria-hidden="true"
              data-testid="shipwreck-poster"
              className={`absolute inset-0 flex items-center bg-[linear-gradient(to_bottom,#67b7ea_50%,#3688b8_50%)] transition-opacity duration-200 motion-reduce:transition-none ${
                isShipDrawn ? "opacity-0" : "opacity-100"
              }`}
            >
              <ShipThumb ship={ship} eager className="max-h-full w-full" />
            </div>
            <div
              // safe-area-ok: pinned to the ship's area, under the padded header
              className="absolute inset-x-0 top-0 flex flex-col items-center bg-gradient-to-b from-slate-950/85 via-slate-950/45 to-transparent px-4 pb-6 pt-2 text-center short:pb-3 short:pt-1 short:pl-[max(1rem,env(safe-area-inset-left))]"
            >
              <h2
                data-testid="shipwreck-ship-name"
                className="text-3xl font-semibold tracking-wide text-slate-50 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-4xl short:text-xl"
              >
                {fullName}
              </h2>
              {/* Over the text: a long one can run off a small screen. */}
              {aboutOpen && onPeople && (
                <div className="my-1">
                  <PeopleChoice mode={people} onMode={onPeople} />
                </div>
              )}
              <button
                type="button"
                aria-expanded={aboutOpen}
                aria-label={aboutOpen ? "For grown-ups: show less" : undefined}
                onClick={() => setAboutOpen((o) => !o)}
                className={`pointer-events-auto flex min-h-12 max-w-xl touch-manipulation items-start justify-center rounded-lg px-2 pb-1 text-xs leading-snug text-slate-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] sm:text-sm short:max-w-3xl short:text-xs ${FOCUS}`}
              >
                <span
                  data-testid="shipwreck-parent-line"
                  className={
                    aboutOpen
                      ? "block"
                      : "line-clamp-2 short:line-clamp-1 [@media(max-height:46rem)]:line-clamp-1"
                  }
                >
                  {SAILING_TODAY.has(ship)
                    ? // A real ship sailing today (R6): her own line, whatever
                      // wreck she plays, says it is all pretend.
                      lineOf(ship)
                    : swapped
                      ? `${lineOf(ship)} Here the ${getShip(wreck).name} bumps into her instead: ${
                          likeStory && onLikeStory
                            ? goesLike(wreck)
                            : "what happens next is the game's physics, not history."
                        }`
                      : ram
                        ? `${lineOf(wreck)
                            .replace(
                              " You can walk her open decks and some of her rooms.",
                              ""
                            )
                            .replace(
                              " You can walk her open decks.",
                              ""
                            )} Here the ${ram.name} bumps into ${crossover ? `the ${spec.name}` : "her"} instead of HMS Hawke: what happens next is the game's physics, not history.`
                        : crossover
                          ? `${lineOf(wreck)
                              .replace(
                                " You can walk her open decks and some of her rooms.",
                                ""
                              )
                              .replace(
                                " You can walk her open decks.",
                                ""
                              )} Here the ${spec.name} takes her place: ${
                              likeStory && onLikeStory
                                ? STORY_SURVIVED.includes(wreck) &&
                                  getShip(wreck).cause === "collision"
                                  ? `she settles and stays afloat just as the ${getShip(wreck).name} did.`
                                  : goesLike(wreck)
                                : "what happens next is the game's physics, not history."
                            }`
                          : lineOf(ship)}
                </span>
              </button>
              {!aboutOpen && onPeople && (
                <JumpSwitch mode={people} onMode={onPeople} />
              )}
            </div>
            <button
              type="button"
              aria-label="Ship before"
              data-testid="shipwreck-ship-prev"
              onClick={() => onShip(shipBeside(ship, -1))}
              className={`${ARROW} left-3 short:left-[max(0.75rem,env(safe-area-inset-left))]`}
            >
              <Icon name="back" className="size-7" />
            </button>
            <button
              type="button"
              aria-label="Next ship"
              data-testid="shipwreck-ship-next"
              onClick={() => onShip(shipBeside(ship, 1))}
              className={`${ARROW} right-3`}
            >
              <Icon name="back" className="size-7 rotate-180" />
            </button>
            {lastShip && lastShip !== ship && (
              <button
                type="button"
                data-testid="shipwreck-last-ship"
                aria-label={`Last time: the ${getShip(lastShip).name}`}
                onClick={() => onShip(lastShip)}
                className={`pointer-events-auto absolute bottom-2 left-3 z-[1] flex min-h-12 touch-manipulation items-center gap-2 rounded-xl border border-white/30 bg-slate-950/80 p-1 pr-3 text-sm font-semibold text-slate-50 active:scale-95 short:left-[max(0.75rem,env(safe-area-inset-left))] ${FOCUS}`}
              >
                <ShipThumb
                  ship={lastShip}
                  eager
                  className="h-10 w-auto rounded-lg"
                />
                Last time
              </button>
            )}
            <div className="absolute bottom-2 right-3 z-[1] flex flex-col items-end gap-2 short:flex-row-reverse short:items-end">
              {onBeach && ship === "tokio" && !crossover && !ram && (
                <button
                  type="button"
                  data-testid="shipwreck-beach-title"
                  onClick={onBeach}
                  className={`pointer-events-auto flex min-h-12 touch-manipulation items-center gap-2 rounded-xl border border-amber-100 bg-amber-200 p-1 pl-2 pr-3 text-left text-sm font-semibold leading-tight text-slate-950 hover:bg-amber-100 active:scale-95 ${FOCUS}`}
                >
                  <span aria-hidden="true" className="block w-14 sm:w-16">
                    <SurfingOctopus />
                  </span>
                  <span>
                    Find toys
                    <br />
                    on the beach
                  </span>
                </button>
              )}
              {onFilm && ship === "titanic" && !crossover && !ram && (
                <button
                  type="button"
                  data-testid="shipwreck-film-open"
                  aria-label="Watch the film: the Titanic's last night"
                  onClick={onFilm}
                  className={`pointer-events-auto flex min-h-12 touch-manipulation items-center gap-2 rounded-xl border border-amber-100 bg-amber-200 p-1 pr-3 text-left text-sm font-semibold leading-tight text-slate-950 hover:bg-amber-100 active:scale-95 ${FOCUS}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={FILM_PICTURE}
                    alt=""
                    width={160}
                    height={100}
                    className="h-12 w-auto rounded-lg sm:h-16 short:h-10"
                  />
                  <span>
                    Watch
                    <br />
                    her last night
                  </span>
                </button>
              )}
              {onKraken && !ram && canMeetKraken(specFor(ship, wreck)) && (
                <button
                  type="button"
                  data-testid="shipwreck-kraken-title"
                  aria-label="Meet the kraken"
                  onClick={onKraken}
                  className={`pointer-events-auto flex min-h-12 touch-manipulation items-center gap-2 rounded-xl border border-teal-200/60 bg-teal-950/90 py-1 pl-2 pr-3 text-left text-sm font-semibold leading-tight text-teal-50 hover:bg-teal-900 active:scale-95 ${FOCUS}`}
                >
                  <Icon name="kraken" className="size-9 shrink-0" />
                  <span>
                    Meet
                    <br />
                    the kraken
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Under her: what to do. */}
          <div
            className={`pointer-events-auto relative flex w-full shrink-0 flex-col items-center bg-slate-950 px-3 pt-2 sm:px-4 lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] short:pb-[max(0.5rem,env(safe-area-inset-bottom))] short:pl-[max(0.5rem,env(safe-area-inset-left))] short:pr-2 short:pt-1.5`}
          >
            {onWreck && wrecksOpen && (
              // A tap anywhere else closes the wreck cards.
              <button
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                onClick={() => setWrecksOpen(false)}
                // safe-area-ok: an invisible tap-to-close backdrop, nothing on it
                className="pointer-events-auto fixed inset-0 z-10 cursor-default"
              />
            )}
            {onWreck && wrecksOpen && (
              <div
                ref={trayRef}
                role="dialog"
                tabIndex={-1}
                aria-label={
                  ram
                    ? `Ship crash: pick a ship to bump into the ${name}`
                    : `What happens to the ${name}`
                }
                data-testid="shipwreck-wreck-tray"
                onKeyDown={(e) => {
                  if (e.key === "Escape") setWrecksOpen(false);
                }}
                className={`${PANEL} !bg-slate-950/95 pointer-events-auto absolute inset-x-0 bottom-full z-20 mx-auto mb-1 max-h-[42vh] w-[24rem] max-w-[calc(100%-1rem)] overflow-y-auto p-2 lg:max-h-[70vh] short:max-h-[70vh] ${
                  ram ? "sm:w-[36rem] lg:w-[40rem]" : ""
                }`}
              >
                <WreckPicker
                  ship={ship}
                  wreck={wreck}
                  ram={!!ram}
                  crashNew={!rammedOnce}
                  onCrash={
                    onRammer
                      ? () => {
                          // The Ship crash card: the Hawke crash's waters with a
                          // ship of the game bumping in (the last one, or the
                          // Fitzgerald: the boys' first ask). The row stays open.
                          if (wreck !== "olympic") onWreck("olympic");
                          if (!ram)
                            onRammer(
                              ship === "fitzgerald" ? "titanic" : "fitzgerald"
                            );
                        }
                      : undefined
                  }
                  onWreck={(w) => {
                    // HMS Hawke's card is the real story: no other ship bumps in.
                    if (w === "olympic" && ram && onRammer) onRammer("hawke");
                    onWreck(w);
                    // Another ship's wreck stays open on how she sinks.
                    if (w === ship || !onLikeStory) setWrecksOpen(false);
                  }}
                />
                {ram && onRammer && (
                  <div className="mt-2 border-t border-white/10 pt-2">
                    <RammerPicker
                      ship={ship}
                      rammer={rammer}
                      onRammer={(r, how) => {
                        onRammer(r);
                        // The arrow keys move the choice: the tray stays open.
                        if (how === "arrow") return;
                        // HMS Hawke in another ship's story: how she sinks next.
                        if (r !== "hawke" || !crossover || !onLikeStory)
                          setWrecksOpen(false);
                      }}
                    />
                  </div>
                )}
                {/* Ram mode is always physics: no Just like / Surprise. */}
                {crossover && onLikeStory && !ram && (
                  <div className="mt-2 border-t border-white/10 pt-2">
                    <SinkChoice
                      wreck={wreck}
                      giant={isGiant(getShip(ship))}
                      likeStory={likeStory}
                      onLikeStory={(v) => {
                        onLikeStory(v);
                        setWrecksOpen(false);
                      }}
                    />
                  </div>
                )}
              </div>
            )}
            {/* One row, and a second on an upright phone. Play takes what is
            left and her longer words go on two lines, so the row (and the
            ship over it) keeps its size from ship to ship. Over the tap-away
            backdrop: with the tray open, Play still plays. */}
            <div className="relative z-20 flex w-full max-w-3xl flex-wrap items-center justify-center gap-2 sm:flex-nowrap sm:gap-3 short:flex-nowrap short:gap-2">
              <button
                type="button"
                data-testid="shipwreck-real-night"
                aria-label={
                  ram
                    ? `Play: the ${ram.name} bumps into the ${spec.name} near Cowes, in the afternoon`
                    : crossover
                      ? `Play: the ${spec.name} meets ${wreckWords(wreck)}${
                          likeStory && onLikeStory
                            ? `, and ${WRECK_FATE[wreck].words} like the ${getShip(wreck).name}`
                            : ""
                        }`
                      : `${story.realLabel}: watch what happened`
                }
                onClick={onRealNight}
                className={`${PRIMARY} w-full min-w-0 px-4 py-1 sm:w-auto sm:flex-1 short:w-auto short:flex-1 short:gap-2 short:px-3`}
              >
                <Icon
                  name={crossover || ram ? "play" : "clock"}
                  className="size-7 shrink-0 sm:size-8"
                />
                <span className="min-w-0 text-left text-xl leading-tight lg:text-lg short:text-base short:leading-tight">
                  {crossover || ram ? "Play" : story.realLabel}
                </span>
              </button>
              <button
                type="button"
                data-testid="shipwreck-what-if"
                aria-label={whatIf.label}
                onClick={onWhatIf}
                className={`${SECONDARY} min-w-0 flex-1 whitespace-nowrap px-3 sm:flex-none sm:px-6 lg:px-5 short:flex-none short:flex-col short:gap-0 short:px-4 short:text-xs`}
              >
                <Icon
                  name={whatIf.icon}
                  className="size-7 shrink-0 sm:size-8 short:size-7"
                />
                What if?
              </button>
              {onWreck && (
                <WreckButton
                  ship={ship}
                  wreck={wreck}
                  open={wrecksOpen}
                  onToggle={() => setWrecksOpen((o) => !o)}
                  likeStory={!ram && (likeStory || !onLikeStory)}
                  rammer={ram ? ram.name : undefined}
                />
              )}
              {onLivery && (
                <div className="shrink-0">
                  <LiveryButton
                    spec={spec}
                    livery={livery}
                    onChange={(id) => {
                      setWrecksOpen(false);
                      onLivery(id);
                    }}
                    bubble="above"
                    style={style}
                    onStyle={
                      onStyle &&
                      ((next) => {
                        setWrecksOpen(false);
                        onStyle(next);
                      })
                    }
                    styledSeen={styledSeen}
                    onStyledSeen={onStyledSeen}
                  />
                </div>
              )}
              {onMovie && (
                <button
                  type="button"
                  data-testid="shipwreck-movie"
                  aria-label="Watch the movie"
                  onClick={onMovie}
                  className={ROUND}
                >
                  <Icon name="cinematic" className="size-8" />
                </button>
              )}
            </div>
          </div>
        </section>

        <ShipPicker
          ship={ship}
          onShip={onShip}
          isAllOpen={isAllOpen}
          onAllOpen={onAllOpen}
        />
      </div>
    </main>
  );
}
