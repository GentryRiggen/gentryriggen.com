"use client";

import type { Job } from "@/lib/wingworks/jobs/jobs";
import Icon from "../look/icons";
import { GLASS } from "../look/palette";
import { CARGO_LOOK, ISLAND_LOOK } from "./names";

interface JobCardProps {
  job: Job;
  /** Best stars so far, 0 to 3. */
  stars: number;
  /** Not open yet: the total stars are short of `job.opensAt`. */
  locked: boolean;
  /** This is the delivery picked for the hangar. */
  picked: boolean;
  onPick: () => void;
}

/**
 * One delivery: its cargo, an arrow, and the island it goes to over three
 * star slots. A closed one shows a lock and the stars that open it.
 */
export default function JobCard({
  job,
  stars,
  locked,
  picked,
  onPick,
}: JobCardProps) {
  const cargo = CARGO_LOOK[job.cargo];
  const to = ISLAND_LOOK[job.to];
  const label = `${cargo.name} to ${to.name}`;
  return (
    <li>
      <button
        type="button"
        data-testid={`job-${job.id}`}
        data-locked={locked || undefined}
        aria-label={
          locked
            ? `${label}, needs ${job.opensAt} stars`
            : `${label}, ${stars} of 3 stars`
        }
        aria-disabled={locked || undefined}
        aria-pressed={picked}
        onClick={() => {
          if (!locked) onPick();
        }}
        className={`${GLASS} relative flex w-full min-w-0 flex-col items-center gap-2 overflow-hidden rounded-2xl px-2 pt-3 pb-3 sm:px-3 transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none ${
          locked
            ? "cursor-default opacity-60"
            : "hover:bg-white/90 active:scale-[0.97]"
        } ${picked ? "ring-2 ring-[#2f7fd8]" : ""}`}
      >
        <span
          className={`flex w-full min-w-0 items-center justify-center gap-1.5 sm:gap-2 ${
            locked ? "text-slate-500" : "text-slate-800"
          }`}
        >
          <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-slate-900/[0.05] sm:size-16">
            <Icon
              name={cargo.icon}
              className="size-8 sm:size-10"
              weight={1.6}
            />
            {job.units > 1 && (
              <span
                data-testid="job-units"
                className="absolute -right-1.5 -bottom-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-xs leading-none font-semibold text-slate-600 shadow-[0_1px_4px_rgba(20,40,70,0.18)] sm:h-6 sm:min-w-6 sm:text-sm"
              >
                ×{job.units}
              </span>
            )}
          </span>
          <Icon
            name="arrow"
            className="size-4 shrink-0 text-slate-400 sm:size-5"
          />
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#2f7fd8]/10 text-[#2f7fd8] sm:size-16">
            <Icon name={to.icon} className="size-8 sm:size-10" weight={1.6} />
          </span>
        </span>
        {locked ? (
          <span
            data-testid="job-lock"
            className="flex h-6 items-center gap-1 rounded-full bg-slate-900/[0.06] px-2.5 text-sm font-semibold text-slate-600"
          >
            <Icon name="lock" className="size-4" />
            {job.opensAt}
            <Icon name="star" className="size-3.5 text-amber-500" />
          </span>
        ) : (
          <span
            className="flex h-6 items-center gap-1"
            data-testid="job-stars"
            data-stars={stars}
          >
            {[1, 2, 3].map((n) => (
              <Icon
                key={n}
                name={n <= stars ? "star" : "star-outline"}
                className={`size-5 ${
                  n <= stars ? "text-amber-400" : "text-slate-300"
                }`}
                weight={1.6}
              />
            ))}
          </span>
        )}
      </button>
    </li>
  );
}
