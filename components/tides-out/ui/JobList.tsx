import { SEA_IDS, SEA_JOBS, type JobId } from "@/lib/tides-out/ids";
import { JOB_WORDS, jobOf } from "@/lib/tides-out/jobs";
import { starsIn, type Progress } from "@/lib/tides-out/progress";
import type { RegionId } from "@/lib/tides-out/regions";
import { SEAS } from "@/lib/tides-out/seas";
import { scoreWord } from "@/lib/tides-out/words";
import { seaPicture } from "../pictures";
import { DISPLAY, FOCUS, Roundel, Star, Stars } from "./kit";

interface JobListProps {
  /** Where she is: its jobs come first. */
  region: RegionId;
  progress: Progress;
  onPick: (id: JobId) => void;
}

/** Thirty jobs, any of them, in any order. */
export default function JobList({ region, progress, onPick }: JobListProps) {
  const seas = SEA_IDS.filter((x) => x === region).concat(
    SEA_IDS.filter((x) => x !== region)
  );
  return seas.map((sea) => (
    <section key={sea} className="mb-7">
      <h3 className="mb-3 flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={seaPicture(sea)}
          alt=""
          width={96}
          height={60}
          className="w-24 rounded-xl border-4 border-[#12343b]"
        />
        <span
          className={`${DISPLAY} flex-1 text-3xl leading-none text-[#0b7f7b]`}
        >
          {SEAS[sea].name}
        </span>
        <span className="flex items-center gap-1 text-xl font-extrabold tabular-nums">
          <Star isOn className="size-7" />
          {starsIn(progress, sea)}/18
        </span>
      </h3>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SEA_JOBS[sea].map((kind, i) => {
          const id = `${sea}-${kind}` as JobId;
          const stars = progress.stars[id] ?? 0;
          const best = progress.best[id];
          return (
            <li key={id}>
              <button
                type="button"
                data-testid={`pick-${id}`}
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
    </section>
  ));
}
