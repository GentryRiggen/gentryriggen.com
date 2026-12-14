"use client";

import { useEffect } from "react";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import {
  SEASON_RULES,
  type SeasonRecord,
  roman,
} from "@/lib/hardpoint/seasons/seasons";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";
import TopExit from "../menu/TopExit";
import RankBadge from "../ranked/RankBadge";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import PrestigeMark from "./PrestigeMark";

/** Each row arrives a beat after the last (full strings for Tailwind). */
const DELAYS = [
  "[animation-delay:120ms]",
  "[animation-delay:210ms]",
  "[animation-delay:300ms]",
  "[animation-delay:390ms]",
] as const;

interface SeasonEndProps {
  record: SeasonRecord;
  /** The season beginning now. */
  next: number;
  onDone: () => void;
}

/**
 * A season is over (0.21.0), shown once on the first look after it: each
 * faction's final rank, any mark it earned, and where the reset puts it.
 * A plain report in faction colours: no confetti, nothing to chase.
 * Continue at the top and the bottom; Escape or Enter closes it too. On an
 * iPad (0.22.3) it grows, and on its side the factions sit two by two.
 */
export default function SeasonEnd({ record, next, onDone }: SeasonEndProps) {
  const marked = record.rows.filter((r) => r.isMarked);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-season-end-title"
      data-testid="hp-season-end"
      data-season={record.season}
      className={`fixed inset-0 z-50 flex touch-pan-y justify-center overflow-y-auto overscroll-contain bg-[radial-gradient(ellipse_at_50%_0%,#2a2210_0%,#0b0f14_60%)] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <TopExit
        label="Continue"
        testId="hp-season-end-close"
        isRight
        onClick={onDone}
      />
      <div className="flex h-fit w-full max-w-md flex-col gap-3 pt-14 sm:max-w-xl hp-big:my-auto hp-big:max-w-3xl hp-big:gap-5 hp-big:py-16 hp-wide:max-w-6xl">
        <header className="hp-rise flex flex-col gap-1 text-center hp-big:gap-3">
          <p
            className={`${DISPLAY} text-xs font-bold tracking-[0.3em] text-[#e6edf0]/60 uppercase hp-big:text-base`}
          >
            Season {record.season} · Final standings
          </p>
          <h2
            id="hp-season-end-title"
            className={`${DISPLAY} text-4xl leading-none font-black tracking-wide text-[#ffc145] uppercase hp-big:text-7xl`}
          >
            Season {record.season} is over
          </h2>
          <p className="text-sm leading-snug text-[#e6edf0]/75 hp-big:text-xl">
            Every ladder drops {SEASON_RULES.drop} ranks, and Season {next}{" "}
            begins now.
            {marked.length > 0
              ? " Finishing at Warlord earned a prestige mark, for good."
              : ""}
          </p>
        </header>

        <ol className="flex flex-col gap-2 hp-big:gap-4 hp-wide:flex-row hp-wide:flex-wrap hp-wide:justify-center">
          {record.rows.map((row, i) => {
            const tone = factionStyle(row.faction);
            return (
              <li
                key={row.faction}
                data-testid={`hp-season-end-${row.faction}`}
                data-final={row.final}
                data-next={row.next}
                data-marked={row.isMarked}
                className={`hp-enter relative ${DELAYS[i % DELAYS.length]} overflow-hidden hp-wide:w-[calc(50%-0.5rem)] rounded-2xl border-2 bg-[#10161d]/95 shadow-[0_10px_30px_rgba(0,0,0,.45)] ${tone.border}`}
              >
                <p
                  className={`${DISPLAY} flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold tracking-wide uppercase hp-big:gap-2 hp-big:px-5 hp-big:py-2.5 hp-big:text-lg ${tone.header} ${tone.text}`}
                >
                  <FactionEmblem
                    faction={row.faction}
                    className="size-4 hp-big:size-6"
                  />
                  {FACTIONS[row.faction].name}
                  <PrestigeMark
                    marks={row.marks}
                    size="small"
                    className="ml-auto"
                  />
                </p>
                <div className="flex items-center gap-3 p-3 hp-big:gap-5 hp-big:p-5">
                  <RankBadge
                    rank={row.final}
                    className="size-14 shrink-0 hp-big:size-24"
                  />
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span className="text-xs text-[#e6edf0]/60 hp-big:text-base">
                      Finished
                    </span>
                    <span
                      className={`${DISPLAY} text-2xl font-black text-[#e6edf0] hp-big:text-4xl`}
                    >
                      {rankName(row.final)}
                    </span>
                    <span className="text-xs text-[#e6edf0]/60 hp-big:mt-1 hp-big:text-base">
                      Best this season: {rankName(row.peak)}
                      {row.warlordWins > 0
                        ? ` · ${row.warlordWins} Warlord ${row.warlordWins === 1 ? "victory" : "victories"}`
                        : ""}
                    </span>
                  </span>
                  <span
                    aria-label={`Starts Season ${next} at ${rankName(row.next)}`}
                    className="flex shrink-0 flex-col items-center gap-0.5 hp-big:gap-1"
                  >
                    <span className="text-[10px] tracking-wide text-[#e6edf0]/55 uppercase hp-big:text-sm">
                      Season {next}
                    </span>
                    <RankBadge
                      rank={row.next}
                      className="size-9 hp-big:size-14"
                    />
                    <span
                      className={`${DISPLAY} text-xs font-bold text-[#7dd3fc] hp-big:text-base`}
                    >
                      {rankName(row.next)}
                    </span>
                  </span>
                </div>
                {row.isMarked && (
                  <p
                    data-testid={`hp-season-end-mark-${row.faction}`}
                    className="flex items-center gap-2 border-t border-[#f2cf6b]/30 bg-[#1a1206]/80 px-3 py-2 hp-big:gap-3 hp-big:px-5 hp-big:py-3"
                  >
                    <PrestigeMark marks={row.marks} size="large" />
                    <span className="text-sm leading-snug text-[#f6de92] hp-big:text-lg">
                      Mark {roman(row.marks)} earned. It stays on your Walker
                      and your badge.
                    </span>
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        <p className="text-center text-xs leading-snug text-[#e6edf0]/60 hp-big:text-base">
          Kept for good: your Scrap, everything you bought, your factions, your
          records and the Hall of Service.
        </p>
        <button
          type="button"
          data-testid="hp-season-end-continue"
          onClick={onDone}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-xl font-black tracking-wide uppercase hp-big:min-h-16 hp-big:w-full hp-big:max-w-md hp-big:self-center hp-big:text-2xl`}
        >
          Begin Season {next}
        </button>
      </div>
    </div>
  );
}
