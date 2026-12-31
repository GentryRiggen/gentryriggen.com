import { STEP } from "../../drive";
import { clamp, dice, ease, smooth } from "../../math";
import { VOID } from "../place";
import type { LandRun, Level } from "../types";
import { makeFair, showOf } from "./kit";
import type { CoasterShow } from "./shows";
import { COASTER as WORDS, saidIn } from "./words";

/** Off the rails: she is the front of a roller coaster, and nobody has quite
 *  finished it. One long line, seen from the side. */

/** The bits there are: from, to. */
export const TRACK = [
  [-60, 172],
  [196, 336],
  [398, 560],
] as const;
/** The scenic route, for whoever doesn't fly over the big gap. */
export const LOW = { from: 330, to: 478 } as const;
/** From here on it is being built as she comes; and here they run out. */
export const BUILT = { from: 560, to: 860 } as const;
export const LANDING = { x: 1040, y: 22, half: 60 } as const;
const G_RAILS = 46;
/** Slower than this it won't go. */
const LEAST = 34;
const MOST = 78;
/** With turbo. */
const TURBO = 98;
const FLOOR = 12;
/** Seconds in the air at the end. */
const FLIGHT = 2.7;

const hills = (x: number) =>
  58 +
  15 * Math.sin(x / 27 + 0.4) * smooth(-10, 40, x) +
  6 * Math.sin(x / 13.7) * smooth(20, 80, x);
/** How high the rails are, wherever there are any. */
export function railY(x: number): number {
  let y = hills(x);
  // Up at the end of each piece, so that she flies.
  for (const [, to] of TRACK.slice(0, 2)) {
    const u = smooth(to - 46, to, x) * (x <= to + 1 ? 1 : 0);
    y += (62 + 10 * ((x - to) / 46) - y) * u;
  }
  y += (56 - y) * smooth(214, 196, x) * (x >= 190 ? 1 : 0);
  y += (54 - y) * smooth(430, 398, x) * (x >= 390 ? 1 : 0);
  const v = smooth(540, 620, x);
  const late = 52 + 7 * Math.sin((x - 560) / 24);
  y += (late - y) * v;
  // The very last of it is a ramp.
  return y + 22 * smooth(BUILT.to - 50, BUILT.to, x) ** 1.4;
}
export function lowY(x: number): number {
  const u = smooth(LOW.from + 40, LOW.to, x);
  const down = 27 + 9 * smooth(LOW.from + 40, LOW.from, x);
  return down + (railY(LOW.to) - down) * u;
}
const hasRails = (x: number, built: number) =>
  TRACK.some(([a, b]) => x >= a && x <= b) || (x >= BUILT.from && x <= built);

export const coaster: Level = {
  id: "fair-6",
  name: "Off the rails",
  line: WORDS.line,
  won: WORDS.won,
  oops: WORDS.oops,
  says: saidIn(WORDS),
  wonk: null,
  quick: 17,
  cam({ d, world, tall }) {
    const s = showOf(world, "coaster");
    const isUp = s.flying >= 0;
    const x = d.x + 26 - 14 * tall;
    const y = isUp ? 30 + d.y * 0.42 : 50 + (d.y - 52) * 0.25;
    return {
      eye: [x - 26, y + 16, 92 + tall * 50 + (isUp ? 26 : 0)],
      at: [x, y, 0],
      quick: 7,
    };
  },
  world(seed) {
    const roll = dice(seed);
    const show: CoasterShow = {
      kind: "coaster",
      built: BUILT.from + 46,
      her: railY(0),
      pitch: 0,
      flying: -1,
      trail: [],
    };
    const at = LOW.from + 20 + 44 * roll();
    const w = makeFair({
      show,
      start: { x: 0, z: 0, yaw: 0 },
      floorAt(x) {
        if (Math.abs(x - LANDING.x) < LANDING.half) return LANDING.y;
        const top = hasRails(x, show.built) ? railY(x) : VOID;
        if (top > VOID && show.her > top - 5) return top;
        return x >= LOW.from && x <= LOW.to ? lowY(x) : top;
      },
      floor: FLOOR,
      box: { x: LANDING.x + 50, z: 0 },
      flag: { x: LANDING.x, z: 0 },
      gnome: { x: at, z: 0, y: lowY(at) },
      tune: "coral",
    });
    w.slope = () => 0;
    return w;
  },
  step(r) {
    const { q, d, world } = r;
    const s = showOf(world, "coaster");
    const { n, flag } = q;
    if (!flag) return;
    if (n.x === undefined)
      Object.assign(n, {
        x: d.x,
        y: railY(d.x),
        v: 0,
        vy: 0,
        air: 0,
        falls: 0,
      });
    if (n.falls !== q.falls) {
      // Back on the last bit, with a run at it.
      const back = [...TRACK].reverse().find(([a]) => a < n.x - 20) ?? TRACK[0];
      n.x = clamp(n.x - 110, back[0] + 8, back[1] - 70);
      Object.assign(n, { y: railY(n.x), v: 62, vy: 0, air: 0, falls: q.falls });
      s.her = n.y;
    }
    flag.yaw = 0.25;
    flag.isOn = s.flying > 1;
    if (q.wonT < 0 || s.flying < FLIGHT) ride(r, s);
    // What the wheels thought of it is neither here nor there.
    Object.assign(d, { x: n.x, y: n.y, z: 0, yaw: 0, vz: 0 });
    Object.assign(d, { vx: n.v, vy: 0, isAir: n.air > 0, turn: 0, turnV: 0 });
    if (n.air > 0) d.vy = n.vy;
    s.her = n.y;
    s.trail.unshift(n.x, n.y, s.pitch);
    s.trail.length = Math.min(s.trail.length, 3 * 70);
  },
  bot({ d }) {
    return { x: d.x + 50, z: 0, isTurbo: d.x > 225 && d.x < 345 };
  },
};

function ride(r: LandRun, s: CoasterShow): void {
  const { q, d, input, world } = r;
  const { n } = q;
  if (!q.hasMoved) return;
  if (s.flying >= 0) {
    fly(r, s);
    return;
  }
  // They lay it as fast as she comes, and no faster.
  if (n.x > BUILT.from - 90) {
    r.say(WORDS.gnomes);
    const want = Math.min(BUILT.to, n.x + 52);
    const was = Math.floor(s.built / 13);
    s.built = Math.max(s.built, s.built + (want - s.built) * ease(5, STEP));
    if (Math.floor(s.built / 13) !== was) {
      r.noise("wrench", 0.4);
      r.puff("star", s.built, railY(s.built), 0, 5);
    }
  }
  const g = Math.max(0, input.gas * Math.cos(input.yaw));
  const isBack = input.gas > 0.2 && Math.cos(input.yaw) < -0.4;
  const top = d.isTurbo || (input.isTurbo && n.air === 0) ? TURBO : MOST;
  if (n.air > 0) {
    n.air += STEP;
    n.vy -= 52 * STEP;
    n.y += n.vy * STEP;
    n.x += n.v * STEP;
    const y = world.ground(n.x, 0);
    s.pitch += (Math.atan2(n.vy, n.v) * 0.7 - s.pitch) * ease(5, STEP);
    if (y > VOID && n.y <= y) {
      // Down on the rails again.
      const hard = clamp(-n.vy / 60, 0.2, 1);
      n.y = y;
      n.vy = 0;
      n.air = 0;
      r.noise("land", hard);
      r.puff("star", n.x, y, 0, 14);
      if (n.x > LOW.from && n.x < LOW.to && y < railY(n.x) - 6)
        r.say(WORDS.low);
    }
    return;
  }
  const here = railY(n.x);
  const isLow = n.x > LOW.from && n.x < LOW.to && n.y < here - 5;
  const high = isLow ? lowY : railY;
  const tilt = (high(n.x + 1.5) - high(n.x - 1.5)) / 3;
  s.pitch += (Math.atan(tilt) - s.pitch) * ease(16, STEP);
  const want = isBack ? 26 : LEAST + (top - LEAST) * g;
  n.v += (want - n.v) * ease(1.5, STEP);
  n.v -= (tilt / Math.hypot(1, tilt)) * G_RAILS * STEP;
  n.v = clamp(n.v, 24, TURBO + 12);
  const x = n.x + (n.v / Math.hypot(1, tilt)) * STEP;
  const isOn = isLow ? x <= LOW.to : hasRails(x, s.built);
  n.x = x;
  if (isOn) {
    n.y = isLow && x > LOW.to - 6 ? Math.max(lowY(x), railY(x) - 4) : high(x);
    const beat = Math.floor(x / 26);
    if (beat !== n.beat) {
      n.beat = beat;
      r.noise("k-click", 0.3);
    }
    return;
  }
  if (x > BUILT.to - 4) {
    // That was all the track there was.
    s.flying = 0;
    Object.assign(n, { x0: n.x, y0: n.y, air: STEP });
    r.say(WORDS.out);
    r.yell("Wheeeee!");
    r.noise("yahoo");
    return;
  }
  n.air = STEP;
  n.vy = clamp(n.v * tilt, 12, 34);
  r.noise("jump");
}

/** All the way over, and down on the flag. */
function fly(r: LandRun, s: CoasterShow): void {
  const { q } = r;
  const { n } = q;
  s.flying += STEP;
  const u = Math.min(1, s.flying / FLIGHT);
  n.x = n.x0 + (LANDING.x - n.x0) * u;
  n.y = n.y0 + (LANDING.y - n.y0) * u + 4 * 46 * u * (1 - u);
  n.v = (LANDING.x - n.x0) / FLIGHT;
  const next = (LANDING.y - n.y0 + 4 * 46 * (1 - 2 * u)) / (LANDING.x - n.x0);
  s.pitch = Math.atan(next);
  if (u < 1) return;
  Object.assign(n, { air: 0, vy: 0, v: 0, y: LANDING.y });
  s.pitch = 0;
  if (n.done) return;
  n.done = 1;
  r.noise("flump");
  r.puff("party", n.x, n.y, 0, 60);
  r.puff("crumb", n.x, n.y, 0, 40);
}
