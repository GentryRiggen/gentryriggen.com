import { cardDef } from "@/lib/hardpoint/battle/cards";
import { hasRewards, type Rewards } from "@/lib/hardpoint/rewards";
import { MEDALS } from "@/lib/hardpoint/file/medals";
import { tierName } from "@/lib/hardpoint/service/records";
import CountUp from "../battle/CountUp";
import Medal from "../file/Medal";
import { MUTED } from "../menu/look";
import ServiceMark from "../service/ServiceMark";
import ScrapIcon from "../tree/ScrapIcon";
import { DISPLAY } from "../styles";
import ProgressBar from "./ProgressBar";

interface DebriefProps {
  rewards: Rewards | null;
  /** Its edges and spacing (a hairline above and below by default). */
  className?: string;
}

const ROW = "flex min-w-0 items-center gap-3 py-1.5";
const NAME = `${DISPLAY} min-w-0 flex-1 truncate text-lg leading-tight font-semibold text-[#eef2f7] hp-big:text-xl`;

/**
 * The debrief (0.80.0): what a battle paid beyond its own Scrap. Finished
 * contracts first, their Scrap counted up; then contracts it moved on,
 * from where they were to where they are; then cards it promoted, with
 * their new chevrons. Nothing at all when the battle changed none of it.
 * Calm and static: the one count is the only motion.
 */
export default function Debrief({
  rewards,
  className = "border-y border-white/15",
}: DebriefProps) {
  if (!rewards || !hasRewards(rewards)) return null;
  const done = rewards.contracts.filter((t) => t.done);
  const moved = rewards.contracts.filter((t) => !t.done);
  return (
    <section
      aria-label="Debrief"
      data-testid="hp-debrief"
      className={`flex w-full min-w-0 flex-col divide-y divide-white/10 ${className}`}
    >
      {rewards.medals.length > 0 && (
        <ul aria-label="Medals earned" className="py-1">
          {rewards.medals.map((id) => (
            <li key={id} data-testid={`hp-debrief-medal-${id}`} className={ROW}>
              <Medal id={id} className="h-16 shrink-0 hp-big:h-20" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`text-xs ${MUTED}`}>Medal earned</span>
                <span className={NAME}>{MEDALS[id].name}</span>
                <span
                  className={`text-xs leading-snug hp-big:text-sm ${MUTED}`}
                >
                  {MEDALS[id].line}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 && (
        <ul aria-label="Contracts finished" className="py-1">
          {done.map((tick) => (
            <li
              key={tick.id}
              data-testid={`hp-debrief-done-${tick.id}`}
              className={ROW}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`text-xs ${MUTED}`}>Contract finished</span>
                <span className={NAME}>{tick.title}</span>
              </span>
              <span
                aria-label={`${tick.scrap} Scrap`}
                className={`${DISPLAY} flex shrink-0 items-center gap-1 text-xl font-semibold text-[var(--hp-neon,#f2c14e)] tabular-nums hp-big:text-2xl`}
              >
                +<CountUp to={tick.scrap} delayMs={200} />
                <ScrapIcon className="size-4" />
              </span>
            </li>
          ))}
        </ul>
      )}
      {moved.length > 0 && (
        <ul aria-label="Contracts moved on" className="py-1">
          {moved.map((tick) => (
            <li
              key={tick.id}
              data-testid={`hp-debrief-tick-${tick.id}`}
              className="flex min-w-0 flex-col gap-1 py-1.5"
            >
              <span className="flex min-w-0 items-baseline gap-3">
                <span className={NAME}>{tick.title}</span>
                <span
                  className={`shrink-0 text-sm tabular-nums ${MUTED}`}
                  aria-label={`${tick.before} to ${tick.progress} of ${tick.target}`}
                >
                  {tick.before} → {tick.progress}/{tick.target}
                </span>
              </span>
              <ProgressBar
                progress={tick.progress}
                target={tick.target}
                before={tick.before}
                label={`${tick.title}: ${tick.progress} of ${tick.target}`}
              />
            </li>
          ))}
        </ul>
      )}
      {rewards.chevrons.length > 0 && (
        <div className="flex flex-col gap-2.5 py-2.5">
          {byTier(rewards.chevrons).map(({ tier, cards }) => (
            <div
              key={tier}
              data-testid={`hp-debrief-tier-${tier}`}
              className="flex flex-col gap-1.5"
            >
              <p className="flex items-center gap-1.5 text-xs">
                <span className={MUTED}>Promoted to</span>
                <span className="font-semibold text-[#eef2f7]">
                  {tierName(tier)}
                </span>
                <ServiceMark
                  tier={tier}
                  isLabelled={false}
                  className="size-3.5 text-[var(--hp-neon,#f2c14e)]"
                />
              </p>
              <ul
                aria-label={`Cards promoted to ${tierName(tier)}`}
                className="flex flex-wrap gap-1.5"
              >
                {cards.map((card) => (
                  <li
                    key={card}
                    data-testid={`hp-debrief-card-${card}`}
                    data-tier={tier}
                    className={`${DISPLAY} rounded-[4px] border border-white/15 bg-white/[.06] px-2 py-0.5 text-base leading-snug font-semibold text-[#eef2f7] hp-big:text-lg`}
                  >
                    {cardDef(card).name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Promotions by the tier reached, highest first, each in the tally's order. */
function byTier(
  chevrons: Rewards["chevrons"]
): { tier: number; cards: Rewards["chevrons"][number]["card"][] }[] {
  const tiers = [...new Set(chevrons.map((c) => c.tier))].sort((a, b) => b - a);
  return tiers.map((tier) => ({
    tier,
    cards: chevrons.filter((c) => c.tier === tier).map((c) => c.card),
  }));
}
