import { paceOf, STEP, type DriveEvent } from "../drive";
import type { WonkEvent, WonkRule } from "./types";

/**
 * No wheels: six gnomes, running, with the car over their heads. TURBO, and
 * they throw it as high as they can, and then have to be under it again.
 */
export const GNOMES = 6;
export const TOSS_V = 66;
export const WIND_S = 0.2;
/** One in so many landings, somebody is standing in the wrong place. */
const FLAT_EACH = 3;
export const FLAT_S = 1.1;

export const gnomes: WonkRule = {
  name: "Car-ry on!",
  on: [
    "The gnomes are carrying your car. They say it's very heavy!",
    "No wheels? No problem. Six gnomes to the rescue!",
    "Hup, hup, hup! Press TURBO and they'll throw you!",
  ],
  off: [
    "The gnomes have put you down. They need a nap.",
    "The gnomes have gone for a sandwich.",
    "Bye, gnomes! One of them wasn't really helping.",
  ],
  step(w, state, drive) {
    const { d, input, stats } = w;
    const { n } = state;
    const events: (DriveEvent | WonkEvent)[] = [];
    const tell = (what: string, hard = 1) =>
      events.push({
        kind: "wonk",
        id: "gnomes",
        what,
        x: d.x,
        y: d.y,
        z: d.z,
        hard,
      });
    n.held = input.isTurbo ? 1 : 0;
    n.wind ??= 0;
    n.tossed ??= 0;
    n.beat ??= 0;
    n.phase ??= 0;
    n.catches ??= 0;
    n.caught = (n.caught ?? 9) + STEP;
    n.flatT = Math.max(0, (n.flatT ?? 0) - STEP);
    const isUp = d.isAir || d.ride !== null || d.downT >= 0;

    if (n.wind > 0) {
      n.wind -= STEP;
      if (n.wind <= 0 && !isUp) {
        d.vy = TOSS_V;
        d.isAir = true;
        d.air = 0;
        n.tossed = 1;
        tell("toss");
      }
    } else if (n.held && !isUp && n.caught > 0.5 && d.dizzy <= 0) {
      n.wind = WIND_S;
      tell("wind");
    }

    const driven = drive(
      { ...input, isTurbo: false },
      {
        ...stats,
        top: stats.top * (n.wind > 0 ? 0.6 : 0.95),
        grip: 9,
        slip: 0.35,
        drag: 0.35,
      }
    );
    events.push(...driven);
    // On something that isn't the gnomes' doing.
    if (driven.some((e) => e.kind === "ride" || e.kind === "spout"))
      n.tossed = 0;
    for (const e of driven) {
      if (e.kind === "bump") tell("ouch", e.hard);
      if (e.kind !== "land" || e.air < 0.3) continue;
      if (n.tossed) {
        n.catches += 1;
        n.caught = 0;
        if (n.catches % FLAT_EACH === 0) {
          n.flat = Math.floor(w.roll() * GNOMES);
          n.flatT = FLAT_S;
          tell("splat");
        } else tell("catch");
      } else tell("catch", 0.5);
      n.tossed = 0;
    }
    // A thud on landing may bounce the car; they have hold of it now.
    if (d.isAir && d.air > 0.32 && d.air - STEP <= 0.32)
      tell(n.tossed ? "aah" : "whee");

    const pace = paceOf(d);
    n.phase += (0.9 + 5.6 * Math.min(1.2, pace / 60)) * STEP;
    n.idle = pace < 3 && !d.isAir ? (n.idle ?? 0) + STEP : 0;
    const was = Math.floor(n.beat);
    n.beat += (n.idle ? 0.75 : 1.9 + 1.3 * Math.min(1, pace / 60)) * STEP;
    if (Math.floor(n.beat) !== was && !d.isAir && !d.ride && n.wind <= 0)
      tell(n.idle > 1 ? "puff" : "hup", (Math.floor(n.beat) % 4) / 4);
    return events;
  },
};
