import { commanderById } from "@/lib/hardpoint/commander/commanders";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { CareerOutcome } from "@/lib/hardpoint/ranked/career";
import type { ScrapGain } from "@/lib/hardpoint/ranked/finish";
import { type Trees, nextSpecial } from "@/lib/hardpoint/tree/tree";
import { rankName, starsFor } from "@/lib/hardpoint/ranked/ranks";
import { hardpointAt, takingRank } from "@/lib/hardpoint/ranked/hardpoints";
import type { Rewards } from "@/lib/hardpoint/rewards";
import { hasRewards } from "@/lib/hardpoint/rewards";
import Debrief from "../contracts/Debrief";
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import { NEON_VAR, factionStyle } from "../faction/factionStyle";
import { HEADING, MUTED } from "../menu/look";
import NextUpgrade from "../tree/NextUpgrade";
import ScrapIcon from "../tree/ScrapIcon";
import { rankWords } from "./rankWords";
import WatchBack from "../watch/WatchBack";
import StarRow from "./StarRow";

interface RankedWinProps {
  outcome: CareerOutcome;
  /** What it pays (once Scrap is open). */
  scrap: ScrapGain | null;
  /** What each faction has bought: the next special card is named. */
  trees: Trees;
  /** Who you fight next. */
  next: CommanderId;
  /** Contracts and chevrons it paid (0.80.0): the debrief, last. */
  rewards?: Rewards | null;
  /** Opens the battle again to step through it (0.98.0). */
  onWatch?: () => void;
}

/**
 * An ordinary ranked win, on the victory screen itself (0.59.0): the star,
 * the Scrap and who is next, so the next fight is one tap away. A promotion,
 * a recruit or anything else it won you still gets its own screen. What
 * else it paid (contracts, chevrons) is the debrief, under the rest.
 */
export default function RankedWin({
  outcome,
  scrap,
  trees,
  next,
  rewards = null,
  onWatch,
}: RankedWinProps) {
  const { after } = outcome;
  const foe = commanderById(next);
  const gained = scrap ? scrap.base + scrap.bonus : 0;
  const hasNext =
    scrap !== null && nextSpecial(scrap.total, trees, outcome.faction) !== null;
  return (
    <div
      data-testid="hp-ranked-win"
      className={`${NEON_VAR[outcome.faction]} hp-rise flex flex-col divide-y divide-white/15 [@media(max-height:480px)]:flex-row [@media(max-height:480px)]:items-center [@media(max-height:480px)]:justify-between [@media(max-height:480px)]:gap-4 [@media(max-height:480px)]:divide-y-0`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-center gap-2.5">
            <span className={`${HEADING} text-2xl hp-big:text-3xl`}>
              {rankName(after.rank)}
            </span>
            <StarRow
              filled={after.stars}
              total={starsFor(after.rank)}
              gained={Math.min(outcome.starsWon, after.stars)}
            />
          </span>
          <span
            data-testid="hp-ranked-win-line"
            className={`text-sm leading-snug hp-big:text-base [@media(max-height:480px)]:hidden ${MUTED}`}
          >
            {rankWords(outcome).line}
          </span>
          {takingRank(after) !== null && (
            <span
              data-testid="hp-ranked-win-goal"
              className={`text-sm leading-snug hp-big:text-base [@media(max-height:480px)]:hidden ${MUTED}`}
            >
              Taking{" "}
              <span className="text-[#eef2f7]">
                {hardpointAt(takingRank(after) ?? 0).name}
              </span>
            </span>
          )}
        </span>
        {scrap && (
          <span
            data-testid="hp-ranked-win-scrap"
            aria-label={`${gained} Scrap earned, ${scrap.total} in all`}
            className="flex shrink-0 flex-col items-end gap-1"
          >
            <span
              className={`${HEADING} flex items-center gap-1.5 text-2xl text-[var(--hp-neon,#f2c14e)] hp-big:text-3xl`}
            >
              +{gained}
              <ScrapIcon className="size-5" />
            </span>
            {!hasNext && (
              <span
                className={`text-sm tabular-nums [@media(max-height:480px)]:hidden ${MUTED}`}
              >
                {scrap.total} Scrap
              </span>
            )}
          </span>
        )}
        {scrap && hasNext && (
          <NextUpgrade
            faction={outcome.faction}
            scrap={scrap.total}
            trees={trees}
            className={`w-full text-sm leading-snug hp-big:text-base [@media(max-height:480px)]:hidden ${MUTED}`}
          />
        )}
      </div>
      <div
        data-testid="hp-ranked-win-next"
        data-commander={foe.id}
        className="flex min-w-0 items-center gap-3 py-2.5"
      >
        <span
          className={`relative block size-12 shrink-0 overflow-hidden [@media(max-height:480px)]:size-10 rounded-[6px] border bg-[#0b1118] hp-big:size-14 ${factionStyle(foe.faction).border}`}
        >
          <Portrait id={foe.id} className={PORTRAIT_FILL} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={`text-sm ${MUTED}`}>Next opponent</span>
          <span
            className={`${HEADING} truncate pb-0.5 text-2xl hp-big:text-3xl [@media(max-height:480px)]:text-xl`}
          >
            {foe.name}
          </span>
        </span>
        {/* In a row that is there anyway: a short phone has no room for more.
            On its side it has none here either (CommanderDefeat's corner). */}
        {onWatch && (
          <WatchBack
            onWatch={onWatch}
            className="shrink-0 [@media(max-height:480px)]:hidden"
          />
        )}
      </div>
      {rewards && hasRewards(rewards) && (
        <Debrief
          rewards={rewards}
          className="py-1 [@media(max-height:480px)]:max-w-[40%]"
        />
      )}
    </div>
  );
}
