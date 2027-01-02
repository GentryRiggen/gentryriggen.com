import type { Spot } from "@/lib/tattletale/types";
import type { Cover } from "../covers";
import type { HomePart } from "../dress";
import { buildCover } from "../covers";
import { buildCurtain, buildDoor, buildLongClock } from "../house";
export const buildHatch = buildDoor;
export const buildVeil = (spot: Spot): Cover | null => buildCurtain(spot.kind) ?? buildCover(spot.kind);
export const buildHome = (): readonly HomePart[] => [{ craft: buildLongClock().body, at: [0, 0, -1.28], as: "body" }];
