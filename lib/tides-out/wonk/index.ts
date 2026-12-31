import { CAR_R, roadAt, stepDrive, STEP, type DriveEvent } from "../drive";
import { ball } from "./ball";
import { balloon } from "./balloon";
import { carpet } from "./carpet";
import { carrot } from "./carrot";
import { gnomes } from "./gnomes";
import { legs } from "./legs";
import { long } from "./long";
import { magnet } from "./magnet";
import { pogo } from "./pogo";
import { snail } from "./snail";
import type {
  WonkEvent,
  WonkId,
  WonkRule,
  WonkScene,
  WonkStart,
  WonkState,
} from "./types";

export * from "./types";

export const WONKS: Readonly<Record<WonkId, WonkRule>> = {
  legs,
  snail,
  gnomes,
  magnet,
  carrot,
  ball,
  long,
  carpet,
  balloon,
  pogo,
};

export const newWonk = (id: WonkId, lasts = Infinity): WonkState => ({
  id,
  t: 0,
  lasts,
  n: {},
  list: [],
});

/** Seconds one lasts, out of a box. */
export const WONK_S = 40;

/** Over: she is a car again, somewhere a car can be. */
export function endWonk(w: WonkScene, state: WonkState): void {
  WONKS[state.id].end?.(w, state);
  putDown(w);
}

/** Inside the edge, out of the rocks and on top of the ground. */
export function putDown({ d, track, stats }: WonkScene): void {
  if (d.ride || d.downT >= 0) return;
  const r = CAR_R * (stats.size ?? 1);
  for (let k = 0; k < 6; k += 1) {
    let isClear = true;
    for (const s of track.solidsNear(d.x, d.z)) {
      const far = Math.max(0.01, Math.hypot(d.x - s.x, d.z - s.z));
      if (far >= s.r + r || d.y > s.foot + s.h) continue;
      const by = (s.r + r + 0.1) / far;
      d.x = s.x + (d.x - s.x) * by;
      d.z = s.z + (d.z - s.z) * by;
      isClear = false;
    }
    const inside = track.edge(d.x, d.z);
    if (inside) {
      d.x = inside.x;
      d.z = inside.z;
    } else if (isClear) break;
  }
  const floor = roadAt(track, d.x, d.z, Math.max(d.y, track.ground(d.x, d.z)));
  if (d.y <= floor.y + 0.2) {
    d.y = floor.y;
    d.isAir = false;
    d.vy = 0;
  } else if (!d.isAir) {
    d.isAir = true;
    d.air = 0;
  }
}

/** One step as whatever she is. The caller drops `state` on "wonkoff". */
export function stepWonk(
  w: WonkScene,
  state: WonkState
): (DriveEvent | WonkEvent | WonkStart)[] {
  const rule = WONKS[state.id];
  const events: (DriveEvent | WonkEvent | WonkStart)[] = [];
  if (state.t === 0) events.push({ kind: "wonkon", id: state.id });
  state.t += STEP;
  events.push(
    ...rule.step(
      w,
      state,
      (input = w.input, stats = w.stats, track = w.track) =>
        stepDrive(w.d, input, stats, track, w.level)
    )
  );
  if (state.t > state.lasts) {
    endWonk(w, state);
    events.push({ kind: "wonkoff", id: state.id });
  }
  return events;
}
