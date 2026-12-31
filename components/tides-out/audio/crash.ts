import { about, another, type Effect, fall, type Kit, rungOf } from "./kit";

/** What there is to hear when she drives straight through something. */
export type CrashSoundId =
  /** Rock, wood, ice and coral. */
  | "crunch"
  | "splinter"
  | "shatter"
  | "crumble"
  /** Out of a slide with a push; `n` 1 to 3. */
  | "zoom";

type Key = Parameters<Effect>[2];

/** Bits coming down again, here and there. */
function patter(
  k: Kit,
  n: number,
  hit: (at: number, left: number) => void
): void {
  for (let i = 0; i < n; i += 1)
    hit(about(0.12 + 0.36 * (i / n) ** 0.8, 0.25), 1 - i / (n + 2));
}

/** A row of them climbs the band's own ladder. */
const rung = (k: Kit, n: number, key: Key) => {
  if (n < 2) return;
  const f = rungOf(key, Math.min(11, n + 2));
  k.note(0.03, 0.16, f, f, 0.09, "triangle");
  k.note(0.03, 0.1, f * 2, f * 2, 0.04);
};

export const CRASH: Record<CrashSoundId, Effect> = {
  // Boulder, meet bumper.
  crunch: (k, n, key) => {
    k.low(0, 0.24, about(480, 0.1), 0.6);
    k.bend(0, 0.15, (x) => 270 - 150 * x, 0.26, "triangle", fall);
    k.wet(0, 0.13, about(1250, 0.2), 420, 0.36);
    another("crunch", [
      () => k.wet(0.06, 0.12, 900, 380, 0.24),
      () => {
        k.wet(0.05, 0.05, 1500, 700, 0.22);
        k.wet(0.11, 0.09, 800, 360, 0.2);
      },
      () => k.wet(0.04, 0.2, 700, 340, 0.2, 0.03),
    ])();
    patter(k, 5, (at, left) => {
      const f = about(330, 0.3);
      k.bend(at, 0.05, () => f, 0.13 * left, "triangle", fall);
      k.wet(at, 0.03, about(1500, 0.3), 700, 0.1 * left);
    });
    rung(k, n, key);
  },
  // A crate, which was a crate.
  splinter: (k, n, key) => {
    const f = about(410, 0.2);
    k.low(0, 0.13, 520, 0.42);
    k.wet(0, 0.05, 2600, 1100, 0.34);
    k.bend(0, 0.11, (x) => f * (1 - 0.3 * x), 0.34, "triangle", fall);
    another("splinter", [
      () => k.wet(0.05, 0.16, 1900, 900, 0.24, 0.022),
      () => {
        k.wet(0.05, 0.03, 3000, 1500, 0.28);
        k.wet(0.1, 0.04, 2400, 1000, 0.24);
      },
      () => k.wet(0.04, 0.22, 1500, 800, 0.2, 0.034),
    ])();
    patter(k, 6, (at, left) => {
      const g = about(560, 0.35);
      k.bend(
        at,
        0.07,
        (x) => g * (1 - 0.25 * x),
        0.17 * left,
        "triangle",
        fall
      );
    });
    rung(k, n, key);
  },
  // Every window in the greenhouse.
  shatter: (k, n, key) => {
    k.low(0, 0.1, 560, 0.3);
    k.wet(0, 0.09, 4200, 2400, 0.3);
    k.wet(0.03, 0.34, 5200, 3000, 0.1, 0.018);
    patter(k, 9, (at, left) =>
      k.ring(at - 0.1, 0.22, about(2300, 0.42), 0.085 * left)
    );
    another("shatter", [
      () => k.ring(0.01, 0.4, about(1500, 0.1), 0.09),
      () => k.ring(0.05, 0.5, about(1150, 0.1), 0.08),
    ])();
    rung(k, n, key);
  },
  // Like a very old biscuit.
  crumble: (k, n, key) => {
    k.low(0, 0.16, 500, 0.4);
    k.wet(0, 0.08, 1700, 800, 0.32);
    k.wet(0.05, 0.3, 1400, 600, 0.2, 0.026);
    patter(k, 6, (at, left) => {
      const f = about(760, 0.4);
      k.bend(at, 0.04, () => f, 0.12 * left, "triangle", fall);
    });
    rung(k, n, key);
  },
  // Let go like a stone from a sling.
  zoom: (k, n, key) => {
    const up = Math.min(3, Math.max(1, n));
    const f = rungOf(key, 2 + 2 * up, 64);
    k.wet(0, 0.34 + 0.1 * up, 700, 2600 + 500 * up, 0.26);
    k.bend(
      0,
      0.3 + 0.08 * up,
      (x) => f * (0.7 + 0.8 * x ** 0.6),
      0.15,
      "sawtooth",
      (x) => Math.min(1, x * 12) * (1 - x) ** 1.2
    );
    for (let i = 0; i < up; i += 1)
      k.note(
        0.05 + 0.07 * i,
        0.12,
        rungOf(key, 4 + 2 * i),
        rungOf(key, 4 + 2 * i),
        0.12,
        "triangle"
      );
  },
};

export const CRASH_GAP: Partial<Record<CrashSoundId, number>> = {
  crunch: 0.09,
  splinter: 0.09,
  shatter: 0.09,
  crumble: 0.09,
};

export const CRASH_LEVEL: Partial<Record<CrashSoundId, number>> = {
  crunch: 1.6,
  splinter: 1.7,
  shatter: 1.7,
  crumble: 1.7,
  zoom: 1.5,
};
