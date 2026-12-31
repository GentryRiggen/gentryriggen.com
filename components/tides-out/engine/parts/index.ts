import type { BuildBack, BuildNose, BuildWheel, BuildWho } from "./spec";
import { buildWheel } from "./wheels";

export type { PartModel } from "./spec";

export { buildWheel };
export const buildBack: Partial<BuildBack> = {};
export const buildNose: Partial<BuildNose> = {};
export const buildWho: Partial<BuildWho> = {};
