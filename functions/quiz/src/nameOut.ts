import { replaceNames } from "@/lib/quiz/judge/prompt";
import type { Family, KidDoc } from "./db";

/** All that a child has ever been called, the name they have first. */
export const namesOf = ({ name, formerNames = [] }: KidDoc): string[] =>
  Array.from(new Set([name, ...formerNames]));

/** Every name that is to be hidden from Claude. */
export const allNames = async (home: Family): Promise<string[]> =>
  (await home.kids.get()).docs.flatMap((doc) => namesOf(doc.data()));

// Takes a deleted child's names out of what a grown-up wrote. Other children
// hear what is left, so it has to be a word that can be said.

/** A name is written with a capital. "The sky is blue" is not about Sky. */
const isWritten = (found: string) => /^\p{Lu}/u.test(found);
/** Where a sentence begins, or something that somebody says. */
const isFirst = (before: string) =>
  /(^|[.?!:]["”’)]*\s+|["“‘(])$/u.test(before);

export const nameOutOf = (text: string, names: readonly string[]): string =>
  replaceNames(text, names, (found, before) =>
    !isWritten(found) ? found : isFirst(before) ? "Someone" : "someone"
  );

/** The same for every word in it, however deep. */
export function nameOutOfAll<T>(value: T, names: readonly string[]): T {
  if (typeof value === "string") return nameOutOf(value, names) as T;
  if (Array.isArray(value)) {
    return value.map((one: unknown) => nameOutOfAll(one, names)) as T;
  }
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, one]) => [key, nameOutOfAll(one, names)])
  ) as T;
}

export const hasName = (value: object, names: readonly string[]): boolean =>
  JSON.stringify(nameOutOfAll(value, names)) !== JSON.stringify(value);
