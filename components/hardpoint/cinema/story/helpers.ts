import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { STAGE_SHOT } from "../../hangar/models/walkers.js";
import {
  EASY,
  EYES_AT,
  mixPose,
  type Pose,
  wakePose,
} from "../../matchup/wakePoses";
import { makeWalker, type Stance, type Walker } from "../actor";
import { clamp, type Script, type Set3D, type Shot } from "../stage";

/** Your Walker's own stories (0.57.0): what every one of them shares. */

export interface StoryCast {
  who: string;
  stage: WalkerStageId;
  trophy?: string | null;
  /** The words may come in now. */
  onReveal: () => void;
}

export type Story = (set: Set3D, cast: StoryCast) => Script;

/** Framed as its picture is, which is what shows until this is ready. */
export const FRAME: Shot = {
  at: [0, 7.2, 0],
  tall: 18.5,
  wide: 17,
  yaw: 0,
  pitch: -0.05,
};

export function cast(
  set: Set3D,
  who: string,
  stage: WalkerStageId,
  options: { trophy?: string | null; isBrittle?: boolean } = {}
): Walker {
  const walker = makeWalker({ who, stage, yaw: STAGE_SHOT.yaw, ...options });
  set.scene.add(walker.root);
  set.keep(walker);
  return walker;
}

/** From a scene's last pose into waking, and then at ease for good. */
const BLEND = 0.35;

/**
 * Poses a Walker for `t`: `acting` until `lands`, and after that it shows
 * what it is, in its faction's way, and stands there breathing.
 */
export function perform(
  walker: Walker,
  t: number,
  lands: number,
  acting: Partial<Pose>,
  stance: Partial<Stance> = {}
): void {
  const last: Pose = { ...EASY, ...acting };
  if (t < lands) return walker.pose(last, stance, t);
  const now = wakePose(walker.faction as FactionId, EYES_AT + 0.14 + t - lands);
  walker.pose(mixPose(last, now, clamp((t - lands) / BLEND)), stance, t);
  walker.paint.wave.value = 1000;
}
