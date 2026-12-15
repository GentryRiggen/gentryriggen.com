import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { findsFor } from "../dive";
import { DIVE_SITES } from "../dive/sites";
import { helpFor, type HelpTopic } from "../help";
import { PLACES_BY_SHIP } from "../places";
import { createPlaybackStore } from "../playback";
import { runStart, type RunChoice } from "../runStart";
import { parseSaveSalvaging } from "../save";
import { SHIP_IDS, WRECK_IDS, getShip, specFor } from "../ships";
import { FELICITY_SHELTER, felicity } from "../ships/felicity";
import { fireNeverStartsSpec } from "../ships/fireNeverStarts";
import { funLiveries, realLiveries, type ShipSpec } from "../ships/types";
import { SIM_EVENT_KINDS } from "../sim/events";
import { simulate } from "../sim/run";
import { captionText, endWords, storyOf, timelineMarks } from "../story";
import {
  CAR_CALM_MOMENT_KINDS,
  CAR_FIRE_MOMENT_KINDS,
  CAR_FIRE_MOMENT_T,
} from "../felicity/moments";
import { CAR_FIRE_TOGGLES, carFireChoiceText } from "../whatIf";

/**
 * The Felicity Ace's data and plumbing in the fast lane (spec
 * docs/superpowers/specs/2026-12-14-shipwreck-felicity-design.md; her
 * physics in sim/__tests__/felicity.test.ts, sims lane): her place in the
 * game, her words (kind, her crew safe, nobody blamed for the fire), her
 * What ifs' words, save and playback, and a ship in her place.
 */

const GRIM = /\bdie|dead|death|drown|kill|scream|panic|trapped|blame/i;

/** Her What if as the game plays it, to its end. */
function play(spec: ShipSpec, choice: RunChoice) {
  const run = runStart(spec, "whatif", choice, false);
  const store = createPlaybackStore();
  store.getState().start(run.spec, run.openings, run.options);
  store.getState().pump(Infinity);
  return { ...run, state: store.getState() };
}

describe("the Felicity Ace in the game", () => {
  it("comes after the Lexington, with a wreck of her own", () => {
    expect(getShip("felicity")).toBe(felicity);
    expect(SHIP_IDS[SHIP_IDS.indexOf("lexington") + 1]).toBe("felicity");
    expect(WRECK_IDS).toContain("felicity");
    expect(felicity.name).toBe("Felicity Ace");
  });

  it("has her own paint, fun ones, places and a dive", () => {
    expect(realLiveries(felicity).map((l) => l.id)).toEqual(["mol-2005"]);
    expect(funLiveries(felicity).length).toBeGreaterThanOrEqual(5);
    expect(PLACES_BY_SHIP.felicity?.length ?? 0).toBeGreaterThan(0);
    expect(DIVE_SITES.felicity).toBeDefined();
    expect(findsFor("felicity").length).toBeGreaterThanOrEqual(4);
  });

  it("gives the parent line her history, with no cause claimed", () => {
    const line = PARENT_LINES.felicity;
    expect(line).toMatch(/16 February 2022/);
    expect(line).toMatch(/3,965/);
    expect(line).toMatch(/nobody was hurt/);
    expect(line).toMatch(/nobody has proved what started it/);
  });
});

describe("her words (minimal)", () => {
  it("tells her days, not another ship's crash", () => {
    const s = storyOf(felicity);
    expect(s.cause).toBe("the fire");
    expect(s.realLabel).toBe("The real days");
    expect(storyOf(fireNeverStartsSpec(felicity)).cause).toBe("the trip");
  });

  it("captions every event kindly, her crew safe first", () => {
    const calm = fireNeverStartsSpec(felicity);
    for (const ship of [felicity, calm, specFor("titanic", "felicity")])
      for (const kind of SIM_EVENT_KINDS) {
        const text = captionText({ kind }, ship, { listDeg: 10 });
        if (text !== null) expect(text).not.toMatch(GRIM);
        if (text !== null) expect(text).not.toMatch(/iceberg|torpedo/i);
      }
    expect(captionText({ kind: "lights-out" }, felicity)).toMatch(
      /All 22 crew get away.*Nobody is hurt/
    );
    // Another ship in her place carries no cars.
    const titanic = specFor("titanic", "felicity");
    for (const kind of SIM_EVENT_KINDS)
      expect(captionText({ kind }, titanic) ?? "").not.toMatch(/\bcars?\b/);
  });

  it("helps with every topic in plain words", () => {
    const topics: HelpTopic[] = ["controls", "water", "bow", "lean", "power"];
    for (const topic of topics)
      expect(JSON.stringify(helpFor(topic, null, felicity))).not.toMatch(GRIM);
  });

  it("words her two switches", () => {
    expect(CAR_FIRE_TOGGLES.map((t) => t.id)).toEqual(["fire", "seas"]);
    expect(carFireChoiceText(false, false)).toBe("The real days");
    expect(carFireChoiceText(false, true)).toBe("Calm seas on the tow");
    expect(carFireChoiceText(true, false)).toBe("No fire: on to port");
  });
});

describe("her What ifs, as the game plays them", () => {
  it("calm seas: still afloat under tow at 9:05 AM on 1 March", () => {
    const { spec, options, state } = play(felicity, { ids: [], calmTow: true });
    expect(options.calmTow).toBe(true);
    expect(state.towRun).toEqual({ calmTow: true });
    expect(state.track!.outcome).toBe("floated");
    expect(state.track!.endT).toBeCloseTo(FELICITY_SHELTER.t, 0);
    const w = endWords(state.track!, spec, 0, { calmTow: true });
    expect(w.title).toBe("Still afloat!");
    for (const l of w.lines) expect(l).not.toMatch(GRIM);
    expect(timelineMarks(state.track!, spec).map((m) => m.kind)).toContain(
      "shelter"
    );
  });

  it("no fire: every car gets to Davisville, and the seas are not asked", () => {
    const { spec, openings, options, state } = play(felicity, {
      ids: [],
      fireNeverStarts: true,
      calmTow: true,
    });
    expect(openings).toEqual([]);
    expect(options.calmTow ?? false).toBe(false);
    expect(state.track!.outcome).toBe("floated");
    // The end card reads the calm spec, as Shipwreck.tsx hands it.
    const w = endWords(state.track!, fireNeverStartsSpec(spec), 0);
    expect(w.title).toBe("Every car got there!");
    expect(w.lines[0]).toMatch(/Davisville, Rhode Island/);
  });

  it("never reach her real run", () => {
    const real = runStart(
      felicity,
      "real",
      { ids: [], calmTow: true, fireNeverStarts: true },
      false
    );
    expect(real.options.calmTow ?? false).toBe(false);
    expect(real.spec.fireNeverStarts).toBeUndefined();
    expect(real.openings).toHaveLength(4);
  });

  it("are kept in the save, and anything not a boolean is dropped", () => {
    const parsed = parseSaveSalvaging({
      v: 3,
      whatIfByShip: {
        felicity: { ids: [], calmTow: true, fireNeverStarts: "no" },
      },
    });
    expect(parsed?.save.whatIfByShip?.felicity).toEqual({
      ids: [],
      calmTow: true,
    });
  });
});

describe("another ship in her place", () => {
  it("is told as hers, and not as the Felicity Ace's cars", () => {
    const spec = specFor("vasa", "felicity");
    const tr = simulate(spec, spec.realNight, { calmTow: true });
    const w = endWords(tr, spec, 0, { calmTow: true });
    expect(w.outcome).toBe("floated");
    expect(w.title).toMatch(/Vasa stayed afloat/);
    expect(w.lines.join(" ")).toMatch(/real Felicity Ace/);
  });
});

describe("the Felicity Ace's two weeks in words", () => {
  const all = [...CAR_FIRE_MOMENT_KINDS, ...CAR_CALM_MOMENT_KINDS];

  it("jokes about the cars, never the people, and blames nobody", () => {
    for (const kind of all)
      for (const ship of [felicity, specFor("titanic", "felicity")]) {
        const line = captionText({ kind }, ship);
        expect(line).toBeTruthy();
        expect(line).not.toMatch(GRIM);
        expect(line).not.toMatch(/batter|electric/i);
      }
    expect(captionText({ kind: "cars-day-6" }, felicity)).toMatch(
      /Day 6: still on fire\. The Porsches are now extra crispy\./
    );
  });

  it("puts no cars aboard another ship in her story", () => {
    for (const kind of all)
      expect(captionText({ kind }, specFor("titanic", "felicity"))).not.toMatch(
        /\bcars?\b|Porsche|Lamborghini|Bentley|alarm/
      );
  });

  it("gives each day its own time, in order", () => {
    const t = Object.values(CAR_FIRE_MOMENT_T);
    expect([...t].sort((a, b) => a - b)).toEqual(t);
  });
});
