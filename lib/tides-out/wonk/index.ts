import { stepDrive, STEP, type DriveEvent } from "../drive";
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
    ...rule.step(w, state, (input = w.input, stats = w.stats) =>
      stepDrive(w.d, input, stats, w.track, w.level)
    )
  );
  if (state.t > state.lasts) {
    rule.end?.(w, state);
    events.push({ kind: "wonkoff", id: state.id });
  }
  return events;
}
