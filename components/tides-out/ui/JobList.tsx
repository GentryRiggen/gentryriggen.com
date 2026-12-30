import { SEA_JOBS, type JobId, type SeaId } from "@/lib/tides-out/ids";
import { JOB_WORDS, jobOf } from "@/lib/tides-out/jobs";
import type { Progress } from "@/lib/tides-out/progress";
import { SEAS } from "@/lib/tides-out/seas";
import { scoreWord } from "@/lib/tides-out/words";
import { DISPLAY, FOCUS, Roundel, Stars } from "./kit";
import Sheet from "./Sheet";

interface JobListProps {
  sea: SeaId;
  progress: Progress;
  onPick: (id: JobId) => void;
  onClose: () => void;
}

/** The sea's six jobs: any of them, in any order. */
export default function JobList({
  sea,
  progress,
  onPick,
  onClose,
}: JobListProps) {
  return (
    <Sheet title="Jobs" onClose={onClose} testId="jobs">
      <p className="mb-3 text-xl font-semibold">{SEAS[sea].name}</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {SEA_JOBS[sea].map((kind, i) => {
          const id = `${sea}-${kind}` as JobId;
          const stars = progress.stars[id] ?? 0;
          const best = progress.best[id];
          return (
            <li key={id}>
              <button
                type="button"
                data-testid={`pick-${kind}`}
                onClick={() => onPick(id)}
                className={`flex w-full touch-manipulation items-center gap-3 rounded-2xl border-4 border-[#12343b] bg-[#fffaf0] p-3 text-left shadow-[0_5px_0_#12343b] active:translate-y-1 active:shadow-none ${FOCUS}`}
              >
                <Roundel n={i + 1} isDone={stars > 0} />
                <span className="min-w-0 flex-1">
                  <span
                    className={`${DISPLAY} block text-2xl leading-tight text-[#d8430c]`}
                  >
                    {jobOf(id).name}
                  </span>
                  <span className="block text-lg leading-tight font-semibold">
                    {JOB_WORDS[kind].title}
                  </span>
                  {best !== undefined && (
                    <span className="block text-base text-[#4a6469]">
                      Best: {scoreWord(id, best)}
                    </span>
                  )}
                </span>
                <Stars n={stars} className="size-7" />
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
