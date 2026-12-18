"use client";

import { useEffect } from "react";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import {
  SEASON_RULES,
  type SeasonRecord,
  roman,
} from "@/lib/hardpoint/seasons/seasons";
import { NEON_VAR } from "../faction/factionStyle";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED } from "../menu/look";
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
      className={`fixed inset-0 z-50 flex touch-pan-y justify-center overflow-y-auto overscroll-contain bg-[#070b11]/70 backdrop-blur-md ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <TopExit
        label="Continue"
        testId="hp-season-end-close"
        isRight
        onClick={onDone}
      />
      <div className="flex h-fit w-full max-w-md flex-col gap-4 pt-12 sm:max-w-xl hp-big:my-auto hp-big:max-w-3xl hp-big:gap-6 hp-big:py-12 hp-wide:max-w-6xl">
        <header className="hp-land flex flex-col gap-2 hp-big:gap-4">
          <p className={`text-sm hp-big:text-lg ${MUTED}`}>
            Season {record.season} · The ledger closes
          </p>
          <h2
            id="hp-season-end-title"
            className={`${HEADING} text-6xl hp-big:text-8xl`}
          >
            Season {record.season} is over
          </h2>
          <p className="max-w-prose text-sm leading-relaxed text-[#c3cad4] hp-big:text-lg">
            Every ladder drops {SEASON_RULES.drop} ranks, and Season {next}{" "}
            begins now.
            {marked.length > 0
              ? " Finishing at Warlord earned a prestige mark, for good."
              : ""}
          </p>
        </header>

        <ol className="flex flex-col border-b border-white/15 hp-wide:grid hp-wide:grid-cols-2 hp-wide:gap-x-10">
          {record.rows.map((row, i) => (
            <li
              key={row.faction}
              data-testid={`hp-season-end-${row.faction}`}
              data-final={row.final}
              data-next={row.next}
              data-marked={row.isMarked}
              className={`${NEON_VAR[row.faction]} hp-land ${DELAYS[i % DELAYS.length]} flex flex-col gap-2 border-t border-white/15 py-3 hp-big:py-5`}
            >
              <div className="flex items-center gap-4 hp-big:gap-6">
                <RankBadge
                  rank={row.final}
                  className="size-20 shrink-0 hp-big:size-32"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2">
                    <FactionName
                      faction={row.faction}
                      isFull
                      className="text-sm hp-big:text-lg"
                    />
                    <PrestigeMark marks={row.marks} size="small" />
                  </span>
                  <span className={`${HEADING} text-4xl hp-big:text-6xl`}>
                    {rankName(row.final)}
                  </span>
                  <span
                    className={`text-xs leading-snug hp-big:text-base ${MUTED}`}
                  >
                    Best this season: {rankName(row.peak)}
                    {row.warlordWins > 0
                      ? ` · ${row.warlordWins} Warlord ${row.warlordWins === 1 ? "victory" : "victories"}`
                      : ""}
                  </span>
                </span>
                <span
                  aria-label={`Starts Season ${next} at ${rankName(row.next)}`}
                  className="flex w-20 shrink-0 flex-col items-center gap-1 text-center hp-big:w-28"
                >
                  <span className={`text-xs hp-big:text-sm ${MUTED}`}>
                    Season {next}
                  </span>
                  <RankBadge
                    rank={row.next}
                    className="size-10 hp-big:size-14"
                  />
                  <span
                    className={`${HEADING} text-base font-semibold hp-big:text-xl`}
                  >
                    {rankName(row.next)}
                  </span>
                </span>
              </div>
              {row.isMarked && (
                <p
                  data-testid={`hp-season-end-mark-${row.faction}`}
                  className="flex items-center gap-3"
                >
                  <PrestigeMark marks={row.marks} size="large" />
                  <span className="text-sm leading-snug hp-big:text-base">
                    Mark {roman(row.marks)} earned. It stays on your Walker and
                    your badge.
                  </span>
                </p>
              )}
            </li>
          ))}
        </ol>

        <p className="text-sm leading-relaxed text-[#a9b4c2] hp-big:text-base">
          You keep your Scrap, purchases, factions and records. The Hall of
          Service keeps your best. One page is still sealed from the winter of
          the Stall.
        </p>
        <button
          type="button"
          data-testid="hp-season-end-continue"
          onClick={onDone}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-[1.75rem] font-semibold hp-big:min-h-16 hp-big:w-full hp-big:max-w-md hp-big:text-3xl`}
        >
          Begin Season {next}
        </button>
      </div>
    </div>
  );
}
