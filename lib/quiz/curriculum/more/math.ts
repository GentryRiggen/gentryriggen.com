import type { Question } from "../../types";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";
import {
  MORE_GRADE_1_MATH,
  MORE_GRADE_1_MATH_MUDDLES,
  MORE_GRADE_1_MATH_PAGES,
} from "./math-grade-1";
import {
  GRADE_2_GROUPS,
  GRADE_2_GROUPS_MUDDLES,
  GRADE_2_GROUPS_PAGES,
} from "./math-grade-2-groups";
import {
  GRADE_2_MEASURES,
  GRADE_2_MEASURES_MUDDLES,
  GRADE_2_MEASURES_PAGES,
} from "./math-grade-2-measures";
import {
  GRADE_2_NUMBERS,
  GRADE_2_NUMBERS_MUDDLES,
  GRADE_2_NUMBERS_PAGES,
} from "./math-grade-2-numbers";
import {
  MORE_GRADE_3_MATH,
  MORE_GRADE_3_MATH_MUDDLES,
  MORE_GRADE_3_MATH_PAGES,
} from "./math-grade-3";
import {
  GRADE_1_MEASURES,
  GRADE_1_MEASURES_MUDDLES,
  GRADE_1_MEASURES_PAGES,
} from "./math-grade-1-measures";
import {
  GRADE_1_NUMBERS,
  GRADE_1_NUMBERS_MUDDLES,
  GRADE_1_NUMBERS_PAGES,
} from "./math-grade-1-numbers";
import {
  GRADE_3_MEASURES,
  GRADE_3_MEASURES_MUDDLES,
  GRADE_3_MEASURES_PAGES,
} from "./math-grade-3-measures";
import {
  GRADE_3_NUMBERS,
  GRADE_3_NUMBERS_MUDDLES,
  GRADE_3_NUMBERS_PAGES,
} from "./math-grade-3-numbers";

/** More math for all three grades, so that every skill can move up a grade. */
export const MORE_MATH: Question[] = [
  ...MORE_GRADE_1_MATH,
  ...GRADE_1_NUMBERS,
  ...GRADE_1_MEASURES,
  ...GRADE_2_NUMBERS,
  ...GRADE_2_GROUPS,
  ...GRADE_2_MEASURES,
  ...MORE_GRADE_3_MATH,
  ...GRADE_3_NUMBERS,
  ...GRADE_3_MEASURES,
];

export const MORE_MATH_PAGES: Record<string, Page> = {
  ...MORE_GRADE_1_MATH_PAGES,
  ...GRADE_1_NUMBERS_PAGES,
  ...GRADE_1_MEASURES_PAGES,
  ...GRADE_2_NUMBERS_PAGES,
  ...GRADE_2_GROUPS_PAGES,
  ...GRADE_2_MEASURES_PAGES,
  ...MORE_GRADE_3_MATH_PAGES,
  ...GRADE_3_NUMBERS_PAGES,
  ...GRADE_3_MEASURES_PAGES,
};

export const MORE_MATH_MUDDLES: Muddle[] = [
  ...MORE_GRADE_1_MATH_MUDDLES,
  ...GRADE_1_NUMBERS_MUDDLES,
  ...GRADE_1_MEASURES_MUDDLES,
  ...GRADE_2_NUMBERS_MUDDLES,
  ...GRADE_2_GROUPS_MUDDLES,
  ...GRADE_2_MEASURES_MUDDLES,
  ...MORE_GRADE_3_MATH_MUDDLES,
  ...GRADE_3_NUMBERS_MUDDLES,
  ...GRADE_3_MEASURES_MUDDLES,
];
