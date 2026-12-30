import type { ReactNode } from "react";
import type { SkillHistory } from "@/lib/quiz/client/parentReview";
import {
  SKILL_IDS,
  SKILL_NAMES,
  SUBJECTS,
} from "@/lib/quiz/client/parentWords";
import type { SkillId, Subject } from "@/lib/quiz/types";
import { LINE, SOFT } from "./look";
import { LatelyMarks, MarkKey } from "./Mark";
import { Fold } from "./ui";

interface SkillProgressProps {
  history: SkillHistory;
  /** What stands at the end of a skill's row, to work on it. */
  work?: (skill: SkillId) => ReactNode;
}

const ROW = `flex min-h-10 items-center justify-between gap-3 border-b py-1.5 last:border-b-0 ${LINE}`;

/** How each skill has gone, round after round, the newest last. */
export default function SkillProgress({ history, work }: SkillProgressProps) {
  const met = SKILL_IDS.filter((id) => history[id]);
  const unmet = SKILL_IDS.filter((id) => !history[id]);
  const toMeet = work && unmet.length > 0 && (
    <div>
      <Fold head={<span className="font-bold">Not asked yet</span>}>
        <ul>
          {unmet.map((id) => (
            <li key={id} className={ROW}>
              <span className="leading-tight">{SKILL_NAMES[id].name}</span>
              {work(id)}
            </li>
          ))}
        </ul>
      </Fold>
    </div>
  );
  if (met.length === 0) {
    return (
      <div className="space-y-4">
        <p className={`text-[0.95rem] ${SOFT}`}>
          How each skill is going shows here after the first round you approve.
        </p>
        {toMeet}
      </div>
    );
  }
  const toPractice = met.filter(
    (id) => history[id]![history[id]!.length - 1] === "not_yet"
  );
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
                  <li key={id} className={ROW}>
                    <span className="leading-tight">
                      {SKILL_NAMES[id].name}
                      {work && (
                        <span className="mt-1 block">
                          <LatelyMarks
                            results={history[id]!}
                            className="size-4"
                          />
                        </span>
                      )}
                    </span>
                    {work ? work(id) : <LatelyMarks results={history[id]!} />}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {toMeet}
      {!work && unmet.length > 0 && (
        <p className={`text-sm ${SOFT}`}>
          Not asked yet: {unmet.map((id) => SKILL_NAMES[id].name).join(", ")}.
        </p>
      )}
    </div>
  );
}
