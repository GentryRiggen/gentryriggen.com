"use client";

import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { Contract } from "@/lib/hardpoint/contracts/catalog";
import { DAILY_SLOTS } from "@/lib/hardpoint/contracts/catalog";
import {
  canSwap,
  contractPoster,
  contractTitle,
} from "@/lib/hardpoint/contracts/contracts";
import { DAY_MS, nextDayAt, weekEndsAt } from "@/lib/hardpoint/contracts/state";
import type { SaveData } from "@/lib/hardpoint/save";
import FactionEmblem from "../faction/FactionEmblem";
import { NEON_VAR } from "../faction/factionStyle";
import { FOCUS, HEADING, MUTED } from "../menu/look";
import { SECTION_TITLE } from "../menu/DeckPicker";
import TopExit from "../menu/TopExit";
import ScrapIcon from "../tree/ScrapIcon";
import { DISPLAY, SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import ProgressBar from "./ProgressBar";

const HOUR_MS = 3_600_000;

/** "5h", "1h": hours until `atMs`, rounded up (never 0h). */
export function hoursUntil(atMs: number, nowMs: number): string {
  return `${Math.max(1, Math.ceil((atMs - nowMs) / HOUR_MS))}h`;
}

/** The weekly's time left: "3 days left", "1 day left", "Ends in 5h". */
export function weekLeft(nowMs: number): string {
  const left = weekEndsAt(nowMs) - nowMs;
  if (left < DAY_MS) return `Ends in ${hoursUntil(weekEndsAt(nowMs), nowMs)}`;
  // Today counts: Saturday afternoon has 2 days left, Saturday and Sunday.
  const days = Math.ceil(left / DAY_MS);
  return `${days} ${days === 1 ? "day" : "days"} left`;
}

interface ContractsProps {
  save: SaveData;
  /** Whose light the screen is in. */
  faction: FactionId;
  /** Now, by the game's clock. */
  nowMs: number;
  /** Swaps a daily for another (once a UTC day). */
  onSwap: (id: string) => void;
  onBack: () => void;
}

/**
 * Contracts (0.77.0): what the faction leaders have posted. The weekly
 * first with its days left, then the dailies, each with who posted it,
 * what it asks, how far along it is and what it pays. One daily may be
 * swapped a day. A finished contract pays at once, so there is nothing to
 * claim here, and nothing on it moves.
 */
export default function Contracts({
  save,
  faction,
  nowMs,
  onSwap,
  onBack,
}: ContractsProps) {
  const { weekly, daily } = save.contracts;
  const isSwapOpen = canSwap(save.contracts, nowMs);
  const empty = DAILY_SLOTS - daily.length;
  return (
    <main
      data-testid="hp-contracts"
      className={`${NEON_VAR[faction]} relative flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <TopExit label="Back" testId="hp-contracts-back" onClick={onBack} />
      <div className="mt-12 flex h-fit w-full max-w-md flex-col gap-6 pb-6 sm:max-w-xl md:mt-14">
        <div className="flex flex-col gap-1">
          <h1 className={`${HEADING} text-[2rem] md:text-5xl`}>Contracts</h1>
          <p className={`text-sm leading-snug md:text-base ${MUTED}`}>
            Ranked battles and duels count. A finished contract pays at once.
          </p>
        </div>

        <section
          aria-labelledby="hp-contracts-weekly"
          className="flex flex-col"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="hp-contracts-weekly" className={SECTION_TITLE}>
              This week
            </h2>
            <span
              data-testid="hp-contracts-week-left"
              className={`text-sm ${MUTED}`}
            >
              {weekLeft(nowMs)}
            </span>
          </div>
          {weekly ? (
            <ul>
              <ContractRow contract={weekly} save={save} />
            </ul>
          ) : (
            <p
              data-testid="hp-contracts-weekly-done"
              className={`border-b border-white/15 py-3 text-sm ${MUTED}`}
            >
              Done for this week. The next one is posted Monday.
            </p>
          )}
        </section>

        <section aria-labelledby="hp-contracts-daily" className="flex flex-col">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="hp-contracts-daily" className={SECTION_TITLE}>
              Today
            </h2>
            {isSwapOpen && (
              <span className={`text-sm ${MUTED}`}>
                One swap a day, before you start one
              </span>
            )}
          </div>
          <ul>
            {daily.map((contract) => (
              <ContractRow
                key={contract.id}
                contract={contract}
                save={save}
                onSwap={
                  // Only one not started: a swap starts the new one at 0.
                  isSwapOpen && contract.progress === 0
                    ? () => onSwap(contract.id)
                    : undefined
                }
              />
            ))}
          </ul>
          {empty > 0 && (
            <p
              data-testid="hp-contracts-next"
              className={`border-b border-dashed border-white/15 py-3 text-sm ${MUTED}`}
            >
              Next contract in {hoursUntil(nextDayAt(nowMs), nowMs)}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

interface ContractRowProps {
  contract: Contract;
  save: SaveData;
  /** Left out when today's swap is spent (and for the weekly). */
  onSwap?: () => void;
}

/** One contract: who posted it, what it asks, how far along, what it pays. */
function ContractRow({ contract, save, onSwap }: ContractRowProps) {
  const poster = contractPoster(contract, save);
  const title = contractTitle(contract);
  const { progress, target, scrap } = contract;
  return (
    <li
      data-testid={`hp-contract-${contract.id}`}
      data-kind={contract.kind}
      data-template={contract.template}
      className="flex flex-col gap-2 border-b border-white/15 py-3"
    >
      <span className={`flex items-center gap-1.5 text-xs md:text-sm ${MUTED}`}>
        <FactionEmblem faction={poster.faction} className="size-3.5" />
        <span className="truncate">{poster.name}</span>
      </span>
      <span className="flex items-start justify-between gap-3">
        <span
          className={`${DISPLAY} text-xl leading-tight font-semibold text-[#eef2f7] md:text-2xl`}
        >
          {title}
        </span>
        <span
          aria-label={`Pays ${scrap} Scrap`}
          className={`${DISPLAY} flex shrink-0 items-center gap-1 text-xl leading-tight font-semibold text-[var(--hp-neon,#f2c14e)] tabular-nums md:text-2xl`}
        >
          {scrap}
          <ScrapIcon className="size-4" />
        </span>
      </span>
      <span className="flex items-center gap-3">
        <ProgressBar
          progress={progress}
          target={target}
          label={`${title}: ${progress} of ${target}`}
          className="h-1 flex-1"
        />
        <span
          className={`shrink-0 text-sm tabular-nums ${MUTED}`}
          aria-hidden="true"
        >
          {progress}/{target}
        </span>
        {onSwap && (
          <button
            type="button"
            data-testid={`hp-contract-swap-${contract.id}`}
            aria-label={`Swap ${title}`}
            onClick={onSwap}
            className={`${FOCUS} -my-2 min-h-11 shrink-0 touch-manipulation rounded-[4px] border border-white/25 px-3 text-sm font-semibold text-[#eef2f7] transition-colors active:bg-white/10`}
          >
            Swap
          </button>
        )}
      </span>
    </li>
  );
}
