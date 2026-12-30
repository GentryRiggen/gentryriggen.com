import type { Question } from "../types";
import { ADD_SUBTRACT } from "./add-subtract";
import { FRACTIONS } from "./fractions";
import { INFERENCE } from "./inference";
import { KEY_DETAILS } from "./key-details";
import { MAIN_IDEA } from "./main-idea";
import {
  GRADE_1_MUDDLES,
  GRADE_1_PAGES,
  GRADE_1_QUESTIONS,
} from "./more/grade-1";
import {
  GRADE_2_MUDDLES,
  GRADE_2_PAGES,
  GRADE_2_QUESTIONS,
} from "./more/grade-2";
import {
  GRADE_3_MUDDLES,
  GRADE_3_PAGES,
  GRADE_3_QUESTIONS,
} from "./more/grade-3";
import { MORE_MATH, MORE_MATH_MUDDLES, MORE_MATH_PAGES } from "./more/math";
import {
  MORE_READING,
  MORE_READING_MUDDLES,
  MORE_READING_PAGES,
} from "./more/reading";
import type { Muddle } from "./muddles";
import { MULTIPLY_DIVIDE } from "./multiply-divide";
import { PAGES, type Page } from "./pages";
import { PLACES_PEOPLE } from "./places-people";
import { PLACE_VALUE } from "./place-value";
import { READ_ALOUD } from "./read-aloud";
import { SCIENCE } from "./science";
import { TIME_MONEY } from "./time-money";
import { VOCABULARY } from "./vocabulary";
import { WORD_PROBLEMS } from "./word-problems";
import { WORD_READING } from "./word-reading";

export { SKILLS } from "./skills";

/**
 * Every question, answers included. Only the server may import this: the
 * pages children load are never sent an answer in advance.
 */
export const QUESTIONS: readonly Question[] = [
  ...WORD_READING,
  ...READ_ALOUD,
  ...KEY_DETAILS,
  ...MAIN_IDEA,
  ...VOCABULARY,
  ...INFERENCE,
  ...ADD_SUBTRACT,
  ...PLACE_VALUE,
  ...MULTIPLY_DIVIDE,
  ...WORD_PROBLEMS,
  ...TIME_MONEY,
  ...FRACTIONS,
  ...SCIENCE,
  ...PLACES_PEOPLE,
  ...GRADE_1_QUESTIONS,
  ...GRADE_2_QUESTIONS,
  ...GRADE_3_QUESTIONS,
  ...MORE_MATH,
  ...MORE_READING,
];

const BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

export const questionById = (id: string): Question | undefined => BY_ID.get(id);

export const ALL_PAGES: Record<string, Page> = {
  ...PAGES,
  ...GRADE_1_PAGES,
  ...GRADE_2_PAGES,
  ...GRADE_3_PAGES,
  ...MORE_MATH_PAGES,
  ...MORE_READING_PAGES,
};

const PAGE_OF = new Map(Object.entries(ALL_PAGES));

/** undefined for a question that has left the curriculum. */
export const pageOf = (questionId: string): Page | undefined =>
  PAGE_OF.get(questionId);

export const MUDDLES: readonly Muddle[] = [
  ...GRADE_1_MUDDLES,
  ...GRADE_2_MUDDLES,
  ...GRADE_3_MUDDLES,
  ...MORE_MATH_MUDDLES,
  ...MORE_READING_MUDDLES,
];

const MUDDLE_OF = new Map(MUDDLES.map((one) => [one.questionId, one]));

/** What Dunno thinks about the same idea. Most questions have none. */
export const muddleOf = (questionId: string): Muddle | undefined =>
  MUDDLE_OF.get(questionId);
