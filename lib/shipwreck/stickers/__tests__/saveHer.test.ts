/**
 * The "Saved her!" sticker (1.60) can be earned: every ship whose own story
 * sinks her has at least one What if a player can start that ends with her
 * afloat. Each run is built as the game builds it (`runStart`) and played
 * through the playback store, so a What if that saves her here saves her
 * in the game. Plays whole runs: the sims lane (jest.sims.js).
 *
 * SAVE_HER_LOG=1 prints the What if that saved each ship.
 */
import { createPlaybackStore } from "../../playback";
import { runStart, type RunChoice } from "../../runStart";
import { SHIP_IDS, defaultWreckOf, specFor } from "../../ships";
import type { ShipId, ShipSpec } from "../../ships/types";
import { whatIfSpots } from "../../sim/run";
import { outcomeOf } from "../../story";
import { collisionToggles, isWaveOnly } from "../../whatIf";
import { stickerOf, stickersForRun, storySurvives } from "..";

/** Her What if played to its end, as the game plays it: her ending. */
function play(spec: ShipSpec, choice: RunChoice) {
  const {
    spec: runSpec,
    openings,
    options,
  } = runStart(spec, "whatif", choice, false);
  const store = createPlaybackStore();
  store.getState().start(runSpec, openings, options);
  store.getState().pump(Infinity);
  const s = store.getState();
  expect(s.done).toBe(true);
  return s.track ? outcomeOf(s.track) : null;
}

/** Whether the editor's Go starts a What if with no spot chosen (as
 *  `canGo` in WhatIfEditor.tsx). */
function goesWithNoSpots(spec: ShipSpec, choice: RunChoice): boolean {
  const c = spec.cause;
  if (
    c === "storm" ||
    c === "rocks" ||
    c === "wave" ||
    c === "bomb" ||
    c === "fire" ||
    c === "adrift" ||
    c === "crushed" ||
    c === "gust" ||
    c === "airstrike" ||
    c === "carfire" ||
    c === "leaky" ||
    c === "sandbar" ||
    c === "snag" ||
    c === "melt" ||
    isWaveOnly(spec)
  )
    return true;
  return choice.steeringWorks === true;
}

/** The toggles the editor offers her, each set the kind way. */
function kindToggles(spec: ShipSpec): RunChoice[] {
  const crash = collisionToggles(spec).map((t) => t.id as string);
  const out: RunChoice[] = [];
  const add = (c: Omit<RunChoice, "ids">) => out.push({ ids: [], ...c });
  if (spec.cause === "storm") add({ storm: "calmer" });
  if (spec.cause === "rocks") add({ toSea: true });
  if (spec.cause === "wave") {
    add({ wave: "ahead" });
    add({ wave: "smaller" });
  }
  if (spec.cause === "fire") {
    add({ fireWater: "little" });
    add({ seaCocks: true });
  }
  if (spec.cause === "adrift") add({ fireNeverStarts: true });
  if (spec.cause === "crushed") add({ iceLetsGo: true });
  if (spec.cause === "gust") {
    add({ ballast: true });
    add({ gusts: false });
    add({ ballast: true, gusts: false });
  }
  if (spec.cause === "airstrike") {
    add({ fuelPurged: true });
    add({ aerialTorpedoes: false });
  }
  if (spec.cause === "carfire") {
    add({ calmTow: true });
    add({ fireNeverStarts: true });
  }
  if (spec.cause === "leaky") add({ leaksPlugged: true });
  // Round the sandbar or the tree; under the giant umbrella, or dipped in chocolate.
  if (spec.cause === "sandbar" || spec.cause === "snag")
    add({ steerClear: true });
  if (spec.cause === "melt") {
    add({ steerClear: true });
    add({ doorsClosed: true });
  }
  if (crash.includes("steering")) add({ steeringWorks: true });
  return out;
}

/** Every safety toggle the editor offers her at once (with a spot). */
function allSafe(spec: ShipSpec): Omit<RunChoice, "ids"> {
  const crash = collisionToggles(spec).map((t) => t.id as string);
  const mine = spec.cause === "mine";
  const portholes =
    mine ||
    crash.includes("portholes") ||
    (spec.cause === "torpedo" && (spec.portholes?.length ?? 0) > 0);
  return {
    ...(portholes ? { portholesOpen: false } : {}),
    ...(mine || crash.includes("doors") ? { doorsClosed: true } : {}),
    ...(mine ? { enginesStopped: true } : {}),
    ...(crash.includes("tanks") ? { tanksFull: true } : {}),
    ...(spec.cause === "storm" ? { storm: "calmer" as const } : {}),
  };
}

/** What ifs to try, gentlest first: no damage (where Go allows it), each
 *  kind toggle, then each spot alone, then each spot with every safety
 *  toggle on. */
function* candidates(spec: ShipSpec): Generator<RunChoice> {
  const none: RunChoice = { ids: [] };
  if (goesWithNoSpots(spec, none)) yield none;
  for (const c of kindToggles(spec)) if (goesWithNoSpots(spec, c)) yield c;
  const spots = whatIfSpots(spec);
  for (const id of spots) yield { ids: [id] };
  const safe = allSafe(spec);
  if (Object.keys(safe).length > 0)
    for (const id of spots) yield { ids: [id], ...safe };
}

/** The first What if that saves her and its ending, or null. */
function savingWhatIf(
  spec: ShipSpec
): { choice: RunChoice; outcome: NonNullable<ReturnType<typeof play>> } | null {
  for (const choice of candidates(spec)) {
    const outcome = play(spec, choice);
    if (outcome === "floated") return { choice, outcome };
  }
  return null;
}

const SINKING: ShipId[] = SHIP_IDS.filter((id) => !storySurvives(id));

describe("every ship her story sinks can be saved in What if", () => {
  it("has ships to check", () => {
    expect(SINKING.length).toBeGreaterThan(10);
  });

  it.each(SINKING.map((id) => [id]))("%s", (ship) => {
    const wreck = defaultWreckOf(ship);
    const spec = specFor(ship, wreck);
    const saved = savingWhatIf(spec);
    if (process.env.SAVE_HER_LOG)
      console.log(ship, wreck, JSON.stringify(saved?.choice));
    expect([ship, saved !== null]).toEqual([ship, true]);
    if (!saved) return;
    // And that run's ending earns her "Saved her!" sticker.
    const earned = stickersForRun({
      ship,
      wreck,
      mode: "whatif",
      movie: false,
      ram: false,
      outcome: saved.outcome,
    });
    expect(earned).toHaveLength(1);
    expect(stickerOf(earned[0])?.label).toBe(
      // The $1 Yacht's own gold dollar.
      ship === "winterhaven" ? "Worth it!" : "Saved her!"
    );
  });
});
