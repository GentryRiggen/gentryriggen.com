import { openEntries, type EntryContext } from "../interior/entries";
import type { EntryIcon } from "../interior/types";
import type { ShipId } from "../ships/types";
import { interiorFor, spotsFor, walkMapFor } from "./registry";
import { shipToEarth } from "./slope";
import { partFor } from "./step";
import { upsideDownOpen, upsideDownPlaceArea } from "./upsideDown";
import { floorZ, WALK_WADE_STOP_M, type DeckSpotIcon, type V2 } from "./types";

/**
 * Places (1.19): where the Places panel can stand the walker right now. The
 * ship's open room entries (the camera picker's rules) first, then its deck
 * spots. Pure: the caller passes the same context the picker does
 * (`EntryContext`, plus `breakX` once she can break). A place you cannot
 * stand at now is left out, never greyed.
 */

export interface WalkPlace {
  id: string;
  label: string;
  icon: EntryIcon | DeckSpotIcon;
  /** The area to stand on (a room's id for an entry). */
  area: string;
  at: V2;
  yaw: number;
  /** A room inside her (not an open-deck spot). */
  inside: boolean;
}

const NONE: WalkPlace[] = [];
const feetIn: [number, number, number] = [0, 0, 0];

/** The open places you can go to now, rooms first; empty before a frame. */
export function walkPlaces(ship: ShipId, ctx: EntryContext): WalkPlace[] {
  const frame = ctx.frame;
  if (!frame) return NONE;
  const out: WalkPlace[] = [];
  const interior = interiorFor(ship);
  if (interior) {
    for (const e of openEntries(interior, ctx))
      out.push({
        id: e.id,
        label: e.label,
        icon: e.icon,
        area: e.room,
        at: e.at,
        yaw: e.yaw,
        inside: true,
      });
  }
  const map = walkMapFor(ship);
  const spots = spotsFor(ship);
  // Keel up: the room you can walk upside down (first of her spots).
  const ud = map?.upsideDown;
  if (
    map &&
    ud &&
    upsideDownOpen(
      map,
      ctx.spec,
      { ...frame, t: frame.t ?? 0 },
      frame.bodies.some((b) => b.part !== "whole")
    )
  )
    out.push({
      id: "upside-down",
      label: ud.label,
      icon: "ballroom",
      area: upsideDownPlaceArea(ud.room),
      at: ud.start,
      yaw: ud.startYaw,
      inside: false,
    });
  if (!map || spots.length === 0) return out;
  // Her walk has ended at this list: a placed walker would slide off.
  if (
    map.walkEndsAtHeelDeg !== undefined &&
    Math.abs(frame.listDeg ?? 0) >= map.walkEndsAtHeelDeg
  )
    return out;
  const broken = frame.bodies.some((b) => b.part !== "whole");
  const breakX = ctx.breakX ?? null;
  for (const s of spots) {
    // The piece the walker would stand on there (the walker's own rule).
    const part = partFor(s.at[0], breakX, broken);
    const pose = frame.bodies.find((b) => b.part === part);
    if (!pose) continue;
    feetIn[0] = s.at[0];
    feetIn[1] = s.at[1];
    feetIn[2] = floorZ(map, s.area, s.at[0], ctx.spec, s.at[1]);
    // The sea is flat (earth z = 0) on the open decks, as the walker's.
    const depth = -shipToEarth(pose, feetIn)[2];
    if (depth > WALK_WADE_STOP_M) continue;
    out.push({
      id: s.id,
      label: s.label,
      icon: s.icon,
      area: s.area,
      at: s.at,
      yaw: s.yaw,
      inside: false,
    });
  }
  return out;
}
