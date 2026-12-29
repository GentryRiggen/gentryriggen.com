"use client";

import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameServiceWorker } from "@/components/game-kit/useGameServiceWorker";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { activeFaction, deckTrouble, readyDeck } from "@/lib/hardpoint/active";
import { apply } from "@/lib/hardpoint/battle/engine";
import { mulberry32, randomSeed } from "@/lib/hardpoint/battle/rng";
import type {
  Action,
  BattleState,
  CardId,
  FactionId,
  Side,
} from "@/lib/hardpoint/battle/types";
import type { BattleLog } from "@/lib/hardpoint/battle/battleLog";
import { introLine, type Trigger } from "@/lib/hardpoint/commander/chatter";
import {
  type Blow,
  type Rivals,
  rivalLine,
} from "@/lib/hardpoint/commander/rivals";
import { peerLine } from "@/lib/hardpoint/commander/peerLines";
import { storyLine } from "@/lib/hardpoint/commander/storyLines";
import {
  type CommanderId,
  commanderById,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import {
  type DeckRef,
  choiceOf,
  deckChoices,
} from "@/lib/hardpoint/deck/choices";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import {
  DRILL_COUNT,
  LESSON_COUNT,
  drillCommander,
  drillMatch,
  drillTaunt,
  drillTitle,
  fightTitle,
  type WornFight,
  wornFight,
  wreckage,
} from "@/lib/hardpoint/drills/drills";
import { finishDrill as finishDrillMatch } from "@/lib/hardpoint/drills/finish";
import {
  type DrillProgress,
  type LessonStage,
  isTrainingOver,
  nextDrill,
  salvagedIn,
  withSalvage,
} from "@/lib/hardpoint/drills/progress";
import { retryTurn, turnToRetry, withBattle } from "@/lib/hardpoint/retry";
import { coverOf } from "@/lib/hardpoint/deck/cover";
import {
  draftMatch,
  finishDraftMatch,
  retireRun,
  seenResult,
  startRun,
  takeCard,
} from "@/lib/hardpoint/draft/run";
import { reportBattle } from "@/lib/hardpoint/telemetry/report";
import {
  type Match,
  type MatchFoe,
  type MatchMode,
  matchCommander,
  startMatch,
} from "@/lib/hardpoint/match";
import { inviteLine, milestoneOf } from "@/lib/hardpoint/account/invite";
import { callsignOf } from "@/lib/hardpoint/duel/callsigns";
import type { DuelDeps } from "@/lib/hardpoint/duel/client";
import { type DuelFoe, isSharedLighter } from "@/lib/hardpoint/duel/deck";
import { fileOf } from "@/lib/hardpoint/file/file";
import {
  type MedalId,
  beforeMarks,
  medalsWon,
} from "@/lib/hardpoint/file/medals";
import { giveUpCopy } from "@/lib/hardpoint/giveUp";
import { duelFoeOf, duelMatch, finishDuel } from "@/lib/hardpoint/duel/match";
import { type Path, pathOf } from "@/lib/hardpoint/path/path";
import {
  type Career,
  type CareerOutcome,
  canEditDecks,
  hasDecks,
} from "@/lib/hardpoint/ranked/career";
import { type ScrapGain, finishMatch } from "@/lib/hardpoint/ranked/finish";
import {
  catchUpContracts,
  swapContract,
} from "@/lib/hardpoint/contracts/contracts";
import {
  type ContractsState,
  NO_CONTRACTS,
  heldContracts,
  parseContracts,
} from "@/lib/hardpoint/contracts/state";
import { type Rewards, hasRewards } from "@/lib/hardpoint/rewards";
import {
  type ServiceRecords,
  parseService,
} from "@/lib/hardpoint/service/records";
import {
  canChangeDeck,
  rankedFoe,
  withMatchupDeck,
} from "@/lib/hardpoint/matchupDeck";
import {
  type RankedState,
  clampRank,
  rankName,
} from "@/lib/hardpoint/ranked/ranks";
import {
  type DeckSlot,
  type SaveData,
  cleanDeckName,
  emptySave,
  withFirstFaction,
} from "@/lib/hardpoint/save";
import {
  PUZZLES,
  isPuzzleId,
  puzzleById,
} from "@/lib/hardpoint/puzzles/puzzles";
import { hardpointNow, setHardpointNow } from "@/lib/hardpoint/seasons/clock";
import {
  type PrestigeId,
  type PrestigeKind,
  buyPrestige,
  wearPrestige,
} from "@/lib/hardpoint/seasons/prestige";
import {
  type SeasonState,
  daysLeft,
  markSeen,
  notePeak,
  seasonStartMs,
  unseenSeason,
} from "@/lib/hardpoint/seasons/seasons";
import type { ColourId, ColourKind } from "@/lib/hardpoint/tree/catalog";
import {
  type UnlockId,
  earnedUnlocks,
  isUnlockId,
  nextUnseenUnlock,
  shouldOfferFreshStart,
} from "@/lib/hardpoint/unlocks";
import {
  EARLY_GAME_REV,
  HARDPOINT_ICON_VERSION,
  HARDPOINT_VERSION,
} from "@/lib/hardpoint/version";
import { offlineState, startOfflineSave } from "./offline/offlineSave";
import {
  type WalkerStageId,
  rebuiltTo,
  walkerStage,
} from "@/lib/hardpoint/walker/stages";
import {
  type OwnedId,
  buyItem,
  equipColour,
  ownedArsenals,
} from "@/lib/hardpoint/tree/tree";
import { sameScoreBoard, scoreFor, scoreForPuzzle } from "./audio/scoreFor";
import { useHardpointSound } from "./audio/useHardpointSound";
import { SideFactionProvider } from "./battle/PaintContext";
import { type FallId, forceFall } from "./battle/falls";
import { forceWreck, type WreckId } from "./battle/impact/wrecks";
import { type Arrivals, forceEntries } from "./matchup/arrivals";
import { forcePilotWay, type PilotWay } from "./matchup/pilots";
import Battle from "./battle/Battle";
import { wornPaint } from "./battle/PaintContext";
import CommanderEntrance from "./commander/CommanderEntrance";
import DeckSheet from "./menu/DeckSheet";
import PortraitGallery from "./commander/PortraitGallery";
import DeckEditor from "./deck/DeckEditor";
import DeckSlots from "./deck/DeckSlots";
import Graduation from "./drills/Graduation";
import { takingName } from "@/lib/hardpoint/ranked/hardpoints";
import ProvingGrounds from "./drills/ProvingGrounds";
import Salvage from "./drills/Salvage";
import StarterDeck from "./deck/StarterDeck";
import DuelScreen from "./duel/DuelScreen";
import {
  beginDuel,
  cancelDuel,
  collectNews,
  currentDuels,
  endDuel,
  loadDuels,
  markNewsSeen,
  needsSync,
  newCallsign,
  requestSync,
  setDuelDeps,
  setSharing,
  someoneElse,
  startDuelsOver,
  useDuels,
  wantFoe,
} from "./duel/duelStore";
import { pilotOf } from "./duel/pilot";
import { tallyLine } from "./duel/words";
import AccountSheet from "./account/AccountSheet";
import {
  type AccountDeps,
  markInvited,
  noteStartedOver,
  putOffConflict,
  setAccountDeps,
  settleConflict,
  useAccount,
} from "./account/accountStore";
import ConflictCard from "./account/ConflictCard";
import InviteCard from "./account/InviteCard";
import { useAccountSync } from "./account/useAccountSync";
import FactionRecruit from "./faction/FactionRecruit";
import { hpBody, hpDisplay } from "./fonts";
import HowToPlay from "./guide/HowToPlay";
import BattleSetup from "./menu/BattleSetup";
import ConfirmDialog from "./menu/ConfirmDialog";
import FreshStartCard from "./menu/FreshStartCard";
import SettingsSheet from "./menu/SettingsSheet";
import TitleScreen from "./menu/TitleScreen";
import { useWaitingRecords } from "./useWaitingRecords";
import UnlockCard from "./menu/UnlockCard";
import DrillHeadline from "./path/DrillHeadline";
import PathScreen from "./path/PathScreen";
import PuzzleMap from "./puzzles/PuzzleMap";
import PuzzleScreen from "./puzzles/PuzzleScreen";
import Scrapyard, { runLabel, runRecord } from "./draft/Scrapyard";
import { offerFor } from "@/lib/hardpoint/draft/offers";
import RankHeadline from "./ranked/RankHeadline";
import RankedWin from "./ranked/RankedWin";
import RankScreen from "./ranked/RankScreen";
import TabLocked from "./TabLocked";
import Upgrades from "./tree/Upgrades";
import Contracts from "./contracts/Contracts";
import Debrief from "./contracts/Debrief";
import { ServiceProvider } from "./service/ServiceContext";
import PrestigeColours from "./seasons/PrestigeColours";
import { lookClass } from "./seasons/prestigeLooks";
import SeasonEnd from "./seasons/SeasonEnd";
import { NEON_VAR } from "./faction/factionStyle";
import FileScreen from "./file/FileScreen";
import MedalCard from "./file/MedalCard";
import Hangar from "./hangar/Hangar";
import type { HangarSubject } from "./hangar/HangarStage";
import { cleanWalkerName, walkerNameOf } from "@/lib/hardpoint/walker/names";
import { ORIGIN_REV, shouldRetellOrigin } from "@/lib/hardpoint/walker/origin";
import PauseMenu from "./menu/PauseMenu";
import { HANGAR_BG } from "./styles";
import Ground from "./ground/Ground";
import FactionPick from "./faction/FactionPick";
import OpeningFilm from "./walker/OpeningFilm";
import PilotPick from "./menu/PilotPick";
import { setPilotBody } from "./pilot";
import type { PilotBody } from "@/lib/hardpoint/pilot";
import { autoplay } from "@/lib/hardpoint/watch/autoplay";
import { hadIt, type HadIt } from "@/lib/hardpoint/watch/hadIt";
import { type Watch, watchOf } from "@/lib/hardpoint/watch/watch";
import HadItLine from "./watch/HadItLine";
import WatchScreen, { type WatchBoard } from "./watch/WatchScreen";
import Rebuilt from "./walker/Rebuilt";
import TrophyCard from "./walker/TrophyCard";
import { trophyWon } from "@/lib/hardpoint/walker/trophies";
import {
  catchUpHardpointSeason,
  currentHardpointSave,
  useHardpointSave,
} from "./useHardpointSave";

/**
 * The card gallery (dev and e2e only, opened from the test hooks): its own
 * chunk, never loaded in play.
 */
const CardGallery = lazy(() => import("./faction/CardGallery"));

type Screen =
  | "title"
  | "decks"
  | "edit"
  | "starter"
  | "setup"
  | "ranked"
  | "duels"
  | "path"
  | "tree"
  | "contracts"
  | "drills"
  | "salvage"
  | "graduated"
  | "puzzles"
  | "puzzle"
  | "scrapyard"
  | "hangar"
  | "file"
  | "battle";

/** The training fight a path follows. */
interface PlayedDrill {
  index: number;
  stage: LessonStage;
  /** Both Walkers' hulls next time, if losing has changed them. */
  worn: WornFight | null;
}

/**
 * The path shown after a training fight or a ranked battle (0.25.0): where you stood
 * before it and stand now, and what it did.
 */
interface PathView {
  /** Bumped per battle: the screen starts afresh. */
  n: number;
  before: Path;
  after: Path;
  isWin: boolean;
  /** The training fight played, or null for ranked. */
  drill: PlayedDrill | null;
  /** What the ranked battle did to your ladder. */
  outcome: CareerOutcome | null;
  /** What it paid. */
  scrap: ScrapGain | null;
  /**
   * What else it paid (0.80.0): contracts moved, their Scrap and promoted
   * cards. Null for training. Rewards for the debrief.
   */
  rewards: Rewards | null;
  /** What it opened: their cards show over the path once the marker lands. */
  unlocked: UnlockId[];
}

/** Where the deck list's Back goes. */
type DecksBack = "title" | "setup" | "ranked" | "duels";

/** Where the Upgrades page's Back goes. */
type TreeBack = "ranked" | "decks" | "title";

/**
 * What the ranked win on screen will do, when that is stars and Scrap and no
 * more (0.59.0): the victory screen says it and goes straight on. Null for
 * a promotion, a recruit, a trophy, a rebuilt Walker or something unlocked,
 * which get the path, and for anything that isn't a ranked win.
 */
function ordinaryWinOf(save: SaveData): {
  outcome: CareerOutcome;
  scrap: ScrapGain | null;
  /** Contracts and chevrons it pays (0.80.0): rewards for the debrief. */
  rewards: Rewards;
  next: CommanderId;
} | null {
  const { match } = save;
  if (match?.mode !== "ranked" || match.battle.winner !== "player") return null;
  // Pure and seeded by the battle: exactly what endMatch will commit.
  const { save: after, outcome, scrap, rewards } = finishMatch(save, true);
  if (!outcome || outcome.isPromoted || outcome.unlocked) return null;
  if (trophyWon(save.vs, after.vs) || rebuiltTo(save, after)) return null;
  const had = earnedUnlocks(save);
  if (earnedUnlocks(after).some((id) => !had.includes(id))) return null;
  if (!readyDeck(after)) return null;
  return {
    outcome,
    scrap: had.includes("scrap") ? scrap : null,
    rewards,
    next: rankedFoe(after).id,
  };
}

/** The rank duels are matched on: the ladder of the deck you play now. */
const duelRank = (save: SaveData) =>
  save.career.ladders[activeFaction(save)].rank;

/** Let a change settle before it is sent. */
const SYNC_AFTER_MS = 1500;

/**
 * The battle in progress with `winner`'s opponent's Walker at 0 but not yet
 * finished: the end scene plays (test hooks only).
 */
function endedMatch(match: Match, winner: Side): Match {
  const battle = JSON.parse(JSON.stringify(match.battle)) as BattleState;
  const loser = winner === "player" ? "enemy" : "player";
  battle.sides[loser].walker = 0;
  battle.winner = winner;
  return { ...match, battle };
}

/** A new battle, its first turn noted (it can be gone back to). */
function withTurns(match: Match): Match {
  return withBattle(match, match.battle);
}

interface DrillOptions {
  /** The fight you are on, unless given (test hooks). */
  index?: number;
  stage?: LessonStage;
  isCard?: boolean;
  isReplacing?: boolean;
  seed?: number;
}

interface StartOptions {
  seed?: number;
  /** The deck to fight with (the selected one by default). */
  slot?: DeckRef;
  /** Cards to fight with instead of a slot's (test hooks: any cards). */
  deck?: readonly CardId[];
  /** The faction to fight as with `deck` (the slot's by default). */
  faction?: FactionId;
  mode?: MatchMode;
  /** How a ranked opponent plays (set by your rank). */
  foe?: MatchFoe;
  /** Throw away a battle in progress (test hooks only). */
  isReplacing?: boolean;
}

export default function Hardpoint() {
  const {
    save,
    isLoaded,
    isLocked,
    isLockChecking,
    notice,
    refund,
    epoch,
    isWritable,
    commit,
    persist,
    takeOver,
    dismissNotice,
  } = useHardpointSave();
  // Offline play (0.85.0): the worker, then every picture and voice saved.
  useGameServiceWorker("hardpoint", { iconVersion: HARDPOINT_ICON_VERSION });
  const { isUpdateReady, update } = useGameUpdate("hardpoint", {
    saveNow: persist,
    version: HARDPOINT_VERSION,
    serviceWorker: true,
  });
  useEffect(() => {
    // After the first screen has what it needs.
    const timer = window.setTimeout(startOfflineSave, 3_000);
    return () => window.clearTimeout(timer);
  }, []);
  const [screen, setScreen] = useState<Screen>("title");
  /** The deck slot open in the editor. */
  const [editing, setEditing] = useState(0);
  /** A starter's copy on its way into that slot (0.61.0), not saved yet. */
  const [draft, setDraft] = useState<DeckSlot | null>(null);
  const [decksBack, setDecksBack] = useState<DecksBack>("title");
  /** The path after the last drill or ranked battle. */
  const [pathView, setPathView] = useState<PathView | null>(null);
  /** Its marker has landed: cards may show over it. */
  const [isPathSettled, setIsPathSettled] = useState(false);
  /** The faction the Upgrades page shows, and where its Back goes. */
  const [treeFaction, setTreeFaction] = useState<FactionId>("brass");
  const [treeBack, setTreeBack] = useState<TreeBack>("ranked");
  /** The starter deck open read-only. */
  const [viewing, setViewing] = useState<FactionId>("brass");
  /** The puzzle being played, and the one just solved (the map shows it). */
  const [puzzleId, setPuzzleId] = useState(PUZZLES[0].id);
  /** Whether one has been played since the game opened (the map's set). */
  const [hasPlayedPuzzle, setHasPlayedPuzzle] = useState(false);
  const [justSolved, setJustSolved] = useState<string | null>(null);
  /** The puzzle's board now (test hooks only). */
  const puzzleNow = useRef<BattleState | null>(null);
  /**
   * The puzzle's board as the music hears it (0.65.3): it changes only when
   * a Walker's damage or the winner does.
   */
  const [puzzleBoard, setPuzzleBoard] = useState<BattleState | null>(null);
  /** Who you just fought: picked already when you come back to the picker. */
  const [lastOpponent, setLastOpponent] = useState<CommanderId | null>(null);
  const [isConfirmingForfeit, setIsConfirmingForfeit] = useState(false);
  const [isConfirmingSkip, setIsConfirmingSkip] = useState(false);
  /** The gear's sheet (0.24.0). */
  /** The first Play's story (0.29.0; the salt since 0.69.0). */
  const [isFieldOn, setIsFieldOn] = useState(false);
  /** Which of the Hangar's two it opens on: you, back from your file. */
  const [hangarOn, setHangarOn] = useState<HangarSubject>("walker");
  /** The salt told again from the Hangar (0.69.0). */
  const [isOriginReplay, setIsOriginReplay] = useState(false);
  /** Choosing your first faction, right after the field (0.44.0). */
  const [isPickOn, setIsPickOn] = useState(false);
  /** Who climbs in (0.63.0): asked on Play until you pick. */
  const [isPilotPickOn, setIsPilotPickOn] = useState(false);
  /** The stage your Walker just reached: its scene is still to show. */
  const [rebuilt, setRebuilt] = useState<WalkerStageId | null>(null);
  /** The trophy a battle just won you (0.43.0): its card is still to show. */
  const [trophyCard, setTrophyCard] = useState<CommanderId | null>(null);
  /**
   * Medals earned away from a debrief (0.102.1: Practice, puzzles, the
   * Scrapyard, a purchase, a season's end), each still to show once.
   */
  const [newMedals, setNewMedals] = useState<readonly MedalId[]>([]);
  const noteMedals = useCallback((before: SaveData, after: SaveData) => {
    const { won } = currentDuels().record;
    const earned = medalsWon(fileOf(before, won), fileOf(after, won));
    if (earned.length > 0)
      setNewMedals((was) => [...new Set([...was, ...earned])]);
  }, []);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  /** Signing in, or your account (0.54.0). */
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isConfirmingStartOver, setIsConfirmingStartOver] = useState(false);
  /** What Graduation just paid (only the first one pays). */
  const [graduationScrap, setGraduationScrap] = useState(0);
  const [isHowToOpen, setIsHowToOpen] = useState(false);
  /** The battle's pause menu (0.41.0); the guide opens over it. */
  const [isPauseOpen, setIsPauseOpen] = useState(false);
  /** Every portrait in every expression (test hooks only). */
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isCardGalleryOpen, setIsCardGalleryOpen] = useState(false);
  /**
   * The commander is making their entrance: it shows when you tap Fight,
   * not when a battle resumes after a reload.
   */
  const [isEntranceOn, setIsEntranceOn] = useState(false);
  /** Test hooks: a line to say now. */
  const [forcedLine, setForcedLine] = useState<{
    trigger: Trigger;
    n: number;
  } | null>(null);
  /** Bumped when a test hook swaps the battle under the board. */
  const [battleKey, setBattleKey] = useState(0);
  /** The deck picker over the matchup (0.82.0). */
  const [isDeckSheetOn, setIsDeckSheetOn] = useState(false);
  /** Why the deck picked there didn't change, said in the sheet. */
  const [deckRefusal, setDeckRefusal] = useState<string | null>(null);
  /**
   * Bumped when the deck changes at the matchup: the board under it is
   * dealt again, but the matchup plays on (it is keyed by `battleKey`).
   */
  const [deckSwaps, setDeckSwaps] = useState(0);

  useVisibilityPause({ onPersist: persist });

  const match = save.match;
  const isInBattle = screen === "battle" && match !== null;
  /**
   * The battle that just ended, ready to be watched back (0.98.0): null
   * while one is fought, or when its moves don't play again.
   */
  const watchable = useMemo(
    () => (isInBattle && match?.battle.winner ? watchOf(match) : null),
    [isInBattle, match]
  );
  /** Open over that battle's result; another battle's never matches. */
  const [watching, setWatching] = useState<{
    watch: Watch;
    /** Opened at the turn you had, to play it (0.99.0). */
    had: HadIt | null;
  } | null>(null);
  const isWatching = watching !== null && watching.watch === watchable;
  /**
   * Off the battle (and the path until its marker lands): where the end
   * scenes may show.
   */
  const isOffBattle =
    screen !== "battle" &&
    screen !== "puzzle" &&
    (screen !== "path" || isPathSettled);
  // You, as her or him, in every picture and scene drawn from here on.
  setPilotBody(save.pilot);
  // Your trophy is no longer drawn into the pictures (0.71.0): they are
  // painted now, and a 3D Walker can't stand in a painting. The Hangar's 3D
  // still wears it.
  /** Duels (0.48.0): the next opponent, and who this battle is against. */
  const duel = useDuels();
  const { duels } = duel;
  const duelFoe = duelFoeOf(match, duels);
  /** What ending the battle in progress costs, or collects. */
  const giveUp = match && giveUpCopy(match, duelFoe !== null);
  useWaitingRecords(isLoaded && !isLocked && !isInBattle);
  useEffect(() => {
    if (isLoaded && !isLocked) loadDuels();
  }, [isLoaded, isLocked]);
  /** Your account (0.54.0): the same game on every device. */
  const account = useAccount();
  useAccountSync(isLoaded && !isLocked, save, duels);
  // A link is still waited for (the phone closed the game meanwhile): back to
  // the number, not to a title that says nothing about it.
  const [isRequestSeen, setIsRequestSeen] = useState(false);
  if (account.isReady && !isRequestSeen) {
    setIsRequestSeen(true);
    if (account.request && !account.account) setIsAccountOpen(true);
  }
  const { adoptions } = account;
  const isConflictAsked = account.conflict !== null && !account.isPutOff;
  const [adopted, setAdopted] = useState(0);
  if (adopted !== adoptions) {
    // Another device's game took this one's place: start from the title.
    setAdopted(adoptions);
    setPathView(null);
    setRebuilt(null);
    setTrophyCard(null);
    setNewMedals([]);
    setIsEntranceOn(false);
    setIsPauseOpen(false);
    setIsFieldOn(false);
    setIsOriginReplay(false);
    setIsPickOn(false);
    setIsPilotPickOn(false);
    setIsConfirmingForfeit(false);
    setIsConfirmingSkip(false);
    setIsConfirmingStartOver(false);
    setScreen("title");
  }
  const isSyncing = isOffBattle && !isLocked && needsSync(duels);
  useEffect(() => {
    if (!isSyncing) return;
    const timer = window.setTimeout(() => {
      requestSync(currentHardpointSave());
      collectNews();
    }, SYNC_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [isSyncing, save, screen, duels.isSharing, duels.isUp, duels.callsign]);
  /** What the save has opened (0.24.0): the rest stays out of sight. */
  const unlocks = earnedUnlocks(save);
  const hasSeasons = unlocks.includes("seasons");
  /**
   * A season that ended and hasn't had its scene yet. Before seasons open
   * (Sergeant) a season ends quietly: its scene is marked seen instead.
   */
  const unseen = unseenSeason(save.seasons);
  const isSeasonEndShown =
    isLoaded && !isLocked && isOffBattle && unseen !== null && hasSeasons;
  /** A star or a promotion plays out before anything covers it (0.57.0). */
  const isResultSeen = screen !== "path" || isPathSettled;
  const isRecruitShown =
    isLoaded &&
    !isLocked &&
    isOffBattle &&
    isResultSeen &&
    !isSeasonEndShown &&
    save.career.recruits.length > 0;
  const isRebuiltShown =
    isLoaded &&
    !isLocked &&
    isOffBattle &&
    isResultSeen &&
    (screen === "path" || screen === "title") &&
    !isSeasonEndShown &&
    !isRecruitShown &&
    rebuilt !== null &&
    rebuilt !== "wreck";
  const isTrophyShown =
    isLoaded &&
    !isLocked &&
    isOffBattle &&
    isResultSeen &&
    (screen === "path" || screen === "title" || screen === "setup") &&
    !isSeasonEndShown &&
    !isRecruitShown &&
    !isRebuiltShown &&
    trophyCard !== null;
  const isMedalShown =
    isLoaded &&
    !isLocked &&
    isOffBattle &&
    isResultSeen &&
    !isSeasonEndShown &&
    !isRecruitShown &&
    !isRebuiltShown &&
    !isTrophyShown &&
    !isConflictAsked &&
    !isConfirmingStartOver &&
    newMedals.length > 0;
  /** One of them waits for the path to settle. */
  const isSceneDue =
    save.career.recruits.length > 0 || rebuilt !== null || trophyCard !== null;
  /** The title with nothing over it: where the 0.24.0 cards may show. */
  const isTitleClear =
    isLoaded &&
    !isLocked &&
    screen === "title" &&
    !isSeasonEndShown &&
    !isRecruitShown &&
    !isRebuiltShown &&
    !isTrophyShown &&
    !isMedalShown &&
    !isFieldOn &&
    !isPickOn &&
    !isPilotPickOn &&
    !isSettingsOpen &&
    !isAccountOpen &&
    !isConflictAsked &&
    !isConfirmingStartOver &&
    !isConfirmingForfeit &&
    !isHowToOpen;
  /** Not while nothing can be written: Keep and Start over wouldn't stick. */
  const isFreshStartShown =
    isTitleClear && isWritable && !match && shouldOfferFreshStart(save);
  /**
   * What this battle opened (0.25.0): its card shows over the path once the
   * marker lands. Anything unseen otherwise waits for the title.
   */
  const isPathClear =
    isLoaded &&
    !isLocked &&
    screen === "path" &&
    isPathSettled &&
    !isSeasonEndShown &&
    !isRecruitShown &&
    !isRebuiltShown &&
    !isTrophyShown &&
    !isMedalShown &&
    !isSettingsOpen &&
    !isHowToOpen;
  const unlockShown =
    isTitleClear && !isFreshStartShown && !notice
      ? nextUnseenUnlock(save)
      : isPathClear
        ? (pathView?.unlocked.find((id) => !save.unlocksSeen.includes(id)) ??
          null)
        : null;
  /**
   * Two games, one account: asked at once, in a battle too. Fighting on
   * before choosing could be for nothing.
   */
  const isConflictShown = isLoaded && !isLocked && isConflictAsked;
  // Once a game is picked, on with it: not back to the account.
  if (isConflictShown && isAccountOpen) setIsAccountOpen(false);
  /**
   * Suggest signing in (0.54.0): once after training, at Corporal and at
   * Sergeant, on the title with nothing else to say.
   */
  const milestone = milestoneOf(save);
  /** A save from before 0.63.0 is asked once, on the title. */
  const isPilotAsked =
    isTitleClear &&
    isWritable &&
    !match &&
    !isFreshStartShown &&
    !unlockShown &&
    !notice &&
    save.pilot === null &&
    save.career.first !== null;
  /**
   * The salt (0.69.0): a save that found its Walker in the old field is told
   * where it really came from, once, on the title.
   */
  const isOriginRetold =
    isTitleClear &&
    isWritable &&
    !isOriginReplay &&
    !isFreshStartShown &&
    !unlockShown &&
    !notice &&
    !isPilotAsked &&
    shouldRetellOrigin(save);
  /** The opening is up (0.87.0): it has its own score, so the synth's stops. */
  const isFilmOn = !isLocked && (isFieldOn || isOriginRetold || isOriginReplay);
  useHardpointSound(
    !isLoaded || isLocked || isFilmOn
      ? null
      : screen === "puzzle"
        ? scoreForPuzzle(
            puzzleBoard,
            puzzleById(puzzleId).foe,
            activeFaction(save)
          )
        : scoreFor(isInBattle ? match : null, activeFaction(save), {
            isArrival: isInBattle && isEntranceOn,
          }),
    save.settings.isChatterOn
  );
  const isInviteShown =
    !isPilotAsked &&
    !isOriginRetold &&
    isTitleClear &&
    isWritable &&
    !match &&
    !isFreshStartShown &&
    !unlockShown &&
    !notice &&
    account.isReady &&
    !account.account &&
    !account.request &&
    milestone > account.invited;
  const isEntranceShown = isInBattle && isEntranceOn;
  /**
   * The guide opens only when asked (0.24.1): the pause menu or
   * the gear. It never opens by itself.
   */
  const isHowToShown = isHowToOpen;
  /** Under the guide it waits: closing the guide comes back to it. */
  const isPauseShown =
    isInBattle && !isLocked && isPauseOpen && !isHowToShown && !isConflictShown;
  const handleResume = useCallback(() => setIsPauseOpen(false), []);

  const handleCloseHowTo = useCallback(() => {
    setIsHowToOpen(false);
    const current = currentHardpointSave();
    if (!current.settings.seenHowTo) {
      commit({
        ...current,
        settings: { ...current.settings, seenHowTo: true },
      });
    }
  }, [commit]);

  const toggleSetting = useCallback(
    (key: "isQuickEnemy" | "isChatterOn") => {
      const current = currentHardpointSave();
      commit({
        ...current,
        settings: { ...current.settings, [key]: !current.settings[key] },
      });
    },
    [commit]
  );

  const openSetup = useCallback(() => setScreen("setup"), []);
  const openRanked = useCallback(() => setScreen("ranked"), []);
  const openDuels = useCallback(() => {
    setScreen("duels");
    wantFoe(duelRank(currentHardpointSave()));
  }, []);

  const openDecks = useCallback((back: DecksBack) => {
    setDecksBack(back);
    setScreen("decks");
  }, []);

  const handleSelectDeck = useCallback(
    (ref: DeckRef) => {
      commit({ ...currentHardpointSave(), selectedDeck: ref });
    },
    [commit]
  );

  /** First launch: the faction you picked is yours. */
  const handlePickFaction = useCallback(
    (faction: FactionId) => {
      const current = currentHardpointSave();
      if (current.career.first) return;
      commit(withFirstFaction(current, faction, mulberry32(randomSeed())));
    },
    [commit]
  );

  /**
   * The recruiting scene is done: it never shows again. Joining (0.23.2)
   * also picks the new faction's starter, so ranked plays it next.
   */
  const handleRecruitDone = useCallback(
    (recruit: FactionId, isJoining: boolean) => {
      const current = currentHardpointSave();
      // Once per scene: Enter on the focused button also clicks it.
      if (current.career.recruits[0] !== recruit) return;
      commit({
        ...current,
        selectedDeck:
          isJoining && current.career.unlocked.includes(recruit)
            ? recruit
            : current.selectedDeck,
        career: {
          ...current.career,
          recruits: current.career.recruits.slice(1),
        },
      });
    },
    [commit]
  );

  const openTree = useCallback((faction: FactionId, back: TreeBack) => {
    setTreeFaction(faction);
    setTreeBack(back);
    setScreen("tree");
  }, []);

  /** Spends Scrap on a faction's card or look (refused when it can't be). */
  const handleBuy = useCallback(
    (faction: FactionId, id: OwnedId) => {
      const current = currentHardpointSave();
      const bought = buyItem(current, faction, id);
      if (!bought) return;
      const next = { ...current, ...bought };
      if (commit(next)) noteMedals(current, next);
    },
    [commit, noteMedals]
  );

  const handleEquip = useCallback(
    (faction: FactionId, kind: ColourKind, id: ColourId | null) => {
      const current = currentHardpointSave();
      // A tree Colour worn takes off the prestige one of its kind.
      const prestige =
        id !== null && (kind === "paint" || kind === "trim")
          ? wearPrestige(current.prestige, faction, kind, null)
          : current.prestige;
      commit({
        ...current,
        trees: equipColour(current.trees, faction, kind, id),
        prestige,
      });
    },
    [commit]
  );

  /** Spends Scrap on a prestige Colour (refused when it can't be bought). */
  const handleBuyPrestige = useCallback(
    (faction: FactionId, id: PrestigeId) => {
      const current = currentHardpointSave();
      const bought = buyPrestige(
        current.career,
        current.scrap,
        current.seasons.marks,
        current.prestige,
        faction,
        id
      );
      if (!bought) return;
      const next = { ...current, ...bought };
      if (commit(next)) noteMedals(current, next);
    },
    [commit, noteMedals]
  );

  /** Wears a prestige Colour over the tree's (or takes it off). */
  const handleWearPrestige = useCallback(
    (faction: FactionId, kind: PrestigeKind, id: PrestigeId | null) => {
      const current = currentHardpointSave();
      const prestige = wearPrestige(current.prestige, faction, kind, id);
      if (prestige === current.prestige) return;
      commit({
        ...current,
        prestige,
        trees:
          id === null
            ? current.trees
            : equipColour(current.trees, faction, kind, null),
      });
    },
    [commit]
  );

  /** The season-end scene is done: it never shows again. */
  const handleSeasonSeen = useCallback(() => {
    const current = currentHardpointSave();
    const record = unseenSeason(current.seasons);
    commit({ ...current, seasons: markSeen(current.seasons) });
    if (record) noteMedals(beforeMarks(current, record), current);
  }, [commit, noteMedals]);

  // Before seasons open, a season that ended is marked seen quietly, so
  // its scene never shows later for a season you weren't shown.
  useEffect(() => {
    if (isLoaded && !isLocked && isOffBattle && unseen && !hasSeasons) {
      const current = currentHardpointSave();
      commit({ ...current, seasons: markSeen(current.seasons) });
    }
  }, [commit, hasSeasons, isLoaded, isLocked, isOffBattle, unseen]);

  /** An unlock card's "Got it": it never shows again. */
  const handleUnlockSeen = useCallback(
    (id: UnlockId) => {
      const current = currentHardpointSave();
      if (current.unlocksSeen.includes(id)) return;
      commit({ ...current, unlocksSeen: [...current.unlocksSeen, id] });
    },
    [commit]
  );

  /** Keep my progress: no fresh-start offer until the next change. */
  const handleKeepProgress = useCallback(() => {
    const current = currentHardpointSave();
    commit({ ...current, declinedRev: EARLY_GAME_REV });
  }, [commit]);

  /**
   * Start over, confirmed: an empty save, as a first launch would have
   * (any battle in progress is dropped), and back to the title. A tab that
   * may not write (another one plays) changes nothing: `commit` refuses.
   */
  const handleStartOver = useCallback(() => {
    setIsConfirmingStartOver(false);
    setIsSettingsOpen(false);
    setIsEntranceOn(false);
    setPathView(null);
    setRebuilt(null);
    setTrophyCard(null);
    setNewMedals([]);
    setLastOpponent(null);
    noteStartedOver();
    commit(emptySave());
    startDuelsOver();
    setScreen("title");
  }, [commit]);

  /** Opens a deck slot in the builder, with `copy` in it if given. */
  const openEditor = useCallback((slot: number, copy?: DeckSlot) => {
    setEditing(slot);
    setDraft(copy ?? null);
    setScreen("edit");
  }, []);

  /** Saves the deck being edited; `isUsed` makes it the one you play with. */
  const handleSaveDeck = useCallback(
    (deck: DeckSlot, isUsed: boolean) => {
      const current = currentHardpointSave();
      commit({
        ...current,
        decks: current.decks.map((d, i) => (i === editing ? deck : d)),
        selectedDeck: isUsed ? editing : current.selectedDeck,
      });
      setScreen("decks");
    },
    [commit, editing]
  );

  /**
   * Starts a battle: your selected deck against `commander`, entrance
   * first. Refused while a battle is in progress (a double tap, or a
   * picker left open in another tab): the battle in progress shows instead,
   * so a match is never thrown away. Only the test hooks may replace one.
   */
  const startBattle = useCallback(
    (commander: CommanderId, options: StartOptions = {}) => {
      const {
        seed = randomSeed(),
        slot,
        deck: deckOverride,
        faction: factionOverride,
        mode = "practice",
        foe,
        isReplacing = false,
      } = options;
      const current = currentHardpointSave();
      if (current.match && !isReplacing) {
        setScreen("battle");
        return false;
      }
      const at = slot ?? current.selectedDeck;
      const choice = choiceOf(
        current.decks,
        current.career,
        at,
        ownedArsenals(current.trees)
      );
      const deck = deckOverride ?? (choice?.isReady ? choice.cards : null);
      const faction = factionOverride ?? choice?.faction ?? "brass";
      if (!deck) return false;
      commit({
        ...current,
        selectedDeck: at,
        match: withTurns(
          startMatch(seed, commander, at, deck, faction, mode, foe)
        ),
      });
      setLastOpponent(commander);
      setBattleKey((k) => k + 1);
      setScreen("battle");
      return true;
    },
    [commit]
  );

  const handleFight = useCallback(
    (commander: CommanderId) => {
      if (startBattle(commander)) setIsEntranceOn(true);
    },
    [startBattle]
  );

  /**
   * A duel (0.48.0): your ranked deck against `foe`'s, entrance first.
   * Refused, like any battle, while another is in progress.
   */
  const startDuel = useCallback(
    (foe: DuelFoe, seed = randomSeed()) => {
      const current = currentHardpointSave();
      if (current.match) {
        setScreen("battle");
        return false;
      }
      const choice = readyDeck(current);
      if (!choice) return false;
      const match = duelMatch(
        seed,
        choice.ref,
        choice.cards,
        choice.faction,
        foe
      );
      beginDuel(match.battle.seed, foe);
      commit({ ...current, match });
      setBattleKey((k) => k + 1);
      setIsEntranceOn(true);
      setScreen("battle");
      return true;
    },
    [commit]
  );

  /** Ranked: the next opponent, as sharp as your rank, entrance first. */
  const handleRankedFight = useCallback(() => {
    const { id, foe } = rankedFoe(currentHardpointSave());
    if (startBattle(id, { mode: "ranked", foe })) {
      setIsEntranceOn(true);
    }
  }, [startBattle]);

  /**
   * Starts the next fight of training as your first faction, its title card
   * first (`isCard`), or any other (`index`, `stage`: test hooks). Refused
   * while another battle is in progress, like any battle, unless
   * `isReplacing`.
   */
  const startDrill = useCallback(
    ({
      index,
      stage,
      isCard = true,
      isReplacing = false,
      seed = randomSeed(),
    }: DrillOptions = {}) => {
      const current = currentHardpointSave();
      if (current.match && !isReplacing) {
        setScreen("battle");
        return false;
      }
      const faction = current.career.first;
      if (!faction) return false;
      const { drills } = current;
      const at = Math.max(
        0,
        Math.min(DRILL_COUNT - 1, Math.floor(index ?? nextDrill(drills)))
      );
      const isNext = at === drills.cleared;
      const fight = stage ?? (isNext ? drills.stage : "problem");
      const next = drillMatch(seed, at, faction, {
        stage: fight,
        salvage: drills.salvage,
        losses: isNext && fight === drills.stage ? drills.losses : 0,
      });
      commit({ ...current, match: withTurns(next) });
      setBattleKey((k) => k + 1);
      setIsEntranceOn(isCard);
      setScreen("battle");
      return true;
    },
    [commit]
  );

  /** Training goes on: the wreckage, if it lies open, or the next fight. */
  const continueTraining = useCallback(() => {
    if (currentHardpointSave().drills.isPicking) setScreen("salvage");
    else startDrill();
  }, [startDrill]);

  /** A card bolted on: straight into the fight it is for. */
  const handleSalvage = useCallback(
    (card: CardId) => {
      const current = currentHardpointSave();
      commit({ ...current, drills: withSalvage(current.drills, card) });
      startDrill();
    },
    [commit, startDrill]
  );

  /**
   * The title's Play (0.24.0): a new player finds their Walker (0.29.0),
   * chooses a faction (0.44.0) and goes into the next lesson. Once training is
   * over it goes straight to the next ranked matchup with your deck
   * (0.32.0): two taps and you're fighting. The rank screen, where a deck
   * is chosen, is a tap on your rank; Play goes there too when your deck
   * can't play, to say why (0.61.0: it never swaps another one in).
   */
  const handlePlay = useCallback(() => {
    const before = currentHardpointSave();
    if (before.match) {
      setScreen("battle");
      return;
    }
    // A new player picks who climbs in before finding the Walker.
    if (!before.pilot && !before.career.first) {
      setIsPilotPickOn(true);
      return;
    }
    if (!before.career.first) {
      setIsFieldOn(true);
      return;
    }
    const current = currentHardpointSave();
    if (!isTrainingOver(current.drills)) {
      continueTraining();
      return;
    }
    const { id, foe } = rankedFoe(current);
    if (startBattle(id, { mode: "ranked", foe })) {
      setIsEntranceOn(true);
    } else {
      openRanked();
    }
  }, [openRanked, startBattle, continueTraining]);

  /** Climbed in: who you fight for comes next (0.44.0). */
  const handleFieldDone = useCallback(() => {
    setIsFieldOn(false);
    const told = currentHardpointSave();
    if (told.origin < ORIGIN_REV) commit({ ...told, origin: ORIGIN_REV });
    if (currentHardpointSave().career.first) continueTraining();
    else setIsPickOn(true);
  }, [commit, continueTraining]);

  /** The salt, told again (on the title once, or from the Hangar). */
  const handleOriginDone = useCallback(() => {
    setIsOriginReplay(false);
    const told = currentHardpointSave();
    if (told.origin < ORIGIN_REV) commit({ ...told, origin: ORIGIN_REV });
  }, [commit]);

  /** Who climbs in is picked (0.63.0): on with what Play was doing. */
  const handlePickPilot = useCallback(
    (pilot: PilotBody) => {
      setIsPilotPickOn(false);
      commit({ ...currentHardpointSave(), pilot });
      handlePlay();
    },
    [commit, handlePlay]
  );

  /** Fly as her or him, from the Hangar. */
  const handleChangePilot = useCallback(
    (pilot: PilotBody) => {
      const current = currentHardpointSave();
      if (current.pilot === pilot) return;
      commit({ ...current, pilot });
    },
    [commit]
  );

  /** Your first decision is made: straight into the first lesson. */
  const handleFirstFaction = useCallback(
    (faction: FactionId) => {
      setIsPickOn(false);
      handlePickFaction(faction);
      continueTraining();
    },
    [handlePickFaction, continueTraining]
  );

  /**
   * Sets up the path for a battle that took `before` to `after` (a
   * training fight, or a ranked battle on `outcome`'s ladder).
   */
  const showPath = useCallback(
    (
      before: SaveData,
      after: SaveData,
      isWin: boolean,
      result: {
        drill?: PlayedDrill;
        outcome?: CareerOutcome;
        scrap?: ScrapGain | null;
        rewards?: Rewards;
      }
    ) => {
      const faction = result.outcome?.faction;
      const had = earnedUnlocks(before);
      setIsPathSettled(false);
      setRebuilt(rebuiltTo(before, after));
      setPathView((view) => ({
        n: (view?.n ?? 0) + 1,
        before: pathOf(before, faction),
        after: pathOf(after, faction),
        isWin,
        drill: result.drill ?? null,
        outcome: result.outcome ?? null,
        scrap: result.scrap ?? null,
        rewards: result.rewards ?? null,
        unlocked: earnedUnlocks(after).filter((id) => !had.includes(id)),
      }));
    },
    []
  );

  const handlePathSettled = useCallback(() => setIsPathSettled(true), []);

  /** Your training as it stands now, changed by `change`. */
  const setDrills = useCallback(
    (change: (drills: DrillProgress) => DrillProgress) => {
      const current = currentHardpointSave();
      commit({ ...current, drills: change(current.drills) });
    },
    [commit]
  );

  /**
   * A training fight is over: it moves you along (Graduation won shows the
   * scene); nothing else is counted anywhere. Where to go next.
   */
  const finishDrill = useCallback(
    (isWin: boolean): Screen => {
      const current = currentHardpointSave();
      const index = current.match?.drill ?? 0;
      const stage = current.match?.stage ?? "problem";
      reportBattle(current, null);
      const finished = finishDrillMatch(current, isWin);
      commit(finished.save);
      setGraduationScrap(finished.scrap);
      setIsEntranceOn(false);
      // The wreckage first; the path comes after the fight it is for.
      if (finished.save.drills.isPicking) return "salvage";
      const { first } = current.career;
      showPath(current, finished.save, isWin, {
        drill: {
          index,
          stage,
          worn: !isWin && first ? wornFight(finished.save.drills, first) : null,
        },
      });
      // The path (0.25.0): Next battle starts the next one. Graduation won
      // has its scene first.
      return isWin && index === DRILL_COUNT - 1 ? "graduated" : "path";
    },
    [commit, showPath]
  );

  /** A lost fight of training, again at once: the loss still counts. */
  const handleDrillAgain = useCallback(() => {
    const current = currentHardpointSave().match;
    if (current?.mode !== "drill" || current.battle.winner !== "enemy") return;
    finishDrill(false);
    startDrill({ isCard: false });
  }, [finishDrill, startDrill]);

  /**
   * A deck picked at the matchup (0.82.0): the battle is dealt again with
   * it, from the same seed, and it becomes your selected deck. Ranked may
   * bring another opponent (your rank on the new deck's ladder). When it
   * can't change, the sheet stays open and says why.
   */
  const handleMatchupDeck = useCallback(
    (ref: DeckRef) => {
      const current = currentHardpointSave();
      if (current.match?.slot === ref) {
        setIsDeckSheetOn(false);
        return;
      }
      const next = withMatchupDeck(
        current,
        ref,
        duelFoeOf(current.match, currentDuels())
      );
      if (!next?.match) {
        setDeckRefusal(
          canChangeDeck(current.match)
            ? "That deck can't play yet."
            : "The battle has started, so the deck can't change now."
        );
        return;
      }
      if (!commit(next)) {
        setDeckRefusal(
          "Hardpoint is open in another tab, so the deck didn't change here."
        );
        return;
      }
      setIsDeckSheetOn(false);
      if (next.match.mode === "ranked") setLastOpponent(next.match.commander);
      setDeckSwaps((n) => n + 1);
    },
    [commit]
  );

  const openDeckSheet = useCallback(() => {
    setDeckRefusal(null);
    setIsDeckSheetOn(true);
  }, []);

  /** Leaves the matchup without fighting: nothing is counted. */
  const handleEntranceBack = useCallback(() => {
    const current = currentHardpointSave();
    const isPractice = current.match?.mode === "practice";
    const isDuel = duelFoeOf(current.match, currentDuels()) !== null;
    if (isDuel) cancelDuel();
    if (current.match) commit({ ...current, match: null });
    setIsDeckSheetOn(false);
    setIsEntranceOn(false);
    setScreen(
      isDuel
        ? "duels"
        : isPractice
          ? "setup"
          : current.match?.mode === "draft"
            ? "scrapyard"
            : "title"
    );
  }, [commit]);

  /** Names your Walker (0.42.0); "" goes back to Old Thunder. */
  const handleRename = useCallback(
    (name: string) => {
      const walkerName = cleanWalkerName(name);
      const current = currentHardpointSave();
      if (current.walkerName === walkerName) return;
      commit({ ...current, walkerName });
    },
    [commit]
  );

  const openPuzzles = useCallback(() => {
    setJustSolved(null);
    setScreen("puzzles");
  }, []);

  const startPuzzle = useCallback((id: string) => {
    setJustSolved(null);
    setPuzzleBoard(null);
    setPuzzleId(id);
    setHasPlayedPuzzle(true);
    setScreen("puzzle");
  }, []);

  /** Solved: kept from the last blow on, whatever happens to the scene. */
  const handlePuzzleSolved = useCallback(
    (id: string) => {
      const current = currentHardpointSave();
      if (current.puzzles.includes(id)) return;
      setJustSolved(id);
      const next = { ...current, puzzles: [...current.puzzles, id] };
      if (commit(next)) noteMedals(current, next);
    },
    [commit, noteMedals]
  );

  const handlePuzzleState = useCallback((state: BattleState) => {
    puzzleNow.current = state;
    setPuzzleBoard((was) => (sameScoreBoard(was, state) ? was : state));
  }, []);

  /**
   * The Scrapyard (0.90.0): a run's steps, each one write. Its battle is
   * refused, like any, while another is in progress (that one shows).
   */
  const handleDraftStart = useCallback(
    (faction: FactionId) => {
      commit(startRun(currentHardpointSave(), faction, randomSeed()));
    },
    [commit]
  );

  const handleDraftTake = useCallback(
    (card: CardId, at: number) => {
      commit(takeCard(currentHardpointSave(), card, at));
    },
    [commit]
  );

  const handleDraftRetire = useCallback(() => {
    commit(retireRun(currentHardpointSave()));
  }, [commit]);

  const handleDraftDone = useCallback(() => {
    commit(seenResult(currentHardpointSave()));
  }, [commit]);

  const startDraftBattle = useCallback(
    (isCard = true, isReplacing = false) => {
      const current = currentHardpointSave();
      if (current.match && !isReplacing) {
        setScreen("battle");
        return false;
      }
      const next = current.draft.run && draftMatch(current.draft.run);
      // Another tab may hold the save: then nothing starts here.
      if (!next || !commit({ ...current, match: withTurns(next) })) {
        return false;
      }
      setBattleKey((k) => k + 1);
      setIsEntranceOn(isCard);
      setScreen("battle");
      return true;
    },
    [commit]
  );

  /**
   * A Scrapyard battle is over: the run counts it (and pays, if that ends
   * it), in one write with the battle's end. Back to the Scrapyard.
   */
  const finishDraft = useCallback(
    (isWin: boolean): Screen => {
      const current = currentHardpointSave();
      reportBattle(current, null);
      const next = finishDraftMatch(current, isWin);
      if (commit(next)) noteMedals(current, next);
      setIsEntranceOn(false);
      return "scrapyard";
    },
    [commit, noteMedals]
  );

  const handleSkipTraining = useCallback(() => {
    setIsConfirmingSkip(false);
    setDrills((drills) => ({ ...drills, skipped: true }));
    setScreen("title");
  }, [setDrills]);

  /**
   * The battle in progress is over: the result is recorded, then the
   * result card (ranked) or the practice picker.
   */
  const endMatch = useCallback(
    (isWin: boolean, isGivenUp = false) => {
      const current = currentHardpointSave();
      if (!current.match) return;
      setLastOpponent(current.match.commander);
      reportBattle(current, duelFoeOf(current.match, currentDuels()));
      const finished = finishMatch(current, isWin, { isGivenUp });
      // Contracts just opened (a first Private) are dealt at once.
      commit(catchUpContracts(finished.save, hardpointNow()));
      setIsEntranceOn(false);
      const won = trophyWon(current.vs, finished.save.vs);
      if (won) setTrophyCard(won);
      if (finished.outcome) {
        showPath(current, finished.save, isWin, {
          outcome: finished.outcome,
          scrap: finished.scrap,
          // Rewards for the debrief: on `pathView.rewards`.
          rewards: finished.rewards,
        });
      } else {
        // Practice has no debrief, but it can finish the set of commanders.
        noteMedals(current, finished.save);
      }
      return finished.outcome;
    },
    [commit, noteMedals, showPath]
  );

  /**
   * The battle in progress was a duel: it is recorded. False if it wasn't.
   * Rewards for the debrief go with it to the duel store's `last.rewards`.
   */
  const finishIfDuel = useCallback(
    (isWin: boolean, isGivenUp = false): boolean => {
      const now = hardpointNow();
      const before = currentHardpointSave();
      const foe = duelFoeOf(before.match, currentDuels());
      const done = finishDuel(before, currentDuels(), isWin, now, {
        isGivenUp,
      });
      if (!done) return false;
      reportBattle(before, foe);
      commit(catchUpContracts(done.save, now));
      endDuel(done);
      setIsEntranceOn(false);
      return true;
    },
    [commit]
  );

  const handleBattleState = useCallback(
    (battle: BattleState) => {
      const current = currentHardpointSave();
      if (!current.match) return;
      // Quiet: the board shows its own moves. Its end is news out here too
      // (is there a turn to try again?).
      commit(
        { ...current, match: withBattle(current.match, battle) },
        battle.winner === null
      );
    },
    [commit]
  );

  /** What ended the battle, kept with it: the commander will remember. */
  const handleBlow = useCallback(
    (blow: Blow) => {
      const current = currentHardpointSave();
      if (!current.match) return;
      commit({ ...current, match: { ...current.match, blow } }, true);
    },
    [commit]
  );

  /** Your chains and the hits you took, kept with the battle. */
  const handleLog = useCallback(
    (log: BattleLog) => {
      const current = currentHardpointSave();
      if (!current.match) return;
      commit({ ...current, match: { ...current.match, log } }, true);
    },
    [commit]
  );

  /** Ends the battle in progress either way, and goes where it leads. */
  const endBattle = useCallback(
    (isWin: boolean) => {
      const current = currentHardpointSave().match;
      if (!current) {
        setScreen("title");
        return;
      }
      if (current.mode === "drill") {
        setScreen(finishDrill(isWin));
        return;
      }
      if (current.mode === "draft") {
        setScreen(finishDraft(isWin));
        return;
      }
      if (finishIfDuel(isWin)) {
        openDuels();
        return;
      }
      setScreen(endMatch(isWin) ? "path" : "setup");
    },
    [endMatch, finishDraft, finishDrill, finishIfDuel, openDuels]
  );

  /** Practice: the result counts, then the same commander again. */
  const handleRematch = useCallback(() => {
    const current = currentHardpointSave().match;
    if (current?.mode !== "practice" || !current.battle.winner) return;
    const isWin = current.battle.winner === "player";
    const foe = duelFoeOf(current, currentDuels());
    if (foe && finishIfDuel(isWin)) {
      if (!startDuel(foe)) openDuels();
      return;
    }
    endMatch(isWin);
    if (!startBattle(current.commander)) setScreen("setup");
  }, [endMatch, finishIfDuel, openDuels, startBattle, startDuel]);

  /** Out of a ranked win without the path: on to the next, or the title. */
  const handleNextFight = useCallback(() => {
    endMatch(true);
    handlePlay();
  }, [endMatch, handlePlay]);

  const handleWinToMenu = useCallback(() => {
    endMatch(true);
    setScreen("title");
  }, [endMatch]);

  const handleBattleDone = useCallback(
    (battle: BattleState) => endBattle(battle.winner === "player"),
    [endBattle]
  );

  /**
   * Giving up (in the battle, or Forfeit on the title after a reload)
   * counts as a loss, paying no Scrap (0.23.2); a battle already won or
   * lost counts as it ended. Ranked shows what it did to your rank, a
   * training fight goes back to training, Practice to the title.
   */
  const handleForfeit = useCallback(() => {
    setIsConfirmingForfeit(false);
    const current = currentHardpointSave();
    if (!current.match) return;
    const { winner } = current.match.battle;
    const isWin = winner === "player";
    if (current.match.mode === "drill") {
      setScreen(finishDrill(isWin));
      return;
    }
    // Given up in the Scrapyard: a loss on the run.
    if (current.match.mode === "draft") {
      setScreen(finishDraft(isWin));
      return;
    }
    if (finishIfDuel(isWin, winner === null)) {
      openDuels();
      return;
    }
    const result = endMatch(isWin, winner === null);
    setScreen(result ? "path" : "title");
  }, [endMatch, finishDraft, finishDrill, finishIfDuel, openDuels]);

  /**
   * Try that turn again (0.49.0): a lost training or practice battle goes
   * back to the start of the turn that cost you the most. The loss was
   * never counted: that happens when you leave the board. Never a duel
   * (0.80.0): its service and contracts count each turn once.
   */
  const handleRetryTurn = useCallback(() => {
    const current = currentHardpointSave();
    if (duelFoeOf(current.match, currentDuels())) return;
    const again = current.match && retryTurn(current.match);
    if (!again) return;
    commit({ ...current, match: again });
    setIsEntranceOn(false);
    setBattleKey((k) => k + 1);
  }, [commit]);

  /**
   * Swaps the daily contract `id` for another (0.80.0), once per UTC day.
   * False when it can't be swapped now.
   */
  const handleSwapContract = useCallback(
    (id: string): boolean => {
      const current = currentHardpointSave();
      const next = swapContract(current, id, hardpointNow());
      if (next === current) return false;
      commit(next);
      return true;
    },
    [commit]
  );

  /** Test hooks: swaps the battle in progress and remounts the board. */
  const replaceMatch = useCallback(
    (next: Match) => {
      setIsEntranceOn(false);
      // A new battle would say the last forced line again.
      setForcedLine(null);
      setBattleKey((k) => k + 1);
      commit({ ...currentHardpointSave(), match: next });
      setScreen("battle");
    },
    [commit]
  );

  /** Duels as they stand (test hooks only). */
  const duelNow = useRef(duel);
  useEffect(() => {
    duelNow.current = duel;
  }, [duel]);

  useEffect(
    () =>
      createTestHooks("__hardpoint", {
        getSave: () => currentHardpointSave(),
        getState: () => currentHardpointSave().match?.battle ?? null,
        /**
         * Starts a battle from a fixed seed (no entrance): deck slot `slot`
         * (the selected one by default), or `deck` as given (any cards) as
         * `faction` (the slot's by default). Replaces any battle in
         * progress.
         */
        startBattle: (
          seed: number,
          commander: CommanderId = "brix",
          slot?: DeckRef,
          deck?: CardId[],
          faction?: FactionId
        ) => {
          setIsEntranceOn(false);
          return startBattle(commander, {
            seed,
            slot,
            deck,
            faction,
            isReplacing: true,
          });
        },
        /** Plays `actions` for whoever's turn it is, then shows the board. */
        play: (actions: Action[]) => {
          const current = currentHardpointSave().match;
          if (!current) return;
          let battle = current.battle;
          let played = current;
          for (const action of actions) {
            battle = apply(battle, action).state;
            played = withBattle(played, battle);
          }
          replaceMatch(played);
        },
        /** The computer plays the battle to its end: its result shows. */
        finishBattle: () => {
          const current = currentHardpointSave().match;
          if (current) replaceMatch(autoplay(current));
        },
        /** The turn you had in the battle that just ended (0.99.0). */
        hadIt: () => {
          const current = currentHardpointSave().match;
          const watch = current && watchOf(current);
          return watch ? hadIt(watch) : null;
        },
        /** Shows this battle on the board as it is (a staged scene). */
        setBattle: (battle: BattleState) => {
          const current = currentHardpointSave().match;
          if (current) replaceMatch({ ...current, battle });
        },
        /**
         * Starts a ranked battle from a fixed seed against your rank's
         * commander (no entrance).
         */
        startRanked: (seed = 1) => {
          setIsEntranceOn(false);
          const { id, foe } = rankedFoe(currentHardpointSave());
          return startBattle(id, {
            seed,
            mode: "ranked",
            foe,
            isReplacing: true,
          });
        },
        /**
         * Ends the battle in progress: the path (a drill or ranked) or the
         * picker (practice).
         */
        winBattle: () => endBattle(true),
        loseBattle: () => endBattle(false),
        /**
         * Starts a fight of training from a fixed seed: lesson `index` (0
         * to 3, 4 is Graduation), its title card first unless `isCard` is
         * false. Replaces any battle in progress.
         */
        startDrill: (
          index?: number,
          seed = 1,
          isCard = true,
          stage?: LessonStage
        ) => startDrill({ index, stage, isCard, isReplacing: true, seed }),
        /** The wreckage, or the next fight: what Play does in training. */
        continueTraining: () => continueTraining(),
        /** Back to the start of the worst turn of a lost battle. */
        retryTurn: () => handleRetryTurn(),
        /** Skips training, as the training screen's Skip training does. */
        skipDrills: () => setDrills((d) => ({ ...d, skipped: true })),
        /** Sets your training progress (lessons done, stage, salvage...). */
        setDrills: (patch: Partial<DrillProgress>) =>
          setDrills((d) => ({ ...d, ...patch })),
        openDrills: () => setScreen("drills"),
        openHangar: () => setScreen("hangar"),
        /** Your service file (0.101.0). */
        openFile: () => setScreen("file"),
        /** What you call your Walker. */
        nameWalker: (name: string) => handleRename(name),
        /** The card of a trophy just won, over the title. */
        showTrophy: (id: CommanderId = "brix") => {
          setScreen("title");
          setTrophyCard(id);
        },
        openDuels: () => openDuels(),
        /** Fights whoever is up next in Duels, from a fixed seed. */
        startDuel: (seed = 1) => {
          const { foe } = duelNow.current;
          return foe ? startDuel(foe, seed) : false;
        },
        getDuels: () => duelNow.current,
        /**
         * Points Duels at another service (the Firestore emulator), as the
         * anonymous player `uid` with the token given.
         */
        useDuelServer: (baseUrl: string, uid: string, idToken: string) => {
          const deps: DuelDeps = {
            baseUrl,
            config: {
              apiKey: "emulator",
              authDomain: "localhost",
              projectId: "demo-gentryriggen",
              appId: "emulator",
            },
            fetchImpl: (...args) => fetch(...args),
            getSession: async () => ({ uid, idToken }),
            getAppCheckHeaders: async () => ({}),
          };
          setDuelDeps(deps);
        },
        /** Lets the account reach the service (a test answers for it). */
        useAccountServer: (patch: AccountDeps = {}) =>
          setAccountDeps({
            fetchImpl: (...args) => fetch(...args),
            getAppCheckHeaders: async () => ({}),
            ...patch,
          }),
        /** The Scrapyard (0.90.0). */
        openScrapyard: () => setScreen("scrapyard"),
        getDraft: () => currentHardpointSave().draft,
        /** Starts a run of `faction` (your first by default) from `seed`. */
        startDraftRun: (faction?: FactionId, seed = 1) => {
          const current = currentHardpointSave();
          const f = faction ?? current.career.first ?? "brass";
          commit(startRun(current, f, seed));
          setScreen("scrapyard");
          return currentHardpointSave().draft.run;
        },
        /** Takes the first card offered, `count` times (all picks by default). */
        draftCards: (count = Infinity) => {
          let current = currentHardpointSave();
          for (let i = 0; i < count && current.draft.run; i += 1) {
            const offer = offerFor(current.draft.run);
            if (offer.length === 0) break;
            current = takeCard(
              current,
              offer[0],
              current.draft.run.picks.length
            );
          }
          commit(current);
          return current.draft.run;
        },
        /** The run's next battle at once (no entrance), replacing any. */
        startDraftBattle: () => startDraftBattle(false, true),
        openPuzzles: () => openPuzzles(),
        startPuzzle: (id: string) => {
          if (isPuzzleId(id)) startPuzzle(id);
        },
        getPuzzle: () => puzzleNow.current,
        /** The puzzles solved (replaces these). */
        setPuzzles: (ids: string[]) =>
          commit({
            ...currentHardpointSave(),
            puzzles: ids.filter(isPuzzleId),
          }),
        /**
         * Puts you anywhere on a faction's ladder (the one you play now by
         * default).
         */
        setRanked: (patch: Partial<RankedState>, faction?: FactionId) => {
          const current = currentHardpointSave();
          const f = faction ?? activeFaction(current);
          const ladder = current.career.ladders[f];
          const rank = clampRank(patch.rank ?? ladder.rank);
          commit({
            ...current,
            seasons: notePeak(current.seasons, f, rank),
            career: {
              ...current.career,
              ladders: {
                ...current.career.ladders,
                [f]: {
                  ...ladder,
                  ...patch,
                  rank,
                  bestRank: Math.max(ladder.bestRank, rank),
                },
              },
            },
          });
        },
        /**
         * Sets the season clock to `ms` (it keeps ticking from there) and
         * applies a season that has ended.
         */
        setNow: (ms: number) => {
          setHardpointNow(ms);
          catchUpHardpointSeason();
        },
        /** Jumps the clock to the next season's first hour: the season ends. */
        endSeason: () => {
          const { current } = currentHardpointSave().seasons;
          setHardpointNow(seasonStartMs(current + 1) + 60 * 60 * 1000);
          catchUpHardpointSeason();
          return currentHardpointSave().seasons;
        },
        /** Changes the season state (marks, the Hall...). */
        setSeasons: (patch: Partial<SeasonState>) => {
          const current = currentHardpointSave();
          commit({ ...current, seasons: { ...current.seasons, ...patch } });
        },
        /** Changes your career (unlocked factions, the bag...). */
        setCareer: (patch: Partial<Career>) => {
          const current = currentHardpointSave();
          commit({ ...current, career: { ...current.career, ...patch } });
        },
        /** Who you fly as (0.63.0), or not picked yet (null). */
        setPilot: (pilot: PilotBody | null) => {
          commit({ ...currentHardpointSave(), pilot });
        },
        /** First launch: picks `faction` (no Play needed). */
        /** Found your Walker (the salt told) and picked who you fight for. */
        pickFaction: (faction: FactionId) => {
          const told = currentHardpointSave();
          if (told.origin < ORIGIN_REV) commit({ ...told, origin: ORIGIN_REV });
          handlePickFaction(faction);
        },
        /** What the commanders remember of you (replaces these). */
        setRivals: (rivals: Rivals) => {
          const current = currentHardpointSave();
          commit({ ...current, rivals: { ...current.rivals, ...rivals } });
        },
        /** Marks these unlock cards shown (all of them by default). */
        setUnlocksSeen: (ids?: string[]) => {
          const current = currentHardpointSave();
          commit({
            ...current,
            unlocksSeen: ids
              ? [...new Set(ids.filter(isUnlockId))]
              : earnedUnlocks(current),
          });
        },
        /** The early-game revisions the save started under and declined. */
        setStartedRev: (startedRev: number, declinedRev = 0) => {
          commit({ ...currentHardpointSave(), startedRev, declinedRev });
        },
        /** The scene of your Walker reaching `stage`, over the title. */
        showRebuilt: (stage: WalkerStageId = "armoured") => {
          setScreen("title");
          setRebuilt(stage);
        },
        openSettings: () => setIsSettingsOpen(true),
        /** Opens a faction's starter deck, read-only. */
        viewStarter: (faction: FactionId) => {
          setViewing(faction);
          setScreen("starter");
        },
        openRanked: () => openRanked(),
        /** Opens Upgrades (on your first faction by default). */
        openTree: (faction?: FactionId) =>
          openTree(
            faction ?? currentHardpointSave().career.first ?? "brass",
            "ranked"
          ),
        /** Sets your Scrap. */
        setScrap: (scrap: number) =>
          commit({ ...currentHardpointSave(), scrap }),
        /** Your contracts and your cards' service (0.80.0). */
        getContracts: () => currentHardpointSave().contracts,
        getService: () => currentHardpointSave().service,
        /** Where saving for offline play stands (0.85.0). */
        getOffline: () => offlineState(),
        /** Changes your contracts (dailies, weekly, when they were dealt). */
        setContracts: (patch: Partial<ContractsState>) => {
          const current = currentHardpointSave();
          commit({
            ...current,
            contracts: parseContracts({ ...current.contracts, ...patch }),
          });
        },
        /** Deals contracts as if never dealt (they must be unlocked). */
        grantContracts: () => {
          const current = currentHardpointSave();
          commit(
            catchUpContracts(
              { ...current, contracts: NO_CONTRACTS },
              hardpointNow()
            )
          );
          return currentHardpointSave().contracts;
        },
        /** Opens the Contracts screen (0.80.0). */
        openContracts: () => setScreen("contracts"),
        /** Swaps a daily, as the Contracts screen's Swap does. */
        swapContract: (id: string) => handleSwapContract(id),
        /** Sets your cards' service (replaces it). */
        setService: (service: ServiceRecords) =>
          commit({ ...currentHardpointSave(), service: parseService(service) }),
        /** The commander's entrance (starting a battle if need be). */
        showEntrance: (commander: CommanderId = "brix") => {
          if (!currentHardpointSave().match) {
            startBattle(commander, { seed: 1 });
          }
          setScreen("battle");
          setIsEntranceOn(true);
        },
        /** The commander says a line for `trigger` now. */
        say: (trigger: Trigger = "idle") =>
          setForcedLine((f) => ({ trigger, n: (f?.n ?? 0) + 1 })),
        /** Their Walker at 0: the blast and the defeat scene. */
        defeatScene: () => {
          const current = currentHardpointSave().match;
          if (current) replaceMatch(endedMatch(current, "player"));
        },
        /** The next Walker to fall goes down this way (0.53.0). */
        setFall: (id: FallId | null) => forceFall(id),
        setWreck: (id: WreckId | null) => forceWreck(id),
        setEntries: (next: Arrivals | null) => forceEntries(next),
        /** The showdown's next pilot way (0.80.4), whoever they are. */
        setPilotWay: (next: PilotWay | null) => forcePilotWay(next),
        /** Your Walker at 0: they gloat. */
        gloatScene: () => {
          const current = currentHardpointSave().match;
          if (current) replaceMatch(endedMatch(current, "enemy"));
        },
        openSetup: () => openSetup(),
        openDecks: () => openDecks("title"),
        editDeck: (slot = 0) => openEditor(slot),
        openHowTo: () => setIsHowToOpen(true),
        showPortraits: () => setIsGalleryOpen(true),
        /** Every card of every faction, its back and its leader. */
        showCardGallery: () => setIsCardGalleryOpen(true),
      }),
    [
      commit,
      endBattle,
      handleSwapContract,
      endMatch,
      handlePickFaction,
      handleRename,
      setDrills,
      startDrill,
      startDuel,
      startDraftBattle,
      continueTraining,
      handleRetryTurn,
      openDecks,
      openDuels,
      openEditor,
      openPuzzles,
      openRanked,
      openSetup,
      openTree,
      replaceMatch,
      startBattle,
      startPuzzle,
    ]
  );

  const renderScreen = () => {
    if (screen === "battle" && match) {
      const commander = matchCommander(match);
      const pilot = duelFoe ? pilotOf(duelFoe) : null;
      const isDrill = match.mode === "drill";
      const isDraft = match.mode === "draft";
      const drillIndex = match.drill ?? 0;
      // Losing a lesson's first fight or rematch leads to its wreckage.
      const isSalvageNext =
        isDrill &&
        match.drill === save.drills.cleared &&
        drillIndex < LESSON_COUNT &&
        (match.stage === "problem" ||
          // Winning the rematch goes straight on (0.58.2).
          (match.stage === "rematch" && match.battle.winner !== "player"));
      const faction = match.battle.sides.player.faction ?? "brass";
      const ordinaryWin = ordinaryWinOf(save);
      // Your deck at the matchup (0.82.0); training's is the lessons' own.
      const arsenals = ownedArsenals(save.trees);
      const brought = isDrill
        ? null
        : isDraft
          ? {
              name: "Scrapyard deck",
              faction,
              cover: coverOf(match.decks.player, null),
            }
          : choiceOf(save.decks, save.career, match.slot, arsenals);
      const choices =
        isDrill || isDraft
          ? []
          : deckChoices(save.decks, save.career, arsenals);
      const canChange =
        canChangeDeck(match) && choices.filter((c) => c.isReady).length > 1;
      const { equipped } = save.trees[faction];
      const { worn } = save.prestige[faction];
      const hasColours = match.battle.sides.player.faction !== null;
      /** Who fights and how they look: the battle's, and its replay's. */
      const board: WatchBoard = {
        enemyName: pilot?.name ?? commander.name,
        commander: pilot ? null : commander,
        pilot,
        isQuickEnemy: save.settings.isQuickEnemy,
        colours: hasColours ? equipped : null,
        look: hasColours ? lookClass(equipped, worn) : undefined,
        paint: hasColours ? wornPaint(equipped, worn) : null,
        ownStage: walkerStage(save),
        ownName: walkerNameOf(save),
        marks: isDrill ? 0 : save.seasons.marks[faction],
        hasTells: !isDrill && !pilot,
      };
      const onWatch = watchable
        ? () => setWatching({ watch: watchable, had: null })
        : undefined;
      return (
        <>
          {/* Its result waits, as it stood, under the replay. */}
          <div className="isolate h-full w-full" inert={isWatching}>
            <Battle
              key={`${epoch}-${battleKey}-${deckSwaps}`}
              initial={match.battle}
              {...board}
              isChatterOn={save.settings.isChatterOn}
              forcedLine={forcedLine}
              doneLabel={
                isSalvageNext
                  ? "Search the wreckage"
                  : isDrill
                    ? "Continue"
                    : isDraft
                      ? "Back to the Scrapyard"
                      : match.mode === "ranked"
                        ? "See your rank"
                        : pilot
                          ? "Back to duels"
                          : "Back to battles"
              }
              onDone={handleBattleDone}
              onAgain={
                isDrill
                  ? isSalvageNext
                    ? undefined
                    : handleDrillAgain
                  : match.mode === "practice"
                    ? handleRematch
                    : undefined
              }
              isRematch={match.mode === "practice"}
              onRetryTurn={
                !pilot && turnToRetry(match) ? handleRetryTurn : undefined
              }
              retryRound={turnToRetry(match)?.round}
              isExplained={isDrill}
              isTraining={isDrill}
              modeTag={isDraft ? "Scrapyard" : undefined}
              onState={handleBattleState}
              onWatch={onWatch}
              resultNote={
                watchable && (
                  <HadItLine
                    watch={watchable}
                    deckSize={match.decks.enemy.length}
                    onTry={(had) => setWatching({ watch: watchable, had })}
                  />
                )
              }
              rival={
                isDrill || isDraft || pilot
                  ? undefined
                  : save.rivals[match.commander]
              }
              beaten={isDrill ? 0 : save.vs[match.commander].won}
              lost={save.vs[match.commander].lost}
              nextFight={
                ordinaryWin && {
                  summary: (
                    <RankedWin
                      {...ordinaryWin}
                      trees={save.trees}
                      onWatch={onWatch}
                    />
                  ),
                  onNext: handleNextFight,
                  onMenu: handleWinToMenu,
                }
              }
              onBlow={handleBlow}
              log={match.log}
              onLog={handleLog}
              isPaused={
                isPauseOpen ||
                isHowToShown ||
                isEntranceShown ||
                isConfirmingForfeit
              }
              onPause={() => setIsPauseOpen(true)}
            />
          </div>
          {isWatching && (
            <WatchScreen
              watch={watching.watch}
              had={watching.had}
              board={board}
              onClose={() => setWatching(null)}
            />
          )}
          {isEntranceShown && (
            <CommanderEntrance
              key={`${match.commander}-${battleKey}`}
              commander={commander}
              pilot={pilot}
              faction={faction}
              stage={walkerStage(save)}
              walkerName={walkerNameOf(save)}
              yourRank={
                isDrill || isDraft
                  ? undefined
                  : rankName(save.career.ladders[faction].rank)
              }
              hull={match.battle.sides.player.walker}
              line={
                pilot
                  ? pilot.note
                  : isDrill
                    ? drillTaunt(drillIndex, faction, match.stage)
                    : (storyLine(commander.id, {
                        stage: walkerStage(save),
                        fights:
                          save.vs[commander.id].won +
                          save.vs[commander.id].lost,
                      }) ??
                      rivalLine(
                        commander.id,
                        save.rivals[commander.id],
                        match.battle.seed
                      ) ??
                      peerLine(
                        commander.id,
                        save.seasons.marks[faction],
                        match.battle.seed
                      ) ??
                      introLine(
                        commander.id,
                        save.vs[commander.id].won + save.vs[commander.id].lost
                      ))
              }
              drillTitle={
                isDrill
                  ? fightTitle(drillIndex, match.stage)
                  : isDraft
                    ? runRecord(save.draft.run)
                    : undefined
              }
              drillHead={isDraft ? "Scrapyard" : undefined}
              taking={
                match.mode === "ranked" && match.ladder
                  ? takingName(save.career.ladders[match.ladder])
                  : undefined
              }
              deck={brought}
              onChangeDeck={canChange ? openDeckSheet : undefined}
              onBack={handleEntranceBack}
              onDone={() => {
                setIsDeckSheetOn(false);
                setIsEntranceOn(false);
              }}
            />
          )}
          {isEntranceShown && canChange && isDeckSheetOn && (
            <DeckSheet
              choices={choices}
              selected={match.slot}
              onSelect={handleMatchupDeck}
              onClose={() => setIsDeckSheetOn(false)}
              refusal={deckRefusal}
              ladders={
                match.mode === "ranked" ? save.career.ladders : undefined
              }
            />
          )}
        </>
      );
    }
    switch (screen) {
      case "decks":
        return (
          <DeckSlots
            decks={save.decks}
            career={save.career}
            selectedDeck={save.selectedDeck}
            onEdit={openEditor}
            onViewStarter={(faction) => {
              setViewing(faction);
              setScreen("starter");
            }}
            faction={activeFaction(save)}
            scrap={save.scrap}
            trees={save.trees}
            onUpgrades={() => openTree(activeFaction(save), "decks")}
            onBack={() =>
              decksBack === "duels" ? openDuels() : setScreen(decksBack)
            }
          />
        );
      case "edit": {
        const deck = draft ?? save.decks[editing];
        if (!deck) return null;
        return (
          <DeckEditor
            key={`${editing}-${draft?.faction ?? "own"}`}
            deck={deck}
            factions={save.career.unlocked.filter((f) =>
              canEditDecks(save.career, f)
            )}
            scrap={save.scrap}
            trees={save.trees}
            onBuy={handleBuy}
            fallbackName={`Deck ${editing + 1}`}
            onSave={handleSaveDeck}
            onCancel={() => setScreen(draft ? "starter" : "decks")}
          />
        );
      }
      case "starter": {
        const empty = save.decks.findIndex((d) => d.cards.length === 0);
        const { name, cards } = STARTER_BY_FACTION[viewing];
        return (
          <StarterDeck
            faction={viewing}
            canEdit={canEditDecks(save.career, viewing)}
            onCopy={
              empty >= 0
                ? () =>
                    openEditor(empty, {
                      ...save.decks[empty],
                      name: cleanDeckName(`My ${name}`, name),
                      faction: viewing,
                      cards: [...cards],
                    })
                : undefined
            }
            onBack={() => setScreen("decks")}
          />
        );
      }
      case "setup":
        return (
          <BattleSetup
            choices={deckChoices(
              save.decks,
              save.career,
              ownedArsenals(save.trees)
            )}
            selectedDeck={save.selectedDeck}
            trouble={deckTrouble(save)}
            vs={save.vs}
            lastOpponent={lastOpponent}
            onSelectDeck={handleSelectDeck}
            onFight={handleFight}
            onEditDecks={() => openDecks("setup")}
            onBack={() => setScreen("title")}
          />
        );
      case "ranked":
        return (
          <RankScreen
            career={save.career}
            choices={deckChoices(
              save.decks,
              save.career,
              ownedArsenals(save.trees)
            )}
            selectedDeck={save.selectedDeck}
            faction={activeFaction(save)}
            trouble={deckTrouble(save)}
            vs={save.vs}
            onSelectDeck={handleSelectDeck}
            onFight={handleRankedFight}
            onEditDecks={() => openDecks("ranked")}
            scrap={save.scrap}
            trees={save.trees}
            onUpgrades={() => openTree(activeFaction(save), "ranked")}
            seasons={save.seasons}
            daysLeft={daysLeft(save.seasons.current, hardpointNow())}
            unlocks={unlocks}
            onBack={() => setScreen("title")}
          />
        );
      case "duels":
        return (
          <DuelScreen
            duels={duels}
            foe={duel.foe}
            isLooking={duel.isLooking}
            isOffline={duel.isOffline}
            isRefused={duel.isRefused}
            last={duel.last}
            choices={deckChoices(
              save.decks,
              save.career,
              ownedArsenals(save.trees)
            )}
            selectedDeck={save.selectedDeck}
            trouble={deckTrouble(save)}
            isLightened={isSharedLighter(save)}
            onSelectDeck={handleSelectDeck}
            onEditDecks={() => openDecks("duels")}
            onFight={(foe) => {
              if (startDuel(foe)) markNewsSeen();
            }}
            onSomeoneElse={() => someoneElse(duelRank(save))}
            onShare={setSharing}
            onRename={newCallsign}
            onBack={() => {
              markNewsSeen();
              setScreen("title");
            }}
          />
        );
      case "contracts":
        return (
          <Contracts
            save={save}
            faction={activeFaction(save)}
            nowMs={hardpointNow()}
            onSwap={handleSwapContract}
            onBack={() => setScreen("title")}
          />
        );
      case "tree": {
        const shown = save.career.unlocked.includes(treeFaction)
          ? treeFaction
          : (save.career.first ?? "brass");
        return (
          <Upgrades
            faction={shown}
            career={save.career}
            scrap={save.scrap}
            trees={save.trees}
            onPickFaction={setTreeFaction}
            onBuy={handleBuy}
            onEquip={handleEquip}
            onDecks={
              hasDecks(save.career)
                ? () => {
                    // Back from there goes where Upgrades came from.
                    if (treeBack === "decks") setScreen("decks");
                    else openDecks(treeBack);
                  }
                : undefined
            }
            onBack={() => setScreen(treeBack)}
            prestigeRow={
              <PrestigeColours
                faction={shown}
                career={save.career}
                scrap={save.scrap}
                marks={save.seasons.marks}
                prestige={save.prestige}
                onBuy={handleBuyPrestige}
                onWear={handleWearPrestige}
              />
            }
          />
        );
      }
      case "drills":
        return save.career.first ? (
          <ProvingGrounds
            faction={save.career.first}
            progress={save.drills}
            onStart={continueTraining}
            onSkip={() => setIsConfirmingSkip(true)}
            onBack={() => setScreen("title")}
          />
        ) : null;
      case "salvage": {
        const { first } = save.career;
        const { drills } = save;
        if (!first || !drills.isPicking) return null;
        const at = drills.cleared;
        const bolted = salvagedIn(drills, at);
        return (
          <Salvage
            key={`${at}-${drills.losses}`}
            commander={drillCommander(at, first)}
            title={drillTitle(at)}
            faction={first}
            cards={wreckage(first, drills.salvage, at)}
            bolted={bolted[bolted.length - 1] ?? null}
            isWin={drills.stage === "twist"}
            onPick={handleSalvage}
            onBack={() => setScreen("title")}
          />
        );
      }
      case "hangar":
        return (
          <Hangar
            save={save}
            faction={activeFaction(save)}
            onRename={handleRename}
            onPilot={handleChangePilot}
            onOrigin={() => setIsOriginReplay(true)}
            onFile={() => setScreen("file")}
            opensOn={hangarOn}
            onBack={() => setScreen("title")}
          />
        );
      case "file": {
        const own = activeFaction(save);
        return (
          <FileScreen
            owner={{
              name: walkerNameOf(save),
              faction: own,
              rank: save.career.ladders[own].rank,
              stage: walkerStage(save),
              who: `you-${own}`,
            }}
            file={fileOf(save, duels.record.won)}
            onBack={() => {
              // Back to the tab it was opened from.
              setHangarOn("you");
              setScreen("hangar");
            }}
          />
        );
      }
      case "scrapyard":
        return (
          <Scrapyard
            draft={save.draft}
            factions={save.career.unlocked}
            faction={activeFaction(save)}
            scrap={save.scrap}
            onStart={handleDraftStart}
            onTake={handleDraftTake}
            onFight={() => startDraftBattle()}
            onRetire={handleDraftRetire}
            onDone={handleDraftDone}
            onBack={() => setScreen("title")}
          />
        );
      case "puzzles":
        return (
          <PuzzleMap
            solved={save.puzzles}
            justSolved={justSolved}
            lastPlayed={hasPlayedPuzzle ? puzzleId : null}
            onPick={startPuzzle}
            onBack={() => setScreen("title")}
          />
        );
      case "puzzle": {
        const { faction } = puzzleById(puzzleId);
        const { equipped } = save.trees[faction];
        const { worn } = save.prestige[faction];
        return (
          <PuzzleScreen
            key={`${epoch}-${puzzleId}`}
            id={puzzleId}
            colours={equipped}
            look={lookClass(equipped, worn)}
            paint={wornPaint(equipped, worn)}
            stage={walkerStage(save)}
            ownName={walkerNameOf(save)}
            onSolved={handlePuzzleSolved}
            onExit={() => setScreen("puzzles")}
            onState={handlePuzzleState}
          />
        );
      }
      case "graduated":
        return save.career.first ? (
          <Graduation
            faction={save.career.first}
            scrap={unlocks.includes("scrap") ? graduationScrap : 0}
            onDone={() => setScreen(pathView ? "path" : "title")}
          />
        ) : null;
      case "path":
        return pathView ? (
          <PathScreen
            key={pathView.n}
            before={pathView.before}
            after={pathView.after}
            isWin={pathView.isWin}
            headline={
              pathView.outcome ? (
                <RankHeadline
                  outcome={pathView.outcome}
                  scrap={unlocks.includes("scrap") ? pathView.scrap : null}
                  isFactionNamed={unlocks.includes("factions")}
                />
              ) : (
                <DrillHeadline
                  index={pathView.drill?.index ?? 0}
                  stage={pathView.drill?.stage ?? "problem"}
                  faction={save.career.first ?? "brass"}
                  worn={pathView.drill?.worn ?? null}
                  isWin={pathView.isWin}
                />
              )
            }
            debrief={
              pathView.outcome &&
              pathView.rewards &&
              hasRewards(pathView.rewards) ? (
                <div className={NEON_VAR[pathView.outcome.faction]}>
                  <Debrief rewards={pathView.rewards} />
                </div>
              ) : null
            }
            nextLabel={
              pathView.outcome && !pathView.isWin
                ? `Rematch ${surnameOf(commanderById(rankedFoe(save).id))}`
                : undefined
            }
            onNext={() => {
              // What it won you comes first.
              if (!isPathSettled && isSceneDue) setIsPathSettled(true);
              else handlePlay();
            }}
            onBack={() => setScreen("title")}
            onSettled={handlePathSettled}
          />
        ) : null;
      default:
        return (
          <TitleScreen
            isLoaded={isLoaded}
            foe={match ? commanderById(match.commander) : null}
            foeMode={match?.mode ?? null}
            duel={
              duelFoe && {
                name: callsignOf(duelFoe.callsign),
                rank: duelFoe.rank,
                neon: NEON_VAR[duelFoe.faction],
              }
            }
            ranked={save.career.ladders[activeFaction(save)]}
            faction={activeFaction(save)}
            stage={save.career.first ? walkerStage(save) : null}
            career={save.career}
            stats={save.stats}
            notice={notice}
            refund={refund}
            scrap={save.scrap}
            trees={save.trees}
            unlocks={unlocks}
            onDismissNotice={dismissNotice}
            onPlay={handlePlay}
            drills={save.drills}
            onTraining={() => setScreen("drills")}
            onRank={openRanked}
            onUpgrades={() => openTree(activeFaction(save), "title")}
            contracts={heldContracts(save.contracts).length}
            onContracts={() => setScreen("contracts")}
            onPractice={openSetup}
            onDecks={() => openDecks("title")}
            onPuzzles={openPuzzles}
            onScrapyard={() => setScreen("scrapyard")}
            onDuels={openDuels}
            duelNews={
              duels.news.held + duels.news.lost > 0
                ? tallyLine(duels.news)
                : null
            }
            walkerName={walkerNameOf(save)}
            onHangar={() => {
              setHangarOn("walker");
              setScreen("hangar");
            }}
            onContinue={() => {
              setIsEntranceOn(false);
              setScreen("battle");
            }}
            onForfeit={() => setIsConfirmingForfeit(true)}
            forfeit={giveUp}
            onSettings={() => setIsSettingsOpen(true)}
            onSignIn={
              account.isReady && !account.account
                ? () => setIsAccountOpen(true)
                : undefined
            }
            season={
              isLoaded
                ? {
                    current: save.seasons.current,
                    daysLeft: daysLeft(save.seasons.current, hardpointNow()),
                  }
                : null
            }
            marks={save.seasons.marks[activeFaction(save)]}
          />
        );
    }
  };

  return (
    <GameShell
      className={`isolate ${hpDisplay.variable} ${hpBody.variable} ${NEON_VAR[activeFaction(save)]} ${HANGAR_BG}`}
      testId="hardpoint-root"
    >
      {/* The landscape under every screen but a battle, which has its own. */}
      {screen !== "battle" && (
        <Ground
          ground={
            screen === "title"
              ? "farm"
              : screen === "scrapyard" && save.draft.run
                ? save.draft.run.faction
                : activeFaction(save)
          }
          veil={screen === "title" || screen === "hangar" ? "clear" : "menu"}
        />
      )}
      {/* Neutral cards wear your colour in the menus too (0.31.0). */}
      <SideFactionProvider value={activeFaction(save)}>
        {/* Your cards' chevrons (0.80.0): the hand and the deck builder. */}
        <ServiceProvider service={save.service}>
          {isLocked ? (
            <TabLocked isChecking={isLockChecking} onPlayHere={takeOver} />
          ) : (
            renderScreen()
          )}
        </ServiceProvider>
      </SideFactionProvider>
      {isSeasonEndShown && unseen && (
        <SeasonEnd
          key={unseen.season}
          record={unseen}
          next={save.seasons.current}
          onDone={handleSeasonSeen}
        />
      )}
      {isRecruitShown && (
        <FactionRecruit
          key={save.career.recruits[0]}
          faction={save.career.recruits[0]}
          onJoin={() => handleRecruitDone(save.career.recruits[0], true)}
          onDone={() => handleRecruitDone(save.career.recruits[0], false)}
        />
      )}
      {isRebuiltShown && (
        <Rebuilt
          key={rebuilt}
          stage={rebuilt}
          faction={activeFaction(save)}
          name={walkerNameOf(save)}
          onDone={() => setRebuilt(null)}
        />
      )}
      {isTrophyShown && trophyCard && (
        <TrophyCard
          key={trophyCard}
          trophy={trophyCard}
          faction={activeFaction(save)}
          stage={walkerStage(save)}
          onDone={() => setTrophyCard(null)}
        />
      )}
      {isMedalShown && (
        <MedalCard
          key={newMedals[0]}
          id={newMedals[0]}
          isNew
          onClose={() => setNewMedals((was) => was.slice(1))}
        />
      )}
      {isPilotPickOn && !isLocked && (
        <PilotPick
          onPick={handlePickPilot}
          onBack={() => setIsPilotPickOn(false)}
        />
      )}
      {isPilotAsked && (
        <PilotPick
          onPick={handleChangePilot}
          onBack={() => handleChangePilot("him")}
        />
      )}
      {isFieldOn && !isLocked && <OpeningFilm onDone={handleFieldDone} />}
      {!isFieldOn && (isOriginRetold || isOriginReplay) && !isLocked && (
        <OpeningFilm onDone={handleOriginDone} />
      )}
      {isPickOn && !isLocked && (
        <FactionPick
          onPick={handleFirstFaction}
          onBack={() => setIsPickOn(false)}
        />
      )}
      {isFreshStartShown && (
        <FreshStartCard
          onKeep={handleKeepProgress}
          onStartOver={() => setIsConfirmingStartOver(true)}
        />
      )}
      {unlockShown && (
        <UnlockCard
          key={unlockShown}
          unlock={unlockShown}
          onDone={() => handleUnlockSeen(unlockShown)}
        />
      )}
      {isInviteShown && (
        <InviteCard
          line={inviteLine(save)}
          onSignIn={() => {
            markInvited(milestone);
            setIsAccountOpen(true);
          }}
          onNotNow={() => markInvited(milestone)}
        />
      )}
      {isConflictShown && account.conflict && (
        <ConflictCard
          conflict={account.conflict}
          isStuck={account.isPickStuck}
          onPick={settleConflict}
          onLater={putOffConflict}
        />
      )}
      {isAccountOpen && !isLocked && !isConflictShown && (
        <AccountSheet onClose={() => setIsAccountOpen(false)} />
      )}
      {isSettingsOpen && !isLocked && !isConfirmingStartOver && (
        <SettingsSheet
          faction={activeFaction(save)}
          isQuickEnemy={save.settings.isQuickEnemy}
          isChatterOn={save.settings.isChatterOn}
          onToggleQuick={() => toggleSetting("isQuickEnemy")}
          onToggleChatter={() => toggleSetting("isChatterOn")}
          onHowTo={() => {
            setIsSettingsOpen(false);
            setIsHowToOpen(true);
          }}
          email={account.account?.email ?? null}
          onAccount={() => {
            setIsSettingsOpen(false);
            setIsAccountOpen(true);
          }}
          onOpening={() => {
            setIsSettingsOpen(false);
            setIsOriginReplay(true);
          }}
          onTraining={
            save.career.first && !isTrainingOver(save.drills)
              ? () => {
                  setIsSettingsOpen(false);
                  setScreen("drills");
                }
              : undefined
          }
          onStartOver={
            isWritable ? () => setIsConfirmingStartOver(true) : undefined
          }
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
      {isConfirmingStartOver && !isLocked && isWritable && (
        <ConfirmDialog
          title="Start over?"
          body={`Your ranks, decks, Scrap and stats are wiped${
            account.account ? " on all your devices" : ""
          }${
            needsSync(duels) ? ", and your shared deck is deleted" : ""
          }. This can't be undone.`}
          confirmLabel="Start over"
          cancelLabel="Keep playing"
          onConfirm={handleStartOver}
          onCancel={() => setIsConfirmingStartOver(false)}
        />
      )}
      {isPauseShown && (
        <PauseMenu
          training={
            match.mode === "drill"
              ? fightTitle(match.drill ?? 0, match.stage)
              : undefined
          }
          note={match.mode === "draft" ? runLabel(save.draft.run) : undefined}
          onResume={handleResume}
          onMainMenu={() => {
            setIsPauseOpen(false);
            setScreen("title");
          }}
          onHowTo={() => setIsHowToOpen(true)}
          onGiveUp={
            match.battle.winner === null
              ? () => {
                  setIsPauseOpen(false);
                  setIsConfirmingForfeit(true);
                }
              : undefined
          }
        />
      )}
      {isHowToShown && <HowToPlay onClose={handleCloseHowTo} />}
      {isGalleryOpen && (
        <PortraitGallery onClose={() => setIsGalleryOpen(false)} />
      )}
      {isCardGalleryOpen && (
        <Suspense fallback={null}>
          <CardGallery onClose={() => setIsCardGalleryOpen(false)} />
        </Suspense>
      )}
      {isConfirmingSkip && (
        <ConfirmDialog
          title="Skip training?"
          body="You go straight to the ladder, as a Recruit, with your whole starter deck."
          confirmLabel="Skip training"
          cancelLabel="Keep training"
          onConfirm={handleSkipTraining}
          onCancel={() => setIsConfirmingSkip(false)}
        />
      )}
      {isConfirmingForfeit && giveUp && (
        <ConfirmDialog
          title={giveUp.title}
          body={giveUp.body}
          confirmLabel={giveUp.confirm}
          cancelLabel={giveUp.cancel}
          isSafe={!giveUp.isLoss}
          onConfirm={handleForfeit}
          onCancel={() => setIsConfirmingForfeit(false)}
        />
      )}
      {/* Not over a battle (END TURN, the hand) or the guide's buttons. */}
      {isUpdateReady && !isInBattle && !isHowToShown && (
        <UpdatePill
          onUpdate={update}
          testId="hardpoint-update"
          title="New orders arrived"
          accentClassName="bg-[var(--hp-neon,#f2c14e)] text-[#071018] focus-visible:ring-white"
        />
      )}
    </GameShell>
  );
}
