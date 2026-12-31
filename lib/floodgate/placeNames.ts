/** What each thirsty place is called: by valley and goal, as two may be mills. */
import type { Goal, ValleyId } from "./types";

const NAMES: Readonly<Record<string, string>> = {
  "creek-mill": "The mill",
  "creek-fountain": "The fountain",
  "creek-pond": "The pond",
  "creek-pumpkins": "The pumpkins",
  "creek-sawmill": "The sawmill",
  "canyon-pool": "The pool",
  "canyon-far": "The far palms",
  "canyon-shelf": "The shelf",
  "canyon-mine": "The gold mine",
  "canyon-garden": "The cliff garden",
  "volcano-pond": "The pond",
  "volcano-fountain": "The fountain",
  "volcano-lamp": "The lighthouse",
  "volcano-steps": "The steps",
  "volcano-field": "The high field",
  "beach-pond": "The pond",
  "beach-moat": "The moat",
  "beach-mill": "The mill",
  "beach-pool": "The rock pool",
  "beach-field": "The high field",
};

export const placeName = (valley: ValleyId, goal: Goal): string =>
  NAMES[`${valley}-${goal.id}`] ?? "";
