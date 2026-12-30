import type { JobId } from "@/lib/tides-out/ids";
import { JOB_WORDS, jobOf, kindOf } from "@/lib/tides-out/jobs";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { goalWord, scoreWord } from "@/lib/tides-out/words";
import { DISPLAY, PAPER, Push, Roundel, Star } from "./kit";

interface JobCardProps {
  id: JobId;
  n: number;
  stars: number;
  best: number | undefined;
  onGo: () => void;
  onNo: () => void;
}

/** What the job is, what the stars ask, and Go. */
export default function JobCard({
  id,
  n,
  stars,
  best,
  onGo,
  onNo,
}: JobCardProps) {
  const kind = kindOf(id);
  const words = JOB_WORDS[kind];
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 flex items-end justify-center sm:items-center ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <section
        role="dialog"
        aria-label={jobOf(id).name}
        data-testid="job-card"
        data-job={id}
        className={`to-rise pointer-events-auto w-full max-w-xl rounded-3xl border-[5px] border-[#12343b] p-4 shadow-[0_9px_0_#12343b] sm:p-6 short:p-3 ${PAPER}`}
      >
        <div className="flex items-center gap-4">
          <Roundel n={n} isDone={stars > 0} className="size-16 text-4xl" />
          <div className="min-w-0">
            <h2
              className={`${DISPLAY} text-3xl leading-none text-[#d8430c] sm:text-4xl`}
            >
              {jobOf(id).name}
            </h2>
            <p className="mt-1 text-lg font-bold text-[#0b7f7b]">
              {words.title}
            </p>
          </div>
        </div>
        <p className="mt-3 text-xl leading-snug font-semibold sm:text-2xl short:mt-2 short:text-lg">
          {words.what}
        </p>
        <ol className="my-4 grid grid-cols-3 gap-2 short:my-2">
          {([0, 1, 2] as const).map((i) => (
            <li
              key={i}
              className={`flex flex-col items-center rounded-2xl border-[3px] border-[#12343b] px-1 py-2 short:flex-row short:justify-center short:gap-2 short:py-1 ${stars > i ? "bg-[#ffe3a6]" : "bg-[#fffaf0]"}`}
            >
              <span className="flex">
                {Array.from({ length: i + 1 }, (_, k) => (
                  <Star key={k} isOn={stars > i} className="size-6 sm:size-7" />
                ))}
              </span>
              <span className="text-lg font-bold tabular-nums">
                {goalWord(id, i)}
              </span>
            </li>
          ))}
        </ol>
        {best !== undefined && (
          <p className="-mt-1 mb-3 text-center text-lg font-semibold text-[#4a6469] short:mb-1">
            Your best: {scoreWord(id, best)}
          </p>
        )}
        <div className="flex gap-3">
          <Push onClick={onNo} testId="job-no" className="shrink-0">
            Not now
          </Push>
          <Push
            tone="sun"
            size="lg"
            onClick={onGo}
            testId="job-go"
            className="flex-1"
            isFirst
          >
            Go!
          </Push>
        </div>
      </section>
    </div>
  );
}
