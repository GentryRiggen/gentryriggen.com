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
import Icon from "./Icon";
import LiveryButton from "./LiveryButton";
import JumpSwitch from "./JumpSwitch";
import PeopleChoice from "./PeopleChoice";
import RammerPicker from "./RammerPicker";
import ShipPicker, { shipBeside } from "./ShipPicker";
import ShipThumb from "./ShipThumb";
import TitleTabs, { type TitleTab } from "./TitleTabs";
import {
  GamesTab,
  ThingsTab,
  type GamesProps,
  type ThingsProps,
} from "./TitleTiles";
import WhatHappens, { type Happening } from "./WhatHappens";
import type { ShipStyle } from "@/lib/shipwreck/style";
import WreckPage from "./WreckPage";
import { FOCUS, PANEL, PRIMARY, SECONDARY } from "./styles";
import { useStageBox } from "./useStageBox";
import WreckPicker, {
  SinkChoice,
  WRECK_CARDS,
  WRECK_FATE,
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
  /** Which of its three places is open. */
  tab?: TitleTab;
  onTab?: (tab: TitleTab) => void;
  /** The other games, and what the player has collected. */
  games?: GamesProps;
  things?: ThingsProps;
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
  /** The kraken comes for her (1.94): offered on the ships it knows. */
  onKraken?: () => void;
  /** The ship the kraken is chosen for, if it is. Kept by the game, not
   *  here, so it is still chosen on the way back from the fight and gone
   *  once anything else is picked. */
  krakenShip?: ShipId | null;
  onKrakenShip?: (ship: ShipId | null) => void;
  onWhatIf: () => void;
  /** The chosen ship's livery (null: hers) and the paint button's choice. */
  livery?: string | null;
  onLivery?: (id: string) => void;
  /** Her paints opened or closed. */
  onPainting?: (isPainting: boolean) => void;
  /** Her own style (1.45, "Make her yours") and what changes it. */
  style?: ShipStyle | null;
  onStyle?: (style: ShipStyle | null) => void;
  styledSeen?: boolean;
  onStyledSeen?: () => void;
  /** The people shown (1.78), chosen in the grown-ups' text when it is open. */
  people?: PeopleMode;
  onPeople?: (mode: PeopleMode) => void;
}

/** The What if? card's spoken words, by what sank her. */
const WHAT_IF: Record<ShipSpec["cause"], string> = {
  iceberg: "What if? Choose where the iceberg opens the hull",
  torpedo: "What if? Choose where torpedoes hit",
  mine: "What if? Choose where mines hit, and her portholes, doors and engines",
  storm: "What if? Choose what lets the lake in, and the storm",
  rocks:
    "What if? Choose where the rocks open the hull, and which way the wind blows",
  wave: "What if? Choose what the wave smashes, and how big the wave is",
  collision: "What if? Choose where HMS Hawke's bow hits",
  fire: "What if? Choose how much water the firefighters pour, and her sea cocks",
  bomb: "What if? Choose where the big bomb lands, or let it miss",
  // Adrift (the Carnival Triumph): her What if is the fire (R11).
  adrift: "What if? Choose whether the fire starts",
  // Crushed (the Endurance): her What if is the ice letting go (R8).
  crushed: "What if? Choose whether the ice lets her go",
  // The wind (the Vasa): her gunports, more ballast, or no gusts (R7).
  gust: "What if? Shut her gunports, add more ballast, or calm the gusts",
  // The airstrike (the Lexington): her fuel lines, the torpedoes, the
  // scuttling (her R8).
  airstrike:
    "What if? Empty her fuel lines, leave out the torpedoes, or don't sink her",
  // The car fire (the Felicity Ace): the fire, or calm seas on the tow
  // (her R10).
  carfire: "What if? Choose whether the fire starts, or calm the seas",
  // Leaky (the $1 Yacht): plug the leaks, or move them (her R7).
  leaky: "What if? Plug the leaks, or choose where they are",
  // The snag (the Arabia): her speed, her way, her walls.
  // The hot day (the Ice Cream Ship).
  melt: "What if? Pick a cloudy day, put up a giant umbrella, or dip her in chocolate",
  snag: "What if? Go slowly, steer round the tree, or give her strong walls",
  // The sandbar (the Queen Anne's Revenge): the tide, her speed, her way.
  sandbar: "What if? Come in at high tide, slow down, or miss the sandbar",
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
  // The snag: a tree through her, and down on the river bed.
  if (getShip(wreck).cause === "melt")
    return `she goes soggy in the hot sun and sinks just as the ${name} did, at the same pace.`;
  if (getShip(wreck).cause === "snag")
    return `she runs onto a hidden tree just as the ${name} did, at the same pace.`;
  // Adrift: nothing opens her hull; she is towed home as the Triumph was.
  if (getShip(wreck).cause === "adrift")
    return `she drifts and is towed home just as the ${name} was.`;
  // Crushed: the ice holds her, squeezes her and lets her go.
  if (getShip(wreck).cause === "crushed")
    return `the ice holds her, crushes her and lets her go just as it did the ${name}, at the same pace.`;
  return `she goes down just as the ${name} did, at the same pace.`;
}

const ignore = () => {};

/** The round arrows beside the ship. */
const ARROW = `pointer-events-auto absolute top-1/2 z-[1] grid size-12 -translate-y-1/2 touch-manipulation place-items-center rounded-full border border-white/25 bg-slate-950/65 text-white active:scale-95 sm:size-14 short:size-12 [@media(max-height:46rem)_and_(orientation:portrait)]:top-1 [@media(max-height:46rem)_and_(orientation:portrait)]:translate-y-0 ${FOCUS}`;

/**
 * The start screen (docs/superpowers/specs/2026-12-29-shipwreck-find-everything-design.md):
 * three places (`TitleTabs`). Ships reads as one sentence: the live 3D ship,
 * what happens to her (`WhatHappens`), Play; and the picker (`ShipPicker`)
 * always beside or below her, where a tap swaps her in place. Games and My
 * things (`TitleTiles`) lie over the ships, which stay as they were. A new
 * feature joins one of these; nothing gets a button of its own on the ship.
 *
 * The 3D stage is the same full-screen canvas the game plays on, shrunk to
 * this screen's ship area (`useStageBox`), so it is never mounted twice and
 * costs less to draw here. Until a ship's model is drawn her picture
 * stands in her place. The disasters and the paints open only when asked
 * for.
 *
 * Upright (an iPad, a phone): ship, what happens, picker, tabs from top to
 * bottom. On its side (`lg`, or `short`, a phone): the picker is on the
 * right and the tabs are in the top bar.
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
  tab = "ships",
  onTab = ignore,
  games,
  things,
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
  onKraken,
  krakenShip = null,
  onKrakenShip,
  onWhatIf,
  livery = null,
  onLivery,
  onPainting,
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
      ? "What if? Choose the wave: how big, and where it comes from"
      : spec.cause === "collision"
        ? `What if? Choose where ${rammerName(spec)}'s bow hits${extra}`
        : // A ship in the Vasa's afternoon has no gunports or stone to
          // add: only the gusts (`gustTogglesFor`).
          spec.cause === "gust" && spec.id !== "vasa"
          ? "What if? Calm the gusts"
          : WHAT_IF[spec.cause];
  // She is the story's own rammer, struck instead (the Storstad in the
  // Empress's night, spec R9 of the Empress): her own line, then the swap.
  const swapped = crossover && getShip(wreck).rammer?.kind === ship;
  // What Play plays: whatever is lit. The kraken counts only while nothing
  // else is chosen, and every other card lets go of it.
  const own = defaultWreckOf(ship);
  const forgetKraken = () => krakenShip && onKrakenShip?.(null);
  const canKraken = !!onKraken && canMeetKraken(specFor(ship, own));
  const chosen: Happening = ram
    ? "crash"
    : wreck !== own
      ? "other"
      : canKraken && krakenShip === ship
        ? "kraken"
        : "story";
  /** Back to her usual story (HMS Hawke, not another ship, for the Olympic). */
  const pickOwn = () => {
    if (ram && wreck === own) onRammer?.("hawke");
    if (wreck !== own) onWreck?.(own);
  };
  // The page of every disaster, or of the ships to bump into her.
  const [page, setPage] = useState<"wrecks" | "crash" | null>(null);
  const openCrash = () => {
    forgetKraken();
    // The Hawke crash's waters with a ship of the game bumping in (the
    // last one, or the Fitzgerald: the boys' first ask).
    if (wreck !== "olympic") onWreck?.("olympic");
    if (!isRamMode(ship, rammer))
      onRammer?.(ship === "fitzgerald" ? "titanic" : "fitzgerald");
    setPage("crash");
  };
  const wasPage = useRef(page);
  useEffect(() => {
    const was = wasPage.current;
    wasPage.current = page;
    if (!was || page) return;
    // Back on the card that opened it.
    document
      .querySelector<HTMLElement>(
        `[data-testid="${was === "crash" ? "shipwreck-crash-open" : "shipwreck-wreck-button"}"]`
      )
      ?.focus();
  }, [page]);
  const [aboutOpen, setAboutOpen] = useState(false);
  const lineOf = (id: ShipId) =>
    parentLineFor(id, ship, wreck, { mode: people, isRam: !!ram });
  const areaRef = useRef<HTMLDivElement>(null);
  useStageBox(areaRef, stageRef);
  // The way back from a mode: focus the tile it left from.
  useEffect(() => {
    if (!focusTestId) return;
    document
      .querySelector<HTMLElement>(`[data-testid="${focusTestId}"]`)
      ?.focus();
  }, [focusTestId]);
  // Another ship: said politely, however she was picked (not on opening).
  const [shownFirst] = useState(ship);
  const [hasChanged, setChanged] = useState(false);
  if (!hasChanged && ship !== shownFirst) setChanged(true);
  const name = getShip(ship).name;
  const fullName = fullNameOf(getShip(ship));
  const isShips = tab === "ships";
  // Another ship's story: just like its ship, or a surprise. Ram mode is
  // always physics.
  const asksHow = crossover && !!onLikeStory && !ram;

  return (
    <main
      data-testid="shipwreck-screen"
      // A full page covers all of it: out of reach too.
      className={`pointer-events-none absolute inset-0 flex flex-col ${isAllOpen || page ? "invisible" : ""}`}
    >
      <p role="status" className="sr-only">
        {hasChanged ? `Now showing: ${fullName}` : ""}
      </p>
      <header
        className={`pointer-events-auto flex shrink-0 items-center justify-between gap-3 bg-slate-950 pb-2 lg:pb-3 short:pb-1.5 ${SAFE_TOP} ${SAFE_SIDES} short:pt-[max(0.375rem,env(safe-area-inset-top))]`}
      >
        <h1
          data-testid="shipwreck-title"
          className="text-2xl font-semibold tracking-wide text-slate-50 sm:text-3xl short:text-lg"
        >
          Shipwreck
        </h1>
        <GameMenu
          look={SHIPWRECK_MENU}
          account="shipwreck"
          switches={sound ? [soundSwitch(sound.isOn, sound.onToggle)] : []}
        />
      </header>

      <div className="relative flex min-h-0 flex-1">
        {tab === "games" && <GamesTab {...games} />}
        {tab === "things" && <ThingsTab {...things} />}
        <div
          inert={!isShips}
          className={`flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row short:flex-row ${isShips ? "" : "invisible"}`}
        >
          <section
            aria-label={fullName}
            className="flex min-h-0 min-w-0 flex-1 flex-col sm:flex-[8_1_0%] lg:flex-1 short:flex-1"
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
                className="absolute inset-x-0 top-0 flex items-center justify-center gap-1 bg-gradient-to-b from-slate-950/85 via-slate-950/45 to-transparent px-4 pb-6 pt-1 text-center short:pb-3 short:pt-0 short:pl-[max(1rem,env(safe-area-inset-left))]"
              >
                <h2
                  data-testid="shipwreck-ship-name"
                  className="text-3xl font-semibold leading-tight tracking-wide text-slate-50 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-4xl short:text-xl"
                >
                  {fullName}
                </h2>
                <button
                  type="button"
                  aria-expanded={aboutOpen}
                  aria-label="About her, for grown-ups"
                  data-testid="shipwreck-about"
                  onClick={() => setAboutOpen((o) => !o)}
                  className={`pointer-events-auto grid size-12 shrink-0 touch-manipulation place-items-center rounded-full text-slate-50 active:scale-95 ${FOCUS}`}
                >
                  <span
                    aria-hidden="true"
                    className="grid size-7 place-items-center rounded-full border-2 border-current bg-slate-950/60 font-serif text-base font-bold leading-none"
                  >
                    {aboutOpen ? <Icon name="close" className="size-4" /> : "i"}
                  </span>
                </button>
              </div>
              <div
                hidden={!aboutOpen}
                className={`${PANEL} !bg-slate-950/95 pointer-events-auto absolute inset-x-3 top-16 z-10 mx-auto max-h-[calc(100%-4.5rem)] max-w-xl overflow-y-auto p-3 text-sm leading-snug text-slate-100 short:top-12 short:max-h-[calc(100%-3.25rem)] [@media(max-height:46rem)_and_(orientation:portrait)]:fixed [@media(max-height:46rem)_and_(orientation:portrait)]:top-32 [@media(max-height:46rem)_and_(orientation:portrait)]:max-h-[60dvh]`}
              >
                <p data-testid="shipwreck-parent-line">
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
                </p>
                {onPeople && (
                  <div className="mt-3">
                    <PeopleChoice mode={people} onMode={onPeople} />
                  </div>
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
            </div>

            {/* Under her: what to do. */}
            <div
              className={`pointer-events-auto relative flex w-full shrink-0 flex-col items-center bg-slate-950 px-3 pt-2 sm:px-4 lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] short:pb-[max(0.5rem,env(safe-area-inset-bottom))] short:pl-[max(0.5rem,env(safe-area-inset-left))] short:pr-2 short:pt-1.5`}
            >
              {/* Hers, over the foot of the picture. */}
              <div className="pointer-events-none absolute inset-x-0 bottom-full mb-2 flex items-end justify-between gap-2 px-3 short:pl-[max(0.75rem,env(safe-area-inset-left))] *:pointer-events-auto">
                {onPeople ? (
                  <JumpSwitch mode={people} onMode={onPeople} />
                ) : (
                  <span />
                )}
                {onLivery && (
                  <LiveryButton
                    spec={spec}
                    livery={livery}
                    onChange={onLivery}
                    bubble="above"
                    pill="Paint her"
                    onOpen={onPainting}
                    style={style}
                    onStyle={onStyle}
                    styledSeen={styledSeen}
                    onStyledSeen={onStyledSeen}
                  />
                )}
              </div>
              <WhatHappens
                chosen={chosen}
                story={{
                  word:
                    own === ship
                      ? storyOf(specFor(ship, own)).realLabel
                      : WRECK_CARDS[own].word,
                  icon: WRECK_CARDS[own].icon,
                  isReal: own === ship,
                }}
                onStory={() => {
                  forgetKraken();
                  pickOwn();
                }}
                onKraken={
                  canKraken
                    ? () => {
                        onKrakenShip?.(ship);
                        pickOwn();
                      }
                    : undefined
                }
                crash={
                  onWreck && onRammer
                    ? {
                        onOpen: openCrash,
                        by: ram ? ram.name : null,
                        isNew: !rammedOnce,
                      }
                    : undefined
                }
                whatIf={{ label: whatIf, onOpen: onWhatIf }}
                more={
                  onWreck && {
                    ship,
                    wreck,
                    likeStory,
                    isOpen: page === "wrecks",
                    onOpen: () => setPage("wrecks"),
                  }
                }
              />
              <div className="mt-2.5 flex w-full max-w-3xl items-center gap-2 sm:mt-3 sm:gap-3 short:mt-1.5">
                <button
                  type="button"
                  data-testid="shipwreck-real-night"
                  aria-label={
                    chosen === "kraken"
                      ? `Play: the kraken comes for the ${name}`
                      : ram
                        ? `Play: the ${ram.name} bumps into the ${spec.name} near Cowes, in the afternoon`
                        : crossover
                          ? `Play: the ${spec.name} meets ${wreckWords(wreck)}${
                              likeStory && onLikeStory
                                ? `, and ${WRECK_FATE[wreck].words} like the ${getShip(wreck).name}`
                                : ""
                            }`
                          : `Play ${story.realLabel}: watch what happened`
                  }
                  onClick={chosen === "kraken" ? onKraken : onRealNight}
                  className={`${PRIMARY} min-w-0 flex-1 !text-2xl short:min-h-12 short:!text-lg`}
                >
                  <Icon name="play" className="size-8 shrink-0 short:size-6" />
                  Play
                </button>
                {onMovie && chosen !== "kraken" && (
                  <button
                    type="button"
                    data-testid="shipwreck-movie"
                    aria-label="Movie: watch it like a film"
                    onClick={onMovie}
                    className={`${SECONDARY} !gap-2 !px-5 !text-lg short:min-h-12 short:!text-base`}
                  >
                    <Icon name="cinematic" className="size-7 short:size-6" />
                    Movie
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
            lastShip={lastShip}
          />
        </div>
      </div>
      <TitleTabs tab={tab} onTab={onTab} />
      {page && onWreck && (
        <WreckPage
          title={
            page === "crash"
              ? `Ship crash: the ${name}`
              : `What happens to the ${name}?`
          }
          label={
            page === "crash"
              ? `Ship crash: pick a ship to bump into the ${name}`
              : undefined
          }
          onClose={() => setPage(null)}
          footer={
            asksHow && (
              <SinkChoice
                wreck={wreck}
                giant={isGiant(getShip(ship))}
                likeStory={likeStory}
                onLikeStory={(v) => {
                  onLikeStory(v);
                  setPage(null);
                }}
              />
            )
          }
        >
          {page === "crash" && hasRammers ? (
            <RammerPicker
              ship={ship}
              rammer={rammer}
              onRammer={(r, how) => {
                onRammer(r);
                // The arrow keys move the choice: the page stays open. HMS
                // Hawke in another ship's story asks how she sinks next.
                if (how !== "arrow" && (r !== "hawke" || !crossover))
                  setPage(null);
              }}
            />
          ) : (
            <WreckPicker
              ship={ship}
              wreck={wreck}
              ram={!!ram}
              onWreck={(w) => {
                forgetKraken();
                // HMS Hawke's card is the real story: no other ship bumps in.
                if (w === "olympic" && ram && onRammer) onRammer("hawke");
                onWreck(w);
                // Another ship's story stays open on how she goes.
                if (w === ship || !onLikeStory) setPage(null);
              }}
            />
          )}
        </WreckPage>
      )}
    </main>
  );
}
