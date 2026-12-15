"use client";

import { useEffect, useRef, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { isRamMode } from "@/lib/shipwreck/ram/ramSpec";
import type { RammerKind } from "@/lib/shipwreck/ram/types";
import { defaultWreckOf, getShip, specFor } from "@/lib/shipwreck/ships";
import { isGiant, SAILING_TODAY } from "@/lib/shipwreck/ships/names";
import type { ShipId, ShipSpec, WreckId } from "@/lib/shipwreck/ships/types";
import {
  STORY_SURVIVED,
  isDoriaStory,
  rammerName,
  storyOf,
} from "@/lib/shipwreck/story";
import { isWaveOnly } from "@/lib/shipwreck/whatIf";
import { PARENT_LINES } from "../parentLine";
import Icon, { type IconName } from "./Icon";
import LiveryButton from "./LiveryButton";
import RammerPicker from "./RammerPicker";
import type { ShipStyle } from "@/lib/shipwreck/style";
import { FOCUS, PANEL, PRIMARY, SECONDARY } from "./styles";
import WreckPicker, {
  SinkChoice,
  WRECK_FATE,
  WreckButton,
  wreckWords,
} from "./WreckPicker";

interface TitleScreenProps {
  /** The chosen ship. */
  ship: ShipId;
  /** Back to Ships, where every ship is (1.63). `fromCrash`: the wreck
   *  tray the Ship crash tile opened is still open, so focus goes back to
   *  that tile rather than her card. */
  onShips?: (fromCrash: boolean) => void;
  /** Opened from Ships: her name takes focus, so a screen reader says it. */
  focusName?: boolean;
  /** Opened by the Ship crash tile: the wreck tray starts open on the row
   *  of ships to bump into her. */
  trayOpen?: boolean;
  /** Called once `focusName` and `trayOpen` have been used, so a later
   *  return to her step (after a run) starts plain. */
  onEntered?: () => void;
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
  onWhatIf: () => void;
  /** The chosen ship's livery (null: hers) and the paint button's choice. */
  livery?: string | null;
  onLivery?: (id: string) => void;
  /** Her own style (1.45, "Make her yours") and what changes it. */
  style?: ShipStyle | null;
  onStyle?: (style: ShipStyle | null) => void;
  styledSeen?: boolean;
  onStyledSeen?: () => void;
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
  if (wreck === "mary")
    return `she leans far over and rolls back upright just as the ${name} did.`;
  // The wind: gusts heel her until the sea pours in at her gunports.
  if (getShip(wreck).cause === "gust")
    return `the gusts lean her over until the sea pours in, and she sinks just as the ${name} did, at the same pace.`;
  // The airstrike: a long afternoon afloat and burning, sunk that evening.
  if (getShip(wreck).cause === "airstrike")
    return `she burns all afternoon and sinks that evening just as the ${name} did, at the same pace.`;
  // Adrift: nothing opens her hull; she is towed home as the Triumph was.
  if (getShip(wreck).cause === "adrift")
    return `she drifts and is towed home just as the ${name} was.`;
  // Crushed: the ice holds her, squeezes her and lets her go.
  if (getShip(wreck).cause === "crushed")
    return `the ice holds her, crushes her and lets her go just as it did the ${name}, at the same pace.`;
  return `she goes down just as the ${name} did, at the same pace.`;
}

/**
 * Her step of the title (1.63; the title since 1.24): her slowly circling,
 * lit 3D model is the picture, so the words sit in a thin band at the top
 * (back to Ships, her name, the grown-ups' line) and every choice in one
 * dock at the bottom: Play, What if?, the wreck button, the paint brush and
 * the movie. The wreck cards and the paints open only when asked for. The
 * ships and the other ways to play are on Ships (`ShipsHome`).
 */
export default function TitleScreen({
  ship,
  onShips,
  focusName = false,
  trayOpen = false,
  onEntered,
  wreck = defaultWreckOf(ship),
  onWreck,
  likeStory = true,
  onLikeStory,
  rammer = "hawke",
  onRammer,
  rammedOnce = true,
  onRealNight,
  onMovie,
  onWhatIf,
  livery = null,
  onLivery,
  style = null,
  onStyle,
  styledSeen = true,
  onStyledSeen,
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
  const [wrecksOpen, setWrecksOpen] = useState(trayOpen && !!onWreck);
  // The tray the Ship crash tile opened, until it closes (1.63.1).
  const crashTray = useRef(trayOpen && !!onWreck);
  const [aboutOpen, setAboutOpen] = useState(false);
  // Opened from Ships: her name takes focus (and VoiceOver reads it). The
  // Ship crash tile opens the wreck tray: focus goes into it instead, on
  // the ship bumping into her, so it is said and reachable (1.63.1).
  const nameRef = useRef<HTMLHeadingElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (trayOpen && trayRef.current) {
      const tray = trayRef.current;
      (
        tray.querySelector<HTMLElement>(
          '[data-testid="shipwreck-rammers"] [role="radio"][aria-checked="true"]'
        ) ?? tray
      ).focus();
    } else if (focusName) nameRef.current?.focus();
    if (focusName || trayOpen) onEntered?.();
  }, [focusName, trayOpen, onEntered]);
  // The tray closing with focus inside it (or a tap on the backdrop)
  // leaves focus nowhere: back on the wreck button that opens it. A choice
  // that moved focus elsewhere (the paint brush) keeps it there.
  const wasOpen = useRef(wrecksOpen);
  useEffect(() => {
    if (wasOpen.current && !wrecksOpen) {
      crashTray.current = false;
      const at = document.activeElement;
      if (!at || at === document.body)
        document
          .querySelector<HTMLElement>('[data-testid="shipwreck-wreck-button"]')
          ?.focus();
    }
    wasOpen.current = wrecksOpen;
  }, [wrecksOpen]);

  return (
    <main
      data-testid="shipwreck-screen"
      data-step="ship"
      className="pointer-events-none absolute inset-0 flex flex-col justify-between"
    >
      {/* Top band: back to Ships, her name, the grown-ups' line. */}
      <div
        className={`flex w-full flex-col items-center gap-1 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-transparent px-4 pb-8 pt-3 text-center short:pb-4 short:pt-1 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <div className="flex w-full max-w-4xl items-center gap-2">
          {onShips ? (
            <button
              type="button"
              data-testid="shipwreck-ships-open"
              aria-label="Back to all the ships"
              onClick={() => onShips(crashTray.current && wrecksOpen)}
              // Above the wreck tray's tap-to-close backdrop (z-10): one
              // tap goes back to Ships, even with the tray open (1.63.1).
              className={`pointer-events-auto relative z-20 inline-flex min-h-12 shrink-0 touch-manipulation items-center gap-1 rounded-full border border-white/20 bg-slate-900/85 pl-2 pr-4 text-base font-semibold text-slate-50 shadow-lg shadow-black/40 hover:bg-slate-800 active:scale-95 sm:min-h-14 sm:text-lg short:min-h-12 ${FOCUS}`}
            >
              <Icon name="back" className="size-6 shrink-0" />
              <Icon name="boat" className="size-6 shrink-0" />
              Ships
            </button>
          ) : (
            <span
              aria-hidden="true"
              className="hidden w-32 shrink-0 sm:block"
            />
          )}
          <h1
            ref={nameRef}
            tabIndex={-1}
            data-testid="shipwreck-title"
            className="min-w-0 flex-1 text-center text-3xl font-semibold tracking-wide text-slate-50 outline-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] sm:text-5xl short:text-2xl"
          >
            {getShip(ship).name}
          </h1>
          {/* Balances the back button, so her name sits in the middle. */}
          <span aria-hidden="true" className="hidden w-32 shrink-0 sm:block" />
        </div>
        <button
          type="button"
          aria-expanded={aboutOpen}
          aria-label={aboutOpen ? "For grown-ups: show less" : undefined}
          onClick={() => setAboutOpen((o) => !o)}
          className={`pointer-events-auto max-w-xl touch-manipulation rounded-lg px-2 text-xs leading-snug text-slate-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] sm:text-sm short:max-w-3xl ${FOCUS}`}
        >
          <span
            data-testid="shipwreck-parent-line"
            className={aboutOpen ? "block" : "line-clamp-2 short:line-clamp-1"}
          >
            {SAILING_TODAY.has(ship)
              ? // A real ship sailing today (R6): her own line, whatever
                // wreck she plays, says it is all pretend.
                PARENT_LINES[ship]
              : swapped
                ? `${PARENT_LINES[ship]} Here the ${getShip(wreck).name} bumps into her instead: ${
                    likeStory && onLikeStory
                      ? goesLike(wreck)
                      : "what happens next is the game's physics, not history."
                  }`
                : ram
                  ? `${PARENT_LINES[wreck]
                      .replace(
                        " You can walk her open decks and some of her rooms.",
                        ""
                      )
                      .replace(
                        " You can walk her open decks.",
                        ""
                      )} Here the ${ram.name} bumps into ${crossover ? `the ${spec.name}` : "her"} instead of HMS Hawke: what happens next is the game's physics, not history.`
                  : crossover
                    ? `${PARENT_LINES[wreck]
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
                    : PARENT_LINES[ship]}
          </span>
        </button>
      </div>

      {/* Bottom dock: what to do. */}
      <div
        className={`relative flex w-full flex-col items-center gap-2 bg-gradient-to-t from-slate-950/85 via-slate-950/50 to-transparent px-2 pt-10 sm:gap-3 short:gap-1.5 short:pt-4 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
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
                ? `Ship crash: pick a ship to bump into the ${getShip(ship).name}`
                : `What happens to the ${getShip(ship).name}`
            }
            data-testid="shipwreck-wreck-tray"
            className={`${PANEL} pointer-events-auto absolute bottom-full left-1/2 z-20 mb-1 max-h-[70vh] w-[24rem] max-w-[calc(100vw-1.5rem)] -translate-x-1/2 overflow-y-auto p-2 ${
              ram ? "sm:w-[30rem] lg:w-[40rem]" : ""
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
        {/* What to do: one row on a wide or short screen; on a phone or an
            upright iPad the movie button wraps onto a row of its own. */}
        <div
          className={`flex w-full max-w-xl flex-wrap items-center justify-center gap-2 pb-2 sm:w-auto sm:max-w-none sm:gap-3 short:w-auto short:max-w-none short:pb-1 ${
            onMovie ? "lg:flex-nowrap" : "sm:flex-nowrap"
          } short:flex-nowrap`}
        >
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
            className={`${PRIMARY} w-full min-w-0 px-4 sm:w-auto sm:px-7 short:w-auto`}
          >
            <Icon
              name={crossover || ram ? "play" : "clock"}
              className="size-7 shrink-0 sm:size-8"
            />
            <span className="truncate">
              {crossover || ram ? "Play" : story.realLabel}
            </span>
          </button>
          <button
            type="button"
            data-testid="shipwreck-what-if"
            aria-label={whatIf.label}
            onClick={onWhatIf}
            className={`${SECONDARY} flex-1 px-4 sm:flex-none sm:px-7 short:flex-none`}
          >
            <Icon name={whatIf.icon} className="size-7 sm:size-8" />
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
            // A round button on a short screen (a phone on its side), where
            // the row has no room for the words.
            <button
              type="button"
              data-testid="shipwreck-movie"
              aria-label="Watch the movie"
              onClick={onMovie}
              className={`${SECONDARY} w-full px-4 sm:w-auto sm:px-7 short:w-16 short:shrink-0 short:px-0`}
            >
              <Icon name="cinematic" className="size-7 shrink-0 sm:size-8" />
              <span className="short:hidden">Watch the movie</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
