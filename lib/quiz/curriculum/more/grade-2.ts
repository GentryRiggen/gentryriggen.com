import type { Question } from "../../types";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";
import {
  GRADE_2_MATH,
  GRADE_2_MATH_MUDDLES,
  GRADE_2_MATH_PAGES,
} from "./grade-2-math";
import {
  GRADE_2_READING,
  GRADE_2_READING_MUDDLES,
  GRADE_2_READING_PAGES,
} from "./grade-2-reading";
import {
  GRADE_2_WORLD,
  GRADE_2_WORLD_MUDDLES,
  GRADE_2_WORLD_PAGES,
} from "./grade-2-world";

export const GRADE_2_QUESTIONS: Question[] = [
  ...GRADE_2_READING,
  ...GRADE_2_MATH,
  ...GRADE_2_WORLD,
];

export const GRADE_2_PAGES: Record<string, Page> = {
  ...GRADE_2_READING_PAGES,
  ...GRADE_2_MATH_PAGES,
  ...GRADE_2_WORLD_PAGES,
};

export const GRADE_2_MUDDLES: Muddle[] = [
  ...GRADE_2_READING_MUDDLES,
  ...GRADE_2_MATH_MUDDLES,
  ...GRADE_2_WORLD_MUDDLES,
];
