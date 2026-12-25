import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import type { MatchMode } from "@/lib/hardpoint/match";
import type { Career } from "@/lib/hardpoint/ranked/career";
import {
  type RankedState,
  rankName,
  starsFor,
} from "@/lib/hardpoint/ranked/ranks";
import type { SaveNotice, Stats } from "@/lib/hardpoint/save";
import { daysLeftLine } from "@/lib/hardpoint/seasons/seasons";
import type { UnlockId } from "@/lib/hardpoint/unlocks";
import { type Trees, newTrees } from "@/lib/hardpoint/tree/tree";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { YOUR_WALKER } from "@/lib/hardpoint/walker/names";
import {
  DRILL_COUNT,
  LESSON_COUNT,
  drillCommander,
  drillName,
} from "@/lib/hardpoint/drills/drills";
import {
  type DrillProgress,
  NO_DRILLS,
  isTrainingOver,
  nextDrill,
} from "@/lib/hardpoint/drills/progress";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import RankBadge from "../ranked/RankBadge";
import PrestigeMark from "../seasons/PrestigeMark";
import StarRow from "../ranked/StarRow";
import UpgradesRow from "../tree/UpgradesRow";
import ContractsRow from "../contracts/ContractsRow";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
  THIN,
} from "../styles";
import Chevron from "./Chevron";
import FactionName from "./FactionName";
import { DANGER_BUTTON, HEADING, MUTED, TEXT_BUTTON } from "./look";
import SoundToggles from "./SoundToggles";

interface TitleScreenProps {
  /** Hide the buttons until the save is read (no flash of "Battle"). */
  isLoaded: boolean;
  /** Who the battle in progress is against, if one is. */
  foe: Commander | null;
  /** Whether that battle is ranked or practice. */
  foeMode: MatchMode | null;
  /** The battle in progress is a duel (0.48.0): who built the deck. */
  duel?: { name: string; rank: number; neon: string } | null;
  /** The ladder of the faction you play now. */
  ranked: RankedState;
  faction: FactionId;
  /** How far your Walker is rebuilt; null: you haven't found it yet. */
  stage?: WalkerStageId | null;
  /** For the save notice's names. */
  career: Career;
  stats: Stats;
  /** Something to say about the save (reset, repaired, retired, can't save). */
  notice?: SaveNotice | null;
  /** Scrap paid back on loading the save (0.61.0), for the notice. */
  refund?: number;
  /**
   * What the save has opened (0.24.0, lib/hardpoint/unlocks.ts): before
   * anything, the title is Play and the gear.
   */
  unlocks: readonly UnlockId[];
  /** Hides the save notice for good (it was written on load). */
  onDismissNotice?: () => void;
  /** The next drill, or ranked once training is over. */
  onPlay: () => void;
  /** How far through training you are (0.52.0: the title says so). */
  drills?: DrillProgress;
  /** Your training: the lessons and the deck so far. */
  onTraining?: () => void;
  /** Your rank: the ladder, the next opponent and the deck you bring. */
  onRank: () => void;
  /** What Scrap buys. */
  onUpgrades: () => void;
  /** Contracts held (0.80.0), once they are open. */
  contracts?: number;
  onContracts?: () => void;
  scrap?: number;
  trees?: Trees;
  onPractice: () => void;
  onDecks: () => void;
  onPuzzles: () => void;
  /** The Scrapyard (0.90.0): draft a deck, then fight with it. */
  onScrapyard?: () => void;
  /** Other players' decks (0.48.0). */
  onDuels: () => void;
  /** How your shared deck did since you last looked, if it fought. */
  duelNews?: string | null;
  /** Your Walker, up close (0.42.0): tap it, or the Hangar button. */
  onHangar: () => void;
  walkerName?: string;
  onContinue: () => void;
  onForfeit: () => void;
  /** Its words, and whether it throws anything away (lib/hardpoint/giveUp.ts). */
  forfeit?: { button: string; isLoss: boolean } | null;
  /** The gear: How to play, the switches, What's new, Start over. */
  onSettings: () => void;
  /** Opens signing in (0.54.0); left out once you are signed in. */
  onSignIn?: () => void;
  /** The season and its days left (0.21.0); null before the save is read. */
  season?: { current: number; daysLeft: number } | null;
  /** Your prestige marks with `faction` (0.21.0). */
  marks?: number;
}

const NO_TREES = newTrees();

/** "12 wins · 5 losses", or nothing before the first battle. */
function recordLine(stats: Stats): string | null {
  if (stats.wins + stats.losses === 0) return null;
  const word = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;
  return `${word(stats.wins, "win", "wins")} · ${word(stats.losses, "loss", "losses")}`;
}

/** "Brass and the Quiet", for a notice. */
function namesOf(factions: readonly FactionId[]): string {
  const names = factions.map((f) => FACTIONS[f].name);
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * The save notice in one calm line. Scrap paid back (0.61.0) is said with
 * whatever else there is to say about the same load.
 */
export function noticeLine(
  notice: SaveNotice,
  career?: Career,
  refund = 0
): string {
  const paidBack = `Clearance and the Workshop are gone. You got ${refund} Scrap back.`;
  if (notice === "refund") return paidBack;
  const line = changeLine(notice, career);
  const isKept = notice !== "unsaved" && notice !== "newer";
  return refund > 0 && isKept ? `${line} ${paidBack}` : line;
}

function changeLine(
  notice: Exclude<SaveNotice, "refund">,
  career?: Career
): string {
  switch (notice) {
    case "ladders": {
      const first = career?.first;
      if (!first) return "Each faction climbs its own ladder now.";
      const others = career.unlocked.filter((f) => f !== first);
      return `Each faction climbs its own ladder now. Your rank went to ${FACTIONS[first].name}, the faction you played most.${
        others.length > 0
          ? ` ${namesOf(others)} ${others.length === 1 ? "is" : "are"} yours too, from Recruit.`
          : ""
      }`;
    }
    case "reset":
      return "Your save couldn't be read, so it started fresh. Your decks were reset; your stats and rank were kept where they could be.";
    case "repaired":
      return "Part of your save couldn't be read, so it was repaired.";
    case "decksReset":
      return "Part of your save couldn't be read, so it was repaired. Your decks were reset.";
    case "factions":
      return "Your decks joined factions. Each deck moved to the faction most of its cards belong to; cards from other factions were swapped for that faction's starter cards. Each faction climbs its own ladder, and your rank went to the faction you played most.";
    case "biggerDecks":
      return "Decks hold 20 cards now, and you draw up to 4 every turn. Yours were filled up from their factions' starters: have a look under Decks.";
    case "training":
      return "Training is new. It starts with the first lesson, and your Scrap and cards are still yours.";
    case "retired":
      return "Runs are retired: build your own deck now. Your stats are kept.";
    case "unsaved":
      return "Progress can't be saved right now: this browser's storage is full or blocked.";
    case "newer":
      return "This save is from a newer Hardpoint. Reload to update; nothing is saved until then.";
  }
}

interface TrainingRowProps {
  /** Null before your first faction: there is no lesson to open yet. */
  faction: FactionId | null;
  progress: DrillProgress;
  onOpen?: () => void;
}

/**
 * Where your rank will be, while you are still training (0.52.0): that this
 * is training, which lesson, and how many are behind you. A tap opens it.
 */
function TrainingRow({ faction, progress, onOpen }: TrainingRowProps) {
  const at = nextDrill(progress);
  const lines = (
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <span className={`${HEADING} text-3xl md:text-4xl`}>Training</span>
      <span className="truncate text-sm text-[#e8eef6] md:text-lg">
        {!faction
          ? "Four lessons, then Sworn In"
          : at < LESSON_COUNT
            ? `Lesson ${at + 1} of ${LESSON_COUNT}: ${drillName(at)}`
            : "Final fight · Sworn In"}
      </span>
      {faction && (
        <span aria-hidden="true" className="flex gap-1.5 pt-1">
          {Array.from({ length: DRILL_COUNT }, (_, i) => (
            <span
              key={i}
              className={`h-1 flex-1 ${
                i < progress.cleared
                  ? "bg-[var(--hp-neon,#f2c14e)]"
                  : "bg-white/25"
              }`}
            />
          ))}
        </span>
      )}
    </span>
  );
  if (!faction) {
    return <div data-testid="hp-title-training">{lines}</div>;
  }
  return (
    <button
      type="button"
      data-testid="hp-title-training"
      onClick={onOpen}
      className="flex w-full touch-manipulation items-center gap-3 rounded-[4px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <span className="relative h-16 w-[3.2rem] shrink-0 overflow-hidden rounded-[6px] border border-white/15">
        <Portrait
          id={commanderById(drillCommander(at, faction)).id}
          className={PORTRAIT_FILL}
        />
      </span>
      {lines}
      <Chevron className="size-5 shrink-0 text-[#a9b4c2]" />
    </button>
  );
}

/**
 * The quiet buttons under Play: they share one row. A phone on its side is
 * short of height, so there everything in the menu is as low as a tap allows.
 */
const ENTRY = `${GHOST_BUTTON} ${DISPLAY} min-h-12 flex-1 bg-[#0a1017]/60 backdrop-blur-sm px-2 text-xl whitespace-nowrap md:min-h-14 md:text-2xl [@media(max-height:480px)]:min-h-11`;

/** Play, or Continue battle: the one neon slab on the screen. */
const SLAB = `${AMBER_BUTTON} ${DISPLAY} flex min-h-16 w-full items-center justify-center text-[2rem] leading-none font-semibold group-active:opacity-80 md:min-h-20 md:text-4xl [@media(max-height:480px)]:min-h-14`;

/** The button that holds the slab and the line of standing over it. */
const HOLDER =
  "group flex w-full touch-manipulation flex-col gap-3 rounded-[4px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#0b1118]";

/**
 * The title (0.26.0): your Walker and you, full-bleed, the name, and one
 * neon button. Held upright, the name is over the Walker's head and the
 * menu at its feet; on its side, both sit in the dark to its left.
 */
export default function TitleScreen({
  isLoaded,
  foe,
  foeMode,
  duel = null,
  ranked,
  faction,
  stage = "armoured",
  career,
  stats,
  notice = null,
  refund = 0,
  unlocks,
  onDismissNotice,
  onPlay,
  drills = NO_DRILLS,
  onTraining,
  onRank,
  onUpgrades,
  contracts = 0,
  onContracts,
  scrap = 0,
  trees = NO_TREES,
  onPractice,
  onDecks,
  onPuzzles,
  onScrapyard,
  onDuels,
  duelNews = null,
  onHangar,
  walkerName = YOUR_WALKER,
  onContinue,
  onForfeit,
  forfeit = null,
  onSettings,
  onSignIn,
  season = null,
  marks = 0,
}: TitleScreenProps) {
  const record = recordLine(stats);
  const has = (id: UnlockId) => unlocks.includes(id);
  const hasRank = has("rank");
  const isTraining = !isTrainingOver(drills);
  const isFresh =
    drills.cleared === 0 && drills.stage === "problem" && drills.losses === 0;
  const playLabel = !isTraining
    ? "Play"
    : isFresh
      ? "Start training"
      : "Continue training";
  return (
    <>
      {isLoaded && (
        <TitlePicture
          key={`${faction}-${stage}`}
          faction={faction}
          stage={stage}
        />
      )}
      <div
        className={`absolute top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] z-10 flex ${
          isLoaded ? "" : "invisible"
        }`}
      >
        <SoundToggles />
        <button
          type="button"
          data-testid="hp-settings-open"
          aria-label="Settings"
          onClick={onSettings}
          className={`${TEXT_BUTTON} flex size-11 items-center justify-center text-white hp-big:size-14`}
        >
          <CogIcon />
        </button>
      </div>
      <main
        data-testid="hp-title"
        className={`relative flex h-full flex-col items-center overflow-y-auto landscape:items-start landscape:gap-6 landscape:[@media(max-height:480px)]:gap-3 ${
          // The field has its pilot where the menu would be.
          stage ? "landscape:justify-center" : "landscape:justify-between"
        } ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div className="shrink-0 pt-9 text-center hp-big:pt-16 landscape:pt-0 landscape:text-left landscape:lg:pl-6">
          <h1
            className={`${THIN} pl-[.34em] text-[min(10.5vw,5.5rem)] leading-none tracking-[.34em] text-white [text-shadow:0_0_24px_rgba(255,255,255,.35)] landscape:pl-0 landscape:text-[min(6vw,13vh)]`}
          >
            HARDPOINT
          </h1>
          <span
            aria-hidden="true"
            className="mx-auto mt-3 block h-px w-24 bg-[var(--hp-neon,#f2c14e)] shadow-[0_0_10px_var(--hp-neon,#f2c14e)] landscape:mx-0"
          />
          <p className="sr-only md:not-sr-only md:pt-3 md:text-xl md:text-[#eef2f7]/85 [@media(max-height:480px)]:sr-only">
            {has("decks")
              ? "Build your deck. Climb the ranks."
              : "Mech lane battles."}
          </p>
        </div>
        {isLoaded && stage && (
          <button
            type="button"
            data-testid="hp-hangar-open"
            aria-label={`Hangar: ${walkerName}, your Walker`}
            onClick={onHangar}
            className="group flex min-h-14 w-full flex-1 touch-manipulation items-end justify-center pt-4 focus-visible:outline-none landscape:absolute landscape:inset-y-0 landscape:right-0 landscape:w-1/2 landscape:pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <span className="flex w-full max-w-md landscape:w-auto">
              <span
                className={`${DISPLAY} flex min-h-11 max-w-full items-center gap-2 rounded-[4px] border border-white/25 bg-[#0a1017]/70 backdrop-blur-sm px-3 text-xl font-semibold text-[#eef2f7] group-focus-visible:ring-2 group-focus-visible:ring-white group-active:bg-white/10 hp-big:min-h-14 hp-big:px-4 hp-big:text-2xl`}
              >
                Hangar
                <Chevron className="size-4 shrink-0 text-[#a9b4c2]" />
              </span>
            </span>
          </button>
        )}
        <div
          className={`flex w-full max-w-md shrink-0 flex-col gap-3 [@media(max-height:480px)]:gap-2 pt-4 pb-2 transition-opacity duration-300 landscape:mt-0 landscape:pt-0 ${
            stage
              ? "landscape:w-[min(26rem,40vw)] landscape:lg:pl-6"
              : "landscape:self-center"
          } ${isLoaded && stage ? "" : "mt-auto"} ${isLoaded ? "" : "invisible opacity-0"}`}
        >
          {!foe && isTraining && (
            <TrainingRow
              faction={career.first}
              progress={drills}
              onOpen={onTraining}
            />
          )}
          {!foe && hasRank && (
            <button
              type="button"
              data-testid="hp-rank-open"
              onClick={onRank}
              aria-label={`Your rank: ${rankName(ranked.rank)}, ${ranked.stars} stars`}
              className="flex w-full touch-manipulation items-center gap-3 rounded-[4px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RankBadge
                rank={ranked.rank}
                className="size-16 shrink-0 md:size-20 [@media(max-height:480px)]:size-14"
              />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex items-center gap-2">
                  <span className={`${HEADING} text-3xl md:text-4xl`}>
                    {rankName(ranked.rank)}
                  </span>
                  {marks > 0 && <PrestigeMark marks={marks} size="small" />}
                </span>
                <span className="flex items-center gap-3">
                  <StarRow
                    filled={ranked.stars}
                    total={starsFor(ranked.rank)}
                  />
                  {has("factions") && <FactionName faction={faction} isFull />}
                </span>
              </span>
              <Chevron className="size-5 shrink-0 text-[#a9b4c2]" />
            </button>
          )}
          {foe ? (
            <button
              type="button"
              data-testid="hp-continue"
              onClick={onContinue}
              className={HOLDER}
            >
              <span className="flex items-center gap-3">
                {duel ? (
                  <RankBadge
                    rank={duel.rank}
                    className={`size-16 shrink-0 ${duel.neon}`}
                  />
                ) : (
                  <span className="relative h-16 w-[3.2rem] shrink-0 overflow-hidden rounded-[6px] border border-white/15">
                    <Portrait id={foe.id} className={PORTRAIT_FILL} />
                  </span>
                )}
                <span className={`${HEADING} text-2xl`}>
                  {duel
                    ? "Duel"
                    : foeMode === "ranked"
                      ? "Ranked"
                      : foeMode === "drill"
                        ? "Training"
                        : foeMode === "draft"
                          ? "Scrapyard"
                          : "Practice"}{" "}
                  vs {duel?.name ?? foe.name}
                </span>
              </span>
              <span className={SLAB}>Continue battle</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="hp-play"
              onClick={onPlay}
              aria-label={
                hasRank && !isTraining
                  ? `Play ranked as ${FACTIONS[faction].name}`
                  : playLabel
              }
              className={HOLDER}
            >
              <span className={SLAB}>{playLabel}</span>
            </button>
          )}
          {has("scrap") && (
            <UpgradesRow
              testId="hp-tree-open"
              faction={faction}
              scrap={scrap}
              trees={trees}
              onOpen={onUpgrades}
              className="border border-white/25 bg-[#0a1017]/60 backdrop-blur-sm px-3"
            />
          )}
          {has("contracts") && onContracts && (
            <ContractsRow
              faction={faction}
              held={contracts}
              onOpen={onContracts}
              className="border border-white/25 bg-[#0a1017]/60 backdrop-blur-sm px-3"
            />
          )}
          {(foe || has("decks")) && (
            <div className="flex gap-2">
              {has("decks") && !foe && (
                <button
                  type="button"
                  data-testid="hp-battle-open"
                  onClick={onPractice}
                  className={ENTRY}
                >
                  Practice
                </button>
              )}
              {has("decks") && (
                <button
                  type="button"
                  data-testid="hp-decks-open"
                  onClick={onDecks}
                  className={ENTRY}
                >
                  Decks
                </button>
              )}
              {has("puzzles") && foe && (
                <button
                  type="button"
                  data-testid="hp-puzzles-open"
                  onClick={onPuzzles}
                  className={ENTRY}
                >
                  Puzzles
                </button>
              )}
              {has("decks") && !foe && (
                <button
                  type="button"
                  data-testid="hp-duels-open"
                  onClick={onDuels}
                  className={ENTRY}
                >
                  Duels
                </button>
              )}
              {foe && (
                <button
                  type="button"
                  data-testid="hp-forfeit"
                  onClick={onForfeit}
                  className={
                    forfeit?.isLoss === false
                      ? ENTRY
                      : `${DANGER_BUTTON} min-h-12 flex-1 bg-[#0a1017]/60 backdrop-blur-sm px-2 text-xl whitespace-nowrap md:min-h-14 md:text-2xl`
                  }
                >
                  {forfeit?.button ?? "Forfeit battle"}
                </button>
              )}
            </div>
          )}
          {/* Puzzles and the Scrapyard (0.90.0) share a second row: five
              in one doesn't fit a phone. */}
          {!foe && (has("puzzles") || (has("scrapyard") && onScrapyard)) && (
            <div className="flex gap-2">
              {has("puzzles") && (
                <button
                  type="button"
                  data-testid="hp-puzzles-open"
                  onClick={onPuzzles}
                  className={ENTRY}
                >
                  Puzzles
                </button>
              )}
              {has("scrapyard") && onScrapyard && (
                <button
                  type="button"
                  data-testid="hp-scrapyard-open"
                  onClick={onScrapyard}
                  className={ENTRY}
                >
                  Scrapyard
                </button>
              )}
            </div>
          )}
          {has("decks") && !foe && duelNews && (
            <p
              data-testid="hp-title-duel-news"
              className={`-mt-1 text-right text-sm ${MUTED}`}
            >
              Your deck in duels: {duelNews}
            </p>
          )}
          {isLoaded && notice && (
            <div className="flex items-start gap-1 rounded-[6px] border border-white/15 bg-[#0a1017]/85 backdrop-blur-sm py-2 pl-3">
              <p
                role="status"
                data-testid="hp-save-notice"
                className="min-w-0 flex-1 py-1 text-sm leading-snug"
              >
                {noticeLine(notice, career, refund)}
              </p>
              {onDismissNotice && (
                <button
                  type="button"
                  data-testid="hp-save-notice-dismiss"
                  aria-label="Dismiss"
                  onClick={onDismissNotice}
                  className={`${TEXT_BUTTON} -my-2 flex size-11 shrink-0 items-center justify-center text-lg`}
                >
                  ✕
                </button>
              )}
            </div>
          )}
          {/* A quiet word, never a nudge: on a device with no game yet (yours
              may be online), and once there is a game worth keeping. */}
          {isLoaded && onSignIn && (!career.first || !isTraining) && (
            <button
              type="button"
              data-testid="hp-title-sign-in"
              onClick={onSignIn}
              className={`${TEXT_BUTTON} -my-1 min-h-11 text-left text-sm md:text-base`}
            >
              {career.first
                ? "Your game is only on this device. "
                : "Played before? "}
              <span className="font-semibold text-white underline underline-offset-4">
                {career.first ? "Save it online" : "Sign in"}
              </span>
            </button>
          )}
          {isLoaded && (record || (season && has("seasons") && !foe)) && (
            <p
              className={`flex flex-wrap justify-between gap-x-4 text-sm ${MUTED}`}
            >
              {record && <span data-testid="hp-title-record">{record}</span>}
              {season && has("seasons") && !foe && (
                <span data-testid="hp-title-season">
                  Season {season.current} · {daysLeftLine(season.daysLeft)}
                </span>
              )}
            </p>
          )}
        </div>
      </main>
    </>
  );
}

/**
 * Your faction's Walker, with the dark the words need over it. One
 * `<picture>`, so a phone never loads the wide one. It waits for the save:
 * the wrong faction must not flash first. Before your first Play it is the
 * field where your Walker lies (0.29.0), the same picture its story opens on.
 */
function TitlePicture({
  faction,
}: {
  faction: FactionId;
  stage: WalkerStageId | null;
}) {
  // The farm itself is the root's ground (0.66.0, the Reset): here only
  // the light that lets the name and the menu read over it.
  return (
    <div
      aria-hidden="true"
      data-testid="hp-title-art"
      data-faction={faction}
      className="hp-fade pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* safe-area-ok: light only, nothing touchable */}
      <div className="absolute inset-x-0 bottom-0 h-[55%] bg-[linear-gradient(to_top,rgba(6,10,15,.72)_20%,rgba(6,10,15,.35)_60%,transparent)] landscape:inset-y-0 landscape:right-auto landscape:left-0 landscape:h-full landscape:w-[55%] landscape:bg-[linear-gradient(to_right,rgba(6,10,15,.7)_30%,rgba(6,10,15,.3)_70%,transparent)]" />
    </div>
  );
}

/** A cog with eight square teeth, as blocky as the name beside it. */
function CogIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
      className="size-6 hp-big:size-7"
    >
      <path d="M10.3 4.9L10.4 1.9L13.6 1.9L13.7 4.9L15.8 5.8L18.0 3.7L20.3 6.0L18.2 8.2L19.1 10.3L22.1 10.4L22.1 13.6L19.1 13.7L18.2 15.8L20.3 18.0L18.0 20.3L15.8 18.2L13.7 19.1L13.6 22.1L10.4 22.1L10.3 19.1L8.2 18.2L6.0 20.3L3.7 18.0L5.8 15.8L4.9 13.7L1.9 13.6L1.9 10.4L4.9 10.3L5.8 8.2L3.7 6.0L6.0 3.7L8.2 5.8z" />
      <circle cx="12" cy="12" r="2.9" />
    </svg>
  );
}
