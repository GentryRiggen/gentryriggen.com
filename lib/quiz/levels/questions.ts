import { QUESTIONS } from "../curriculum";
import type { SkillId } from "../types";
import { gradeOf, type CountIn } from "./rules";

// Server only, for the questions.

const COUNTS = new Map<string, number>();
for (const { skill, level } of QUESTIONS) {
  const key = `${skill}-${gradeOf(level)}`;
  COUNTS.set(key, (COUNTS.get(key) ?? 0) + 1);
}

export const countIn: CountIn = (skill: SkillId, grade: number) =>
  COUNTS.get(`${skill}-${grade}`) ?? 0;
