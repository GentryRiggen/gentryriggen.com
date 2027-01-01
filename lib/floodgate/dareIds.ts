/** The dares by name alone, so a save can be read without the valleys. */
import { VALLEY_IDS, type DareId, type ValleyId } from "./types";

const EACH = [1, 2, 3, 4, 5, 6] as const;

export const DARE_IDS: readonly DareId[] = VALLEY_IDS.flatMap((valley) =>
  EACH.map((n): DareId => `${valley}-${n}`)
);

export const valleyOf = (id: DareId): ValleyId =>
  VALLEY_IDS.find((valley) => id.startsWith(`${valley}-`))!;

/** The next one, then the next valley's first; after the last, the first. */
export const nextDare = (id: DareId): DareId =>
  DARE_IDS[(DARE_IDS.indexOf(id) + 1) % DARE_IDS.length];
