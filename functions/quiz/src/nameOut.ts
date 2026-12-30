import { replaceNames } from "@/lib/quiz/judge/prompt";

// Takes a deleted child's name out of what a grown-up wrote. Other children
// hear what is left, so it has to be a word that can be said.

/** A name is written with a capital. "The sky is blue" is not about Sky. */
const isWritten = (found: string) => /^\p{Lu}/u.test(found);
/** Where a sentence begins, or something that somebody says. */
const isFirst = (before: string) =>
  /(^|[.?!:]["”’)]*\s+|["“‘(])$/u.test(before);

export const nameOutOf = (text: string, name: string): string =>
  replaceNames(text, [name], (found, before) =>
    !isWritten(found) ? found : isFirst(before) ? "Someone" : "someone"
  );

/** The same for every word in it, however deep. */
export function nameOutOfAll<T>(value: T, name: string): T {
  if (typeof value === "string") return nameOutOf(value, name) as T;
  if (Array.isArray(value)) {
    return value.map((one: unknown) => nameOutOfAll(one, name)) as T;
  }
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, one]) => [key, nameOutOfAll(one, name)])
  ) as T;
}

export const hasName = (value: object, name: string): boolean =>
  JSON.stringify(nameOutOfAll(value, name)) !== JSON.stringify(value);
