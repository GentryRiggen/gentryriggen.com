"use client";

import { useState, type ReactNode } from "react";
import {
  gradeOf,
  LEVELS,
  plural,
  SKILL_IDS,
  SKILL_NAMES,
  SUBJECTS,
} from "@/lib/quiz/client/parentWords";
import type { Question, SkillId, Subject } from "@/lib/quiz/types";
import { FIELD, SOFT } from "./look";

/** Fewer questions to look through: by skill, and by grade. */
export function useQuestionFilter(questions: readonly Question[]): {
  filter: ReactNode;
  shown: Question[];
} {
  const [skill, setSkill] = useState<SkillId | "">("");
  const [grade, setGrade] = useState(0);
  const shown = questions.filter(
    (one) =>
      (!skill || one.skill === skill) &&
      (!grade || gradeOf(one.level) === grade)
  );
  const filter = (
    <>
      <div className="flex gap-3">
        <label className="min-w-0 flex-[2] text-sm">
          Skill
          <select
            value={skill}
            onChange={({ target }) => setSkill(target.value as SkillId | "")}
            className={FIELD}
          >
            <option value="">Every skill</option>
            {(Object.keys(SUBJECTS) as Subject[]).map((subject) => (
              <optgroup key={subject} label={SUBJECTS[subject]}>
                {SKILL_IDS.filter(
                  (id) => SKILL_NAMES[id].subject === subject
                ).map((id) => (
                  <option key={id} value={id}>
                    {SKILL_NAMES[id].name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="min-w-0 flex-1 text-sm">
          Grade
          <select
            value={grade}
            onChange={({ target }) => setGrade(Number(target.value))}
            className={FIELD}
          >
            <option value={0}>All</option>
            {Array.from(new Set(LEVELS.map(gradeOf))).map((one) => (
              <option key={one} value={one}>
                {one}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className={SOFT}>
        {plural(shown.length, "question")}
      </p>
    </>
  );
  return { filter, shown };
}
