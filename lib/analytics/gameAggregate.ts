import type { Count } from "./aggregate";
import {
  CRASH_BUCKET_METERS,
  GAME_EVENTS,
  type GameEvent,
  type GameEventName,
} from "./gameEvents";

export const WORLD_IDS = GAME_EVENTS.flight_end.props.world.values;

export interface CrashBar {
  /** Start of the 50 m bucket, in meters from the launch. */
  x: number;
  crashes: number;
}

export interface WorldSummary {
  world: string;
  flights: number;
  finishes: number;
  /** Share of flights that finished, 0 to 1; null with no flights. */
  finishRate: number | null;
  crashes: number;
  /** Crash counts per 50 m bucket from 0 up to the farthest crash. */
  crashBars: CrashBar[];
  /** Flights left mid-air, by tenth of the course reached (index 0 to 10). */
  quitsByTenth: number[];
  quits: number;
  /** The most-hit obstacle kinds for crashes in this world. */
  obstacles: Count[];
}

export interface PlaneSummary {
  flights: number;
  worlds: WorldSummary[];
  obstacles: Count[];
  upgrades: Count[];
  unlocks: Count[];
  dailyPlayed: number;
  dailyFinished: number;
}

export interface ShipSummary {
  trials: number;
  /** "weather" or "iceberg" trials by outcome, e.g. "iceberg: sank". */
  trialOutcomes: Count[];
  /** Per challenge: how many results earned 0, 1, 2 and 3 stars. */
  challenges: { id: string; stars: number[]; results: number }[];
  templates: Count[];
  /** Sampled (about 1 in 20), so only the proportions mean anything. */
  partCategories: Count[];
  /** How walkers escaped, as "ending · boat" (e.g. "deck · davit"). */
  escapes: Count[];
  walks: number;
  drives: number;
  shares: number;
}

export interface ShipwreckSummary {
  /** Runs started, and how many were each mode. */
  starts: number;
  modes: Count[];
  /**
   * Average openings chosen at the start of a What if? run, per ship (a
   * Titanic compartment, a Lusitania torpedo hit and a Fitzgerald spot do
   * not average together), in the order the ships came; none without one.
   */
  averageOpenedByShip: { ship: string; average: number }[];
  /** Runs ended by mode and outcome, e.g. "whatif · floated". */
  ends: Count[];
  sank: number;
  floated: number;
  /** Average minutes after the collision when she sank, or null. */
  averageSinkMinutes: number | null;
  /** Sampled (about 1 in 4), so only the proportions mean anything. */
  cameras: Count[];
  /** Runs started per ship (events from before the Lusitania count as Titanic). */
  ships: Count[];
  /** Runs ended by ship and outcome, e.g. "lusitania · sank". */
  shipEnds: Count[];
}

function average(values: number[]): number | null {
  return values.length === 0
    ? null
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function ofName<N extends GameEventName>(events: GameEvent[], name: N) {
  return events.filter((event) => event.name === name);
}

function tally(keys: string[]): Count[] {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts]
    .map(([key, views]) => ({ key, views }))
    .sort((a, b) => b.views - a.views || a.key.localeCompare(b.key));
}

function num(event: GameEvent, key: string): number {
  return Number(event.props[key]);
}

function str(event: GameEvent, key: string): string {
  return String(event.props[key]);
}

/** The ship of a Shipwreck event; 1.0 clients sent none, and had only one. */
function shipOf(event: GameEvent): string {
  return event.props.ship === undefined ? "titanic" : str(event, "ship");
}

function summarizeWorld(
  world: string,
  ends: GameEvent[],
  quits: GameEvent[]
): WorldSummary {
  const crashed = ends.filter((e) => str(e, "outcome") === "crash");
  const finishes = ends.filter((e) => str(e, "outcome") === "finish").length;
  const farthest = Math.max(-1, ...crashed.map((e) => num(e, "crashX")));
  const crashBars: CrashBar[] = [];
  for (let x = 0; x <= farthest; x += CRASH_BUCKET_METERS) {
    crashBars.push({ x, crashes: 0 });
  }
  for (const e of crashed) {
    const bar = crashBars[num(e, "crashX") / CRASH_BUCKET_METERS];
    if (bar) bar.crashes += 1;
  }
  const quitsByTenth = Array.from({ length: 11 }, () => 0);
  for (const e of quits) quitsByTenth[num(e, "dist")] += 1;
  return {
    world,
    flights: ends.length,
    finishes,
    finishRate: ends.length === 0 ? null : finishes / ends.length,
    crashes: crashed.length,
    crashBars,
    quitsByTenth,
    quits: quits.length,
    obstacles: tally(
      crashed.map((e) => str(e, "obstacle")).filter((kind) => kind !== "none")
    ),
  };
}

export function summarizePlane(events: GameEvent[]): PlaneSummary {
  const ends = ofName(events, "flight_end");
  const quits = ofName(events, "quit_mid_flight");
  const daily = ofName(events, "daily_played");
  return {
    flights: ends.length,
    worlds: WORLD_IDS.map((world) =>
      summarizeWorld(
        world,
        ends.filter((e) => e.props.world === world),
        quits.filter((e) => e.props.world === world)
      )
    ),
    obstacles: tally(
      ends
        .filter((e) => str(e, "outcome") === "crash")
        .map((e) => str(e, "obstacle"))
        .filter((kind) => kind !== "none")
    ),
    upgrades: tally(
      ofName(events, "upgrade_bought").map((e) => str(e, "part"))
    ),
    unlocks: tally(
      ofName(events, "world_unlocked").map((e) => str(e, "world"))
    ),
    dailyPlayed: daily.length,
    dailyFinished: daily.filter((e) => num(e, "finished") === 1).length,
  };
}

export function summarizeShip(events: GameEvent[]): ShipSummary {
  const trials = ofName(events, "trial_run");
  const results = ofName(events, "challenge_result");
  return {
    trials: trials.length,
    trialOutcomes: tally(
      trials.map((e) => `${str(e, "kind")}: ${str(e, "outcome")}`)
    ),
    challenges: GAME_EVENTS.challenge_result.props.id.values.map((id) => {
      const mine = results.filter((e) => e.props.id === id);
      const stars = [0, 0, 0, 0];
      for (const e of mine) stars[num(e, "stars")] += 1;
      return { id, stars, results: mine.length };
    }),
    templates: tally(
      ofName(events, "template_used").map((e) => str(e, "template"))
    ),
    partCategories: tally(
      ofName(events, "part_placed").map((e) => str(e, "category"))
    ),
    escapes: tally(
      ofName(events, "escape_ending").map(
        (e) => `${str(e, "ending")} · ${str(e, "boat")}`
      )
    ),
    walks: ofName(events, "walk_started").length,
    drives: ofName(events, "drive_started").length,
    shares: ofName(events, "ship_shared").length,
  };
}

/** The ships in the order they came to the game (unknown ones after). */
const SHIPWRECK_SHIP_ORDER = [
  "titanic",
  "olympic",
  "lusitania",
  "empress",
  "storstad",
  "fitzgerald",
  "carpathia",
  "britannic",
  "concordia",
  "poseidon",
  "triumph",
  "icon",
  "legend",
  "wonder",
  "heritage",
  "asphalt",
  "normandie",
  "arizona",
  "endurance",
  "doria",
  "stockholm",
  "elizabeth",
  "mary",
  "vasa",
  "lexington",
  "felicity",
  "winterhaven",
  "tokio",
  "revenge",
  "arabia",
  "icecream",
];

function averageByShip(
  whatIfs: GameEvent[]
): { ship: string; average: number }[] {
  const ships = [...new Set(whatIfs.map(shipOf))].sort(
    (a, b) =>
      (SHIPWRECK_SHIP_ORDER.indexOf(a) + 1 || 99) -
        (SHIPWRECK_SHIP_ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b)
  );
  return ships.map((ship) => ({
    ship,
    average:
      average(
        whatIfs.filter((e) => shipOf(e) === ship).map((e) => num(e, "opened"))
      ) ?? 0,
  }));
}

export function summarizeShipwreck(events: GameEvent[]): ShipwreckSummary {
  const starts = ofName(events, "shipwreck_start");
  const ends = ofName(events, "shipwreck_end");
  const whatIfs = starts.filter((e) => str(e, "mode") === "whatif");
  const sank = ends.filter((e) => str(e, "outcome") === "sank");
  return {
    starts: starts.length,
    modes: tally(starts.map((e) => str(e, "mode"))),
    averageOpenedByShip: averageByShip(whatIfs),
    ends: tally(ends.map((e) => `${str(e, "mode")} · ${str(e, "outcome")}`)),
    sank: sank.length,
    floated: ends.length - sank.length,
    averageSinkMinutes: average(sank.map((e) => num(e, "minutes"))),
    cameras: tally(
      ofName(events, "shipwreck_camera").map((e) => str(e, "camera"))
    ),
    ships: tally(starts.map(shipOf)),
    shipEnds: tally(ends.map((e) => `${shipOf(e)} · ${str(e, "outcome")}`)),
  };
}

export interface TidesOutSummary {
  /** Seas, the garage and the secrets, once a visit. */
  opens: Count[];
  /** Jobs ended, by job. */
  jobs: Count[];
  jobsEnded: number;
  /** Jobs ended with all three stars. */
  threeStars: number;
  secrets: Count[];
}

export function summarizeTidesOut(events: GameEvent[]): TidesOutSummary {
  const jobs = ofName(events, "to_job");
  return {
    opens: tally(ofName(events, "to_open").map((e) => str(e, "what"))),
    jobs: tally(jobs.map((e) => str(e, "job"))),
    jobsEnded: jobs.length,
    threeStars: jobs.filter((e) => num(e, "stars") === 3).length,
    secrets: tally(ofName(events, "to_secret").map((e) => str(e, "secret"))),
  };
}

export interface FloodgateSummary {
  /** Valleys opened, by the way they were played, once a visit each. */
  opens: Count[];
  /** Goals the water got to, by valley. */
  goals: Count[];
  /** Valleys with every goal awake. */
  awake: Count[];
  finds: Count[];
  /** Games of Hold it!, and the floods held in one on average. */
  holds: number;
  averageHeld: number | null;
  /** Dares won, by dare, and how many of them with all three drops. */
  dares: Count[];
  daresWon: number;
  threeDrops: number;
}

export function summarizeFloodgate(events: GameEvent[]): FloodgateSummary {
  const valleys = (name: GameEventName) =>
    tally(ofName(events, name).map((e) => str(e, "valley")));
  const holds = ofName(events, "fg_hold");
  const dares = ofName(events, "fg_dare");
  return {
    opens: tally(
      ofName(events, "fg_open").map(
        (e) => `${str(e, "valley")} · ${str(e, "mode")}`
      )
    ),
    goals: valleys("fg_goal"),
    awake: valleys("fg_awake"),
    finds: tally(ofName(events, "fg_find").map((e) => str(e, "find"))),
    holds: holds.length,
    averageHeld: average(holds.map((e) => num(e, "held"))),
    dares: tally(dares.map((e) => str(e, "dare"))),
    daresWon: dares.length,
    threeDrops: dares.filter((e) => num(e, "drops") === 3).length,
  };
}

export interface BugSafariSummary {
  /** What was opened from the map. */
  opens: Count[];
  /** First meetings, by bug. */
  found: Count[];
  /** Every bug found: somebody finished the book. */
  fullBooks: number;
  rescues: number;
  raised: Count[];
}

export function summarizeBugSafari(events: GameEvent[]): BugSafariSummary {
  const found = ofName(events, "bs_found");
  const done = ofName(events, "bs_done").map((e) => str(e, "what"));
  return {
    opens: tally(ofName(events, "bs_open").map((e) => str(e, "where"))),
    found: tally(found.map((e) => str(e, "bug"))),
    fullBooks: found.filter((e) => num(e, "kinds") === 30).length,
    rescues: done.filter((what) => what === "rescue").length,
    raised: tally(done.filter((what) => what !== "rescue")),
  };
}
