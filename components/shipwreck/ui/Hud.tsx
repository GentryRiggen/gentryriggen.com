"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useStore } from "zustand";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { trackCamera } from "@/lib/shipwreck/analytics";
import { canDive } from "@/lib/shipwreck/dive";
import { helpFor } from "@/lib/shipwreck/help";
import {
  interiorFor,
  openEntries,
  roomWaterTargets,
  type EntryIcon,
  type RoomEntry,
} from "@/lib/shipwreck/interior";
import { canMeetKraken, offersDive } from "@/lib/shipwreck/kraken/run";
import { krakenShipOf } from "@/lib/shipwreck/kraken/ships";
import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import { PLACES_BY_SHIP, type PlaceId } from "@/lib/shipwreck/places";
import {
  shownSpeed,
  stageSpec,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import {
  clockText,
  firstHitS,
  sinceText,
  storyClockS,
} from "@/lib/shipwreck/story";
import { storyDayText } from "@/lib/shipwreck/ships/clockLapse";
import { walkMapFor } from "@/lib/shipwreck/walk";
import { CAMERA_IDS, SPEEDS, type CameraId } from "@/lib/shipwreck/types";
import {
  requestWalkPlace,
  type SceneRuntime,
} from "@/components/shipwreck/scene/runtime";
import PhotoButton from "@/components/shipwreck/photo/PhotoButton";
import Captions from "./Captions";
import CannonButton from "./CannonButton";
import CarsToasted from "./CarsToasted";
import ToyCounter, { ToyButtons } from "./ToyCounter";
import MoneyLost, { MoneyFinish } from "./MoneyLost";
import DiveButton from "./DiveButton";
import FlagButton from "./FlagButton";
import KrakenButton, { KrakenLine } from "./KrakenButton";
import FloatButton, { useCanFloat } from "./FloatButton";
import HelpCard from "./HelpCard";
import Icon, { type IconName } from "./Icon";
import { entryContextNow } from "./placesContext";
import BoatButton from "./BoatButton";
import RoundFace from "./RoundFace";
import LiveryButton from "./LiveryButton";
import PeopleChoice from "./PeopleChoice";
import { studioView } from "@/components/shipwreck/model/styleFacts";
import { bigNameOf, tidyStyle, type ShipStyle } from "@/lib/shipwreck/style";
import TimeButton from "./TimeButton";
import Timeline from "./Timeline";
import { useMediaQuery, WIDE } from "./useMediaQuery";
import { useAtStoryEnd } from "./useTimelineEnd";
import WalkButton, { beginWalk } from "./WalkButton";
import { FOCUS, PANEL, ROUND, ROUND_ON } from "./styles";

export const CAMERA_LABEL: Record<CameraId, string> = {
  orbit: "Free look",
  bridge: "Bridge wing",
  stern: "Stern",
  lifeboat: "Lifeboat",
  underwater: "Under water",
  cinematic: "Movie camera",
  walk: "Walk the deck",
  dive: "Dive",
  float: "On the wreckage",
};

/** A camera's name for her: a sailing ship (the Vasa) has no bridge, so
 *  that view stands on her poop deck, where her captain stood. */
export function cameraLabel(id: CameraId, shipId: string): string {
  if (id !== "bridge") return CAMERA_LABEL[id];
  if (shipId === "vasa") return "Poop deck";
  if (shipId === "arabia") return "Pilothouse";
  if (shipId === "icecream") return "Bow";
  return shipId === "revenge" ? "Quarterdeck" : CAMERA_LABEL[id];
}

const CAMERA_ICON: Record<CameraId, IconName> = {
  orbit: "orbit",
  bridge: "bridge",
  stern: "stern",
  lifeboat: "lifeboat",
  underwater: "underwater",
  cinematic: "cinematic",
  walk: "walk",
  dive: "dive",
  float: "raft",
};

/** A room entry's picture (the data names it; the HUD draws it). */
const ENTRY_ICON: Record<EntryIcon, IconName> = {
  staircase: "staircase",
  bed: "bed",
  bunk: "bunk",
  corridor: "corridor",
  atrium: "atrium-lift",
  stateroom: "stateroom",
  "low-cabin": "low-cabin",
  theatre: "theatre",
  "kids-club": "kids-club",
};

/**
 * The right rail's buttons: the Walk button (80 px) and the round ones
 * (64 px), 12 px apart, under 12 px of top padding.
 */
const RAIL_PAD_PX = 12;
const RAIL_GAP_PX = 12;
const RAIL_BUTTON_PX = 64;
const RAIL_WALK_PX = 80;

/**
 * How many of the rail's `n` buttons fit in one column in `height` px (the
 * middle band between the top and bottom bars), the Walk button first when
 * shown; at least one. Fewer than `n`: the rail goes into columns, so it
 * never runs under the speed buttons (a phone, home-screen insets).
 */
export function railRows(height: number, n: number, walkFirst: boolean) {
  const room = height - RAIL_PAD_PX + RAIL_GAP_PX;
  const first = (walkFirst ? RAIL_WALK_PX : RAIL_BUTTON_PX) + RAIL_GAP_PX;
  if (room < first) return 1;
  const rows = 1 + Math.floor((room - first) / (RAIL_BUTTON_PX + RAIL_GAP_PX));
  return Math.max(1, Math.min(n, rows));
}

/** The rail's grid rows by count, each its button's height (literal classes, for Tailwind). */
const RAIL_ROWS = [
  "grid-rows-[auto]",
  "grid-rows-[auto]",
  "grid-rows-[repeat(2,auto)]",
  "grid-rows-[repeat(3,auto)]",
  "grid-rows-[repeat(4,auto)]",
  "grid-rows-[repeat(5,auto)]",
  // A landscape iPad: all but one of seven (with the camera, 1.59).
  "grid-rows-[repeat(6,auto)]",
] as const;

/** A box's height as it changes (null before the first measure, or with no layout). */
function useHeight(ref: RefObject<HTMLElement | null>): number | null {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // It reports once on observing, then on every change.
    const ro = new ResizeObserver(() => setH(el.clientHeight || null));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return h;
}

interface HudProps {
  store: PlaybackStore;
  onBack: () => void;
  /** The compartment diagram and stat chips (bottom left, collapsible). */
  side?: ReactNode;
  /** Chips under the clock. */
  chips?: ReactNode;
  /** A run id: captions reset with each run. */
  runId: number;
  /** The sound button (top of the right column); hidden when not given. */
  sound?: { isOn: boolean; onToggle: () => void };
  /** The music's own switch, in Help (1.84). */
  music?: { isOn: boolean; onToggle: () => void };
  /** Hidden under the end card (kept mounted so captions and panels stay). */
  hidden?: boolean;
  /** The paint button chose a livery (the game remembers it). */
  onLivery?: (id: string) => void;
  /**
   * Her saved livery: what the paint button shows for the one frame before
   * the store has it (never the default's swatch for a ship wearing another).
   */
  savedLivery?: string | null;
  /**
   * "Make her yours" (1.45) changed her style (the game remembers it; the
   * store already has it).
   */
  onStyle?: (style: ShipStyle | null) => void;
  /** Whether the studio was ever opened, and opening it the first time. */
  styledSeen?: boolean;
  onStyledSeen?: () => void;
  /**
   * The scene's runtime: with it, a ship with rooms gets room buttons in
   * the camera picker that start the walk standing inside (1.16).
   */
  runtime?: SceneRuntime;
  /** The save says the player has walked (the Walk button stops pulsing). */
  walked?: boolean;
  /** A walk started (any way): the save remembers it. */
  onWalked?: () => void;
  /**
   * Dive to her wreck from the rail (R24): with it, once the story is
   * over and she rests on the floor, the Dive button takes the Walk
   * button's place.
   */
  onDive?: () => void;
  /** `onDive` digs her up instead (`isDigSite`). */
  isDig?: boolean;
  /** The kraken comes (1.93): with it, her button for it. */
  onKraken?: () => void;
  /** Onto the wreckage (1.79): with it, the rail's Float button. */
  onFloat?: () => void;
  /** "Snap a photo" (1.59): with it, the camera joins the rail. */
  onPhoto?: () => void;
  /** The people shown (1.78): the grown-ups' choice, in Help. */
  people?: PeopleMode;
  onPeople?: (mode: PeopleMode) => void;
}

/** The night's controls, all on the edges of the screen. */
export default function Hud({
  store,
  onBack,
  side,
  chips,
  runId,
  sound,
  music,
  hidden = false,
  onLivery,
  savedLivery = null,
  onStyle,
  styledSeen = true,
  onStyledSeen,
  runtime,
  walked = false,
  onWalked,
  onDive,
  isDig,
  onKraken,
  onFloat,
  onPhoto,
  people = "everyone",
  onPeople,
}: HudProps) {
  const ship = stageSpec({
    ship: useStore(store, (s) => s.ship),
    wreck: useStore(store, (s) => s.wreck),
    ram: useStore(store, (s) => s.ram),
    // The river crash's "Steering works": the words say she steams past.
    steeringWorks: useStore(store, (s) => s.steeringWorks),
    // The Carnival Triumph's "The fire never starts": home on time.
    fireNeverStarts: useStore(store, (s) => s.fireNeverStarts),
    // The Endurance's "The ice lets go": out into open water.
    iceLetsGo: useStore(store, (s) => s.iceLetsGo),
    leaksPlugged: useStore(store, (s) => s.leaksPlugged),
    kraken: useStore(store, (s) => s.kraken),
  });
  // The clock's time (s): by the minute, or by the second for a story
  // whose clock runs on a time-lapse (the Carnival Triumph's days, where a
  // shown minute is hours).
  const clockT = useStore(store, (s) =>
    ship.clockLapse ? Math.floor(s.realT) : Math.floor(s.realT / 60) * 60
  );
  // The shown time turns with the story's own minute, so a clock that
  // starts mid-minute (the Vasa's 3:44:30 PM) agrees with the captions.
  const shownT = useStore(store, (s) =>
    ship.clockLapse
      ? Math.floor(s.realT)
      : Math.floor((ship.clockStartS + s.realT) / 60) * 60 - ship.clockStartS
  );
  const hits = useStore(store, (s) => s.hits.length);
  // A first torpedo that comes later (the Carpathia's U-boat alone): the
  // clock's line counts down to it.
  const firstHit = useStore(store, (s) => firstHitS(s.openings));
  const playing = useStore(store, (s) => s.playing);
  // The speed she is really going: the lit button (slow motion's own look).
  const speed = useStore(store, shownSpeed);
  const slowMo = useStore(store, (s) => s.slowMo);
  const camera = useStore(store, (s) => s.camera);
  const xray = useStore(store, (s) => s.xray);
  const place = useStore(store, (s) => s.place);
  const livery = useStore(store, (s) => s.livery) ?? savedLivery;
  const style = useStore(store, (s) => s.style);
  /** Whether opening "Make her yours" paused the night (played on close). */
  const pausedForStudio = useRef(false);
  // Walking: only play, speeds, the timeline (and sound) stay.
  const walking = camera === "walk";
  // "Walk the deck" is in the picker only for a ship you can walk on, and
  // (as the Walk button) needs a frame to stand on.
  const canWalk = walkMapFor(ship.id) !== null;
  const hasFrame = useStore(
    store,
    (s) => s.track !== null && s.track.frames.length > 0
  );
  // The story over and she rests on the floor: Dive, not Walk (R24;
  // walking her deck under 93 m of water is not a walk).
  const atEnd = useAtStoryEnd(store);
  const restsOnFloor = useStore(store, (s) =>
    canDive(s.track, s.done, s.ram !== null)
  );
  const showDive = !!onDive && atEnd && restsOnFloor && offersDive(ship);
  const canFloat = useCanFloat(store);
  const showFloat = !!onFloat && canFloat && !walking;
  const [panel, setPanel] = useState<"places" | "cameras" | null>(null);
  // Start inside: the rooms you can stand in right now, worked out only
  // while the picker is open (it re-renders each minute of the night).
  const interior = runtime ? interiorFor(ship.id) : null;
  const waterTarget = useMemo(
    () => (interior ? roomWaterTargets(ship) : null),
    [interior, ship]
  );
  const rooms: RoomEntry[] =
    panel === "cameras" && canWalk && interior && waterTarget && !walking
      ? roomsNow()
      : [];
  function roomsNow(): RoomEntry[] {
    const ctx = waterTarget && entryContextNow(store, ship, waterTarget);
    return interior && ctx ? openEntries(interior, ctx) : [];
  }
  const [help, setHelp] = useState(false);
  // The rail: one column where it fits, else columns (a phone).
  const middle = useRef<HTMLDivElement>(null);
  const middleH = useHeight(middle);
  const [more, setMore] = useState(false);
  const wideScreen = useMediaQuery(WIDE);
  // Sound sits in the top bar where that has room; walking, the walk
  // controls own that corner.
  const soundInRail = walking || !wideScreen;
  const railN =
    (hidden ? 0 : 1) +
    (sound && soundInRail ? 1 : 0) +
    (onPhoto ? 1 : 0) +
    (showFloat ? 1 : 0) +
    (walking ? 0 : wideScreen ? 4 : 5);
  const fits = middleH === null ? railN : railRows(middleH, railN, !hidden);
  // Not all fit in one column (a phone): the first few, then "More", which
  // opens the rest in columns beside them.
  const crowded = !walking && fits < railN;
  const railOpen = !crowded || more;
  const slots = fits * (fits < 3 ? 2 : 1) - 1;
  const rows = crowded ? Math.min(fits, RAIL_ROWS.length - 1) : railN;
  const railClass = crowded
    ? // Columns, the first at the edge (right to left; each button ltr).
      `grid grid-flow-col ${RAIL_ROWS[rows]} items-start justify-items-center gap-3 [direction:rtl] *:[direction:ltr]`
    : "flex flex-col items-end gap-3";
  // Her five rooms: a wider picker (one row of rooms) where width allows.
  const wide = rooms.length > 4;

  // Desktop nicety: Space plays/pauses, 1–4 pick a speed, ←/→ seek a minute.
  useEffect(() => {
    if (hidden) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("button, input, textarea, [role=slider], [role=dialog]"))
        return;
      const s = store.getState();
      // On her deck Space jumps (WalkRunner's keys), not play/pause.
      if (e.key === " " && s.camera === "walk" && s.walk.phase === "deck")
        return;
      if (e.key === " ") {
        if (s.playing) s.pause();
        else s.play();
      } else if (e.key >= "1" && e.key <= "4") {
        const v = SPEEDS[Number(e.key) - 1];
        s.setSpeed(v);
      } else if (s.camera === "walk") {
        // Walking: the arrows walk (WalkRunner's keys), not seek.
        return;
      } else if (e.key === "ArrowRight") s.seek(s.t + 60);
      else if (e.key === "ArrowLeft") s.seek(s.t - 60);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store, hidden]);

  /** Starts a walk (the button, the picker, a room); true if it did. */
  const walkNow = (): boolean => {
    const ok = beginWalk(store);
    if (ok) onWalked?.();
    return ok;
  };
  const pickCamera = (id: CameraId) => {
    if (id === "walk") {
      // The Walk button's path: counted only once the walk started.
      walkNow();
      setPanel(null);
      return;
    }
    store.getState().flyToPlace(null, store.getState().xray);
    store.getState().setCamera(id);
    trackCamera(id);
    setPanel(null);
  };
  const pickRoom = (entry: RoomEntry) => {
    setPanel(null);
    // Still open now (the night may have moved on since the picker drew)?
    if (!runtime || !roomsNow().some((e) => e.id === entry.id)) return;
    if (!walkNow()) return;
    // The test hooks' path: inside, eyes, water, lights and torch as if
    // walked in.
    requestWalkPlace(runtime, entry.room, entry.at[0], entry.at[1], entry.yaw);
  };
  const pickPlace = (id: PlaceId) => {
    store.getState().flyToPlace(place === id ? null : id);
    setPanel(null);
  };

  const soundButton = sound && (
    <button
      key="sound"
      type="button"
      aria-label={sound.isOn ? "Sound on" : "Sound off"}
      aria-pressed={sound.isOn}
      data-testid="shipwreck-sound"
      onClick={sound.onToggle}
      className={sound.isOn ? ROUND_ON : ROUND}
    >
      <RoundFace
        icon={sound.isOn ? "sound" : "mute"}
        word={sound.isOn ? "Sound" : "Muted"}
      />
    </button>
  );
  // The rail, the most used first (a phone shows those before "More").
  const rail: ReactNode[] = [
    !hidden && showDive && onDive && (
      <DiveButton key="dive" onDive={onDive} isDig={isDig} />
    ),
    !hidden && !showDive && (
      <WalkButton
        key="walk"
        store={store}
        walked={walked}
        onWalked={onWalked}
      />
    ),
    showFloat && onFloat && <FloatButton key="float" onFloat={onFloat} />,
    !walking && (
      <button
        key="xray"
        type="button"
        aria-label={xray ? "X-ray off" : "X-ray on: see the water inside"}
        aria-pressed={xray}
        data-testid="shipwreck-xray"
        onClick={() => store.getState().setXray(!xray)}
        className={xray ? ROUND_ON : ROUND}
      >
        <RoundFace icon="xray" word="X-ray" />
      </button>
    ),
    onPhoto && <PhotoButton key="photo" onSnap={onPhoto} />,
    !walking && (
      <button
        key="cameras"
        type="button"
        aria-label={`Cameras (now: ${cameraLabel(camera, ship.id)})`}
        aria-expanded={panel === "cameras"}
        data-testid="shipwreck-cameras-button"
        onClick={() => {
          setMore(false);
          setPanel(panel === "cameras" ? null : "cameras");
        }}
        className={panel === "cameras" ? ROUND_ON : ROUND}
      >
        <RoundFace icon={CAMERA_ICON[camera]} word="Views" />
      </button>
    ),
    !walking && (
      <LiveryButton
        key="livery"
        spec={ship}
        word="Paint"
        livery={livery}
        onChange={(id) => {
          store.getState().setLivery(id);
          onLivery?.(id);
        }}
        style={style}
        onStyle={(next) => {
          const tidy = tidyStyle(next);
          store.getState().setStyle(tidy);
          onStyle?.(tidy);
        }}
        onStudioTab={(tab) => {
          // The night waits while she is being made hers.
          const st = store.getState();
          if (!tab) {
            if (pausedForStudio.current) st.play();
            pausedForStudio.current = false;
            return;
          }
          if (st.playing) {
            st.pause();
            pausedForStudio.current = true;
          }
          const view = studioView(ship, tab, bigNameOf(store.getState().style));
          if (view) store.getState().flyToView(view);
        }}
        styledSeen={styledSeen}
        onStyledSeen={onStyledSeen}
      />
    ),
    !walking && (
      <button
        key="places"
        type="button"
        aria-label="Places to visit"
        aria-expanded={panel === "places"}
        data-testid="shipwreck-places-button"
        onClick={() => {
          setMore(false);
          setPanel(panel === "places" ? null : "places");
        }}
        className={panel === "places" || place ? ROUND_ON : ROUND}
      >
        <RoundFace icon="pin" word="Places" />
      </button>
    ),
    // An upright phone's top bar is full: her time of day joins the rail.
    !walking && !wideScreen && (
      <TimeButton
        key="time"
        store={store}
        spec={ship}
        bubble="left"
        word="Time"
      />
    ),
    soundInRail && soundButton,
  ].filter(Boolean);

  return (
    <div
      data-testid="shipwreck-hud"
      aria-hidden={hidden || undefined}
      inert={hidden || undefined}
      className={`pointer-events-none absolute inset-0 flex flex-col ${
        hidden ? "invisible" : ""
      }`}
    >
      {/* Top bar: back, the ship's clock, help. */}
      <div
        className={`flex items-start justify-between gap-3 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            aria-label="Back to the title"
            data-testid="shipwreck-back"
            onClick={onBack}
            className={ROUND}
          >
            <Icon name="back" className="size-8" />
          </button>
          <div className="relative min-w-0">
            <div
              className={`${PANEL} inline-flex flex-col px-3 py-1.5 sm:px-4`}
              aria-live="off"
            >
              {/* A time-lapse story names the day on its own small line, so
                  the time fits a phone: "Day 2" (the Carnival Triumph's),
                  or the date ("Wed 27 Oct", the Endurance's). */}
              {ship.clockLapse && (
                <span
                  data-testid="shipwreck-clock-day"
                  className="text-sm font-semibold uppercase tracking-wide text-sky-300 sm:text-base"
                >
                  {storyDayText(ship, clockT)}
                </span>
              )}
              <span
                data-testid="shipwreck-clock"
                className="whitespace-nowrap text-2xl font-semibold tabular-nums leading-tight text-white sm:text-4xl"
              >
                {clockText(storyClockS(ship, shownT), ship.clockStartS)}
              </span>
              <span className="text-sm text-slate-300 sm:text-base">
                {sinceText(clockT, ship, hits, firstHit)}
              </span>
            </div>
            {chips && <div className="mt-2">{chips}</div>}
            {!walking && (
              // Beside the clock where there is room, clear of the captions
              // under it; a small chip under it on an upright phone.
              <div className="mt-2 empty:hidden sm:absolute sm:left-full sm:top-0 sm:ml-3 sm:mt-0">
                <CarsToasted store={store} />
                <MoneyLost store={store} />
                <ToyCounter store={store} />
              </div>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-start gap-3">
          {/* Sound, the time of day and the water light (top, beside help,
              from `sm` up: the right rail is full on a landscape iPad). */}
          {/* Walking: the walk controls own the top right. */}
          {!walking && !hidden && <BoatButton store={store} />}
          {!soundInRail && soundButton}
          {!walking && wideScreen && (
            <TimeButton store={store} spec={ship} word="Time" />
          )}
          <button
            type="button"
            aria-label="How to watch"
            data-testid="shipwreck-help-button"
            onClick={() => setHelp(true)}
            className={ROUND}
          >
            <RoundFace icon="help" word="Help" />
          </button>
        </div>
      </div>

      {/* Under an open picker the caption would cover its top row. */}
      <Captions key={runId} store={store} hidden={panel !== null && !walking} />

      {!hidden && ship.kraken && panel === null && <KrakenLine />}

      {!hidden && panel === null && !walking && <MoneyFinish store={store} />}

      {/* Middle: the right rail with X-ray, places and cameras. */}
      <div
        ref={middle}
        className={`relative flex min-h-0 flex-1 justify-end ${SAFE_SIDES}`}
      >
        <div className="flex min-h-0 flex-col items-end gap-3 pt-3">
          <div className="flex min-h-0 items-start gap-3">
            {panel === "places" && !walking && (
              <div
                className={`${PANEL} pointer-events-auto relative z-10 flex max-h-full flex-col gap-1.5 overflow-y-auto overscroll-contain p-2`}
                data-testid="shipwreck-places"
              >
                {PLACES_BY_SHIP[ship.id].map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={`Fly to the ${label}`}
                    aria-pressed={place === id}
                    data-testid={`shipwreck-place-${id}`}
                    onClick={() => pickPlace(id)}
                    className={`flex min-h-14 items-center gap-2 rounded-xl px-3 text-left text-lg font-semibold ${
                      place === id
                        ? "bg-sky-500/85 text-white"
                        : "text-slate-100 hover:bg-white/10"
                    } ${FOCUS}`}
                  >
                    <Icon name="pin" className="size-6 shrink-0" />
                    {label}
                  </button>
                ))}
              </div>
            )}
            {panel === "cameras" && !walking && (
              <div
                className={`${PANEL} pointer-events-auto relative z-10 grid max-h-full grid-cols-2 gap-1.5 overflow-y-auto overscroll-contain p-2 max-sm:gap-1 short:sm:grid-cols-6 ${
                  wide ? "sm:grid-cols-3" : ""
                }`}
                data-testid="shipwreck-cameras"
              >
                {/* Walking: only on a ship with a walk map. */}
                {CAMERA_IDS.filter(
                  // A dive or a float only by its own buttons (spec R1).
                  (id) =>
                    id !== "dive" &&
                    id !== "float" &&
                    (id !== "walk" || canWalk)
                ).map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={`Camera: ${cameraLabel(id, ship.id)}`}
                    aria-pressed={camera === id}
                    data-testid={`shipwreck-camera-${id}`}
                    disabled={id === "walk" && !hasFrame}
                    onClick={() => pickCamera(id)}
                    className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-sm font-semibold disabled:opacity-40 max-sm:min-h-14 short:sm:min-h-14 short:sm:text-xs ${
                      // With rooms, Walk the deck heads the walking row
                      // (on a short screen, the rooms' row).
                      id === "walk" && rooms.length > 0
                        ? wide
                          ? "col-span-2 sm:col-span-3 short:sm:col-span-1"
                          : "col-span-2 short:sm:col-span-1"
                        : "w-[5.5rem] sm:w-28 short:sm:w-[4.75rem]"
                    } ${
                      camera === id
                        ? "bg-sky-500/85 text-white"
                        : "text-slate-100 hover:bg-white/10"
                    } ${FOCUS}`}
                  >
                    <Icon
                      name={CAMERA_ICON[id]}
                      className="size-7 short:sm:size-6"
                    />
                    {cameraLabel(id, ship.id)}
                  </button>
                ))}
                {/* Start inside: pictures under Walk the deck, one row where
                    the picker is wide enough (her five: from sm, in three
                    columns, or six on a short screen beside Walk the
                    deck), four to a row on a phone. */}
                {rooms.length > 0 && (
                  <div
                    className={`col-span-full grid gap-1.5 max-sm:gap-1 short:sm:col-span-5 ${
                      wide ? "grid-cols-4 sm:grid-cols-5" : "grid-cols-4"
                    }`}
                    data-testid="shipwreck-rooms"
                  >
                    {rooms.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        aria-label={`Walk inside: ${entry.label}`}
                        data-testid={`shipwreck-room-${entry.id}`}
                        onClick={() => pickRoom(entry)}
                        className={`grid min-h-14 place-items-center rounded-xl border border-amber-300/40 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25 max-sm:min-h-12 short:sm:min-h-14 ${FOCUS}`}
                      >
                        <Icon
                          name={ENTRY_ICON[entry.icon]}
                          className="size-8 sm:size-9"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div
              className={
                walking && onPhoto
                  ? // Walking on a phone: the camera beside sound, in one
                    // row, clear of the Fly button under them (WalkHud).
                    "flex flex-row-reverse items-start gap-3 sm:flex-col sm:items-end"
                  : railClass
              }
              data-testid="shipwreck-rail"
            >
              {railOpen ? rail : rail.slice(0, slots)}
              {crowded && (
                <button
                  type="button"
                  aria-label={more ? "Fewer buttons" : "More buttons"}
                  aria-expanded={more}
                  data-testid="shipwreck-more"
                  onClick={() => {
                    setMore(!more);
                    setPanel(null);
                  }}
                  className={more ? ROUND_ON : ROUND}
                >
                  <RoundFace
                    icon={more ? "close" : "plus"}
                    word={more ? "Less" : "More"}
                  />
                </button>
              )}
            </div>
          </div>
        </div>
        {side && !walking && (
          <div className="pointer-events-none absolute bottom-2 left-[max(1rem,env(safe-area-inset-left))] flex flex-col items-start gap-2 short:flex-row-reverse short:items-end">
            {!hidden && <ToyButtons store={store} />}
            {side}
          </div>
        )}
      </div>

      {/* Her guns, over the bottom bar (the Queen Anne's Revenge; the Ice
          Cream Ship's are full of sprinkles), or what
          another ship has against the kraken. On a wide screen it lies over
          the view, so the rail keeps its room. */}
      {!hidden &&
        !walking &&
        (ship.id === "revenge" || ship.id === "icecream" || ship.kraken) && (
          <div className="relative flex justify-center">
            {/* Clear of two rows of timeline marks; on a sideways phone,
              beside Water and under the caption. */}
            <div className="flex gap-2 pt-2 sm:absolute sm:bottom-12 short:-bottom-4 short:left-[calc(5.75rem+max(1rem,env(safe-area-inset-left)))] short:pt-0">
              {ship.id === "revenge" && <FlagButton />}
              {onKraken &&
                !ship.kraken &&
                canMeetKraken(ship) &&
                krakenShipOf(ship.id)?.isInHerRun && (
                  <KrakenButton onKraken={onKraken} />
                )}
              <CannonButton
                defence={
                  ship.kraken
                    ? krakenShipOf(ship.id)?.defence
                    : ship.id === "icecream"
                      ? "sprinkles"
                      : undefined
                }
              />
            </div>
          </div>
        )}

      {/* Bottom bar: play, speeds, the timeline. */}
      <div
        className={`flex flex-col gap-2 pt-2 sm:flex-row sm:items-end sm:gap-4 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            data-testid="shipwreck-play"
            onClick={() =>
              playing ? store.getState().pause() : store.getState().play()
            }
            className={ROUND}
          >
            <Icon name={playing ? "pause" : "play"} className="size-8" />
          </button>
          <div
            role="group"
            aria-label="Speed"
            className={`${PANEL} flex gap-1 rounded-full p-1`}
          >
            {SPEEDS.map((v) => (
              <button
                key={v}
                type="button"
                aria-label={v === 1 ? "Real time" : `${v} times faster`}
                aria-pressed={speed === v}
                data-testid={`shipwreck-speed-${v}`}
                onClick={() => store.getState().setSpeed(v)}
                className={`size-16 touch-manipulation rounded-full text-lg font-semibold ${
                  speed !== v
                    ? "text-slate-200 hover:bg-white/10"
                    : slowMo
                      ? "bg-amber-300 text-slate-950"
                      : "bg-sky-500 text-white"
                } ${FOCUS}`}
              >
                ×{v}
                {slowMo && speed === v && (
                  <span
                    data-testid="shipwreck-slowmo"
                    className="block text-xs leading-3 font-bold"
                  >
                    Slow-mo
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        <Timeline store={store} />
      </div>

      {help && (
        <HelpCard
          help={helpFor("controls", null, ship)}
          icon="help"
          onClose={() => setHelp(false)}
        >
          {music && (
            <button
              type="button"
              aria-pressed={music.isOn}
              data-testid="shipwreck-music"
              onClick={music.onToggle}
              className={`flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-full px-5 text-base font-semibold active:scale-95 motion-reduce:active:scale-100 ${
                music.isOn
                  ? "bg-sky-500 text-white"
                  : "bg-white/10 text-slate-200"
              } ${FOCUS}`}
            >
              <Icon
                name={music.isOn ? "music" : "music-off"}
                className="size-6"
              />
              {music.isOn ? "Music on" : "Music off"}
            </button>
          )}
          {onPeople && (
            <div className="flex flex-col gap-2">
              <p className="px-1 text-sm text-slate-300">For grown-ups</p>
              <PeopleChoice mode={people} onMode={onPeople} />
            </div>
          )}
        </HelpCard>
      )}
    </div>
  );
}
