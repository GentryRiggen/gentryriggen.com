import { paceOf, STEP } from "../drive";
import { statsOf } from "../garage";
import type { JobId, PartId } from "../ids";
import { jobOf, kindOf, seaOf } from "../jobs";
import { turnTo } from "../math";
import { newProgress } from "../progress";
import {
  gateAt,
  newSession,
  startRun,
  steerTo,
  stepSession,
  TANK,
  type RunEnd,
  type Session,
  type SessionInput,
} from "../session";
import { canyonMid, makeCanyon, makeSea } from "../world";

/**
 * Plays a job. `skill` 1 is a good grown-up, 0.5 somebody who only ever
 * points the stick at things and never touches turbo.
 */
export function play(
  id: JobId,
  {
    seed = 0.4,
    skill = 1,
    level = 0,
    watch = (() => {}) as (s: Session, i: SessionInput) => void,
  } = {}
): { end: RunEnd; seconds: number; s: Session } {
  const sea = seaOf(id);
  const world =
    kindOf(id) === "wave" ? makeCanyon(sea, seed) : makeSea(sea, seed);
  const p = newProgress();
  for (const part of ["engine", "tyres", "springs", "turbo", "magnet"])
    p.parts[part as PartId] = level;
  const s = newSession(world, statsOf(p), seed, []);
  startRun(s, id);
  const most = (jobOf(id).limit + 10) / STEP;
  let i = 0;
  while (!s.run!.end && i < most) {
    const input = think(s, skill);
    stepSession(s, input);
    watch(s, input);
    i += 1;
  }
  if (!s.run!.end) throw new Error(`${id} never ended`);
  return { end: s.run!.end, seconds: i * STEP, s };
}

type Spot = { x: number; z: number };
/** The ramp the flying bot has in mind. */
const plans = new WeakMap<
  Session,
  { k: Spot & { yaw: number }; isLined: boolean; since: number }
>();
const nearest = <T extends Spot>(s: Session, list: readonly T[]): T | null => {
  let best: T | null = null;
  let least = 1e9;
  for (const o of list) {
    const far = Math.hypot(o.x - s.drive.x, o.z - s.drive.z);
    if (far < least) {
      least = far;
      best = o;
    }
  }
  return best;
};

function think(s: Session, skill: number): SessionInput {
  const run = s.run!;
  const { drive: d, world: w } = s;
  let to: Spot = w.home;
  let isPing = false;
  switch (run.kind) {
    case "race":
      to = gateAt(w, run.passed);
      break;
    case "treasure": {
      const left = run.limit - run.t;
      const homeIn = Math.hypot(d.x - w.home.x, d.z - w.home.z) / (45 * skill);
      const open = s.items.filter(
        (it) => !it.isGot && it.y < 90 && w.ground(it.x, it.z) > s.level + 3
      );
      const best = [...open].sort((a, b) => {
        const worth = (o: typeof a) =>
          (o.kind === "chest"
            ? 15
            : o.kind === "goldbar"
              ? 6
              : o.kind === "coin"
                ? 3
                : 1) /
          (20 + Math.hypot(o.x - d.x, o.z - d.z));
        return worth(b) - worth(a);
      })[0];
      if (best && left > homeIn * 1.35 + 22) to = best;
      break;
    }
    case "rescue":
      to =
        run.tank.length >= TANK || run.limit - run.t < 14
          ? w.pool!
          : (nearest(
              s,
              run.puddles.filter((p) => p.fish >= 0)
            ) ?? w.pool!);
      if (run.tank.length > 0 && run.puddles.every((p) => p.fish < 0))
        to = w.pool!;
      break;
    case "hunt": {
      // Knows only what has bubbled; else goes looking round the bay.
      const seen = run.buried.filter((b) => !b.isDug && b.shownTo > 0);
      isPing = true;
      const a = run.t * 0.16 * skill;
      to = nearest(s, seen) ?? { x: Math.cos(a) * 210, z: Math.sin(a) * 210 };
      break;
    }
    case "air": {
      // Lines up a run at a ramp, hits it, and looks for the next.
      const back = (k: { x: number; z: number; yaw: number }) => ({
        x: k.x - Math.cos(k.yaw) * 48,
        z: k.z - Math.sin(k.yaw) * 48,
      });
      let p = plans.get(s);
      if (!p || run.t - p.since > 11) {
        const k = nearest(
          s,
          w.kickers
            .filter((o) => !p || o.x !== p.k.x || o.z !== p.k.z)
            .map((o) => ({ ...back(o), k: o }))
        )!.k;
        p = { k, isLined: false, since: run.t };
        plans.set(s, p);
      }
      const from = back(p.k);
      if (!p.isLined && Math.hypot(from.x - d.x, from.z - d.z) < 18) {
        p.isLined = true;
        p.since = run.t - 2;
      }
      if (p.isLined && d.isAir && d.air > 0.3) {
        plans.delete(s);
        plans.set(s, { ...p, since: -99 });
      }
      to = p.isLined
        ? {
            x: p.k.x + Math.cos(p.k.yaw) * 25,
            z: p.k.z + Math.sin(p.k.yaw) * 25,
          }
        : from;
      break;
    }
    case "chase":
      to = run.thief!.drive;
      break;
    case "wave": {
      const x = d.x + 34;
      const gold = s.items.find(
        (it) =>
          !it.isGot &&
          it.x > d.x + 8 &&
          it.x < d.x + 46 &&
          d.x - run.waveX > (skill >= 1 ? 30 : 60)
      );
      to = gold ?? { x, z: canyonMid(w.sea, x) };
      break;
    }
    default:
  }
  const yaw = steerTo(d, w, to.x, to.z, 5);
  const off = Math.abs(turnTo(d.yaw, yaw));
  const gas = off > 1.3 ? 0.6 : 1;
  const isFast = off < 0.35 && d.tank > 0.1 && paceOf(d) > 20;
  const isCareful = run.kind === "rescue" && run.tank.length > 0;
  return {
    yaw,
    gas: gas * (skill < 1 ? 0.92 : 1),
    isTurbo:
      skill >= 1 &&
      !isCareful &&
      (d.isAir ? run.kind === "air" || d.air > 0.2 : isFast),
    isPing,
  };
}
