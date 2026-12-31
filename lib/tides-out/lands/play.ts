import { STEP, type Drive, type DriveEvent, type DriveInput } from "../drive";
import { TURN, type Dice } from "../math";
import {
  stepSet,
  isTired,
  restore,
  type LiveSet,
  type ToyEvent,
} from "../toybox";
import {
  landOf,
  type Land,
  type LandEvent,
  type LandPlay,
  type LandRun,
  type LandWorld,
  type Level,
  type LevelId,
} from "./types";

/** What happens in a land: the flag, the gnome, falling off, and whatever
 *  the level itself is up to. Pure; `stepSession` calls it. */

export const FLAG_R = 7.5;
const GNOME_R = 6.5;

/** Said when she falls off somewhere with nothing of its own to say. */
export const OOPS = [
  "Whoops! That was the edge.",
  "The ground was here a moment ago!",
  "Back you come. Nobody saw. Well, the gnomes saw.",
] as const;
/** Said when she finds the little golden one. */
export const GOLD_GNOME = "You found the golden gnome! He is not even cross.";

export function newLandPlay(
  land: Land,
  level: Level | null,
  w: LandWorld,
  d: Drive
): LandPlay {
  const at = { x: d.x, y: d.y, z: d.z, yaw: d.yaw };
  const { flag, gnome } = w;
  return {
    id: land.id,
    land,
    level,
    weight: level?.weight ?? land.weight,
    t: 0,
    wonT: -1,
    hasMoved: false,
    flag: flag && {
      x: flag.x,
      y: w.ground(flag.x, flag.z) + (flag.up ?? 0),
      z: flag.z,
      yaw: 0,
      size: 1,
      isOn: true,
      isShown: true,
    },
    gnome: gnome && {
      x: gnome.x,
      y: gnome.y ?? w.ground(gnome.x, gnome.z),
      z: gnome.z,
      isGot: false,
    },
    safe: { ...at },
    next: { ...at },
    safeT: 0,
    falls: 0,
    stats: {},
    at: null,
    said: [],
    n: {},
  };
}

export function stepLand(
  q: LandPlay,
  w: LandWorld,
  d: Drive,
  input: DriveInput,
  isHonk: boolean,
  driven: readonly DriveEvent[],
  sets: LiveSet[],
  size: number,
  roll: Dice
): (LandEvent | ToyEvent)[] {
  const events: (LandEvent | ToyEvent)[] = [];
  const { level } = q;
  if (input.gas > 0.05 || isHonk) q.hasMoved = true;
  if (q.hasMoved || !level) q.t += STEP;
  if (q.wonT >= 0) {
    q.wonT += STEP;
    // Hers: she stops for the party, and not over the edge.
    d.vx *= 0.95;
    d.vz *= 0.95;
  }

  const r: LandRun = {
    q,
    world: w,
    d,
    input,
    isHonk,
    driven,
    roll,
    say(text, isAgain = false) {
      if (!isAgain && q.said.includes(text)) return;
      if (!isAgain) q.said.push(text);
      events.push({ kind: "tell", text });
    },
    yell: (text, more = "") => events.push({ kind: "yell", text, more }),
    noise: (what, n) => events.push({ kind: "noise", what, n }),
    puff: (what, x, y, z, n = 14) =>
      events.push({ kind: "puff", what, x, y, z, n }),
    win() {
      if (q.wonT >= 0 || !level) return;
      q.wonT = 0;
      const time = Math.round(q.t * 10) / 10;
      events.push({
        kind: "won",
        id: level.id,
        time,
        isQuick: time <= level.quick,
        line: level.won[Math.floor(roll() * level.won.length)],
      });
    },
    go: (to) => events.push({ kind: "door", to }),
    put: (x, y, z, yaw) => {
      Object.assign(d, { x, y, z, yaw, vx: 0, vy: 0, vz: 0 });
      Object.assign(d, { turn: 0, turnV: 0, ride: null, push: 0 });
      d.isAir = true;
      d.air = 0;
    },
  };

  if (d.y < w.floor) {
    q.falls += 1;
    if (!level?.fell?.(r)) {
      const { safe } = q;
      r.put(safe.x, safe.y + 5, safe.z, safe.yaw);
      const lines = level?.oops ?? OOPS;
      events.push({
        kind: "fell",
        n: q.falls,
        line: lines[(q.falls - 1) % lines.length],
      });
    }
    q.safeT = 0;
  } else if (!d.isAir && !d.ride) keepSafe(q, w, d);

  for (const s of sets) {
    stepSet(
      s,
      [
        {
          x: d.x,
          y: d.y,
          z: d.z,
          vx: d.vx,
          vy: d.vy,
          vz: d.vz,
          r: 3.9 * size,
          heavy: size > 1.5 ? 3 : 1,
        },
      ],
      w.ground,
      events as ToyEvent[],
      q.weight
    );
    if (!level && isTired(s, d.x, d.z)) restore(s);
  }

  const { gnome, flag } = q;
  if (gnome && !gnome.isGot && level) {
    const far = Math.hypot(gnome.x - d.x, gnome.z - d.z);
    if (far < GNOME_R * Math.max(1, size) && Math.abs(gnome.y - d.y) < 10) {
      gnome.isGot = true;
      events.push({
        kind: "goldgnome",
        id: level.id,
        x: gnome.x,
        y: gnome.y,
        z: gnome.z,
      });
    }
  }

  if (level) {
    const where = w.flag?.at;
    if (flag && where && q.wonT < 0) {
      const at = where(q.t, d);
      flag.x = at.x;
      flag.z = at.z;
      flag.y = at.y ?? w.ground(at.x, at.z);
    }
    level.step?.(r);
    if (flag?.isOn && q.wonT < 0) {
      const far = Math.hypot(flag.x - d.x, flag.z - d.z);
      const reach = FLAG_R + 2 * (size - 1);
      if (far < reach && d.y > flag.y - 5 && d.y < flag.y + 14) r.win();
    }
    return events;
  }
  q.land.step?.(r);
  ways(q, w, d, events);
  return events;
}

/** The last place she stood with ground all round it, a moment ago. */
function keepSafe(q: LandPlay, w: LandWorld, d: Drive): void {
  q.safeT += STEP;
  if (q.safeT < 0.45) return;
  for (let i = 0; i < 6; i += 1) {
    const a = d.yaw + (i / 6) * TURN;
    const y = w.ground(d.x + Math.cos(a) * 9, d.z + Math.sin(a) * 9);
    if (y < w.floor || y < d.y - 6) return;
  }
  q.safeT = 0;
  Object.assign(q.safe, q.next);
  Object.assign(q.next, { x: d.x, y: d.y, z: d.z, yaw: d.yaw });
}

/** Arches to a level, and the doors out. */
function ways(
  q: LandPlay,
  w: LandWorld,
  d: Drive,
  events: (LandEvent | ToyEvent)[]
): void {
  const isIn = (a: { x: number; z: number; yaw: number }, half: number) => {
    const dx = d.x - a.x;
    const dz = d.z - a.z;
    const c = Math.cos(a.yaw);
    const s = Math.sin(a.yaw);
    return Math.abs(dx * c + dz * s) < 3.2 && Math.abs(-dx * s + dz * c) < half;
  };
  let near = false;
  for (const a of w.arches) {
    const key = `level-${a.n}`;
    if (q.at === key && Math.hypot(a.x - d.x, a.z - d.z) < 20) near = true;
    if (q.at === key || !isIn(a, 9) || d.y > w.ground(a.x, a.z) + 12) continue;
    q.at = key;
    near = true;
    events.push({ kind: "level", id: `${q.id}-${a.n}` as LevelId });
  }
  for (const a of w.doors) {
    if (q.at === a.to && Math.hypot(a.x - d.x, a.z - d.z) < 20) near = true;
    if (q.at === a.to || !isIn(a, 7) || d.y > w.ground(a.x, a.z) + 14) continue;
    q.at = a.to;
    near = true;
    events.push({ kind: "door", to: a.to });
  }
  if (!near) q.at = null;
}

export const levelIn = (land: Land, id: LevelId): Level =>
  land.levels.find((l) => l.id === id) ??
  (() => {
    throw new Error(`No ${id} in ${landOf(id)}`);
  })();
