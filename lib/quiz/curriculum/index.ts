import type { Question } from "../types";
import { ADD_SUBTRACT } from "./add-subtract";
import { FRACTIONS } from "./fractions";
import { INFERENCE } from "./inference";
import { KEY_DETAILS } from "./key-details";
import { MAIN_IDEA } from "./main-idea";
import { MULTIPLY_DIVIDE } from "./multiply-divide";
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
];

const BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

export const questionById = (id: string): Question | undefined => BY_ID.get(id);
