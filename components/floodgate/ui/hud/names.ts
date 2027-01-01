import type { BoonId, Goal, Tool, ToyId } from "@/lib/floodgate/types";

export const TOOL_NAMES: Record<Tool, string> = {
  dig: "Dig",
  pile: "Earth",
  stone: "Stone",
  boom: "Boom",
  toy: "Toy",
};

export const TOY_NAMES: Record<ToyId, string> = {
  duck: "Duck",
  bathtub: "Bathtub",
  rowboat: "Rowboat",
  beachball: "Beach ball",
  piano: "Piano",
  toilet: "Toilet",
  barrel: "Barrel",
  log: "Log",
  canoe: "Canoe",
  gnome: "Gnome",
};

export const GOAL_NAMES: Record<Goal["drawn"], string> = {
  wheel: "The mill",
  fountain: "The fountain",
  pond: "The pond",
  field: "The field",
  oasis: "The oasis",
  moat: "The moat",
  lamp: "The lighthouse",
  steps: "The steps",
  rockpool: "The rock pool",
};

const GOAL_NEWS: Record<Goal["drawn"], string> = {
  wheel: "The mill turns",
  fountain: "The fountain plays",
  pond: "The pond is full",
  field: "The field is green",
  oasis: "The oasis is awake",
  moat: "The moat is full",
  lamp: "The lamp is lit",
  steps: "The steps are mended",
  rockpool: "The rock pool is full",
};

export const BOON_NAMES: Record<BoonId, string> = {
  cart: "A cart of earth",
  masons: "Cheaper stone",
  sandbags: "Sandbags",
  clay: "Tougher earth",
  pumps: "Pumps in town",
  spade: "A bigger spade",
};

/** Two mills in one valley are not the same mill. By the goal's id. */
const OWN: Readonly<Record<string, readonly [name: string, news: string]>> = {
  sawmill: ["The sawmill", "The sawmill runs"],
  pumpkins: ["The pumpkins", "The pumpkins are up"],
  far: ["The far oasis", "The far oasis is awake"],
  shelf: ["The pond on the shelf", "The high pond is full"],
  mine: ["The mine", "The mine wheel turns"],
  garden: ["The garden", "The garden is green"],
};
export const goalName = (goal: Goal): string =>
  OWN[goal.id]?.[0] ?? GOAL_NAMES[goal.drawn];
export const goalNews = (goal: Goal): string =>
  OWN[goal.id]?.[1] ?? GOAL_NEWS[goal.drawn];
