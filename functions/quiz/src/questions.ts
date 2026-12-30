import { pageOf, questionById } from "@/lib/quiz/curriculum";
import type { Page } from "@/lib/quiz/curriculum/pages";
import type { Item } from "@/lib/quiz/round/machine";
import { hasLesson, type PlainQuestion } from "@/lib/quiz/types";
import type { OwnQuestion, StoredItem } from "./db";

type Of = Pick<StoredItem, "questionId" | "own">;

// Where a round's question is: on the item itself when a grown-up made it, or
// else in the curriculum. Nothing else in here looks for one.

/** undefined: it has left the curriculum. */
export const questionOf = ({
  questionId,
  own,
}: Of): PlainQuestion | undefined => own?.question ?? questionById(questionId);

/** What it was about, what Dunno writes down, and the drawing. */
export const leftBehind = ({ questionId, own }: Of): Page | undefined =>
  own?.question ?? pageOf(questionId);

/**
 * A round's item, with what is kept of its question. It throws when there is no
 * such question. `own`: it is from a set, and all of it is kept.
 */
export function storedItem<T extends Item>(
  item: T,
  own: OwnQuestion | undefined
): T & StoredItem {
  const { questionId } = item;
  const question = questionOf({ questionId, own });
  if (!question) throw new Error("There is no such question");
  return {
    ...item,
    skill: hasLesson(question) ? question.skill : null,
    answer: question.answer,
    ...(own && { own }),
  };
}
