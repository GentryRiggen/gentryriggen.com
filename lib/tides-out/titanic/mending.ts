import { PART_IDS, PARTS, type PartId } from "./parts";

/**
 * How far along she is, as it is saved. It only grows: taking her apart for
 * another go is one more round, and a later round beats any earlier one.
 */
export interface Mending {
  /** Times she has been finished and taken apart again. */
  round: number;
  /** What is bolted on, this round. */
  parts: readonly PartId[];
}
export const NEW_MENDING: Mending = { round: 0, parts: [] };

export const isDone = (m: Mending) => m.parts.length >= PARTS;
/** For "how much has been played": bigger with everything done. */
export const doneOf = (m: Mending) => m.round * (PARTS + 1) + m.parts.length;

export const inOrder = (has: (id: PartId) => boolean): PartId[] =>
  PART_IDS.filter(has);

export function joinMending(a: Mending, b: Mending): Mending {
  if (a.round !== b.round) return a.round > b.round ? a : b;
  return {
    round: a.round,
    parts: inOrder((id) => a.parts.includes(id) || b.parts.includes(id)),
  };
}

export function cleanMending(raw: unknown): Mending {
  if (typeof raw !== "object" || raw === null) return NEW_MENDING;
  const { round, parts } = raw as Record<string, unknown>;
  return {
    round:
      typeof round === "number" && Number.isFinite(round) && round > 0
        ? Math.min(9999, Math.floor(round))
        : 0,
    parts: Array.isArray(parts) ? inOrder((id) => parts.includes(id)) : [],
  };
}
export const bolted = (m: Mending, id: PartId): Mending =>
  joinMending(m, { round: m.round, parts: [id] });
/** Another go: only a finished ship is taken apart. */
export const takenApart = (m: Mending): Mending =>
  isDone(m) ? { round: m.round + 1, parts: [] } : m;
