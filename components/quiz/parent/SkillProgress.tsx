import type { SkillHistory } from "@/lib/quiz/client/parentReview";
import {
  SKILL_IDS,
  SKILL_NAMES,
  SUBJECTS,
} from "@/lib/quiz/client/parentWords";
import type { Subject } from "@/lib/quiz/types";
import { LINE, SOFT } from "./look";
import { LatelyMarks, MarkKey } from "./Mark";

/** How each skill has gone, round after round, the newest last. */
export default function SkillProgress({ history }: { history: SkillHistory }) {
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
      <MarkKey />
      {(Object.keys(SUBJECTS) as Subject[]).map((subject) => {
        const skills = met.filter((id) => SKILL_NAMES[id].subject === subject);
        return skills.length === 0 ? null : (
          <section key={subject}>
            <h4 className="font-bold">{SUBJECTS[subject]}</h4>
            <ul>
              {skills.map((id) => {
                return (
                  <li
                    key={id}
                    className={`flex min-h-10 items-center justify-between gap-3 border-b py-1.5 last:border-b-0 ${LINE}`}
                  >
                    <span className="leading-tight">
                      {SKILL_NAMES[id].name}
                    </span>
                    <LatelyMarks results={history[id]!} />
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
