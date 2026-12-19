import { cardDef } from "@/lib/hardpoint/battle/cards";
import { hasRewards, type Rewards } from "@/lib/hardpoint/rewards";
import { tierName } from "@/lib/hardpoint/service/records";
import CountUp from "../battle/CountUp";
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
 * The debrief (0.77.0): what a battle paid beyond its own Scrap. Finished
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
        <ul aria-label="Cards promoted" className="py-1">
          {rewards.chevrons.map(({ card, tier }) => (
            <li
              key={card}
              data-testid={`hp-debrief-card-${card}`}
              className={ROW}
            >
              <span className={NAME}>{cardDef(card).name}</span>
              <span className="flex shrink-0 items-center gap-1.5 text-sm text-[#eef2f7]">
                {tierName(tier)}
                <ServiceMark
                  tier={tier}
                  isLabelled={false}
                  className="size-4 text-[var(--hp-neon,#f2c14e)]"
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
