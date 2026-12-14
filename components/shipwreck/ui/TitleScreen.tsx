"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { isRamMode } from "@/lib/shipwreck/ram/ramSpec";
import type { RammerKind } from "@/lib/shipwreck/ram/types";
import {
  SHIP_IDS,
  defaultWreckOf,
  getShip,
  specFor,
} from "@/lib/shipwreck/ships";
import {
  isGiant,
  MADE_UP,
  SAILING_TODAY,
  shortNameOf,
} from "@/lib/shipwreck/ships/names";
import type { ShipId, ShipSpec, WreckId } from "@/lib/shipwreck/ships/types";
import {
  STORY_SURVIVED,
  isDoriaStory,
  rammerName,
  storyOf,
} from "@/lib/shipwreck/story";
import { ALL_STICKERS } from "@/lib/shipwreck/stickers";
import { SHIPWRECK_VERSION } from "@/lib/shipwreck/version";
import { isWaveOnly } from "@/lib/shipwreck/whatIf";
import { PARENT_LINES } from "../parentLine";
import Icon, { type IconName } from "./Icon";
import LiveryButton from "./LiveryButton";
import RammerPicker from "./RammerPicker";
import type { ShipStyle } from "@/lib/shipwreck/style";
import ShipPicture from "./ShipPicture";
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
  onShip: (ship: ShipId) => void;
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
  /** Line them up: every ship side by side at her real size. */
  onLineUp?: () => void;
  /** Opens the ship crash challenges (1.56). */
  onChallenges?: () => void;
  /** "My photos" (1.59): shown once the album has a photo, or "failed"
   *  when it could not be read (shown, so the album can say why). */
  photoCount?: number | "failed";
  onPhotos?: () => void;
  /** Opens the Captain's sticker book (1.60), and how many are earned. */
  onStickers?: () => void;
  stickerCount?: number;
  /** The chosen ship's livery (null: hers) and the paint button's choice. */
  livery?: string | null;
  onLivery?: (id: string) => void;
  /** Her own style (1.45, "Make her yours") and what changes it. */
  style?: ShipStyle | null;
  onStyle?: (style: ShipStyle | null) => void;
  styledSeen?: boolean;
  onStyledSeen?: () => void;
}

const COMING: string[] = [];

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
 * The title over the slowly circling, lit ship (1.24 rethink): the ship is
 * the picture, so the words sit in a thin band at the top and every choice
 * in one dock at the bottom: a single row of small ship chips, then Play,
 * What if?, the wreck button and the paint brush. The wreck cards and the
 * paints open only when asked for.
 */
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

export default function TitleScreen({
  ship,
  onShip,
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
  onLineUp,
  onChallenges,
  photoCount = 0,
  onPhotos,
  onStickers,
  stickerCount = 0,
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
  const [wrecksOpen, setWrecksOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  // The ship chips are one sideways row: keep the chosen ship's chip in
  // view (a saved choice may be far along the row).
  const picker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = picker.current;
    const card = strip?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!strip || !card || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollLeft =
      card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2;
  }, [ship]);

  return (
    <main
      data-testid="shipwreck-screen"
      className="pointer-events-none absolute inset-0 flex flex-col justify-between"
    >
      {/* Top band: the name, the grown-ups' line, What's new. */}
      <div
        className={`flex w-full flex-col items-center gap-1 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-transparent px-4 pb-8 pt-3 text-center short:pb-4 short:pt-1 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <div className="relative flex w-full max-w-4xl items-center justify-center">
          {onLineUp && (
            // Line them up (one small way in, balancing What's new).
            <button
              type="button"
              data-testid="shipwreck-lineup-open"
              aria-label="Line them up: every ship at her real size"
              onClick={onLineUp}
              className={`pointer-events-auto absolute left-0 top-1/2 inline-flex min-h-11 -translate-y-1/2 touch-manipulation items-center gap-1 rounded-full px-2 text-xs font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200 sm:text-sm ${FOCUS}`}
            >
              <Icon name="lineup" className="size-5 shrink-0" />
              Line up
            </button>
          )}
          <h1
            data-testid="shipwreck-title"
            className="text-3xl font-semibold tracking-wide text-slate-50 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] sm:text-5xl short:text-2xl"
          >
            Shipwreck
          </h1>
          <Link
            href="/shipwreck/versions"
            className={`pointer-events-auto absolute right-0 top-1/2 inline-flex min-h-11 -translate-y-1/2 items-center rounded-full px-2 text-xs font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200 sm:text-sm ${FOCUS}`}
          >
            What&apos;s new
            <span className="sr-only"> · v{SHIPWRECK_VERSION}</span>
          </Link>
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
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2 short:mt-0">
          {onChallenges && (
            // The challenges (1.56): one big, bright way in, under the
            // grown-ups' line, so a young player finds it without opening
            // anything; the sticker book (1.60) beside it.
            <button
              type="button"
              data-testid="shipwreck-challenges-open"
              aria-label="Ship crash challenges: puzzles to win stars"
              onClick={onChallenges}
              className={`pointer-events-auto inline-flex min-h-14 touch-manipulation items-center gap-2 rounded-full border border-amber-200 bg-amber-300 px-6 text-xl font-bold text-slate-950 shadow-lg shadow-black/40 hover:bg-amber-200 active:scale-95 short:min-h-11 short:text-base ${FOCUS}`}
            >
              <Icon name="star" className="size-6 fill-slate-950" />
              Challenges
            </button>
          )}
          {onStickers && (
            <button
              type="button"
              data-testid="shipwreck-stickers-open-book"
              aria-label={`Sticker book: ${stickerCount} of ${ALL_STICKERS.length} stickers`}
              onClick={onStickers}
              className={`pointer-events-auto inline-flex min-h-14 touch-manipulation items-center gap-2 rounded-full border border-pink-200 bg-pink-400 px-5 text-xl font-bold text-slate-950 shadow-lg shadow-black/40 hover:bg-pink-300 active:scale-95 short:min-h-11 short:text-base ${FOCUS}`}
            >
              <Icon name="sticker" className="size-6 fill-white" />
              Stickers
              <span
                data-testid="shipwreck-stickers-title-count"
                className="rounded-full bg-slate-950/80 px-2 py-0.5 text-sm font-bold text-pink-100"
              >
                {stickerCount} / {ALL_STICKERS.length}
              </span>
            </button>
          )}
          {onPhotos && (photoCount === "failed" || photoCount > 0) && (
            // The album (1.59): only once there is a photo in it, or when
            // it can't be read (the album then says so).
            <button
              type="button"
              data-testid="shipwreck-photos-open"
              data-failed={photoCount === "failed" ? "true" : undefined}
              aria-label={
                photoCount === "failed"
                  ? "My photos: can't open them"
                  : `My photos: ${photoCount}`
              }
              onClick={onPhotos}
              className={`pointer-events-auto inline-flex min-h-14 touch-manipulation items-center gap-2 rounded-full border border-white/20 bg-slate-900/80 px-5 text-lg font-semibold text-slate-100 shadow-lg shadow-black/40 hover:bg-slate-800 active:scale-95 short:min-h-11 short:text-base ${FOCUS}`}
            >
              <Icon name="camera" className="size-6" />
              My photos
              {photoCount === "failed" && (
                <span
                  aria-hidden="true"
                  className="rounded-full bg-amber-300 px-2 text-base font-bold text-slate-950"
                >
                  !
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Bottom dock: the ships, then what to do. */}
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
            role="dialog"
            aria-label="What happens to her"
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
        <div
          role="radiogroup"
          aria-label="Choose a ship"
          ref={picker}
          className="pointer-events-auto flex w-full max-w-full shrink-0 snap-x gap-1 overflow-x-auto overscroll-x-contain px-1 py-1 [scrollbar-width:none] md:w-auto [&::-webkit-scrollbar]:hidden"
        >
          {SHIP_IDS.map((id) => {
            const s = getShip(id);
            const on = id === ship;
            const length = Math.round(s.loa);
            const madeUp = MADE_UP.has(id);
            const today = SAILING_TODAY.has(id);
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={
                  madeUp
                    ? `Ship: ${s.name}, a made-up ship from a film, ${length} metres long`
                    : `Ship: ${s.name}, ${s.year}, ${length} metres long${today ? ", sailing today" : ""}`
                }
                data-testid={`shipwreck-ship-${id}`}
                onClick={() => onShip(id)}
                className={`pointer-events-auto flex min-h-14 shrink-0 snap-center touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-1 active:scale-95 sm:px-2 short:min-h-12 ${
                  on
                    ? "border-sky-300/80 bg-sky-500/30 ring-2 ring-sky-400/60"
                    : "border-white/10 bg-slate-950/45 hover:bg-slate-900/70"
                } ${FOCUS}`}
              >
                <ShipPicture spec={s} livery={on ? livery : null} />
                <span
                  className={`flex items-center gap-1 whitespace-nowrap text-sm font-semibold leading-tight ${on ? "text-white" : "text-slate-300"}`}
                >
                  {madeUp && (
                    <span
                      role="img"
                      aria-label="A made-up ship from a film"
                      data-testid={`shipwreck-made-up-${id}`}
                      className="inline-flex"
                    >
                      <Icon name="film-strip" className="size-3.5" />
                    </span>
                  )}
                  {shortNameOf(s)}
                  {today && (
                    // Big enough for a young reader (1.35.1): a bright pill
                    // with the word, not a 14 px glyph.
                    <span
                      role="img"
                      aria-label="A real ship, sailing today"
                      title="Sailing today"
                      data-testid={`shipwreck-sailing-today-${id}`}
                      className="ml-1 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-sm font-bold text-white shadow-sm shadow-black/40"
                    >
                      <Icon name="afloat" className="size-5" />
                      Sailing today
                    </span>
                  )}
                </span>
              </button>
            );
          })}
          {COMING.map((name) => (
            <div
              key={name}
              className={`${PANEL} hidden shrink-0 flex-col items-start px-4 py-2 opacity-50 sm:flex`}
              aria-label={`${name}: coming soon`}
            >
              <span className="text-base font-semibold text-slate-300">
                {name}
              </span>
              <span className="text-xs text-slate-400">Coming soon</span>
            </div>
          ))}
        </div>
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
