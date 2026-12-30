import type { Question } from "../../types";
import type { Muddle } from "../muddles";
import type { Page } from "../pages";
import {
  WORDS_GRADE_1,
  WORDS_GRADE_1_MUDDLES,
  WORDS_GRADE_1_PAGES,
} from "./words-grade-1";
import {
  WORDS_GRADE_2,
  WORDS_GRADE_2_MUDDLES,
  WORDS_GRADE_2_PAGES,
} from "./words-grade-2";
import {
  WORDS_GRADE_3,
  WORDS_GRADE_3_MUDDLES,
  WORDS_GRADE_3_PAGES,
} from "./words-grade-3";
import {
  STORIES_GRADE_1,
  STORIES_GRADE_1_MUDDLES,
  STORIES_GRADE_1_PAGES,
} from "./stories-grade-1";
import {
  STORIES_GRADE_3,
  STORIES_GRADE_3_MUDDLES,
  STORIES_GRADE_3_PAGES,
} from "./stories-grade-3";

/** More reading: a path through the spelling patterns, and more stories. */
export const MORE_READING: Question[] = [
  ...WORDS_GRADE_1,
  ...WORDS_GRADE_2,
  ...WORDS_GRADE_3,
  ...STORIES_GRADE_1,
  ...STORIES_GRADE_3,
];

export const MORE_READING_PAGES: Record<string, Page> = {
  ...WORDS_GRADE_1_PAGES,
  ...WORDS_GRADE_2_PAGES,
  ...WORDS_GRADE_3_PAGES,
  ...STORIES_GRADE_1_PAGES,
  ...STORIES_GRADE_3_PAGES,
};

export const MORE_READING_MUDDLES: Muddle[] = [
  ...WORDS_GRADE_1_MUDDLES,
  ...WORDS_GRADE_2_MUDDLES,
  ...WORDS_GRADE_3_MUDDLES,
  ...STORIES_GRADE_1_MUDDLES,
  ...STORIES_GRADE_3_MUDDLES,
];
