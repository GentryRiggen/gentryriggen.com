import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { canDive } from "../dive/lie";
import { findsFor } from "../dive";
import { DIVE_SITES, siteFor } from "../dive/sites";
import { helpFor, type HelpTopic } from "../help";
import { dollarPeoplePlan, peopleMoments, safeCountAt } from "../leaky/people";
import {
  LEAKY_DRY_MOMENT_KINDS,
  LEAKY_HISTORY,
  LEAKY_MOMENT_KINDS,
  leakyCaption,
  leakyMomentChapter,
  leakyMoments,
} from "../leaky/words";
import { PLACES_BY_SHIP } from "../places";
import { createPlaybackStore } from "../playback";
import { runStart, type RunChoice } from "../runStart";
import { parseSaveSalvaging } from "../save";
import { groupOf, shipsByGroup } from "../shipGroups";
import {
  SHIP_IDS,
  WRECK_IDS,
  getShip,
  hasNoSteam,
  isSailingShip,
  specFor,
} from "../ships";
import { leaksPluggedSpec } from "../ships/leaksPlugged";
import { fullNameOf } from "../ships/names";
import { funLiveries, realLiveries, type ShipSpec } from "../ships/types";
import { winterhaven } from "../ships/winterhaven";
import { SIM_EVENT_KINDS } from "../sim/events";
import {
  captionContext,
  captionText,
  endWords,
  runInCaption,
  storyOf,
} from "../story";
import { LEAK_CHOICES, leaksChoiceText, yachtLeakSpots } from "../whatIf";

/**
 * The $1 Yacht's data and plumbing in the fast lane (spec docs/superpowers/
 * specs/2026-12-15-shipwreck-dollar-yacht-design.md; her physics in
 * sim/__tests__/winterhaven.test.ts, sims lane): her place in the game, her
 * words (kind, everybody safe, no guess told as a fact), her What ifs'
 * plumbing, and a ship in her place.
 */

const GRIM = /\bdie|dead|death|drown|kill|scream|panic|trapped|blame/i;
/** Nobody says why she leaked, or that it was meant; and the game has no
 *  one's name or catchphrase in its story. */
const CLAIMS = /staged|on purpose|planned|fake|because|beast|subscribe/i;

/** Her What if as the game plays it, to its end. */
function play(spec: ShipSpec, choice: RunChoice) {
  const run = runStart(spec, "whatif", choice, false);
  const store = createPlaybackStore();
  store.getState().start(run.spec, run.openings, run.options);
  store.getState().pump(Infinity);
  return { ...run, state: store.getState() };
}

describe("the $1 Yacht in the game", () => {
  it("comes last, with a wreck of her own in a group of her own", () => {
    expect(getShip("winterhaven")).toBe(winterhaven);
    expect(SHIP_IDS[SHIP_IDS.length - 1]).toBe("winterhaven");
    expect(WRECK_IDS[WRECK_IDS.length - 1]).toBe("winterhaven");
    expect(groupOf("winterhaven")).toBe("leaky");
    const leaky = shipsByGroup().find((g) => g.group.id === "leaky");
    expect(leaky?.group.word).toBe("Leaky");
    expect(leaky?.ships).toEqual(["winterhaven"]);
  });

  it("is The $1 Yacht on her own, and the $1 Yacht in a sentence", () => {
    expect(winterhaven.name).toBe("$1 Yacht");
    expect(fullNameOf(winterhaven)).toBe("The $1 Yacht");
  });

  it("has motors: no steam, and no sails either", () => {
    expect(hasNoSteam(winterhaven)).toBe(true);
    expect(isSailingShip(winterhaven)).toBe(false);
    expect(isSailingShip(getShip("vasa"))).toBe(true);
    expect(hasNoSteam(getShip("titanic"))).toBe(false);
  });

  it("has her own paint, fun ones, places and a dive", () => {
    expect(realLiveries(winterhaven)).toHaveLength(1);
    expect(funLiveries(winterhaven).length).toBeGreaterThanOrEqual(3);
    expect(PLACES_BY_SHIP.winterhaven?.length ?? 0).toBeGreaterThan(0);
    expect(findsFor("winterhaven").length).toBeGreaterThanOrEqual(5);
  });

  it("gives the parent line her history, with no reason claimed", () => {
    expect(PARENT_LINES.winterhaven).toMatch(/Winter Haven/);
    expect(PARENT_LINES.winterhaven).toMatch(/2023/);
    expect(PARENT_LINES.winterhaven).not.toMatch(/staged|on purpose|faked/i);
    expect(LEAKY_HISTORY).toMatch(/were fine/);
  });
});

describe("her words", () => {
  it("tells her morning, not another ship's crash", () => {
    expect(storyOf(winterhaven).cause).toBe("the first drip");
    expect(storyOf(winterhaven).realLabel).toBe("The real morning");
    expect(storyOf(leaksPluggedSpec(winterhaven)).cause).toBe("the launch");
  });

  it("captions every event and moment kindly, everybody safe", () => {
    const plugged = leaksPluggedSpec(winterhaven);
    const kinds = [
      ...SIM_EVENT_KINDS,
      ...LEAKY_MOMENT_KINDS,
      ...LEAKY_DRY_MOMENT_KINDS,
    ];
    for (const ship of [
      winterhaven,
      plugged,
      specFor("titanic", "winterhaven"),
    ])
      for (const kind of kinds) {
        const text = captionText({ kind }, ship, { listDeg: 10 });
        if (text === null) continue;
        expect(text).not.toMatch(GRIM);
        expect(text).not.toMatch(CLAIMS);
        expect(text).not.toMatch(/iceberg|torpedo|rocket|lifeboat|funnel/i);
      }
    // Everybody safe is only said once it is (below, in her runs).
    for (const kind of LEAKY_MOMENT_KINDS)
      if (kind !== "leaky-all-safe")
        expect(captionText({ kind }, winterhaven)).not.toMatch(/safe/i);
    expect(captionText({ kind: "leaky-all-safe" }, winterhaven)).toMatch(
      /All five are safe/
    );
    for (const kind of LEAKY_MOMENT_KINDS)
      expect(leakyCaption(kind, 0, winterhaven, "10.7 m")).toBeTruthy();
    for (const kind of LEAKY_DRY_MOMENT_KINDS)
      expect(leakyCaption(kind, 0, plugged, "10.7 m")).toBeTruthy();
  });

  it("has a movie chapter for each of her moments", () => {
    for (const kind of [...LEAKY_MOMENT_KINDS, ...LEAKY_DRY_MOMENT_KINDS]) {
      // Her stop on the lake bottom has the landing's own card.
      if (kind === "leaky-on-bottom") continue;
      expect(leakyMomentChapter(kind, winterhaven)?.words).toBeTruthy();
    }
  });

  it("helps with every topic in plain words", () => {
    const topics: HelpTopic[] = ["controls", "water", "bow", "lean", "power"];
    for (const topic of topics)
      expect(JSON.stringify(helpFor(topic, null, winterhaven))).not.toMatch(
        GRIM
      );
  });

  it("words her switch and her spots", () => {
    expect(LEAK_CHOICES.map((c) => c.label)).toEqual([
      "Let her leak",
      "Plug the leaks",
    ]);
    // Her three rooms in a child's words, and every one of them real.
    const spots = yachtLeakSpots(winterhaven)!;
    expect(spots.map((s) => s.label)).toEqual(["Back", "Middle", "Front"]);
    expect(spots.map((s) => s.id).sort()).toEqual(
      winterhaven.compartments.map((c) => c.id).sort()
    );
    expect(yachtLeakSpots(specFor("vasa", "winterhaven"))).toBeNull();
    expect(leaksChoiceText(winterhaven, ["bow"], false)).toBe(
      "Leaking at the front"
    );
    expect(leaksChoiceText(winterhaven, ["stern"], true)).toBe(
      "Every leak plugged"
    );
    expect(leaksChoiceText(winterhaven, [], false)).toBe("No leaks");
    expect(leaksChoiceText(winterhaven, ["stern", "bow"], false)).toBe(
      "2 leaky rooms"
    );
  });
});

describe("her runs, as the game plays them", () => {
  it("the real morning: her moments in order, then one dollar's damage", () => {
    const { openings, spec } = runStart(
      winterhaven,
      "real",
      { ids: [], leaksPlugged: true },
      false
    );
    // A What if's plugs never reach the real run.
    expect(spec.leaksPlugged).toBeUndefined();
    expect(openings).toHaveLength(4);
    const store = createPlaybackStore();
    store.getState().start(spec, openings, {});
    store.getState().pump(Infinity);
    const track = store.getState().track!;
    expect(track.outcome).toBe("sank");
    expect(leakyMoments(track, spec).map((m) => m.kind)).toEqual([
      "leaky-floor-wet",
      "leaky-socks",
      "leaky-glug",
      "leaky-cannonball",
      "leaky-gather",
      "leaky-splash",
      "leaky-last-jump",
      "leaky-all-safe",
      "leaky-bow-up",
      "leaky-standing",
      "leaky-on-bottom",
    ]);
    const w = endWords(track, spec, openings.length);
    expect(w.lines[0]).toBe(
      "Total damage: $1.00. Everybody is fine, just very wet."
    );
    expect(canDive(track, true)).toBe(true);
  });

  it.each([
    ["stern", /Back end first/],
    ["cabin", /Leaks in the middle/],
    ["bow", /Leaks at the front/],
  ])(
    "leaking at the %s: nobody is called safe before all five are",
    (id, how) => {
      const { openings, state, spec } = play(winterhaven, { ids: [id] });
      const track = state.track!;
      const plan = dollarPeoplePlan(track, spec)!;
      let jumps = 0;
      for (const m of leakyMoments(track, spec)) {
        const text = captionText(m, spec, captionContext(track, m.t))!;
        if (/safe/i.test(text)) expect(safeCountAt(plan, m.t + 0.1)).toBe(5);
        if (/cannonball|jump!|last one/i.test(text)) {
          // Each is said as it happens, never from a clock.
          expect(
            peopleMoments(plan).some(
              (p) =>
                (p.kind === "jump" || p.kind === "splash") &&
                Math.abs(p.t - m.t) < 1.1
            ) || /get ready/.test(text)
          ).toBe(true);
          jumps += 1;
        }
        // Nothing but the bottom of the lake comes after her last glug.
        if (m.t > track.sankAtT!) expect(m.kind).toBe("leaky-on-bottom");
      }
      expect(jumps).toBeGreaterThanOrEqual(3);
      const w = endWords(track, spec, openings.length, {
        openings: state.openings,
      });
      expect(w.lines[1]).toMatch(how);
    }
  );

  it("her front end: polite, then back first after all", () => {
    const { state } = play(winterhaven, { ids: ["bow"] });
    const tilts = state.track!.frames.map((f) => f.trimDeg);
    const most = Math.max(...tilts);
    expect(most).toBeGreaterThan(10);
    expect(Math.min(...tilts.slice(tilts.indexOf(most)))).toBeLessThan(-15);
  });

  it("her run-in: one dollar, then the crane", () => {
    expect(runInCaption(winterhaven, 1, -14)).toMatch(/one dollar/);
    expect(runInCaption(winterhaven, 1, -2)).toMatch(/crane/);
  });

  it("plugged: dry, and off across the lake", () => {
    const { openings, options, state, spec } = play(winterhaven, {
      ids: ["stern"],
      leaksPlugged: true,
    });
    expect(openings).toEqual([]);
    expect(options.leaksPlugged).toBe(true);
    expect(state.track!.outcome).toBe("floated");
    const w = endWords(state.track!, leaksPluggedSpec(spec), 0);
    expect(w.title).toBe("The best dollar ever spent!");
    expect(w.lines[0]).toMatch(/\$0\.00/);
  });

  it("no leaks: she sits there, looking pleased", () => {
    const { state, spec } = play(winterhaven, { ids: [] });
    expect(state.track!.outcome).toBe("floated");
    expect(endWords(state.track!, spec, 0).title).toBe("She stayed afloat!");
  });

  it("plugs only a leaky story", () => {
    const run = runStart(
      getShip("titanic"),
      "whatif",
      { ids: [], leaksPlugged: true },
      false
    );
    expect(run.options.leaksPlugged ?? false).toBe(false);
  });

  it("are kept in the save, and anything not a boolean is dropped", () => {
    const parsed = (leaksPlugged: unknown) =>
      parseSaveSalvaging({
        v: 3,
        whatIfByShip: { winterhaven: { ids: ["bow"], leaksPlugged } },
      })?.save.whatIfByShip?.winterhaven;
    expect(parsed(true)).toEqual({ ids: ["bow"], leaksPlugged: true });
    expect(parsed("yes")).toEqual({ ids: ["bow"] });
  });
});

describe("another ship in her place", () => {
  it("is told as hers, in a lake that grew", () => {
    const spec = specFor("vasa", "winterhaven");
    const { state } = play(spec, { ids: [], leaksPlugged: true });
    const w = endWords(state.track!, leaksPluggedSpec(spec), 0);
    expect(w.title).toMatch(/Vasa stayed afloat/);
    expect(w.lines.join(" ")).toMatch(/real \$1 Yacht/);
  });

  it("dives into the same sunny water, as much deeper as the lake", () => {
    const real = DIVE_SITES.winterhaven!;
    expect(siteFor("winterhaven", winterhaven.seaDepthM)).toBe(real);
    const depth = specFor("titanic", "winterhaven").seaDepthM;
    const grown = siteFor("winterhaven", depth);
    expect(grown.realDepthM).toBe(depth);
    expect(grown.water.lightGoneM).toBeGreaterThan(depth);
    expect(grown.water.visibilityM).toBeGreaterThan(real.water.visibilityM);
    expect(grown.intro).toMatch(/grown big enough/);
  });
});
