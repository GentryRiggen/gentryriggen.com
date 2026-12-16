import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { Career } from "@/lib/hardpoint/ranked/career";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import {
  SEASON_RULES,
  type SeasonState,
  daysLeftLine,
} from "@/lib/hardpoint/seasons/seasons";
import { NEON_VAR } from "../faction/factionStyle";
import Chevron from "../menu/Chevron";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED, TEXT_BUTTON } from "../menu/look";
import { SECTION_TITLE } from "../menu/DeckPicker";
import RankBadge from "../ranked/RankBadge";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import PrestigeMark from "./PrestigeMark";

interface HallOfServiceProps {
  seasons: SeasonState;
  career: Career;
  /** Days left in the current season. */
  daysLeft: number;
  onClose: () => void;
}

interface PeakProps {
  faction: FactionId;
  peak: number;
  /** Where it finished (a finished season). */
  final?: number;
  /** A mark earned that season, and the count it reached. */
  marks?: number;
  testId: string;
}

/** One faction's best rank in a season. */
function Peak({ faction, peak, final, marks = 0, testId }: PeakProps) {
  return (
    <li
      data-testid={testId}
      data-peak={peak}
      className={`${NEON_VAR[faction]} flex items-center gap-3 py-2`}
    >
      <RankBadge rank={peak} className="size-14 shrink-0 md:size-16" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-1.5">
          <FactionName faction={faction} className="text-xs md:text-sm" />
          {marks > 0 && <PrestigeMark marks={marks} size="small" />}
        </span>
        <span className={`${HEADING} text-2xl`}>{rankName(peak)}</span>
        {final !== undefined && final !== peak && (
          <span className={`text-xs ${MUTED}`}>Finished {rankName(final)}</span>
        )}
      </span>
    </li>
  );
}

/**
 * The Hall of Service (0.21.0): each faction's peak rank in every season,
 * newest first, the season under way on top, and the marks each faction
 * holds. Opt-in, from the rank screen; Back at the top.
 */
export default function HallOfService({
  seasons,
  career,
  daysLeft,
  onClose,
}: HallOfServiceProps) {
  const past = [...seasons.history].reverse();
  const factions = career.unlocked;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-hall-title"
      data-testid="hp-hall"
      className={`fixed inset-0 z-50 flex touch-pan-y justify-center overflow-y-auto overscroll-contain bg-[#000000] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-5 sm:max-w-xl md:max-w-4xl md:gap-6">
        <header className="flex flex-col gap-1">
          <div className="flex min-h-11 items-center gap-1">
            <button
              type="button"
              data-testid="hp-hall-back"
              aria-label="Back"
              onClick={onClose}
              className={`${TEXT_BUTTON} -ml-3 flex size-11 shrink-0 items-center justify-center`}
            >
              <Chevron direction="left" className="size-5" />
            </button>
            <h2
              id="hp-hall-title"
              className={`${HEADING} py-1 text-4xl md:text-5xl`}
            >
              Hall of Service
            </h2>
          </div>
          <p
            className={`text-sm leading-relaxed md:max-w-2xl md:text-base ${MUTED}`}
          >
            Each season lasts {SEASON_RULES.lengthDays / 7} weeks. When it ends,
            every ladder drops {SEASON_RULES.drop} ranks, and a faction that
            finishes at Warlord earns a prestige mark for good.
          </p>
        </header>

        <section
          aria-labelledby="hp-hall-marks"
          className="flex flex-col gap-2 border-t border-[#262b33] pt-5"
        >
          <h3 id="hp-hall-marks" className={SECTION_TITLE}>
            Marks
          </h3>
          <ul className="grid grid-cols-2 gap-x-6 md:grid-cols-4">
            {factions.map((f) => (
              <li
                key={f}
                data-testid={`hp-hall-marks-${f}`}
                data-marks={seasons.marks[f]}
                className="flex min-h-11 items-center justify-between gap-2"
              >
                <FactionName faction={f} />
                {seasons.marks[f] > 0 ? (
                  <PrestigeMark marks={seasons.marks[f]} />
                ) : (
                  <span aria-label="No marks yet" className={MUTED}>
                    —
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section
          data-testid="hp-hall-current"
          data-season={seasons.current}
          className="flex flex-col gap-1 border-t border-[#262b33] pt-5"
        >
          <h3
            className={`${SECTION_TITLE} flex items-baseline justify-between gap-2`}
          >
            Season {seasons.current}
            <span className="font-[family-name:var(--font-hp-body)] text-sm font-normal text-[var(--hp-neon,#e4ff1a)]">
              Under way · {daysLeftLine(daysLeft)}
            </span>
          </h3>
          <p className={`text-sm ${MUTED}`}>Best rank so far</p>
          <ul className="grid grid-cols-2 gap-x-4 md:grid-cols-4">
            {factions.map((f) => (
              <Peak
                key={f}
                faction={f}
                peak={seasons.peaks[f]}
                testId={`hp-hall-now-${f}`}
              />
            ))}
          </ul>
        </section>

        {past.length === 0 ? (
          <p
            data-testid="hp-hall-empty"
            className="border-t border-[#262b33] pt-5 text-sm leading-relaxed text-[#98a2b0]"
          >
            No season has ended yet. When Season {seasons.current} ends, each
            faction&apos;s best rank is kept here for good.
          </p>
        ) : (
          // An iPad sets the past seasons two across.
          <div className="flex flex-col gap-5 md:grid md:grid-cols-2 md:gap-x-10">
            {past.map((record) => (
              <section
                key={record.season}
                data-testid={`hp-hall-season-${record.season}`}
                className="flex flex-col gap-1 border-t border-[#262b33] pt-5"
              >
                <h3 className={SECTION_TITLE}>Season {record.season}</h3>
                <ul className="grid grid-cols-2 gap-x-4">
                  {record.rows.map((row) => (
                    <Peak
                      key={row.faction}
                      faction={row.faction}
                      peak={row.peak}
                      final={row.final}
                      marks={row.isMarked ? row.marks : 0}
                      testId={`hp-hall-${record.season}-${row.faction}`}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        <button
          type="button"
          data-testid="hp-hall-close"
          onClick={onClose}
          className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl`}
        >
          Close
        </button>
      </div>
    </div>
  );
}
