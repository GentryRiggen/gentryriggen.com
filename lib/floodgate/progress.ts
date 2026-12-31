/** What a player has done. It only grows; settings are kept elsewhere. */
import { VALLEY_IDS, type FindId, type ValleyId } from "./types";

export interface Progress {
  /** Goal ids done, per valley. */
  readonly goals: Readonly<Partial<Record<ValleyId, readonly string[]>>>;
  readonly finds: readonly FindId[];
  /** The most floods held, per valley. */
  readonly held: Readonly<Partial<Record<ValleyId, number>>>;
  /** The valley to open first. */
  readonly last: ValleyId;
}

export const newProgress = (): Progress => ({
  goals: {},
  finds: [],
  held: {},
  last: VALLEY_IDS[0],
});
