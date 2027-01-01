"use client";

import dynamic from "next/dynamic";
import { lashedSpec } from "@/lib/shipwreck/ships/lashed";
import { spillOf } from "@/lib/shipwreck/toys/spill";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useStore } from "zustand";
import GameShell from "@/components/game-kit/GameShell";
import { useGameServiceWorker } from "@/components/game-kit/useGameServiceWorker";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import { SHIPWRECK_VERSION } from "@/lib/shipwreck/version";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import CloudInvite from "@/components/account/CloudInvite";
import { useCloudSave } from "@/components/account/useAccount";
import { SHIPWRECK_CLOUD } from "@/lib/shipwreck/cloudSave";
import {
  trackCamera,
  trackEnd,
  trackStart,
  type RunMode,
} from "@/lib/shipwreck/analytics";
import { isDigSite } from "@/lib/shipwreck/dig/dig";
import { TREASURE_ID, canDive } from "@/lib/shipwreck/dive";
import { hasFireNeverStarts } from "@/lib/shipwreck/ships/fireNeverStarts";
import {
  playback,
  stageSpec,
  stageStory,
  fireNeverStartsSpec,
  iceLetsGoSpec,
  leaksPluggedSpec,
  startSpeed,
  steeringWorksSpec,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import { krakenSpec, offersDive } from "@/lib/shipwreck/kraken/run";
import {
  RAM_ANGLE_DEG,
  type RamChoice,
  type RamSea,
  type RamSpeed,
  clampRamAngle,
  isRamMode,
  isRamSea,
  isRamSpeed,
  ramRun,
  ramSeaOfChoice,
} from "@/lib/shipwreck/ram/ramSpec";
import type { RammerKind } from "@/lib/shipwreck/ram/types";
import {
  type ChallengeId,
  type ChallengeSetup,
  type Stars,
  challengeOf,
  challengeResultOf,
  isChallengeId,
  judge,
  nextChallengeId,
  startSetupOf,
} from "@/lib/shipwreck/ram/challenges";
import {
  foundOf,
  hasRammed,
  hasWalked,
  likeStoryOf,
  liveryOf,
  ramAimOf,
  styleOf,
  withStyle,
  hasStyled,
  withStyled,
  rammerOf,
  shipOf,
  starsOf,
  stickersOf,
  whatIfOf,
  withFound,
  withProvenStickers,
  withStickers,
  withSunk,
  filmPeopleOf,
  peopleModeOf,
  withPeopleMode,
  withDrainBest,
  withDrainEnds,
  withSeabed,
  withSurprises,
  withStars,
  withLivery,
  withRammed,
  withRamAim,
  withRammer,
  withShip,
  withWalked,
  withWhatIf,
  wreckOf,
} from "@/lib/shipwreck/save";
import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import { SHIP_IDS, getShip, isWreckId, specFor } from "@/lib/shipwreck/ships";
import { PICTURE_URLS } from "@/lib/shipwreck/thumbs";
import {
  earnedCount,
  isWrecked,
  stickerOf,
  stickersForRun,
  walkSticker,
} from "@/lib/shipwreck/stickers";
import {
  liveryOfSpec,
  resolveLivery,
  storyIdOf,
  type ShipId,
  type ShipSpec,
  type WreckId,
} from "@/lib/shipwreck/ships/types";
import { whatIfRealIds } from "@/lib/shipwreck/sim/run";
import {
  endWords,
  firstHitS,
  historyNote,
  outcomeOf,
  ramEndWords,
  ramFate,
  ramHistoryNote,
  ramOutcomeOf,
  ramSank,
  showsNewEnding,
  STORY_SURVIVED,
  isAtRunEnd,
  storyEndT,
} from "@/lib/shipwreck/story";
import { sameIds } from "@/lib/shipwreck/whatIf";
import { runStart } from "@/lib/shipwreck/runStart";
import { canPassBy } from "@/lib/shipwreck/story";
import {
  TEST_HOOKS_ENABLED,
  installTestHooks,
  type ShipwreckModelHooks,
  type ShipwreckScreen,
} from "@/lib/shipwreck/testHooks";
import { daylightOf, resolveTime } from "@/lib/shipwreck/times";
import {
  currentShipwreckSave,
  useShipwreckSave,
} from "@/lib/shipwreck/useSave";
import type { ShipwreckSave } from "@/lib/shipwreck/save";
import { useShipwreckSound } from "./audio/useShipwreckSound";
import { photoAlbum } from "@/lib/shipwreck/photo/album";
import Album from "./photo/Album";
import { createPhotoPort } from "./photo/capture";
import PhotoCard from "./photo/PhotoCard";
import PhotoFlash from "./photo/PhotoFlash";
import { usePhotoSnap } from "./photo/usePhotoSnap";
import { createSceneRuntime } from "./scene/runtime";
import DiveHud from "./ui/DiveHud";
import FloatHud from "./ui/FloatHud";
import { floatFieldNow } from "./scene/float/field";
import { sceneHooks } from "./scene/sceneHooks";
import ChallengeGrid from "./ui/ChallengeGrid";
import EndCard from "./ui/EndCard";
import Hud from "./ui/Hud";
import MovieOverlay, { CutDip } from "./ui/MovieOverlay";
import NightPanels from "./ui/NightPanels";
import ShipwreckErrorBoundary from "./ui/ShipwreckErrorBoundary";
import StickerBook from "./ui/StickerBook";
import StickerToast from "./ui/StickerToast";
import TitleScreen from "./ui/TitleScreen";
import type { TitleTab } from "./ui/TitleTabs";
import WalkHud from "./ui/WalkHud";
import { useShipLivery } from "./useShipLivery";
import { tidyStyle, type ShipStyle } from "@/lib/shipwreck/style";
import { flagOf, flagStore, flyFlag } from "@/lib/shipwreck/pirates/flags";
import { usePlayMusic } from "./audio/usePlayMusic";
import { useAtStoryEnd } from "./ui/useTimelineEnd";
import WhatIfEditor, {
  realWhatIfIds,
  type WhatIfChoice,
} from "./ui/WhatIfEditor";

// The model viewer (`/shipwreck?model`) and the scene check
// (`/shipwreck?scene`) are for checking the 3D in dev and e2e builds; the
// shipped build never loads them (the gate lets the bundler drop them).
const ModelViewer = TEST_HOOKS_ENABLED
  ? dynamic(() => import("./model/ModelViewer"), { ssr: false })
  : null;
const SceneCheck = TEST_HOOKS_ENABLED
  ? dynamic(() => import("./scene/SceneCheck"), { ssr: false })
  : null;
const NightScene = dynamic(() => import("./scene/NightScene"), { ssr: false });
const LineUp = dynamic(() => import("./lineup/LineUp"), { ssr: false });
const TitanicFilm = dynamic(() => import("./next/TitanicFilm"), {
  ssr: false,
});
const Beach = dynamic(() => import("./beach/Beach"), { ssr: false });
const Dig = dynamic(() => import("./dig/Dig"), { ssr: false });
const Unplug = dynamic(() => import("./unplug/Unplug"), { ssr: false });
const BathTime = dynamic(() => import("./bath/BathTime"), { ssr: false });

const noSubscribe = () => () => {};
function readFlag(name: string): boolean {
  return (
    TEST_HOOKS_ENABLED && new URLSearchParams(window.location.search).has(name)
  );
}
const readModelFlag = () => readFlag("model");
const readSceneFlag = () => readFlag("scene");

type V3 = [number, number, number];
/**
 * Each wreck from above (ship frame): the Titanic's bow from its port side;
 * the Lusitania from over her port side, which faces up as she lies on her
 * starboard side (and still clear of the floor if she lands upright); the
 * Fitzgerald's upright bow, deep in the clay, from over its starboard side
 * and aft, toward the broken middle and her upturned stern beyond; the
 * Britannic on her starboard side as the Lusitania, from further off her
 * deck side (her funnel 1 lies on the floor there); the Concordia on her
 * side on the rocks, from over the sea off her stern quarter, Giglio
 * Porto's lights beyond her.
 */
const WRECK_VIEW: Record<WreckId, { target: V3; cam: V3 }> = {
  titanic: { target: [60, 0, 12], cam: [-20, -120, 50] },
  // A What if that sinks her in the Solent's 20 m: she rests on the floor
  // still partly above the water; from over her starboard quarter, where
  // the Hawke struck, along her to her bow.
  olympic: { target: [-40, 0, 12], cam: [-210, -160, 60] },
  lusitania: { target: [40, 0, 10], cam: [-40, 60, 45] },
  // On her starboard side at about 67° in 40 m of water: her port side
  // (up) is only 20 m under the surface, so from off her deck side (her
  // frame's z, now nearly level) and below her port side, aft of her
  // middle, looking forward along her boat deck to her bow.
  empress: { target: [20, 0, 10], cam: [-60, -25, 75] },
  fitzgerald: { target: [60, 0, 10], cam: [130, -95, 48] },
  // A placeholder until her scene (Task 6): her upright wreck from over
  // her port side.
  carpathia: { target: [30, 0, 8], cam: [-30, 80, 40] },
  // On her starboard side 120 m down, her port side up: from over it and
  // off her deck side, her bent bow and the funnel lying by her boat deck.
  britannic: { target: [30, 0, 14], cam: [-70, 70, 70] },
  // On her starboard side at 65°, her port side up: off her stern quarter,
  // out to sea and above (the frame rolls with her, so "up" is mostly +y,
  // "out to sea" mostly −z), the harbour's lights behind her.
  concordia: { target: [0, 0, 10], cam: [-190, 210, -100] },
  // Keel up on the 4,000 m floor, her hull up: from off her stern quarter
  // and above (the frame is turned over, so "up" is down the ship's z).
  poseidon: { target: [0, 0, 5], cam: [-170, 130, -100] },
  // On her port side at 79° in the mud of the slip, her starboard side
  // and bottom up toward the pier, her decks and funnels flat over the
  // river: from over the slip off her stern quarter and above (the frame
  // rolls with her: "up" is mostly −y, "over the slip" mostly +z).
  normandie: { target: [10, 0, 8], cam: [-250, -170, 250] },
  // On her port side at the wharf, her bottom toward it, her decks flat
  // over the river: from the wharf by her stern, a little up, looking
  // upstream along her to the bridge (her photographs' view; the frame
  // rolls with her: "up" is mostly −y, "toward the wharf" mostly −z).
  heritage: { target: [24, -4, 4], cam: [-76, -15, -18] },
  // Upright on the harbour bottom, her decks awash: from off her port
  // quarter and above, on her memorial and her shape under it (they stay
  // where she was moored; her run leaves her 36 m to port of them).
  arizona: { target: [-8, -36, 12], cam: [-105, 60, 75] },
  // Nothing sinks her in her own story (the Carnival Triumph, adrift):
  // from off her starboard quarter and above, as the Olympic's.
  triumph: { target: [-20, 0, 12], cam: [-200, -160, 60] },
  // Upright on the floor 3,008 m down, her name on her stern [NPR]: from
  // off her port quarter and above, along her to her bow.
  endurance: { target: [-6, 0, 4], cam: [-38, 30, 18] },
  // On her starboard side 75 m down, her port side up about 50 m under the
  // surface: from off her deck side, above her port side and aft of her
  // middle, along her boat deck (her port boats still in their davits) to
  // her bow.
  doria: { target: [20, 0, 12], cam: [-70, 30, 70] },
  // On her starboard side at 75° on the harbour floor, her port side and
  // bottom up, her decks and funnels flat over the water: the Normandie's
  // view mirrored, from off her stern quarter and above her port side
  // (the frame rolls with her: "up" is mostly +y, her deck side +z).
  elizabeth: { target: [10, 0, 8], cam: [-250, 170, 250] },
  // Nothing sinks her in her own story (the wave only heels her): from
  // off her starboard quarter and above, as the Carnival Triumph's,
  // farther back for her 311 m.
  mary: { target: [-20, 0, 12], cam: [-230, -185, 70] },
  // Hers too (she sailed on): the Tokio Express from her port quarter.
  tokio: { target: [-14, 0, 14], cam: [-215, -175, 72] },
  // Upright on the floor 32 m down (her wreck sat upright [WP]), her
  // masts' tops near the surface: from close over her port quarter (the
  // harbour's murk hides her from farther), along her carved quarter and
  // gun decks to her bow.
  vasa: { target: [0, 0, 8], cam: [-30, 24, 20] },
  // Upright 3,000 m down in the dark: close enough for the sub's lamp,
  // from off her port quarter, along her flight deck to her island.
  lexington: { target: [15, 0, 14], cam: [-75, 80, 50] },
  // On the floor some 3,000 m down (her wreck is not found: wherever her
  // run left her): from off her port quarter and above, along her tall
  // box to her bow.
  felicity: { target: [0, 0, 16], cam: [-200, 150, 90] },
  // Upright on the bottom of the lake, 10.7 m down: close off her port
  // quarter and above, her name across her stern and her long windows.
  winterhaven: { target: [0, 0, 2], cam: [-15, 11, 8] },
  // In 7 m by the bar, her upper deck at the surface: from off her port
  // quarter, over her lit stern windows, along her to the bar.
  revenge: { target: [0, 0, 9], cam: [-34, 22, 17] },
  // On the river bed, her upper decks dry: off her port bow, the tree up
  // through her foredeck, her wheel box and chimneys behind it.
  arabia: { target: [4, 0, 6], cam: [44, 32, 12] },
  // On the sand of the lagoon, 26 m down: a soggy cone.
  icecream: { target: [0, 0, 5], cam: [34, 30, 14] },
};

/**
 * Another ship in her wreck (a crossover) lies however she landed: from
 * off her port quarter and well above, far enough back for her length.
 */
const DEEP_VIEW_LBP_M = 200;
function crossoverWreckView(spec: Pick<ShipSpec, "lbp" | "seaDepthM">): {
  target: V3;
  cam: V3;
} {
  // In deep water never farther than the sub's lamp lights her.
  const l =
    spec.seaDepthM > 1000 ? Math.min(spec.lbp, DEEP_VIEW_LBP_M) : spec.lbp;
  return { target: [0, 0, 10], cam: [-0.45 * l, 0.5 * l, 0.3 * l] };
}

/** Where "Look at the wreck" (and Back up from the rail's dive) looks from. */
function wreckViewOf(
  spec: Pick<ShipSpec, "id" | "lbp" | "seaDepthM" | "story" | "noWreck">
) {
  const story = storyIdOf(spec);
  return story !== spec.id ? crossoverWreckView(spec) : WRECK_VIEW[story];
}

/** The save with no wreck chosen: her own. */
function withoutWreck<T extends { wreck?: WreckId }>(v: T): T {
  const out = { ...v };
  delete out.wreck;
  return out;
}

/**
 * The rammer a run of `ship` in `story` plays with (ram mode, R1): a ship
 * of the game in the Hawke crash, else null (the story as it is).
 */
function ramRammer(
  ship: ShipId,
  story: WreckId,
  rammer: RammerKind
): ShipId | null {
  return story === "olympic" && isRamMode(ship, rammer) ? rammer : null;
}

/** Two decimals, for the test hooks' numbers. */
function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/** A What if, or the kraken (which is never saved as one). */
type NightChoice = WhatIfChoice & { kraken?: true };

interface Run {
  id: number;
  ship: ShipId;
  /** The wreck she played (her own, or another ship's story). */
  wreck: WreckId;
  mode: RunMode;
  /** Compartments opened. */
  holes: number;
  /** The What if's choice (the real run's for a real one). */
  choice: NightChoice;
  /** A ram run's rammer and where her bow hit (R19), or null. */
  ram: { kind: ShipId; choice: RamChoice } | null;
  /** A ship crash challenge's try (1.56): which, and its aim. */
  challenge: { id: ChallengeId; setup: ChallengeSetup } | null;
  /** Started as "Watch the movie" (Watch again plays it as a movie too). */
  movie: boolean;
  startedAtMs: number;
}

type Screen =
  | "title"
  | "editor"
  | "night"
  | "lineup"
  | "bath"
  | "beach"
  | "dig"
  | "unplug"
  | "film"
  | "challenges"
  | "stickers";

/** A challenge being played (1.56) and the aim its screen starts from
 *  (`n` remounts the aim screen at it). */
interface ActiveChallenge {
  id: ChallengeId;
  aim: ChallengeSetup;
  n: number;
}

/**
 * Behind the title and the editor her run is only her opening moment: a
 * few seconds of sim, not her whole night (a storm ship's would run to
 * 8:25 PM).
 */
export const PREVIEW_END_S = 5;

/** Taps on the start screen's ships closer together than this are a child
 *  flicking through (ms). */
const QUICK_TAP_MS = 600;
/** Flicking through: the last ship tapped is built after this rest (ms). */
const QUICK_TAP_WAIT_MS = 250;
/** One tap: time for her picture to be painted before she is built (ms). */
const PICTURE_FIRST_MS = 34;

export default function Shipwreck() {
  const { save, update: saveUpdate, persist } = useShipwreckSave();
  // New stickers waiting to slap on (1.60), oldest first.
  const [newStickers, setNewStickers] = useState<string[]>([]);
  /**
   * Every change to the save also adds the stickers it now proves (a last
   * find, three stars, her own name); each sticker that is new to the
   * save, proven or given (`withStickers`), slaps on.
   */
  const update = useCallback(
    (next: (s: ShipwreckSave) => ShipwreckSave) => {
      const before = stickersOf(currentShipwreckSave());
      saveUpdate((v) => withProvenStickers(next(v)));
      const after = stickersOf(currentShipwreckSave());
      if (after.length === before.length) return;
      const added = after.filter((id) => !before.includes(id) && stickerOf(id));
      if (added.length > 0) setNewStickers((q) => [...q, ...added]);
    },
    [saveUpdate]
  );
  const isModelView = useSyncExternalStore(
    noSubscribe,
    readModelFlag,
    () => false
  );
  const isSceneView = useSyncExternalStore(
    noSubscribe,
    readSceneFlag,
    () => false
  );
  const modelHooks = useRef<ShipwreckModelHooks | null>(null);
  // The scene's runtime, shared with the walk controls over it.
  const runtime = useMemo(() => createSceneRuntime(), []);
  const isGame = !isModelView && !isSceneView;

  const [screen, setScreen] = useState<Screen>("title");
  // The start screen (1.64): the phone's "All ships" page, the control to
  // focus on the way back from a mode, and the ship played last (offered
  // once another is on the stage).
  const [isAllOpen, setAllOpen] = useState(false);
  // The start screen's place (kept, so a game goes back to Games).
  const [tab, setTab] = useState<TitleTab>("ships");
  // The ship the kraken is chosen for (still, on the way back from it).
  const [krakenShip, setKrakenShip] = useState<ShipId | null>(null);
  const [homeFocus, setHomeFocus] = useState<string | null>(null);
  const [lastPlayed, setLastPlayed] = useState<ShipId | null>(null);
  const hasBrowsed = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  // The ship whose model the stage has drawn: until it is the chosen one,
  // her picture stands in for her.
  const [drawn, setDrawn] = useState<ShipId | null>(null);
  // A ship tapped in the picker waits here a moment before she is built
  // (see `browseShip`): the one on the stage is still the last.
  const [isStageWaiting, setStageWaiting] = useState(false);
  const stageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTapAt = useRef(-Infinity);
  const [run, setRun] = useState<Run | null>(null);
  const [endDismissed, setEndDismissed] = useState(false);
  const [newEnding, setNewEnding] = useState(false);
  // The ram aim's room asked by the `setRamAim` hook: `n` remounts the
  // editor so it starts from it (and the save's angle and speed).
  const [ramAimAsk, setRamAimAsk] = useState<{ hitId?: string; n: number }>({
    n: 0,
  });
  // A ship crash challenge being played (1.56): its aim screen and runs
  // stage its two ships, never the save's choices.
  const [challenge, setChallenge] = useState<ActiveChallenge | null>(null);
  const challengeRef = useRef<ActiveChallenge | null>(null);
  useEffect(() => {
    challengeRef.current = challenge;
  });
  // The last challenge try's stars, for the test hooks (null while one
  // is playing).
  const challengeEndRef = useRef<{ id: ChallengeId; stars: Stars } | null>(
    null
  );
  const recorded = useRef<number | null>(null);
  const atEnd = useAtStoryEnd(playback);
  // Her own ending, to record: the big ship may still be coming (1.84).
  const isStoryOver = useStore(playback, (s) =>
    isAtRunEnd({ ...s, rescue: null })
  );
  // Only whether there is a track: the runner stores a new track object
  // every frame while it computes, which would re-render everything.
  const hasTrack = useStore(playback, (s) => s.track !== null);
  // Diving (the end card's "Dive to her" or the rail's Dive): the dive's
  // own HUD; the end card waits for Back up (R25).
  const diving = useStore(playback, (s) => s.dive.phase !== "off");
  // On the wreckage (1.79): its own HUD too.
  const floating = useStore(playback, (s) => s.float.on);
  const playingShip = useStore(playback, (s) => s.ship);
  // Movie mode: the HUD tucked away, the movie's bars and cards instead.
  const movie = useStore(playback, (s) => s.movie);
  // The scene is covered (1.63.1): once her opening moment is worked out
  // (`done`), it draws only when something changes, to save the battery.
  const previewDone = useStore(playback, (s) => s.done);
  const [albumOpen, setAlbumOpen] = useState(false);
  const isCovered =
    (screen === "title" && (isAllOpen || albumOpen || tab !== "ships")) ||
    screen === "stickers" ||
    screen === "challenges";
  const scenePaused = isGame && isCovered && previewDone;
  const showEnd =
    screen === "night" &&
    run !== null &&
    atEnd &&
    !endDismissed &&
    !diving &&
    !floating;

  // The chosen ship: the save's (a 1.0 save has none: the Titanic).
  const ship = shipOf(save);
  // Her wreck: her own, or another ship's story (any ship in any wreck).
  const wreck = wreckOf(save);
  const spec = specFor(ship, wreck);
  // Who bumps into her in the Hawke crash (ram mode, R1–R3).
  const rammer = rammerOf(save);
  const ramKind = ramRammer(ship, wreck, rammer);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  const screenRef = useRef<ShipwreckScreen>("title");
  useEffect(() => {
    screenRef.current = showEnd ? "end" : screen;
  });

  // Behind the title and the editor: the chosen ship, lit, before the
  // first event, slowly circled by the movie camera.
  // The ship is read from the save as it is now, not from this render: on
  // the first commit the save hook has just loaded it (its effect runs
  // first) but `ship` is still the server snapshot's Titanic, which would
  // build the Titanic once before a saved Lusitania.
  // A challenge's aim screen stages her (the struck ship) in the Hawke
  // crash's waters instead.
  const challengeShip = challenge ? challengeOf(challenge.id)?.target : null;
  useEffect(() => {
    if (!isGame || screen === "night" || isStageWaiting) return;
    // At the beach (and at the dig) her run waits at its end, for the way
    // back.
    if ((screen === "beach" || screen === "dig") && run) return;
    const s = playback.getState();
    const now = currentShipwreckSave();
    const onAim = screen === "editor" && challengeShip;
    const id = onAim ? challengeShip : shipOf(now);
    const story = onAim ? "olympic" : wreckOf(now);
    if (
      s.ship !== id ||
      stageStory(s) !== story ||
      s.track === null ||
      !s.preview ||
      s.openings.length > 0 ||
      s.t > 0
    ) {
      s.start(specFor(id, story), [], { endT: PREVIEW_END_S, preview: true });
      s.setXray(false);
      s.flyToPlace(null, false);
    }
    s.pause();
    s.setCamera("cinematic");
  }, [isGame, screen, ship, wreck, challengeShip, isStageWaiting, run]);

  const shipRef = useRef(ship);
  const wreckRef = useRef(wreck);
  useEffect(() => {
    shipRef.current = ship;
    wreckRef.current = wreck;
  });

  /** Puts the chosen ship on the stage now, if a tap left her waiting. */
  const settleStage = useCallback(() => {
    if (stageTimer.current === null) return;
    clearTimeout(stageTimer.current);
    stageTimer.current = null;
    const now = currentShipwreckSave();
    playback.getState().setShip(shipOf(now), wreckOf(now));
    setStageWaiting(false);
  }, []);
  useEffect(
    () => () => {
      if (stageTimer.current !== null) clearTimeout(stageTimer.current);
    },
    []
  );

  /** A ship at once, in her own wreck (a crossover is chosen after). */
  const pickShip = useCallback(
    (id: ShipId) => {
      settleStage();
      // Her own card again: keep the wreck chosen for her.
      if (id === shipRef.current && playback.getState().ship === id) return;
      // The rammer is kept, unless it is her (she can't bump into herself).
      update((v) => withShip(v, id));
      playback.getState().setShip(id);
      persist();
    },
    [update, persist, settleStage]
  );
  /**
   * A ship picked on the start screen: her name, picture and options show
   * in the next frame, then her model is built (it holds the page up for a
   * moment, so the picture is painted first). Tapping on quickly starts
   * the wait again, so only the ship a child stops at is built.
   */
  const browseShip = useCallback(
    (id: ShipId) => {
      const before = currentShipwreckSave();
      if (id === shipOf(before)) {
        // The Titanic on a new save is already chosen: remember her.
        if (!before.ship) {
          update((v) => (v.ship ? v : { ...v, ship: id }));
          persist();
        }
        return;
      }
      // Last time is the ship the save opened on, not one browsed past.
      if (before.ship && !hasBrowsed.current)
        setLastPlayed((l) => l ?? shipOf(before));
      hasBrowsed.current = true;
      update((v) => withShip(v, id));
      persist();
      setStageWaiting(true);
      const at = performance.now();
      const isQuick = at - lastTapAt.current < QUICK_TAP_MS;
      lastTapAt.current = at;
      if (stageTimer.current !== null) clearTimeout(stageTimer.current);
      stageTimer.current = setTimeout(
        settleStage,
        isQuick ? QUICK_TAP_WAIT_MS : PICTURE_FIRST_MS
      );
    },
    [update, persist, settleStage]
  );
  /** A wreck card: the chosen ship in that ship's story. */
  const pickWreck = useCallback(
    (story: WreckId) => {
      settleStage();
      const id = shipRef.current;
      update((v) =>
        story === shipOf(v) ? withoutWreck(v) : { ...v, wreck: story }
      );
      playback.getState().setShip(id, story);
      persist();
    },
    [update, persist, settleStage]
  );

  /** Who bumps into her in the Hawke crash (ram mode, R1, R20). */
  const chooseRammer = useCallback(
    (r: RammerKind) => {
      update((v) => withRammer(v, r));
      persist();
    },
    [update, persist]
  );

  /** "Just like" or "Surprise!" for another ship's wreck (1.29). */
  const chooseLikeStory = useCallback(
    (likeStory: boolean) => {
      update((v) => ({ ...v, likeStory }));
      persist();
    },
    [update, persist]
  );

  const startRun = useCallback(
    (mode: RunMode, choice: NightChoice, asMovie = false) => {
      settleStage();
      const s = playback.getState();
      // A challenge (1.56): its two ships in the Hawke crash's waters,
      // whatever the title has chosen.
      const active = challengeRef.current;
      const ch = active ? (challengeOf(active.id) ?? null) : null;
      const id = ch ? ch.target : shipRef.current;
      const story: WreckId = ch ? "olympic" : wreckRef.current;
      // Ram mode (R19): her holes worked out from the blow, the default hit
      // for the real run, the What if's hit, side and way otherwise.
      const kind = ch
        ? ch.rammer
        : ramRammer(id, story, rammerOf(saveRef.current));
      // The aim (2.0): the defaults (square on, full speed) are left out.
      const ramAngle =
        choice.ramAngleDeg === undefined
          ? RAM_ANGLE_DEG
          : clampRamAngle(choice.ramAngleDeg);
      const ramSpeed: RamSpeed = isRamSpeed(choice.ramSpeed)
        ? choice.ramSpeed
        : "full";
      // The sea (2.0): the What if's; the real afternoon is the Hawke's;
      // a challenge's own, when it locks one.
      const ramSea: RamSea =
        ch?.sea ?? (isRamSea(choice.ramSea) ? choice.ramSea : "olympic");
      const ramChoice: RamChoice =
        kind && mode === "whatif"
          ? {
              ...(choice.ids[0] ? { hitCompartmentId: choice.ids[0] } : {}),
              ...(choice.ramSide ? { side: choice.ramSide } : {}),
              ...(choice.ramStopped ? { stopped: true } : {}),
              ...(ramAngle !== RAM_ANGLE_DEG ? { angleDeg: ramAngle } : {}),
              ...(ramSpeed !== "full" ? { speed: ramSpeed } : {}),
              ...(ramSea !== "olympic" ? { sea: ramSea } : {}),
            }
          : {};
      const ram = kind ? { kind, choice: ramChoice } : null;
      // Her stand-in wears the paint saved for her ship.
      const ramLivery = kind ? liveryOf(saveRef.current, kind) : null;
      const runSpec = ram
        ? ramRun(id, ram.kind, ram.choice).target
        : specFor(id, story);
      const started = runStart(runSpec, mode, choice, ram !== null);
      const { openings } = started;
      s.start(started.spec, openings, {
        ...started.options,
        // Another ship in a story: just like its ship, if chosen (1.29).
        // Never in ram mode (always physics).
        likeStory: !ram && mode === "real" && likeStoryOf(saveRef.current),
        ...(ram ? { ram: { ...ram, livery: ramLivery } } : {}),
      });
      s.flyToPlace(null, false);
      s.setXray(false);
      s.setCamera("cinematic");
      s.setSpeed(startSpeed(stageSpec(playback.getState())), -Infinity);
      s.play();
      // "Watch the movie": the cinematic camera (set just above) with the
      // HUD tucked away, bars and chapter cards; a touch hands control back.
      if (asMovie) s.setMovie(true);
      const holes = new Set(openings.map((o) => o.compartmentId)).size;
      trackStart(mode, mode === "real" ? 0 : choice.ids.length, id);
      update((v) =>
        // A ship crash played: its card's "New!" goes (1.34.1). Its What
        // if's aim and sea are kept for the next one (2.0), on any ship;
        // a challenge's are its own (1.56).
        ram
          ? !ch &&
            mode === "whatif" &&
            (choice.ramAngleDeg !== undefined ||
              choice.ramSpeed !== undefined ||
              choice.ramSea !== undefined)
            ? withRamAim(withRammed(v), {
                ...(choice.ramAngleDeg !== undefined
                  ? { angleDeg: ramAngle }
                  : {}),
                ...(choice.ramSpeed !== undefined ? { speed: ramSpeed } : {}),
                ...(choice.ramSea !== undefined ? { sea: ramSea } : {}),
              })
            : withRammed(v)
          : // Her real run seen.
            mode === "real"
            ? { ...v, seen: { ...v.seen, realNight: true } }
            : // A crossover's What if is not kept (her own spots differ).
              story !== id || choice.kraken
              ? v
              : withWhatIf(v, id, choice)
      );
      setRun((r) => ({
        id: (r?.id ?? 0) + 1,
        ship: id,
        wreck: story,
        mode,
        holes,
        choice: { ...choice, ids: [...choice.ids] },
        ram,
        challenge:
          ch && ram
            ? {
                id: ch.id,
                setup: {
                  ...(ram.choice.hitCompartmentId
                    ? { hitCompartmentId: ram.choice.hitCompartmentId }
                    : {}),
                  side: choice.ramSide ?? "starboard",
                  stopped: choice.ramStopped === true,
                  angleDeg: ramAngle,
                  speed: ramSpeed,
                  sea: ramSea,
                },
              }
            : null,
        movie: asMovie,
        startedAtMs: Date.now(),
      }));
      recorded.current = null;
      challengeEndRef.current = null;
      if (!ch) setLastPlayed(id);
      setEndDismissed(false);
      setNewEnding(false);
      // Back from the run, focus starts plain.
      setHomeFocus(null);
      setScreen("night");
    },
    [update, settleStage]
  );

  // Her paint: the one saved for her (an unknown id, or none in an older
  // save: her default), applied whenever the ship changes.
  const savedLivery = useShipLivery(ship, liveryOf(save, ship), isStageWaiting);
  /** The paint button: remembered per ship (no analytics, R27). */
  const saveLivery = useCallback(
    (id: string) => {
      // The ship the save chose (the title's, and the run's).
      update((v) => withLivery(v, shipOf(v), id));
      persist();
    },
    [update, persist]
  );
  /** A ship repainted in the line-up (1.31): her paint in the game too. */
  const lineUpLivery = useCallback(
    (ship: ShipId, id: string) => {
      update((v) => withLivery(v, ship, id));
      persist();
    },
    [update, persist]
  );
  const chooseLivery = useCallback(
    (id: string) => {
      settleStage();
      playback.getState().setLivery(id);
      saveLivery(id);
    },
    [saveLivery, settleStage]
  );

  // Painting her on the start screen: by day, or a night hides the colours.
  // (Her real time is back as the paints close; a run starts at it too.)
  const [isPainting, setIsPainting] = useState(false);
  useEffect(() => {
    if (!isPainting || isStageWaiting) return;
    const { setTime } = playback.getState();
    setTime(daylightOf(stageStory(playback.getState())));
    return () => setTime(null);
  }, [isPainting, isStageWaiting, ship, wreck]);

  // Her own style (1.45, "Make her yours"): the one saved for her, on the
  // stage whenever the ship changes; remembered per ship (no analytics: a
  // typed name never leaves the device).
  const savedStyle = styleOf(save, ship);
  useEffect(() => {
    if (!isStageWaiting) playback.getState().setStyle(savedStyle);
  }, [ship, savedStyle, isStageWaiting]);
  const chooseStyle = useCallback(
    (style: ShipStyle | null) => {
      settleStage();
      const tidy = tidyStyle(style);
      playback.getState().setStyle(tidy);
      update((v) => withStyle(v, shipOf(v), tidy));
      persist();
    },
    [update, persist, settleStage]
  );
  const styledSeen = hasStyled(save);
  const onStyledSeen = useCallback(() => {
    update(withStyled);
    persist();
  }, [update, persist]);

  // The end: record the ending once per run.
  useEffect(() => {
    if (!run || !isStoryOver || recorded.current === run.id) return;
    const tr = playback.getState().track;
    if (!tr) return;
    recorded.current = run.id;
    // A ram run: a struck ship on the floor is sunk (her card and ending).
    const outcome = run.ram ? ramOutcomeOf(tr) : outcomeOf(tr);
    const end = storyEndT(tr, true) ?? tr.endT;
    const sank = tr.events.find((e) => e.kind === "stern-under");
    trackEnd(run.mode, outcome, (sank?.realT ?? end) / 60, run.ship);
    const isNew = !saveRef.current.seen.endings.includes(outcome);
    // Seen only when its badge shows: her real run has none (R16), so it
    // must not quietly use up an ending she has not shown yet.
    // Another ship in her wreck is never her real run (R16 is about the
    // real Fitzgerald's loss): it counts as a What if.
    const shows = showsNewEnding(
      run.ship,
      run.wreck === run.ship ? run.mode : "whatif",
      isNew
    );
    setNewEnding(shows);
    if (shows)
      update((v) => ({
        ...v,
        seen: { ...v.seen, endings: [...v.seen.endings, outcome] },
      }));
    // A challenge's try (1.56): its stars, the best of them kept.
    const ch = run.challenge ? challengeOf(run.challenge.id) : undefined;
    if (ch && run.challenge) {
      const stars = judge(ch, run.challenge.setup, challengeResultOf(tr));
      challengeEndRef.current = { id: ch.id, stars };
      if (stars > 0) update((v) => withStars(v, ch.id, stars));
    }
    // The sticker book (1.60): what this run earned, and her wreck.
    const earned = stickersForRun({
      ship: run.ship,
      wreck: run.wreck,
      mode: run.mode,
      movie: run.movie,
      ram: run.ram !== null,
      outcome,
    });
    update((v) => {
      const next = withStickers(v, earned);
      return isWrecked(outcome) ? withSunk(next, run.ship) : next;
    });
    persist();
  }, [isStoryOver, run, update, persist]);

  // The night stops at its end, the big ship's visit included.
  const stopped = useRef<number | null>(null);
  useEffect(() => {
    if (!run || !atEnd || stopped.current === run.id) return;
    stopped.current = run.id;
    playback.getState().pause();
  }, [atEnd, run]);

  // The end card ends the movie: its bars and touch layer would sit over
  // the card's buttons (Watch again plays it as a movie again).
  useEffect(() => {
    if (showEnd && movie) playback.getState().setMovie(false);
  }, [showEnd, movie]);

  // After "Look at the wreck", going back in time (Play from the end, or a
  // scrub) brings the end card back when the story ends again.
  useEffect(
    () =>
      playback.subscribe((s, prev) => {
        if (s.t < prev.t - 1) setEndDismissed(false);
      }),
    []
  );

  const leaveNight = useCallback(() => {
    playback.getState().leaveWalk();
    playback.getState().setMovie(false);
    const s = playback.getState();
    if (run && recorded.current !== run.id) {
      // Left before the end: count it if they watched a minute or more.
      if (Date.now() - run.startedAtMs >= 60_000) {
        const outcome =
          s.track?.sankAtT !== null &&
          s.track?.sankAtT !== undefined &&
          s.t >= s.track.sankAtT
            ? "sank"
            : "floated";
        // Minutes from the hit (a pre-roll counts as none).
        trackEnd(run.mode, outcome, Math.max(0, s.realT) / 60, run.ship);
      }
      recorded.current = run.id;
    }
    persist();
  }, [run, persist]);

  const leaveRef = useRef(leaveNight);
  useEffect(() => {
    leaveRef.current = leaveNight;
  });

  const goTitle = useCallback(() => {
    leaveNight();
    // A challenge's run goes back to the challenges (1.56).
    if (challengeRef.current) {
      setChallenge(null);
      setScreen("challenges");
    } else setScreen("title");
  }, [leaveNight]);
  /** Opens a challenge's aim screen at `aim` (its start when missing). */
  const openChallenge = useCallback(
    (id: ChallengeId, aim?: ChallengeSetup) => {
      const c = challengeOf(id);
      if (!c) return;
      leaveNight();
      setChallenge((now) => ({
        id,
        aim: aim ?? startSetupOf(c),
        n: (now?.n ?? 0) + 1,
      }));
      setScreen("editor");
    },
    [leaveNight]
  );
  /** A game that takes the stage's place: her model is built again on the
   *  way back, which is to the tile that opened it. */
  const openGame = (to: Screen, tile: string) => {
    settleStage();
    setHomeFocus(tile);
    setDrawn(null);
    setScreen(to);
  };
  const goEditor = useCallback(() => {
    leaveNight();
    setScreen("editor");
  }, [leaveNight]);

  useEffect(() => {
    if (isModelView)
      return installTestHooks(
        () => "model",
        () => modelHooks.current
      );
    if (isSceneView)
      return installTestHooks(
        () => "scene",
        undefined,
        sceneHooks(playback, runtime)
      );
    const scene = sceneHooks(playback, runtime);
    return installTestHooks(
      () => screenRef.current,
      undefined,
      {
        ...scene,
        getState: () => ({
          ...scene.getState(),
          movie: playback.getState().movie,
        }),
      },
      {
        setShip: (id) => {
          if (!(SHIP_IDS as readonly string[]).includes(id)) return;
          leaveRef.current();
          pickShip(id as ShipId);
          setTab("ships");
          setScreen("title");
        },
        setWreck: (id) => {
          if (!isWreckId(id)) return;
          leaveRef.current();
          pickWreck(id);
          setScreen("title");
        },
        ship: () => shipRef.current,
        setRammer: (id) => {
          if (id !== "hawke" && !(SHIP_IDS as readonly string[]).includes(id))
            return;
          chooseRammer(id as RammerKind);
        },
        rammer: () => rammerOf(currentShipwreckSave()),
        startRamWhatIf: (
          hitCompartmentId,
          side,
          stopped,
          angleDeg,
          speed,
          sea
        ) =>
          startRun("whatif", {
            ids: hitCompartmentId ? [hitCompartmentId] : [],
            ...(side === "port" || side === "starboard"
              ? { ramSide: side }
              : {}),
            ...(stopped === true ? { ramStopped: true } : {}),
            ...(typeof angleDeg === "number" && Number.isFinite(angleDeg)
              ? { ramAngleDeg: angleDeg }
              : {}),
            ...(isRamSpeed(speed) ? { ramSpeed: speed } : {}),
            ...(isRamSea(sea) ? { ramSea: sea } : {}),
          }),
        setRamAim: (angleDeg, hitCompartmentId, speed) => {
          update((v) =>
            withRamAim(v, {
              ...(typeof angleDeg === "number" && Number.isFinite(angleDeg)
                ? { angleDeg }
                : {}),
              ...(isRamSpeed(speed) ? { speed } : {}),
            })
          );
          setRamAimAsk((a) => ({ hitId: hitCompartmentId, n: a.n + 1 }));
        },
        getRamBlow: () => {
          const s = playback.getState();
          if (!s.ram) return null;
          const { target, damage } = ramRun(s.ship, s.ram.kind, s.ram.choice);
          return {
            angleDeg: clampRamAngle(s.ram.choice.angleDeg ?? RAM_ANGLE_DEG),
            speed: s.ram.choice.speed ?? "full",
            sea: ramSeaOfChoice(s.ram.choice),
            speedKn: target.rammer?.speedKn ?? 0,
            holed: damage?.holed ?? false,
            penetrationM: round2(damage?.penetrationM ?? 0),
            gashM: round2(damage?.gashLengthM ?? 0),
            openings: target.realNight.length,
          };
        },
        getRamEnd: () => {
          const s = playback.getState();
          if (!s.done || !s.track) return null;
          const target = ramFate(s.track);
          const rammer = s.rammerTrack ? ramFate(s.rammerTrack) : null;
          return {
            rammer: s.ram?.kind ?? null,
            target,
            targetSank: ramSank(target),
            rammerFate: rammer,
            rammerSank: rammer === null ? null : ramSank(rammer),
          };
        },
        startReal: () =>
          startRun("real", {
            ids: realWhatIfIds(specFor(shipRef.current, wreckRef.current)),
          }),
        startMovie: () =>
          startRun(
            "real",
            {
              ids: realWhatIfIds(specFor(shipRef.current, wreckRef.current)),
              portholesOpen: true,
            },
            true
          ),
        startWhatIf: (
          ids,
          portholesOpen,
          storm,
          doorsClosed,
          enginesStopped,
          toSea,
          wave,
          fireWater,
          seaCocks,
          bowStays,
          steeringWorks,
          fireNeverStarts,
          iceLetsGo,
          ballast,
          gusts,
          fuelPurged,
          aerialTorpedoes,
          scuttle,
          calmTow,
          leaksPlugged,
          highTide,
          slowIn,
          steerClear
        ) =>
          startRun("whatif", {
            ids,
            portholesOpen,
            ...(storm === "real" || storm === "calmer" || storm === "worse"
              ? { storm }
              : {}),
            ...(doorsClosed === true ? { doorsClosed } : {}),
            ...(enginesStopped === true ? { enginesStopped } : {}),
            ...(toSea === true ? { toSea } : {}),
            ...(wave === "real" ||
            wave === "smaller" ||
            wave === "ahead" ||
            wave === "lashed"
              ? { wave }
              : {}),
            ...(fireWater === "little" ||
            fireWater === "real" ||
            fireWater === "lot"
              ? { fireWater }
              : {}),
            ...(seaCocks === true ? { seaCocks } : {}),
            ...(bowStays === true ? { bowStays } : {}),
            ...(steeringWorks === true ? { steeringWorks } : {}),
            ...(fireNeverStarts === true ? { fireNeverStarts } : {}),
            ...(iceLetsGo === true ? { iceLetsGo } : {}),
            ...(ballast === true ? { ballast } : {}),
            ...(gusts === false ? { gusts } : {}),
            ...(fuelPurged === true ? { fuelPurged } : {}),
            ...(aerialTorpedoes === false ? { aerialTorpedoes } : {}),
            ...(scuttle === false ? { scuttle } : {}),
            ...(calmTow === true ? { calmTow } : {}),
            ...(leaksPlugged === true ? { leaksPlugged } : {}),
            ...(highTide === true ? { highTide } : {}),
            ...(slowIn === true ? { slowIn } : {}),
            ...(steerClear === true ? { steerClear } : {}),
          }),
        getOutcome: () => {
          const s = playback.getState();
          if (!s.done || !s.track) return null;
          return s.ram ? ramOutcomeOf(s.track) : outcomeOf(s.track);
        },
        openChallenge: (id) => {
          if (isChallengeId(id)) openChallenge(id);
        },
        playChallenge: (aim) => {
          if (!challengeRef.current) return;
          startRun("whatif", {
            ids: aim.hitCompartmentId ? [aim.hitCompartmentId] : [],
            ...(aim.side === "port" || aim.side === "starboard"
              ? { ramSide: aim.side }
              : {}),
            ...(aim.stopped === true ? { ramStopped: true } : {}),
            ...(typeof aim.angleDeg === "number" &&
            Number.isFinite(aim.angleDeg)
              ? { ramAngleDeg: aim.angleDeg }
              : {}),
            ramSpeed: isRamSpeed(aim.speed)
              ? aim.speed
              : (challengeOf(challengeRef.current.id)?.startSpeed ?? "full"),
            ...(isRamSea(aim.sea) ? { ramSea: aim.sea } : {}),
          });
        },
        challengeStars: () => ({ ...currentShipwreckSave().stars }),
        getChallengeEnd: () => challengeEndRef.current,
        setLivery: (id) => {
          const own = getShip(playback.getState().ship);
          if (liveryOfSpec(own, id)) chooseLivery(id);
        },
        livery: () => {
          const s = playback.getState();
          return resolveLivery(getShip(s.ship), s.livery);
        },
        setTime: (id) => {
          playback.getState().setTime(id === "real" ? null : id);
        },
        time: () => {
          const s = playback.getState();
          return resolveTime(stageStory(s), s.time);
        },
        setUnderLight: (level) => playback.getState().setUnderLight(level),
      }
    );
  }, [
    isModelView,
    isSceneView,
    startRun,
    pickShip,
    pickWreck,
    chooseLivery,
    chooseRammer,
    openChallenge,
    update,
    runtime,
  ]);

  useVisibilityPause({ onPersist: persist });
  // The account keeps this save (no tab lock: every tab's finds merge).
  useCloudSave(SHIPWRECK_CLOUD, { isPlaying: isGame });

  const soundOn = save.settings.sound;
  // The Titanic's film (1.72) plays her run in its own store: the sounds
  // follow it while it is up.
  const [filmRun, setFilmRun] = useState<PlaybackStore | null>(null);
  const {
    shutter,
    sticker: stickerSound,
    engine: soundEngine,
  } = useShipwreckSound(
    filmRun ?? playback,
    isGame && (screen === "night" || (screen === "film" && !!filmRun)),
    soundOn,
    runtime
  );

  // "Snap a photo" (1.59): the frame handed over right after it is drawn,
  // the postcard, and the album of the last few (on this device only).
  const photoPort = useMemo(() => createPhotoPort(), []);
  // "failed": the album could not be read (My photos shows, and says so).
  const [photoCount, setPhotoCount] = useState<number | "failed">(0);
  const refreshPhotos = useCallback(() => {
    photoAlbum()
      .count()
      .then(setPhotoCount)
      .catch(() => setPhotoCount("failed"));
  }, []);
  useEffect(() => {
    if (screen === "title") refreshPhotos();
  }, [screen, refreshPhotos]);
  const photo = usePhotoSnap({
    store: playback,
    runtime,
    port: photoPort,
    onShutter: shutter,
    onSaved: refreshPhotos,
  });
  const stickerShown = useCallback(() => setNewStickers((q) => q.slice(1)), []);
  const toggleSound = useCallback(() => {
    update((v) => ({ ...v, settings: { ...v.settings, sound: !soundOn } }));
    persist();
  }, [update, persist, soundOn]);
  // The grown-ups' "Show people" choice (1.77; three ways since 1.78).
  const people = peopleModeOf(save, ship);
  const choosePeople = useCallback(
    (mode: PeopleMode) => {
      update((v) => withPeopleMode(v, mode, shipOf(v)));
      persist();
    },
    [update, persist]
  );
  // The film's own switches (1.82).
  const filmPeople = filmPeopleOf(save);
  const filmMusic = save.settings.filmMusic ?? true;
  const toggleFilm = useCallback(
    (what: "filmPeople" | "filmMusic" | "bathFlat", isOn: boolean) => {
      update((v) => ({ ...v, settings: { ...v.settings, [what]: isOn } }));
      persist();
    },
    [update, persist]
  );
  // Bath time's plastic (1.70).
  const findSurprise = useCallback(
    (id: string) => {
      update((v) => withSurprises(v, [id]));
      persist();
    },
    [update, persist]
  );
  // The sea bed's finds with the plug out (1.96).
  const findOnSeabed = useCallback(
    (id: string) => {
      update((v) => withSeabed(v, [id]));
      persist();
    },
    [update, persist]
  );
  const rodeDrain = useCallback(
    (ducks: number, end: string) => {
      update((v) => withDrainEnds(withDrainBest(v, ducks), [end]));
      persist();
    },
    [update, persist]
  );
  const chooseFilament = useCallback(
    (filament: string) => {
      update((v) => ({ ...v, filament }));
      persist();
    },
    [update, persist]
  );
  // Her flag (1.90): the save's when it is read, and the save's when picked.
  const savedFlag = save.flag;
  useEffect(() => {
    if (savedFlag !== undefined) flyFlag(flagOf(savedFlag));
  }, [savedFlag]);
  useEffect(
    () =>
      flagStore.subscribe(({ flag }) => {
        if (flagOf(currentShipwreckSave().flag) === flag) return;
        update((v) => ({ ...v, flag }));
        persist();
      }),
    [update, persist]
  );
  // Walked once (1.16): the Walk button stops pulsing for good.
  const walked = hasWalked(save);
  const onWalked = useCallback(() => {
    if (hasWalked(currentShipwreckSave())) return;
    update(withWalked);
    persist();
  }, [update, persist]);

  /**
   * Dives to her wreck (R24): from the end card ("end") or the rail's
   * Dive button ("wreck"), with her ship's finds from the save as loaded.
   * Counted once per dive.
   */
  const beginDive = useCallback((from: "end" | "wreck") => {
    const s = playback.getState();
    if (!s.startDive(from, foundOf(currentShipwreckSave(), s.ship))) return;
    trackCamera("dive");
  }, []);
  /** The kraken comes for her (`KRAKEN_SHIPS`). */
  const meetKraken = useCallback(
    () => startRun("whatif", { ids: [], kraken: true }),
    [startRun]
  );
  /** Onto the wreckage, from the end card, the rail or the water. */
  const beginFloat = useCallback(() => {
    const s = playback.getState();
    if (s.float.on || !floatFieldNow(s)) return;
    s.startFloat();
    trackCamera("float");
  }, []);
  /** Off it: the end card if she is gone for good, else the free camera. */
  const leaveFloat = useCallback(() => playback.getState().leaveFloat(), []);
  /** Her wreck is under a field now (the Arabia): dug up, not dived to. */
  const isDig = !!run && !run.ram && isDigSite(run.ship, run.wreck);
  const diveFromRail = useCallback(
    () => (isDig ? setScreen("dig") : beginDive("wreck")),
    [beginDive, isDig]
  );
  /**
   * Back up (R25): to where the dive began. From the end card, the end
   * card again (it shows once the dive is off); from the rail, the free
   * camera at the wreck view. Playback stays paused at the end.
   */
  const leaveDive = useCallback(() => {
    const s = playback.getState();
    const from = s.dive.from;
    s.leaveDive();
    if (from === "wreck")
      playback.getState().flyToView(wreckViewOf(stageSpec(s)));
  }, []);
  // Each find is saved the moment it is found (R26).
  useEffect(
    () =>
      playback.subscribe((s, prev) => {
        const f = s.dive.lastFound;
        if (!f || f === prev.dive.lastFound || f.id === TREASURE_ID) return;
        update((v) => withFound(v, s.ship, f.id));
        persist();
      }),
    [update, persist]
  );
  // Her decks walked (1.60): her sticker the moment the walk starts.
  useEffect(
    () =>
      playback.subscribe((s, prev) => {
        if (s.walk.phase === "off" || prev.walk.phase !== "off") return;
        const id = walkSticker(s.ship);
        if (!id || stickersOf(currentShipwreckSave()).includes(id)) return;
        update((v) => withStickers(v, [id]));
        persist();
      }),
    [update, persist]
  );

  const sound = useMemo(
    () => ({ isOn: soundOn, onToggle: toggleSound }),
    [soundOn, toggleSound]
  );
  const music = useMemo(
    () => ({
      isOn: filmMusic,
      onToggle: () => toggleFilm("filmMusic", !filmMusic),
    }),
    [filmMusic, toggleFilm]
  );
  usePlayMusic(
    playback,
    soundEngine,
    isGame && screen === "night" && soundOn && filmMusic
  );
  const panels = useMemo(
    () => <NightPanels store={playback} spec={spec} />,
    [spec]
  );

  // Every ship's picture too: the ones not scrolled to yet show offline.
  useGameServiceWorker("shipwreck", { extraUrls: PICTURE_URLS });
  const { isUpdateReady, update: applyUpdate } = useGameUpdate("shipwreck", {
    saveNow: persist,
    version: SHIPWRECK_VERSION,
    serviceWorker: true,
  });

  if (isModelView && ModelViewer) return <ModelViewer hooksRef={modelHooks} />;
  if (isSceneView && SceneCheck) return <SceneCheck runtime={runtime} />;

  // The challenge being played (its aim screen) and the one the run on
  // the stage tried (its end card).
  const activeChallenge = challenge
    ? (challengeOf(challenge.id) ?? null)
    : null;
  const runChallenge = run?.challenge
    ? (challengeOf(run.challenge.id) ?? null)
    : null;
  // At the end the run is done, so the track no longer changes.
  const endTrack = showEnd && hasTrack ? playback.getState().track : null;
  const runRam = run?.ram ?? null;
  const ramSpecs = runRam
    ? ramRun(run!.ship, runRam.kind, runRam.choice)
    : null;
  // The river crash with "Steering works" (R9 of the Heritage): her
  // rammer steamed past, and her end card says so.
  const steeredPast =
    !!run &&
    !ramSpecs &&
    run.mode === "whatif" &&
    run.choice.steeringWorks === true &&
    canPassBy(specFor(run.ship, run.wreck));
  // "The fire never starts": the Carnival Triumph got home on time, the
  // Felicity Ace sailed on to Davisville with every car.
  const noFire =
    !!run &&
    !ramSpecs &&
    run.mode === "whatif" &&
    run.choice.fireNeverStarts === true &&
    hasFireNeverStarts(specFor(run.ship, run.wreck));
  // The Endurance's "The ice lets go": she sailed out into open water.
  const iceFree =
    !!run &&
    !ramSpecs &&
    run.mode === "whatif" &&
    run.choice.iceLetsGo === true &&
    specFor(run.ship, run.wreck).cause === "crushed";
  // The $1 Yacht's "Plug the leaks": she drove off across the lake.
  const plugged =
    !!run &&
    !ramSpecs &&
    run.mode === "whatif" &&
    run.choice.leaksPlugged === true &&
    specFor(run.ship, run.wreck).cause === "leaky";
  // The kraken's: the fight, or the run it was lost to.
  const kraken = endTrack ? playback.getState().kraken : null;
  const runSpec = ramSpecs
    ? ramSpecs.target
    : run && kraken
      ? krakenSpec(specFor(run.ship, run.wreck), kraken)
      : run
        ? steeredPast
          ? steeringWorksSpec(specFor(run.ship, run.wreck))
          : noFire
            ? fireNeverStartsSpec(specFor(run.ship, run.wreck))
            : iceFree
              ? iceLetsGoSpec(specFor(run.ship, run.wreck))
              : plugged
                ? leaksPluggedSpec(specFor(run.ship, run.wreck))
                : run.mode === "whatif" && run.choice.wave === "lashed"
                  ? lashedSpec(specFor(run.ship, run.wreck))
                  : specFor(run.ship, run.wreck)
        : spec;
  const rammerTrack = endTrack ? playback.getState().rammerTrack : null;
  const words = !endTrack
    ? null
    : ramSpecs?.rammer && rammerTrack
      ? ramEndWords(endTrack, rammerTrack, runSpec, ramSpecs.rammer)
      : endWords(endTrack, runSpec, run!.holes, {
          portholesOpen: run!.choice.portholesOpen,
          hits: playback.getState().hits.length,
          firstHitS: firstHitS(playback.getState().openings),
          openings: playback.getState().openings,
          storm: run!.mode === "real" ? "real" : run!.choice.storm,
          doorsClosed: run!.mode === "whatif" && run!.choice.doorsClosed,
          enginesStopped: run!.mode === "whatif" && run!.choice.enginesStopped,
          toSea: run!.mode === "whatif" && run!.choice.toSea,
          fireWater:
            run!.mode === "real" ? "real" : (run!.choice.fireWater ?? "real"),
          seaCocks: run!.mode === "whatif" && run!.choice.seaCocks === true,
          // The wind's What if (the Vasa's ballast and gusts).
          ballast: run!.mode === "whatif" && run!.choice.ballast === true,
          gusts: run!.mode === "real" || run!.choice.gusts !== false,
          // The airstrike's What ifs (the Lexington's).
          fuelPurged: run!.mode === "whatif" && run!.choice.fuelPurged === true,
          aerialTorpedoes:
            run!.mode === "real" || run!.choice.aerialTorpedoes !== false,
          scuttle: run!.mode === "real" || run!.choice.scuttle !== false,
          // The tow's calm seas (the Felicity Ace's What if).
          calmTow:
            run!.mode === "whatif" && !noFire && run!.choice.calmTow === true,
          // The sandbar's What ifs (the Queen Anne's Revenge's).
          highTide: run!.mode === "whatif" && run!.choice.highTide === true,
          slowIn: run!.mode === "whatif" && run!.choice.slowIn === true,
          steerClear: run!.mode === "whatif" && run!.choice.steerClear === true,
          // The What-if wave (the Queen Mary's end words say what it did).
          wave: run!.mode === "real" ? "real" : (run!.choice.wave ?? "real"),
          bowStays: run!.mode === "whatif" && run!.choice.bowStays === true,
          // The Andrea Doria's tanks full of sea water (her R9).
          tanksFull:
            run!.mode === "whatif" &&
            !steeredPast &&
            run!.choice.tanksFull === true,
          // Her mine at her real spot only (the Run for Kea lesson).
          realSpot:
            run!.mode === "real" ||
            sameIds(run!.choice.ids, whatIfRealIds(runSpec)),
        });

  return (
    <GameShell className="bg-[#05080f] text-slate-100" testId="shipwreck-root">
      {/* One WebGL context at a time: the line-up, the bath and the film
          night scene (it mounts again on the way back). */}
      {screen !== "lineup" &&
        screen !== "bath" &&
        screen !== "beach" &&
        screen !== "dig" &&
        screen !== "unplug" &&
        screen !== "film" && (
          // Full screen, or over the start screen's ship area (`useStageBox`).
          // safe-area-ok: the full-bleed 3D stage; the UI above pads itself
          <div
            ref={stageRef}
            className="absolute inset-0"
            data-testid="shipwreck-stage"
          >
            <ShipwreckErrorBoundary>
              <NightScene
                store={playback}
                runtime={runtime}
                photo={photoPort}
                paused={scenePaused}
                onShipDrawn={setDrawn}
                people={people}
                // Not the What if? editor's: it keeps her story's own shot.
                isShowcase={
                  screen === "title" ||
                  screen === "stickers" ||
                  screen === "challenges"
                }
              />
            </ShipwreckErrorBoundary>
            {/* The movie camera's dip to black at a cut (title too), under
              every bit of UI. */}
            <CutDip runtime={runtime} />
          </div>
        )}
      {screen === "lineup" && (
        <LineUp
          onBack={() => setScreen("title")}
          liveries={save.liveryByShip}
          onLivery={lineUpLivery}
          styles={save.styleByShip}
        />
      )}
      {screen === "film" && (
        <TitanicFilm
          isSoundOn={soundOn}
          onSound={toggleSound}
          isPeopleOn={filmPeople}
          onPeople={() => toggleFilm("filmPeople", !filmPeople)}
          isMusicOn={filmMusic}
          onMusic={() => toggleFilm("filmMusic", !filmMusic)}
          engine={soundEngine}
          onRun={setFilmRun}
          onBack={() => setScreen("title")}
        />
      )}
      {screen === "beach" && (
        <Beach
          isSoundOn={soundOn}
          onSound={toggleSound}
          engine={soundEngine}
          found={foundOf(save, "tokio")}
          hasDuck={playback.getState().toys.ducks}
          onFound={(id) => {
            update((v) => withFound(v, "tokio", id));
            persist();
          }}
          onBack={() => setScreen(run ? "night" : "title")}
        />
      )}
      {screen === "dig" && (
        <Dig
          isSoundOn={soundOn}
          onSound={toggleSound}
          engine={soundEngine}
          found={foundOf(save, "arabia")}
          onFound={(id) => {
            update((v) => withFound(v, "arabia", id));
            persist();
          }}
          onBack={() => setScreen(run ? "night" : "title")}
        />
      )}
      {screen === "unplug" && (
        <Unplug
          ship={ship}
          liveries={save.liveryByShip}
          styles={save.styleByShip}
          found={save.seabed}
          onFound={findOnSeabed}
          drainBest={save.drainBest}
          drainEnds={save.drainEnds}
          onRode={rodeDrain}
          isSoundOn={soundOn}
          onSound={toggleSound}
          engine={soundEngine}
          onBack={() => setScreen("title")}
        />
      )}
      {screen === "bath" && (
        <BathTime
          ship={ship}
          onShip={browseShip}
          filament={save.filament}
          onFilament={chooseFilament}
          surprises={save.surprises}
          onSurprise={findSurprise}
          liveries={save.liveryByShip}
          styles={save.styleByShip}
          isFlat={save.settings.bathFlat === true}
          onFlat={(isFlat) => toggleFilm("bathFlat", isFlat)}
          isSoundOn={soundOn}
          onSound={toggleSound}
          engine={soundEngine}
          onBack={() => setScreen("title")}
        />
      )}
      {screen === "title" && (
        <TitleScreen
          sound={sound}
          ship={ship}
          onShip={browseShip}
          isShipDrawn={drawn === ship && !isStageWaiting}
          stageRef={stageRef}
          lastShip={lastPlayed}
          isAllOpen={isAllOpen}
          onAllOpen={setAllOpen}
          focusTestId={homeFocus}
          tab={tab}
          onTab={(to) => {
            setHomeFocus(null);
            setTab(to);
          }}
          onKraken={meetKraken}
          krakenShip={krakenShip}
          onKrakenShip={setKrakenShip}
          games={{
            onUnplug: () => openGame("unplug", "shipwreck-unplug-open"),
            onBath: () => openGame("bath", "shipwreck-bath-open"),
            onChallenges: () => {
              setHomeFocus("shipwreck-challenges-open");
              setScreen("challenges");
            },
            onBeach: () => openGame("beach", "shipwreck-beach-title"),
            onDig: () => openGame("dig", "shipwreck-dig-title"),
            onFilm: () => openGame("film", "shipwreck-film-open"),
            onLineUp: () => openGame("lineup", "shipwreck-lineup-open"),
          }}
          things={{
            onStickers: () => {
              setHomeFocus("shipwreck-stickers-open-book");
              setScreen("stickers");
            },
            stickerCount: earnedCount(stickersOf(save)),
            photoCount,
            onPhotos: () => setAlbumOpen(true),
          }}
          wreck={wreck}
          onWreck={pickWreck}
          likeStory={likeStoryOf(save)}
          onLikeStory={chooseLikeStory}
          rammer={rammer}
          onRammer={chooseRammer}
          rammedOnce={hasRammed(save)}
          onRealNight={() =>
            startRun("real", { ids: realWhatIfIds(spec), portholesOpen: true })
          }
          onMovie={() =>
            startRun(
              "real",
              { ids: realWhatIfIds(spec), portholesOpen: true },
              true
            )
          }
          onWhatIf={() => {
            setKrakenShip(null);
            settleStage();
            setHomeFocus(null);
            setScreen("editor");
          }}
          livery={savedLivery}
          onLivery={chooseLivery}
          onPainting={setIsPainting}
          style={savedStyle}
          onStyle={chooseStyle}
          styledSeen={styledSeen}
          onStyledSeen={onStyledSeen}
          people={people}
          onPeople={choosePeople}
        />
      )}
      {screen === "title" && albumOpen && (
        <Album
          onClose={() => {
            setAlbumOpen(false);
            // Back on the tile that opened it.
            document
              .querySelector<HTMLElement>(
                '[data-testid="shipwreck-photos-open"]'
              )
              ?.focus();
          }}
          onChanged={refreshPhotos}
        />
      )}
      {screen === "stickers" && (
        <StickerBook
          earned={stickersOf(save)}
          ship={ship}
          onBack={() => setScreen("title")}
        />
      )}
      {screen === "challenges" && (
        <ChallengeGrid
          starsOf={(id) => starsOf(save, id)}
          onPick={(id) => openChallenge(id)}
          onBack={() => {
            setChallenge(null);
            setScreen("title");
          }}
        />
      )}
      {screen === "editor" && activeChallenge && challenge && (
        <WhatIfEditor
          key={`challenge:${challenge.id}#${challenge.n}`}
          spec={specFor(activeChallenge.target, "olympic")}
          initial={{ ids: [] }}
          rammer={activeChallenge.rammer}
          ramAim={{
            angleDeg: challenge.aim.angleDeg,
            speed: challenge.aim.speed,
            sea: challenge.aim.sea,
            side: challenge.aim.side,
            stopped: challenge.aim.stopped,
            ...(challenge.aim.hitCompartmentId
              ? { hitCompartmentId: challenge.aim.hitCompartmentId }
              : {}),
          }}
          challenge={{
            title: activeChallenge.title,
            lead: activeChallenge.lead,
            stars: activeChallenge.stars.map((r) => r.words),
            best: starsOf(save, activeChallenge.id),
            ...(activeChallenge.sea ? { sea: activeChallenge.sea } : {}),
          }}
          onBack={() => {
            setChallenge(null);
            setScreen("challenges");
          }}
          onGo={(choice) => startRun("whatif", choice)}
        />
      )}
      {screen === "editor" && !activeChallenge && (
        <WhatIfEditor
          key={`${ship}>${wreck}<${ramKind ?? "hawke"}#${ramAimAsk.n}`}
          spec={spec}
          initial={
            wreck === ship && !ramKind
              ? whatIfOf(save, ship)
              : { ids: realWhatIfIds(spec) }
          }
          rammer={ramKind ?? undefined}
          ramAim={
            ramKind
              ? {
                  ...ramAimOf(save),
                  ...(ramAimAsk.hitId
                    ? { hitCompartmentId: ramAimAsk.hitId }
                    : {}),
                }
              : undefined
          }
          onBack={() => setScreen("title")}
          onGo={(choice) => startRun("whatif", choice)}
        />
      )}
      {screen === "night" && run && (
        <WalkHud
          store={playback}
          runtime={runtime}
          hidden={showEnd}
          onFloat={beginFloat}
        />
      )}
      {screen === "night" && run && (
        <Hud
          key={run.id}
          runId={run.id}
          store={playback}
          onBack={goTitle}
          sound={sound}
          music={music}
          side={panels}
          hidden={showEnd || diving || floating || movie}
          onLivery={saveLivery}
          savedLivery={savedLivery}
          onStyle={chooseStyle}
          styledSeen={styledSeen}
          onStyledSeen={onStyledSeen}
          runtime={runtime}
          walked={walked}
          onWalked={onWalked}
          onDive={diveFromRail}
          isDig={isDig}
          onKraken={meetKraken}
          onFloat={beginFloat}
          onPhoto={photo.take}
          people={people}
          onPeople={choosePeople}
        />
      )}
      {screen === "night" && run && diving && (
        <DiveHud
          store={playback}
          runtime={runtime}
          ship={playingShip}
          onLeave={leaveDive}
          onPhoto={photo.take}
        />
      )}
      {screen === "night" && run && floating && (
        <FloatHud
          store={playback}
          runtime={runtime}
          onLeave={leaveFloat}
          onPhoto={photo.take}
        />
      )}
      {screen === "night" && run && (
        <MovieOverlay store={playback} runtime={runtime} onPhoto={photo.take} />
      )}
      {words && (
        <EndCard
          words={words}
          history={
            ramSpecs?.rammer
              ? ramHistoryNote(runSpec, ramSpecs.rammer)
              : historyNote(runSpec)
          }
          historyAfloat={STORY_SURVIVED.includes(storyIdOf(runSpec))}
          cause={runSpec.cause}
          isNew={newEnding}
          onLook={() => {
            setEndDismissed(true);
            // Afloat (even upside down): look around her, not at a wreck.
            if (words.outcome === "floated" || words.outcome === "capsized")
              playback.getState().setCamera("orbit");
            else playback.getState().flyToView(wreckViewOf(runSpec));
          }}
          onDive={
            canDive(
              playback.getState().track,
              playback.getState().done,
              playback.getState().ram !== null
            ) && offersDive(runSpec)
              ? () => (isDig ? setScreen("dig") : beginDive("end"))
              : undefined
          }
          isDig={isDig}
          onFloat={floatFieldNow(playback.getState()) ? beginFloat : undefined}
          toys={
            spillOf(endTrack, runSpec) ||
            (run?.wreck === "tokio" && run.ship === "tokio")
              ? {
                  onBeach: () => setScreen("beach"),
                  onSendWave:
                    runSpec.cause === "wave" && spillOf(endTrack, runSpec)
                      ? () => playback.getState().sendToyWave()
                      : undefined,
                }
              : undefined
          }
          onWatchAgain={() => {
            // The same again, in the time of day and the water she sank in.
            const { time, underLight } = playback.getState();
            startRun(run!.mode, run!.choice, run!.movie);
            playback.getState().setTime(time);
            playback.getState().setUnderLight(underLight);
          }}
          onWhatIf={goEditor}
          challenge={
            runChallenge
              ? {
                  stars: endTrack
                    ? judge(
                        runChallenge,
                        run!.challenge!.setup,
                        challengeResultOf(endTrack)
                      )
                    : 0,
                  goals: runChallenge.stars.map((r) => r.words),
                  hint: runChallenge.hint,
                  onTryAgain: () =>
                    openChallenge(runChallenge.id, run!.challenge!.setup),
                  onNext: () => openChallenge(nextChallengeId(runChallenge.id)),
                }
              : undefined
          }
        />
      )}
      {screen === "night" && <PhotoFlash flash={photo.flash} />}
      {photo.snap && <PhotoCard snap={photo.snap} onClose={photo.close} />}
      {isGame && (
        <StickerToast
          queue={newStickers}
          onDone={stickerShown}
          onSlap={stickerSound}
        />
      )}
      {isGame && (
        <CloudInvite
          game="shipwreck"
          // Back in the harbour after her first wreck: never over a run.
          isDue={screen === "title" && (save.sunk?.length ?? 0) > 0}
          message="Sign in to keep your ships and stickers safe on any device."
        />
      )}
      {isUpdateReady && (
        <UpdatePill
          onUpdate={applyUpdate}
          testId="shipwreck-update"
          className={`pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4`}
          accentClassName="bg-sky-400 text-slate-950 hover:bg-sky-300 focus-visible:ring-sky-300"
        />
      )}
    </GameShell>
  );
}
