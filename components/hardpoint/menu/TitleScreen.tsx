import Image from "next/image";
import Link from "next/link";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import type { MatchMode } from "@/lib/hardpoint/match";
import { DRILL_COUNT } from "@/lib/hardpoint/drills/drills";
import { type DrillProgress, nextDrill } from "@/lib/hardpoint/drills/progress";
import type { Career } from "@/lib/hardpoint/ranked/career";
import {
  type RankedState,
  rankName,
  starsFor,
} from "@/lib/hardpoint/ranked/ranks";
import type { SaveNotice, Stats } from "@/lib/hardpoint/save";
import { daysLeftLine } from "@/lib/hardpoint/seasons/seasons";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import { hardpointChannels } from "../audio/sound";
import RankBadge from "../ranked/RankBadge";
import PrestigeMark from "../seasons/PrestigeMark";
import StarRow from "../ranked/StarRow";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface TitleScreenProps {
  /** Hide the buttons until the save is read (no flash of "Battle"). */
  isLoaded: boolean;
  /** Who the battle in progress is against, if one is. */
  foe: Commander | null;
  /** Whether that battle is ranked or practice. */
  foeMode: MatchMode | null;
  /** The ladder of the faction you play now. */
  ranked: RankedState;
  faction: FactionId;
  /** For the save notice's names. */
  career: Career;
  stats: Stats;
  /** Something to say about the save (reset, repaired, retired, can't save). */
  notice?: SaveNotice | null;
  isQuickEnemy: boolean;
  /** Commanders talk in battle. */
  isChatterOn: boolean;
  /**
   * Training still to do (0.16.0): the Proving Grounds take Ranked's
   * place until you graduate or skip. Null when it's over.
   */
  training?: DrillProgress | null;
  onTraining?: () => void;
  /** Hides the save notice for good (it was written on load). */
  onDismissNotice?: () => void;
  onRanked: () => void;
  onPractice: () => void;
  onDecks: () => void;
  onContinue: () => void;
  onForfeit: () => void;
  onHowTo: () => void;
  onToggleQuick: () => void;
  onToggleChatter: () => void;
  /** The season and its days left (0.21.0); null before the save is read. */
  season?: { current: number; daysLeft: number } | null;
  /** Your prestige marks with `faction` (0.21.0). */
  marks?: number;
}

interface SwitchProps {
  label: string;
  isOn: boolean;
  testId: string;
  onToggle: () => void;
}

/** A setting's on/off switch. */
function Switch({ label, isOn, testId, onToggle }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      data-testid={testId}
      onClick={onToggle}
      className="flex min-h-11 touch-manipulation items-center justify-between gap-2 rounded-xl px-2 text-sm font-semibold md:min-h-12 md:text-base text-[#e6edf0]/80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]"
    >
      {label}
      <span
        aria-hidden="true"
        className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
          isOn ? "bg-[#d97706]" : "bg-[#334155]"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-[#e6edf0] transition-transform ${
            isOn ? "translate-x-4" : ""
          }`}
        />
      </span>
    </button>
  );
}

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

/** The save notice in one calm line. */
export function noticeLine(notice: SaveNotice, career?: Career): string {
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
    case "retired":
      return "Runs are retired: build your own deck now. Your stats are kept.";
    case "unsaved":
      return "Progress can't be saved right now: this browser's storage is full or blocked.";
    case "newer":
      return "This save is from a newer Hardpoint. Reload to update; nothing is saved until then.";
  }
}

export default function TitleScreen({
  isLoaded,
  foe,
  foeMode,
  ranked,
  faction,
  career,
  stats,
  notice = null,
  isQuickEnemy,
  isChatterOn,
  training = null,
  onTraining,
  onDismissNotice,
  onRanked,
  onPractice,
  onDecks,
  onContinue,
  onForfeit,
  onHowTo,
  onToggleQuick,
  onToggleChatter,
  season = null,
  marks = 0,
}: TitleScreenProps) {
  const isSoundOn = hardpointChannels.effects.useValue();
  const record = recordLine(stats);
  return (
    <>
      {/* safe-area-ok: decorative lanes behind everything, nothing touchable */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex justify-center gap-[12%] opacity-[0.07]"
      >
        <div className="w-[12%] bg-[#7dd3fc]" />
        <div className="w-[12%] bg-[#7dd3fc]" />
        <div className="w-[12%] bg-[#7dd3fc]" />
      </div>
      <main
        data-testid="hp-title"
        className={`relative flex h-full flex-col items-center justify-center gap-5 overflow-y-auto text-center md:gap-7 hp-wide:flex-row hp-wide:gap-[8vw] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        {/* The badge and the name; on its side, an iPad puts them on the
            left and the menu on the right. */}
        <div className="flex shrink-0 flex-col items-center gap-5 md:gap-7">
          <div className="hp-bob relative w-48 shrink-0 sm:w-64 md:w-80 [@media(max-height:760px)]:w-36 hp-wide:w-[min(24rem,40vh)]">
            <Image
              src="/hardpoint-icons/icon-512-v2.png"
              alt=""
              width={512}
              height={512}
              priority
              className="rounded-[22%] shadow-[0_24px_60px_rgba(0,0,0,.7),0_0_80px_rgba(217,119,6,.12)] ring-1 ring-[#e6edf0]/10"
            />
            {/* The Walker's visor flares now and then. */}
            <div
              aria-hidden="true"
              className="hp-flash pointer-events-none absolute inset-0 rounded-[22%] bg-[radial-gradient(ellipse_14%_6%_at_50%_40%,rgba(255,193,69,.7),transparent)]"
            />
          </div>
          <div className="hp-rise [animation-delay:150ms]">
            <h1
              className={`${DISPLAY} text-5xl font-black tracking-[0.06em] text-[#ffc145] drop-shadow-[0_3px_0_#7c4204] sm:text-6xl md:text-7xl`}
            >
              HARDPOINT
            </h1>
            <p className="mt-2 text-lg font-semibold text-[#7dd3fc] md:text-xl">
              Build your deck. Climb the ranks.
            </p>
          </div>
        </div>
        <div className="flex w-full flex-col items-center gap-5 md:max-w-md md:gap-6 hp-wide:max-w-sm">
          <div
            className={`hp-rise flex w-full max-w-xs flex-col md:max-w-none items-stretch gap-3 transition-opacity [animation-delay:300ms] ${
              isLoaded ? "" : "invisible"
            }`}
          >
            {foe ? (
              <>
                <button
                  type="button"
                  data-testid="hp-continue"
                  onClick={onContinue}
                  className={`${AMBER_BUTTON} ${DISPLAY} flex min-h-16 flex-col items-center justify-center px-8 leading-tight font-bold`}
                >
                  <span className="text-xl">Continue battle</span>
                  <span className="text-xs font-semibold opacity-80">
                    {foeMode === "ranked"
                      ? "Ranked"
                      : foeMode === "drill"
                        ? "Training"
                        : "Practice"}{" "}
                    vs {foe.name}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="hp-forfeit"
                  onClick={onForfeit}
                  className={`${GHOST_BUTTON} min-h-12 border-[#f87171]/50 text-base text-[#fca5a5] md:min-h-14 md:text-lg`}
                >
                  Forfeit battle
                </button>
              </>
            ) : training ? (
              <>
                <button
                  type="button"
                  data-testid="hp-training-open"
                  onClick={onTraining}
                  className={`${AMBER_BUTTON} ${DISPLAY} flex min-h-16 flex-col items-center justify-center px-6 leading-tight font-bold`}
                >
                  <span className="text-2xl">Proving Grounds</span>
                  <span className="text-sm font-semibold opacity-80">
                    {FACTIONS[faction].short} ·{" "}
                    {nextDrill(training) === DRILL_COUNT - 1
                      ? "Graduation"
                      : `Drill ${nextDrill(training) + 1} of ${DRILL_COUNT}`}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="hp-battle-open"
                  onClick={onPractice}
                  className={`${GHOST_BUTTON} min-h-12 text-base md:min-h-14 md:text-lg`}
                >
                  Practice
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="hp-ranked-open"
                  onClick={onRanked}
                  aria-label={`Ranked as ${FACTIONS[faction].name}: ${rankName(ranked.rank)}, ${ranked.stars} stars`}
                  className={`${AMBER_BUTTON} ${DISPLAY} flex min-h-16 items-center gap-3 px-4 text-left font-bold md:min-h-20`}
                >
                  <RankBadge
                    rank={ranked.rank}
                    className="size-12 shrink-0 drop-shadow-[0_2px_0_rgba(124,66,4,.6)] md:size-14"
                  />
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span className="text-2xl">Ranked</span>
                    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-semibold">
                      <span className="whitespace-nowrap">
                        {FACTIONS[faction].short} · {rankName(ranked.rank)}
                      </span>
                      {marks > 0 && <PrestigeMark marks={marks} size="small" />}
                      <StarRow
                        filled={ranked.stars}
                        total={starsFor(ranked.rank)}
                        className="[&_svg]:drop-shadow-[0_1px_0_rgba(124,66,4,.8)]"
                      />
                    </span>
                  </span>
                </button>
                {season && (
                  <p
                    data-testid="hp-title-season"
                    className={`${DISPLAY} -mt-1.5 text-xs font-semibold tracking-wide text-[#e6edf0]/60`}
                  >
                    Season {season.current} · {daysLeftLine(season.daysLeft)}
                  </p>
                )}
                <button
                  type="button"
                  data-testid="hp-battle-open"
                  onClick={onPractice}
                  className={`${GHOST_BUTTON} min-h-12 text-base md:min-h-14 md:text-lg`}
                >
                  Practice
                </button>
              </>
            )}
            <button
              type="button"
              data-testid="hp-decks-open"
              onClick={onDecks}
              className={`${GHOST_BUTTON} min-h-12 text-base md:min-h-14 md:text-lg`}
            >
              Decks
            </button>
            <button
              type="button"
              data-testid="hp-howto-open"
              onClick={onHowTo}
              className={`${GHOST_BUTTON} min-h-12 text-base md:min-h-14 md:text-lg`}
            >
              How to play
            </button>
            <div className="flex flex-col">
              <Switch
                label="Quick enemy turns"
                isOn={isQuickEnemy}
                testId="hp-quick"
                onToggle={onToggleQuick}
              />
              <Switch
                label="Commander chatter"
                isOn={isChatterOn}
                testId="hp-chatter"
                onToggle={onToggleChatter}
              />
              <Switch
                label="Sound"
                isOn={isSoundOn}
                testId="hp-sound"
                onToggle={() => hardpointChannels.effects.set(!isSoundOn)}
              />
            </div>
          </div>
          {isLoaded && notice && (
            <div className="flex max-w-xs items-start gap-1">
              <p
                role="status"
                data-testid="hp-save-notice"
                className="min-w-0 flex-1 text-sm text-[#7dd3fc]/90"
              >
                {noticeLine(notice, career)}
              </p>
              {onDismissNotice && (
                <button
                  type="button"
                  data-testid="hp-save-notice-dismiss"
                  aria-label="Dismiss"
                  onClick={onDismissNotice}
                  className="-mt-2 flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-xl text-lg font-bold text-[#7dd3fc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]"
                >
                  ✕
                </button>
              )}
            </div>
          )}
          {isLoaded && record && (
            <p
              data-testid="hp-title-record"
              className="text-sm font-semibold text-[#e6edf0]/70"
            >
              {record}
            </p>
          )}
          <Link
            href="/hardpoint/versions"
            className="hp-rise text-sm font-semibold text-[#ffc145] underline decoration-[#d97706] underline-offset-4 [animation-delay:450ms]"
          >
            What&apos;s new · v{HARDPOINT_VERSION}
          </Link>
        </div>
      </main>
    </>
  );
}
