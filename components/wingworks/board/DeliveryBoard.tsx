"use client";

import { useEffect } from "react";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { JOBS, type JobId } from "@/lib/wingworks/jobs/jobs";
import Icon from "../look/icons";
import JobCard from "./JobCard";

interface DeliveryBoardProps {
  /** Best stars per job. */
  stars: Partial<Record<JobId, number>>;
  /** Job stars plus discoveries: what opens the jobs. */
  totalStars: number;
  /** The delivery picked now, if any. */
  picked?: JobId | null;
  /** An open job was tapped. */
  onPick: (id: JobId) => void;
  onBack: () => void;
}

/**
 * The delivery board: a grid of frosted cards, two across on a phone and
 * three on an iPad. Tap an open one to take it to the hangar.
 */
export default function DeliveryBoard({
  stars,
  totalStars,
  picked = null,
  onPick,
  onBack,
}: DeliveryBoardProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);
  return (
    <div
      data-testid="delivery-board"
      className={`absolute inset-0 z-40 flex flex-col overflow-hidden bg-gradient-to-b from-[#b9d8ee] to-[#e6eef2] ${SAFE_INSETS}`}
    >
      <div className="flex items-center gap-3 px-4 pt-3 pb-2">
        <button
          type="button"
          aria-label="Back"
          onClick={onBack}
          className="grid size-12 place-items-center rounded-full bg-white/70 text-slate-700 shadow-[0_6px_24px_rgba(20,40,70,0.14)] ring-1 ring-white/70 backdrop-blur-xl active:scale-95 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
        >
          <Icon name="back" className="size-6" />
        </button>
        <span className="grid size-10 place-items-center rounded-full bg-[#2f7fd8]/10 text-[#2f7fd8]">
          <Icon name="board" className="size-5" />
        </span>
        <h2 className="flex-1 text-lg font-semibold tracking-tight text-slate-800">
          Deliveries
        </h2>
        <span
          data-testid="board-stars"
          aria-label={`${totalStars} stars`}
          className="flex h-10 items-center gap-1.5 rounded-full bg-white/70 px-3.5 text-[15px] font-semibold text-slate-700 ring-1 ring-white/70"
        >
          <Icon name="star" className="size-5 text-amber-400" />
          {totalStars}
        </span>
      </div>
      <ul className="grid flex-1 auto-rows-min grid-cols-2 content-start gap-3 overflow-y-auto px-4 pt-2 pb-6 md:grid-cols-3">
        {JOBS.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            stars={stars[job.id] ?? 0}
            locked={totalStars < job.opensAt}
            picked={picked === job.id}
            onPick={() => onPick(job.id)}
          />
        ))}
      </ul>
    </div>
  );
}
