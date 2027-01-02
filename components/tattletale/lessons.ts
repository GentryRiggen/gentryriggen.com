import { createStoredSetting } from "@/components/ship-builder/hooks/createStoredSetting";
import { QUIET_IDS, type QuietId } from "@/lib/tattletale/quiet";

/**
 * Who has been shown how to keep quiet, on this device. Gentry: "a visual
 * tutorial that's skippable by playing but not the first 2 times".
 */
export interface Taught {
  /** Shown from beginning to end. */
  seen: number;
  /** And kept in, by somebody who had been shown. */
  kept: number;
}

/** "watch" is all of it; "press" goes as soon as you play. */
export type Waits = "watch" | "press";

const WHOLE = 2;
/** Kept in this often, and there is nothing left to show. */
const KNOWN = 3;

type Lessons = Readonly<Partial<Record<QuietId, Taught>>>;

const NONE: Taught = { seen: 0, kept: 0 };

export function parseLessons(raw: string | null): Lessons {
  const out: Partial<Record<QuietId, Taught>> = {};
  for (const one of raw?.split(",") ?? []) {
    const [id, seen, kept] = one.split(":");
    const known = QUIET_IDS.find((q) => q === id);
    if (known)
      out[known] = { seen: Number(seen) || 0, kept: Number(kept) || 0 };
  }
  return out;
}

export const lessons = createStoredSetting<Lessons>({
  key: "tattletale:ui:lessons",
  parse: parseLessons,
  serialize: (all) =>
    Object.entries(all)
      .map(([id, l]) => `${id}:${l.seen}:${l.kept}`)
      .join(",") || null,
  fallback: {},
});

/** How much of it this child needs. */
export function waitsFor({ seen, kept }: Taught): Waits | null {
  if (seen < WHOLE) return "watch";
  return kept < KNOWN ? "press" : null;
}

export const taughtOf = (id: QuietId): Taught => lessons.get()[id] ?? NONE;

export function note(id: QuietId, what: keyof Taught): void {
  const was = taughtOf(id);
  lessons.set({ ...lessons.get(), [id]: { ...was, [what]: was[what] + 1 } });
}
