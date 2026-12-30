import type { RunMode } from "./analytics";
import { canMeetKraken } from "./kraken/run";
import type { StartOptions } from "./playback";
import { ramRunOpenings } from "./ram/ramSpec";
import type { ShipWhatIf } from "./save";
import { hasFireNeverStarts } from "./ships/fireNeverStarts";
import { tanksFullSpec } from "./ships/tanksFull";
import type { RunOpening, ShipSpec } from "./ships/types";
import {
  torpedoHitXs,
  torpedoHits,
  whatIfOpenings,
  whatIfRealIds,
} from "./sim/run";
import { canPassBy, isShipRammerStory } from "./story";
import { bowStaysOpenings } from "./whatIf";

/** The What-if choices a run reads (the editor's choice, or a test's). */
export type RunChoice = Pick<
  ShipWhatIf,
  | "ids"
  | "portholesOpen"
  | "storm"
  | "doorsClosed"
  | "enginesStopped"
  | "toSea"
  | "wave"
  | "fireWater"
  | "seaCocks"
  | "bowStays"
  | "steeringWorks"
  | "fireNeverStarts"
  | "iceLetsGo"
  | "leaksPlugged"
  | "tanksFull"
  | "ballast"
  | "gusts"
  | "fuelPurged"
  | "aerialTorpedoes"
  | "scuttle"
  | "calmTow"
  | "highTide"
  | "slowIn"
  | "steerClear"
> & {
  /** The kraken's fight (`lib/shipwreck/kraken/`): never saved. */
  kraken?: true;
};

/** What `PlaybackActions.start` is given for a run. */
export interface RunStart {
  spec: ShipSpec;
  openings: readonly RunOpening[];
  /** Everything but `likeStory` and `ram`, which the game adds. */
  options: StartOptions;
}

/**
 * A run's start (the real night or a What if) as the game plays it: the
 * spec, the openings and the options for `start`, from her spec in the
 * story (`specFor`, or a ram run's struck ship when `ram`) and the What
 * if's choice. Pure, so the sims play exactly what a player's What if
 * plays (`saveHer.test.ts`).
 */
export function runStart(
  runSpec: ShipSpec,
  mode: RunMode,
  choice: RunChoice,
  ram: boolean
): RunStart {
  // The kraken comes for her: her ship whole, and what follows is the
  // player's cannons' doing.
  if (choice.kraken && !ram && canMeetKraken(runSpec))
    return { spec: runSpec, openings: [], options: { kraken: "fight" } };
  // The Storstad crash's What if (spec R10): her doors, and the
  // rammer keeping her bow in the hole (only what opens while it is
  // in). Her portholes are the run's `portholesOpen`, as every ship's.
  const storstad =
    !ram && runSpec.cause === "collision" && isShipRammerStory(runSpec);
  // The river crash's What if (the Heritage's R9): the rammer's
  // steering works, she steams past, and no hole opens on any ship;
  // the Andrea Doria's fog (her R9): they pass the right way.
  const steeringWorks =
    storstad &&
    canPassBy(runSpec) &&
    mode === "whatif" &&
    choice.steeringWorks === true;
  // The Carnival Triumph's What if (her R11): the fire never starts,
  // and she sails on home to Galveston (her story, or a ship in it); the
  // Felicity Ace's (her R10): on to Davisville with every car, no water.
  const fireNeverStarts =
    !ram &&
    hasFireNeverStarts(runSpec) &&
    mode === "whatif" &&
    choice.fireNeverStarts === true;
  // The Endurance's What if (her R8): the ice lets go, and she steams
  // out into open water (her story, or a ship in it).
  const iceLetsGo =
    !ram &&
    runSpec.cause === "crushed" &&
    mode === "whatif" &&
    choice.iceLetsGo === true;
  // The $1 Yacht's What if (her R7): her leaks are plugged, and she
  // drives off across the lake (her story, or a ship in it).
  const leaksPlugged =
    !ram &&
    runSpec.cause === "leaky" &&
    mode === "whatif" &&
    choice.leaksPlugged === true;
  // The Andrea Doria's What if (her R9): her deep tanks full of sea
  // water (her own spec, in any story): the run's mass, not its words.
  const tanksFull =
    storstad &&
    !steeringWorks &&
    mode === "whatif" &&
    choice.tanksFull === true;
  const bowStays =
    storstad && !steeringWorks && mode === "whatif" && choice.bowStays === true;
  const chosen = ram
    ? ramRunOpenings(runSpec)
    : mode === "real"
      ? runSpec.realNight
      : steeringWorks || iceLetsGo || fireNeverStarts || leaksPlugged
        ? []
        : whatIfOpenings(runSpec, choice.ids, choice.wave);
  const openings = bowStays ? bowStaysOpenings(chosen) : chosen;
  const portholesOpen =
    mode === "real" || steeringWorks || choice.portholesOpen !== false;
  const storm = mode === "real" ? "real" : (choice.storm ?? "real");
  // Each torpedo: where, when and on which side (`hits`, the x's aft
  // first, follow from them).
  const torpedoes = torpedoHits(
    runSpec,
    mode === "real" ? whatIfRealIds(runSpec) : choice.ids
  );
  // A mine ship's hits (no torpedo tracks: the HUD counts them), doors
  // and engines (R14), and the Storstad crash's doors (R10 of the
  // Empress); the other ships never get them, so their runs stay
  // exactly as they were.
  const mine =
    runSpec.cause === "mine"
      ? {
          hits: torpedoHitXs(
            runSpec,
            mode === "real" ? whatIfRealIds(runSpec) : choice.ids
          ),
          doorsClosed: mode === "whatif" && choice.doorsClosed === true,
          enginesStopped: mode === "whatif" && choice.enginesStopped === true,
        }
      : storstad &&
          !steeringWorks &&
          mode === "whatif" &&
          choice.doorsClosed === true
        ? { doorsClosed: true }
        : {};
  // A rocks ship's What-if toggle: the wind blows her out to sea.
  const toSea =
    runSpec.cause === "rocks" && mode === "whatif" && choice.toSea === true
      ? { toSea: true }
      : {};
  // A wave ship's wave (the What-if chip; the real night's is the real
  // one).
  const wave =
    runSpec.cause === "wave"
      ? {
          wave: mode === "real" ? ("real" as const) : (choice.wave ?? "real"),
        }
      : {};
  // A fire's water and her sea cocks (the What if's; the real night's
  // are the real water, the sea cocks shut).
  const fire =
    runSpec.cause === "fire"
      ? {
          fireWater:
            mode === "real" ? ("real" as const) : (choice.fireWater ?? "real"),
          seaCocks: mode === "whatif" && choice.seaCocks === true,
        }
      : {};
  // The wind's ballast and gusts (the Vasa's What if; her real
  // afternoon had no extra ballast and both gusts).
  const gust =
    runSpec.cause === "gust"
      ? {
          ballast: mode === "whatif" && choice.ballast === true,
          gusts: mode === "real" || choice.gusts !== false,
        }
      : {};
  // The airstrike's What ifs (the Lexington's; her real day had the
  // torpedoes, the blasts and her escort's torpedoes that evening).
  const strike =
    runSpec.cause === "airstrike"
      ? {
          fuelPurged: mode === "whatif" && choice.fuelPurged === true,
          aerialTorpedoes: mode === "real" || choice.aerialTorpedoes !== false,
          scuttle: mode === "real" || choice.scuttle !== false,
        }
      : {};
  // The tow's seas (the Felicity Ace's What if; her real last morning
  // was rough). No fire, no tow: the seas are not asked.
  const tow = runSpec.calmTow
    ? {
        calmTow:
          mode === "whatif" && !fireNeverStarts && choice.calmTow === true,
      }
    : {};
  // A sandbar's What ifs (the Queen Anne's Revenge's; her real evening:
  // low water, her usual speed, straight at the bar).
  const bar =
    runSpec.cause === "sandbar"
      ? {
          highTide: mode === "whatif" && choice.highTide === true,
          slowIn: mode === "whatif" && choice.slowIn === true,
          steerClear: mode === "whatif" && choice.steerClear === true,
        }
      : {};
  // A snag's What ifs (the Arabia's; her real evening: full ahead, straight
  // at the tree, no walls across her hold).
  const snag =
    // (And a melt's: the sun, the umbrella, the chocolate.)
    runSpec.cause === "snag" || runSpec.cause === "melt"
      ? {
          slowIn: mode === "whatif" && choice.slowIn === true,
          steerClear: mode === "whatif" && choice.steerClear === true,
          doorsClosed: mode === "whatif" && choice.doorsClosed === true,
        }
      : {};
  return {
    spec: tanksFull ? tanksFullSpec(runSpec) : runSpec,
    openings,
    options: {
      portholesOpen,
      storm,
      torpedoes,
      ...mine,
      ...toSea,
      ...wave,
      ...fire,
      ...gust,
      ...strike,
      ...tow,
      ...bar,
      ...snag,
      ...(bowStays ? { bowStays: true } : {}),
      ...(steeringWorks ? { steeringWorks: true } : {}),
      ...(fireNeverStarts ? { fireNeverStarts: true } : {}),
      ...(iceLetsGo ? { iceLetsGo: true } : {}),
      ...(leaksPlugged ? { leaksPlugged: true } : {}),
    },
  };
}
