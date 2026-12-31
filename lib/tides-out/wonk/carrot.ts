import { paceOf, roadAt, STEP, type DriveEvent } from "../drive";
import { clamp, ease, turnTo } from "../math";
import { stood, swat } from "../toybox";
import { TOYS } from "../toys";
import { clearSpot, isClear, settle } from "./place";
import { event, hurl, landsWell, launch } from "./toss";
import type { WonkEvent, WonkRule, WonkScene, WonkState } from "./types";

/** Under the sand: how deep, how fast, how quick to turn. */
export const DEEP = 5.4;
const FAST = 88;
const TURNS = 3;
/** Up she bursts: at least so fast, and more the longer she was down. */
const UP = 38;
const MORE = 15;
/** No longer than this before she is let up, rock or no rock. */
const WAIT = 2.5;

function burst(w: WonkScene, state: WonkState): WonkEvent {
  const { d, play: p, track, roll } = w;
  const { n } = state;
  const { x, z } = isClear(track, d.x, d.z) ? d : clearSpot(track, d.x, d.z);
  d.x = x;
  d.z = z;
  d.y = track.ground(x, z) + 0.6;
  d.vy = UP + MORE * Math.min(2, n.down);
  d.isAir = true;
  d.air = 0;
  d.turn = d.turnV = 0;
  n.under = 0;
  n.up = 0;
  if (p) {
    swat(p.sets, x, d.y, z, 14, (t, far) => {
      const out = 30 / Math.max(3, far);
      return [(t.x - x) * out, 26 + 26 * roll(), (t.z - z) * out];
    });
    for (const { drive: q } of p.cruisers)
      if (Math.hypot(q.x - x, q.z - z) < 15 && Math.abs(q.y - d.y) < 9)
        launch(q, (q.x - x) * 2, 44, (q.z - z) * 2);
    // Somebody was asleep down there.
    n.gnomes = (n.gnomes ?? 0) + 1;
    if (n.gnomes % 2 === 1)
      for (let i = 0; i < 1 + Math.floor(3 * roll()); i += 1) {
        const y = d.y + TOYS.gnome.high / 2;
        hurl(
          p,
          stood("gnome", { x: x + i, y, z: z - i, yaw: d.yaw }),
          d.vx * 0.5 + 40 * (roll() - 0.5),
          40 + 24 * roll(),
          d.vz * 0.5 + 40 * (roll() - 0.5)
        );
      }
  }
  return event("carrot", "burst", { x, y: d.y, z }, clamp(d.vy / 68, 0.4, 1));
}

/** Along under everything, a mound of sand to show for it. */
function dig(w: WonkScene, state: WonkState): WonkEvent[] {
  const { d, input, stats, track, play: p } = w;
  const { n } = state;
  const events: WonkEvent[] = [];
  n.down += STEP;
  n.rumble = (n.rumble ?? 0) - STEP;
  if (n.rumble <= 0) {
    n.rumble = 0.17;
    events.push(event("carrot", "dig", d, Math.min(1, paceOf(d) / 90)));
  }
  d.t += STEP;
  d.sinceBump += STEP;
  d.sinceSpout += STEP;
  d.sinceRide += STEP;
  d.tank = 1;
  d.isTurbo = false;
  d.slide = d.depth = d.dizzy = d.push = 0;
  if (input.gas > 0.05)
    d.yaw += clamp(turnTo(d.yaw, input.yaw) * 7, -TURNS, TURNS) * STEP;
  const top = FAST * (stats.top / 62) * (input.gas > 0.05 ? 1 : 0.8);
  const v = paceOf(d) + (top - paceOf(d)) * ease(3.5, STEP);
  d.vx = Math.cos(d.yaw) * v;
  d.vz = Math.sin(d.yaw) * v;
  d.x += d.vx * STEP;
  d.z += d.vz * STEP;
  const inside = track.edge(d.x, d.z);
  if (inside) {
    // Along it, or back: the sea bed ends here.
    const a = Math.atan2(inside.z - d.z, inside.x - d.x);
    d.x = inside.x;
    d.z = inside.z;
    d.yaw += clamp(turnTo(d.yaw, a) * 9, -9, 9) * STEP;
  }
  const { hole } = track;
  if (hole) {
    const far = Math.hypot(d.x - hole.x, d.z - hole.z);
    const r = hole.r + 7;
    if (far < r) {
      const k = r / Math.max(0.01, far);
      d.x = hole.x + (d.x - hole.x) * k;
      d.z = hole.z + (d.z - hole.z) * k;
    }
  }
  const floor = track.ground(d.x, d.z);
  d.y = floor - DEEP * Math.min(1, n.down / 0.16);
  d.vy = 0;
  d.isAir = false;
  d.air = 0;
  if (p) {
    // Whatever stands on it is thrown off it.
    const { roll } = w;
    const hits = swat(p.sets, d.x, floor + 2, d.z, 5.5, (t) =>
      t.vy > 6
        ? null
        : [
            d.vx * 0.4 + 24 * (roll() - 0.5),
            26 + 14 * roll(),
            d.vz * 0.4 + 24 * (roll() - 0.5),
          ]
    );
    let up = hits;
    for (const { drive: q } of p.cruisers)
      if (
        !q.isAir &&
        Math.hypot(q.x - d.x, q.z - d.z) < 7 &&
        Math.abs(q.y - floor) < 4
      ) {
        launch(q, d.vx * 0.5, 34, d.vz * 0.5);
        up += 1;
      }
    if (up > 0)
      events.push(event("carrot", "tip", { x: d.x, y: floor, z: d.z }, 0.5));
  }
  if (input.isTurbo || n.down < 0.32) {
    n.wait = 0;
    return events;
  }
  n.wait = (n.wait ?? 0) + STEP;
  if (n.wait > WAIT || isClear(track, d.x, d.z)) events.push(burst(w, state));
  return events;
}

export const carrot: WonkRule = {
  name: "Car-rot!",
  on: [
    "You are a carrot now. A very fast carrot!",
    "It's a car. It's a carrot. It's a car-rot! Hold turbo to dig.",
    "Crunchy! Hold turbo, and down you go.",
  ],
  off: [
    "No longer a vegetable. Well done!",
    "You're a car again. You still smell of carrot.",
  ],
  step(w, state, drive) {
    const { d, input, stats, track } = w;
    const { n } = state;
    const isFree = !d.ride && d.downT < 0;
    if (n.under && isFree) return dig(w, state);
    n.under = 0;
    n.up = (n.up ?? 9) + STEP;
    const floor = track.ground(d.x, d.z);
    const { hole } = track;
    if (
      input.isTurbo &&
      isFree &&
      n.up > 0.3 &&
      d.y - floor < 1.6 &&
      d.vy < 9 &&
      Math.abs(d.turn) < 0.4 &&
      roadAt(track, d.x, d.z, d.y).y - floor < 0.4 &&
      !(hole && Math.hypot(d.x - hole.x, d.z - hole.z) < hole.r + 9)
    ) {
      n.under = 1;
      n.down = 0;
      n.wait = 0;
      d.turn = d.turnV = 0;
      const v = Math.max(1, 46 / Math.max(1, paceOf(d)));
      d.vx = d.vx * v || Math.cos(d.yaw) * 46;
      d.vz = d.vz * v || Math.sin(d.yaw) * 46;
      return [event("carrot", "dive", { x: d.x, y: floor, z: d.z }, 0.8)];
    }
    landsWell(w);
    const events: (DriveEvent | WonkEvent)[] = drive(input, {
      ...stats,
      top: stats.top * 0.92,
    });
    // It has no wheels. It hops: a hop is half a turn of this.
    const pace = paceOf(d);
    if (!d.isAir && !d.ride && pace > 3) {
      const was = Math.floor((n.hop ?? 0) / Math.PI);
      n.hop = (n.hop ?? 0) + (5 + 0.17 * pace) * STEP;
      if (Math.floor(n.hop / Math.PI) > was)
        events.push(event("carrot", "hop", d, Math.min(1, pace / 60)));
    }
    return events;
  },
  end(w, state) {
    if (!state.n.under) return;
    const { d, track } = w;
    d.y = track.ground(d.x, d.z);
    settle(track, d);
    d.vy = 34;
    d.isAir = true;
    d.air = 0;
    state.n.under = 0;
  },
};
