// The six deliveries: where from and to, what rides, and two twists each.
// Star 1 is the delivery; stars 2 and 3 are the twists. Pure data.
import type { PartGroup } from "../parts/types";
import type { AirportId } from "../world/world";

export type JobId =
  | "crate-next-door"
  | "two-crates"
  | "apples"
  | "glass"
  | "over-the-ridge"
  | "heavy";

export const JOB_IDS: readonly JobId[] = [
  "crate-next-door",
  "two-crates",
  "apples",
  "glass",
  "over-the-ridge",
  "heavy",
];

/** What rides (the pictures). */
export type CargoKind = "crate" | "apples" | "glass" | "mail" | "tools";

export type Twist =
  /** Landed at the destination within `s` seconds of the first takeoff. */
  | { kind: "time"; s: number }
  /** Every touchdown slower than `sink` m/s. */
  | { kind: "gentle"; sink: number }
  /** No part torn off. */
  | { kind: "intact" }
  /** Fuel at landing at least `frac` of the tanks. */
  | { kind: "fuel"; frac: number }
  /** The plane has no part of `group`. */
  | { kind: "without"; group: PartGroup };

export interface Job {
  id: JobId;
  from: AirportId;
  to: AirportId;
  cargo: CargoKind;
  units: number;
  /** Total stars needed to open it (parts never need any). */
  opensAt: number;
  twists: [Twist, Twist];
}

/** A touchdown faster than this (m/s) breaks glass. */
export const GLASS_BREAK = 2.5;

/**
 * The time and fuel numbers are set by the bot sims (jobs.sim.test.ts): a
 * sensible build earns each with 15 to 30% to spare. The margins are
 * measured against builds made for the twist (a speedy hauler, a fast
 * freighter); a plain hauler build earns them by only about 0 to 3%, or
 * misses them, which is the point of a twist.
 */
export const JOBS: readonly Job[] = [
  {
    id: "crate-next-door",
    from: "home",
    to: "palm",
    cargo: "crate",
    units: 1,
    opensAt: 0,
    twists: [{ kind: "intact" }, { kind: "fuel", frac: 0.65 }],
  },
  {
    id: "two-crates",
    from: "home",
    to: "orchard",
    cargo: "tools",
    units: 2,
    opensAt: 0,
    twists: [{ kind: "time", s: 185 }, { kind: "intact" }],
  },
  {
    id: "apples",
    from: "orchard",
    to: "home",
    cargo: "apples",
    units: 2,
    opensAt: 1,
    twists: [
      { kind: "time", s: 165 },
      { kind: "fuel", frac: 0.5 },
    ],
  },
  {
    id: "glass",
    from: "palm",
    to: "orchard",
    cargo: "glass",
    units: 1,
    opensAt: 2,
    twists: [
      { kind: "gentle", sink: 1.5 },
      { kind: "time", s: 200 },
    ],
  },
  {
    id: "over-the-ridge",
    from: "home",
    to: "ridge",
    cargo: "mail",
    units: 2,
    opensAt: 3,
    twists: [{ kind: "time", s: 215 }, { kind: "intact" }],
  },
  {
    id: "heavy",
    from: "ridge",
    to: "home",
    cargo: "tools",
    units: 4,
    opensAt: 5,
    twists: [{ kind: "intact" }, { kind: "without", group: "clever" }],
  },
];
