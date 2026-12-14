import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { Career } from "@/lib/hardpoint/ranked/career";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import {
  SEASON_RULES,
  type SeasonState,
  daysLeftLine,
} from "@/lib/hardpoint/seasons/seasons";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";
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
  const tone = factionStyle(faction);
  return (
    <li
      data-testid={testId}
      data-peak={peak}
      className={`flex items-center gap-2.5 rounded-xl border bg-[#0b0f14]/60 px-2 py-1.5 md:gap-3 md:px-3 md:py-2.5 ${tone.border}`}
    >
      <RankBadge rank={peak} className="size-10 shrink-0 md:size-14" />
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span
          className={`${DISPLAY} flex items-center gap-1 text-xs font-bold tracking-wide uppercase ${tone.text}`}
        >
          <FactionEmblem faction={faction} className="size-3" />
          {FACTIONS[faction].short}
          {marks > 0 && <PrestigeMark marks={marks} size="small" />}
        </span>
        <span
          className={`${DISPLAY} text-lg font-black text-[#e6edf0] md:text-xl`}
        >
          {rankName(peak)}
        </span>
        {final !== undefined && final !== peak && (
          <span className="text-[11px] text-[#e6edf0]/55">
            Finished {rankName(final)}
          </span>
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
      className={`fixed inset-0 z-50 flex touch-pan-y justify-center overflow-y-auto overscroll-contain bg-[#0b0f14] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-4 sm:max-w-xl md:max-w-4xl md:gap-5">
        <button
          type="button"
          data-testid="hp-hall-back"
          onClick={onClose}
          className={`${DISPLAY} flex min-h-11 w-fit shrink-0 touch-manipulation items-center rounded-xl border-2 border-[#7dd3fc]/60 px-3 text-base font-bold md:min-h-12 md:px-4 md:text-lg text-[#7dd3fc] transition-colors active:bg-[#7dd3fc]/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
        >
          ‹ Back
        </button>
        <header className="flex flex-col gap-1">
          <h2
            id="hp-hall-title"
            className={`${DISPLAY} text-3xl font-black tracking-wide text-[#ffc145] md:text-5xl`}
          >
            Hall of Service
          </h2>
          <p className="text-sm leading-snug text-[#e6edf0]/70 md:max-w-2xl md:text-base">
            Each season lasts {SEASON_RULES.lengthDays / 7} weeks. When it ends,
            every ladder drops {SEASON_RULES.drop} ranks, and a faction that
            finishes at Warlord earns a prestige mark for good.
          </p>
        </header>

        <section
          aria-labelledby="hp-hall-marks"
          className="flex flex-col gap-2"
        >
          <h3 id="hp-hall-marks" className={SECTION_TITLE}>
            Marks
          </h3>
          <ul className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            {factions.map((f) => {
              const tone = factionStyle(f);
              return (
                <li
                  key={f}
                  data-testid={`hp-hall-marks-${f}`}
                  data-marks={seasons.marks[f]}
                  className={`flex min-h-11 items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 ${tone.chip}`}
                >
                  <FactionEmblem faction={f} className="size-4" />
                  <span
                    className={`${DISPLAY} min-w-0 flex-1 truncate text-sm font-bold`}
                  >
                    {FACTIONS[f].short}
                  </span>
                  {seasons.marks[f] > 0 ? (
                    <PrestigeMark marks={seasons.marks[f]} />
                  ) : (
                    <span
                      aria-label="No marks yet"
                      className="text-sm text-[#e6edf0]/40"
                    >
                      —
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section
          data-testid="hp-hall-current"
          data-season={seasons.current}
          className="flex flex-col gap-2 rounded-2xl border-2 border-[#ffc145]/50 bg-[#1a232d]/90 p-3 md:gap-3 md:p-5"
        >
          <h3
            className={`${DISPLAY} flex items-baseline justify-between gap-2 text-xl font-black text-[#e6edf0]`}
          >
            Season {seasons.current}
            <span className="text-sm font-bold text-[#ffc145]">
              Under way · {daysLeftLine(daysLeft)}
            </span>
          </h3>
          <p className="text-xs text-[#e6edf0]/55">Best rank so far</p>
          <ul className="grid grid-cols-1 gap-1.5 min-[380px]:grid-cols-2 md:grid-cols-4 md:gap-3">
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
            className="rounded-2xl border-2 border-dashed border-[#334155] p-4 text-center text-sm leading-snug text-[#e6edf0]/60"
          >
            No season has ended yet. When Season {seasons.current} ends, each
            faction&apos;s best rank is kept here for good.
          </p>
        ) : (
          // An iPad sets the past seasons two across.
          <div className="flex flex-col gap-4 md:grid md:grid-cols-2 md:gap-5">
            {past.map((record) => (
              <section
                key={record.season}
                data-testid={`hp-hall-season-${record.season}`}
                className="flex flex-col gap-2 rounded-2xl border-2 border-[#334155] bg-[#10161d]/90 p-3"
              >
                <h3 className={`${DISPLAY} text-xl font-black text-[#e6edf0]`}>
                  Season {record.season}
                </h3>
                <ul className="grid grid-cols-1 gap-1.5 min-[380px]:grid-cols-2">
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
          className={`${GHOST_BUTTON} min-h-12 text-base md:min-h-14 md:text-lg`}
        >
          Close
        </button>
      </div>
    </div>
  );
}
