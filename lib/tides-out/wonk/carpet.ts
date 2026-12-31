import { paceOf, STEP } from "../drive";
import { ease, smooth } from "../math";
import {
  isBusy,
  letFall,
  say,
  slideOn,
  spoutAt,
  tickDrive,
  topAt,
  turnBy,
} from "./air";
import type { WonkRule } from "./types";

/** On a flying carpet: over everything, up on turbo, and down in a swoop. */
export const CARPET = {
  /** How high it floats by itself, and how high turbo takes it. */
  hover: 6.5,
  high: 74,
  climb: 34,
  /** Coming down: how fast at most, and how hard it pulls up again. */
  dive: 78,
  pull: 105,
  /** At the bottom of a swoop it brushes the toys. */
  skim: 4.6,
  /** Times the car's own top speed; and as much more out of a swoop. */
  pace: 1.08,
  rush: 0.95,
} as const;

export const carpet: WonkRule = {
  name: "Car-pet!",
  on: [
    "Your car is on a flying carpet! Please keep your wheels inside the rug.",
    "It's a car, on a carpet. It's a car-pet! Hold turbo to fly up, then let go and swoop!",
    "Up, up and away! Hold on to the tassels!",
  ],
  off: [
    "The carpet has gone home to be a carpet.",
    "Bye bye, carpet! Mind your bottom.",
  ],
  // n.fast: how much of a swoop's rush is left; n.dive: it is swooping;
  // n.bank: how hard it is turning; n.up: over what is under it.
  step({ d, input, stats, track }, { n }, drive) {
    if (isBusy(d)) return drive();
    const tell = say("carpet", d);
    const size = Math.max(1, stats.size ?? 1);
    const dt = STEP;
    tickDrive(d);
    const events: ReturnType<typeof drive> = [];
    const out: ReturnType<WonkRule["step"]> = events;
    n.bank ??= 0;
    n.fast = (n.fast ?? 0) * (1 - ease(0.75, dt));
    n.bank +=
      ((input.gas > 0.05 ? turnBy(d, input.yaw, 2.5) : 0) - n.bank) *
      ease(6, dt);

    const top = stats.top * CARPET.pace;
    const want = top * input.gas * (1 + CARPET.rush * n.fast);
    const grip = ease(want < paceOf(d) ? 1.3 : 2.2, dt);
    d.vx += (Math.cos(d.yaw) * want - d.vx) * grip;
    d.vz += (Math.sin(d.yaw) * want - d.vz) * grip;
    slideOn(d, track);

    // It looks ahead, so it is over a rock before it gets there.
    let floor = -1e9;
    for (const k of [0, 0.22, 0.45])
      floor = Math.max(
        floor,
        topAt(track, d.x + d.vx * k, d.z + d.vz * k, 3 * size)
      );
    const over = d.y - floor;
    d.isTurbo = input.isTurbo;
    if (input.isTurbo) {
      if (!n.up1) out.push(tell("climb"));
      n.up1 = 1;
      n.dive = 0;
      const up =
        CARPET.climb * (1 - smooth(CARPET.high - 24, CARPET.high, over));
      d.vy += (up - d.vy) * ease(3.4, dt);
    } else {
      if (n.up1 && over > CARPET.hover * size + 7) {
        n.dive = 1;
        n.from = over;
        out.push(tell("dive", Math.min(1, over / 60)));
      }
      n.up1 = 0;
      const rest = (n.dive ? CARPET.skim : CARPET.hover) * size;
      const gap = over - rest;
      const go =
        gap > 0
          ? -Math.min(CARPET.dive, Math.sqrt(2 * CARPET.pull * gap))
          : Math.min(95, -gap * 9);
      d.vy += (go - d.vy) * ease(gap > 0 ? 5.5 : 16, dt);
      if (n.dive) {
        // Down is where the speed comes from.
        n.fast = Math.min(1, n.fast + (Math.max(0, -d.vy) / 90) * dt * 1.7);
        if (gap < 1.2) {
          n.dive = 0;
          out.push(tell("swoop", Math.min(1, (n.from ?? 20) / 60)));
        }
      }
    }
    if (spoutAt(d, track, 40)) {
      d.vy = 62;
      out.push({ kind: "spout", x: d.x, z: d.z });
    }
    d.y += d.vy * dt;
    const low = track.ground(d.x, d.z) + 1.4;
    if (d.y < low) {
      d.y = low;
      d.vy = Math.max(0, d.vy);
    }
    n.up = d.y - low;
    d.isAir = over > CARPET.hover * size + 5;
    d.air = d.isAir ? d.air + dt : 0;
    return out;
  },
  end: letFall,
};
