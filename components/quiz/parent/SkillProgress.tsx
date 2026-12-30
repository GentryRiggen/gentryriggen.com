import type { RoundSummary } from "@/lib/quiz/api";
import { skillHistory } from "@/lib/quiz/client/parentReview";
import {
  DECIDED,
  RESULT_WORDS,
  SKILL_IDS,
  SKILL_NAMES,
  SUBJECTS,
} from "@/lib/quiz/client/parentWords";
import type { Subject } from "@/lib/quiz/types";
import { LINE, SOFT } from "./look";
import Mark from "./Mark";

/** As many as fit beside the longest name on the smallest phone. */
const LATEST = 5;

/** How each skill has gone, round after round, the newest last. */
export default function SkillProgress({
  rounds,
  kidId,
}: {
  rounds: readonly RoundSummary[];
  kidId: string;
}) {
  const history = skillHistory(rounds, kidId);
  const met = SKILL_IDS.filter((id) => history[id]);
  if (met.length === 0) {
    return (
      <p className={`text-[0.95rem] ${SOFT}`}>
        How each skill is going shows here after the first round you approve.
      </p>
    );
  }
  const toPractice = met.filter(
    (id) => history[id]![history[id]!.length - 1] === "not_yet"
  );
  const unmet = SKILL_IDS.filter((id) => !history[id]);
  return (
    <div className="space-y-4">
      {toPractice.length > 0 && (
        <p>
          <span className="font-semibold">Needs practice: </span>
          {toPractice.map((id) => SKILL_NAMES[id].name).join(", ")}
        </p>
      )}
      <p
        className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm ${SOFT}`}
      >
        {DECIDED.map((result) => (
          <span key={result} className="inline-flex items-center gap-1.5">
            <Mark result={result} className="size-4" />
            {RESULT_WORDS[result]}
          </span>
        ))}
        <span>Newest last</span>
      </p>
      {(Object.keys(SUBJECTS) as Subject[]).map((subject) => {
        const skills = met.filter((id) => SKILL_NAMES[id].subject === subject);
        return skills.length === 0 ? null : (
          <section key={subject}>
            <h4 className="font-bold">{SUBJECTS[subject]}</h4>
            <ul>
              {skills.map((id) => {
                const latest = history[id]!.slice(-LATEST);
                return (
                  <li
                    key={id}
                    className={`flex min-h-10 items-center justify-between gap-3 border-b py-1.5 last:border-b-0 ${LINE}`}
                  >
                    <span className="leading-tight">
                      {SKILL_NAMES[id].name}
                    </span>
                    <span className="flex shrink-0 gap-1.5">
                      {latest.map((result, i) => (
                        <Mark key={i} result={result} />
                      ))}
                      <span className="sr-only">
                        {latest.map((one) => RESULT_WORDS[one]).join(", then ")}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {unmet.length > 0 && (
        <p className={`text-sm ${SOFT}`}>
          Not asked yet: {unmet.map((id) => SKILL_NAMES[id].name).join(", ")}.
        </p>
      )}
    </div>
  );
}
