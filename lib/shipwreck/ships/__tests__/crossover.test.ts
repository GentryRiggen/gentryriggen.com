import { SHIP_IDS, WRECK_IDS, getShip, specFor } from "..";
import {
  torpedoHits,
  whatIfOpenings,
  whatIfRealIds,
  whatIfSpots,
} from "../../sim/run";
import { bowOf } from "../../ram/bow";
import { hosesFor } from "../crossover";
import { lakeDepthFor, strippedRooms } from "../quarry";
import { sandbarFor } from "../sandbar";
import { snagFor } from "../snag";
import { hullOpenings, isDeckOpening, storyIdOf } from "../types";
import { endWords, historyNote } from "../../story";
import type { SimTrack } from "../../sim/track";

const PAIRS = SHIP_IDS.flatMap((ship) =>
  WRECK_IDS.filter((w) => w !== ship).map((wreck) => [ship, wreck] as const)
);

describe("any ship in any wreck (crossover specs)", () => {
  it("is her own spec for her own wreck, and one object per pair", () => {
    for (const id of WRECK_IDS) {
      expect(specFor(id)).toBe(getShip(id));
      expect(specFor(id, id)).toBe(getShip(id));
      expect(storyIdOf(getShip(id))).toBe(id);
    }
    expect(specFor("titanic", "fitzgerald")).toBe(
      specFor("titanic", "fitzgerald")
    );
  });

  it.each(PAIRS)("%s in the %s's wreck", (ship, wreck) => {
    const host = getShip(ship);
    const story = getShip(wreck);
    const spec = specFor(ship, wreck);
    // Her hull, rooms, mass, paint and decks.
    expect(spec.id).toBe(ship);
    expect(spec.name).toBe(host.name);
    // Her spaces as built (the Lexington's bulkheads to her hangar deck:
    // her own story's second-deck tops were her own wreck's).
    const asBuilt = host.compartmentsIntact ?? host.compartments;
    if (wreck === "winterhaven" || wreck === "icecream")
      // Stripped bare in the $1 Yacht's lake (`quarry.ts`), and in the hot
      // sun as the Ice Cream Ship, else the same.
      expect(spec.compartments).toEqual(strippedRooms(asBuilt));
    else expect(spec.compartments).toBe(asBuilt);
    expect(spec.stations).toBe(host.stations);
    expect(spec.displacementT).toBe(host.displacementT);
    expect(spec.liveries).toBe(host.liveries);
    expect(spec.decks).toBe(host.decks);
    // The story's sea, place, time and cause.
    expect(spec.story).toBe(wreck);
    expect(storyIdOf(spec)).toBe(wreck);
    expect(spec.cause).toBe(story.cause);
    expect(spec.clockStartS).toBe(story.clockStartS);
    // The $1 Yacht's lake grows with a longer guest (`quarry.ts`); every
    // other sea is as deep as it was, but for the sandbar's, as shallow
    // for her as for the Queen Anne's Revenge (`sandbar.ts`).
    const bar = story.sandbar && sandbarFor(host, story.sandbar);
    // The Arabia's river is as deep for a guest's draught as for hers.
    const snag = story.snag && snagFor(host, story.snag);
    expect(spec.seaDepthM).toBe(
      wreck === "winterhaven" || wreck === "icecream"
        ? lakeDepthFor(host, story)
        : (bar?.floorM ?? snag?.floorM ?? story.seaDepthM)
    );
    expect(spec.storm).toBe(story.storm);
    if (story.moored && story.seabed && host.beam !== story.beam) {
      // At a wharf the shore line (the wharf face) moves to her own side.
      expect(spec.seabed!.profile).toBe(story.seabed.profile);
      expect(spec.seabed!.seaSide).toBe(story.seabed.seaSide);
      const dy = (host.beam - story.beam) / 2;
      spec.seabed!.shore.forEach(([x, y], k) => {
        expect(x).toBe(story.seabed!.shore[k][0]);
        expect(y).toBeCloseTo(
          story.seabed!.shore[k][1] +
            (story.moored!.side === "port" ? dy : -dy),
          9
        );
      });
    } else if (!bar && !snag) expect(spec.seabed).toBe(story.seabed);
    expect(spec.waterDensity).toBe(story.waterDensity);
    // Every opening names one of her rooms or one of her deckhouses.
    const rooms = new Set(spec.compartments.map((c) => c.id));
    const boxes = new Set(spec.superstructure.map((b) => b.id));
    const named = (id: string) => rooms.has(id) || boxes.has(id);
    // Days adrift open nothing (the Carnival Triumph's R1), nor does a
    // wave's blow (the Queen Mary's R5: her hull stays tight).
    // Nothing opens her in the days adrift, the Queen Mary's blow or the
    // Vasa's gusts (her gunports are her own `portholes`).
    const opensNothing =
      spec.cause === "adrift" || spec.cause === "gust" || !!spec.wave?.blow;
    if (opensNothing) expect(spec.realNight).toEqual([]);
    else expect(spec.realNight.length).toBeGreaterThan(0);
    for (const o of spec.realNight) {
      expect(named(o.compartmentId)).toBe(true);
      expect(o.zHigh).toBeGreaterThan(o.zLow);
      expect(Number.isFinite(o.x)).toBe(true);
    }
    for (const d of spec.deckOpenings ?? [])
      expect(rooms.has(d.compartmentId)).toBe(true);
    for (const s of spec.wave?.spots ?? [])
      for (const o of s.openings) expect(named(o.compartmentId)).toBe(true);
    if (spec.blackout)
      expect(rooms.has(spec.blackout.compartmentId)).toBe(true);
    for (const id of spec.headway?.pathWhenOpen ?? [])
      expect(rooms.has(id)).toBe(true);
    // Her wreck's own torn bulkheads stay with her own story.
    expect((spec.doors ?? []).some((d) => d.kind === "damage")).toBe(false);
    // Her real run is a What if of real spots, all of them hers to offer
    // (a fire's What if is the water and the sea cocks: no spots; days
    // adrift have none at all; the ice's is whether it lets go, its
    // openings the squeeze's own; the Lexington's air attack's is her
    // fuel lines, the torpedoes and the scuttling, its openings the
    // attack's own; the Felicity Ace's is the fire and the seas).
    const spots = whatIfSpots(spec);
    const real = whatIfRealIds(spec);
    if (
      spec.cause !== "fire" &&
      spec.cause !== "crushed" &&
      spec.cause !== "airstrike" &&
      spec.cause !== "carfire" &&
      !opensNothing &&
      // The sandbar's are the tide, her speed and her way round it.
      spec.cause !== "sandbar" &&
      // The snag's are her speed, her way round it and her walls.
      spec.cause !== "snag" &&
      // The hot day's are the clouds, the umbrella and the chocolate.
      spec.cause !== "melt"
    )
      expect(real.length).toBeGreaterThan(0);
    for (const id of real) expect(spots).toContain(id);
    const openings = whatIfOpenings(spec, real, "real");
    if (opensNothing) expect(openings).toEqual([]);
    else expect(openings.length).toBeGreaterThan(0);
    if (
      spec.cause === "crushed" ||
      spec.cause === "airstrike" ||
      spec.cause === "carfire"
    ) {
      expect(spots).toEqual([]);
      expect(openings).toEqual(spec.realNight);
    }
    if (spec.cause === "torpedo") {
      expect(spec.torpedo).toBeDefined();
      // A ship of one room (the Vasa's open hold) takes the story's hits
      // in that room as one hole, then any finisher; every other ship
      // takes each in a room of its own.
      const storyHits = torpedoHits(story, whatIfRealIds(story)).length;
      if (spec.compartments.length > 1)
        expect(torpedoHits(spec, real).length).toBe(storyHits);
      else {
        expect(torpedoHits(spec, real).length).toBeGreaterThan(0);
        expect(torpedoHits(spec, real).length).toBeLessThanOrEqual(storyHits);
      }
      // Her real run's holes are the What if of her real spots.
      expect(hullOpenings(openings)).toEqual(spec.realNight);
    }
    if (spec.cause === "storm")
      expect(openings.some((o) => isDeckOpening(o))).toBe(true);
  });
});

describe("the story's rammer on another ship (Empress R9)", () => {
  const story = getShip("empress");
  const share = story.rammer!.hitX / story.lbp;

  it("strikes every other ship at the same share of her length", () => {
    for (const id of SHIP_IDS) {
      if (id === "empress" || id === "storstad") continue;
      const spec = specFor(id, "empress");
      expect(spec.rammer?.kind).toBe("storstad");
      expect(spec.rammer!.hitX / spec.lbp).toBeCloseTo(share, 2);
      expect(spec.rammer!.side).toBe("starboard");
      // The Storstad's own bow numbers, unchanged.
      expect(spec.rammer!.crushM).toBe(story.rammer!.crushM);
      expect(spec.rammer!.bowXM).toBe(story.rammer!.bowXM);
    }
  });

  it("swaps the blow when she is the story's rammer: the Empress strikes the Storstad", () => {
    // Her default story is the Empress's night (noWreck).
    const spec = specFor("storstad");
    expect(spec).toBe(specFor("storstad", "empress"));
    const r = spec.rammer!;
    expect(r.kind).toBe("empress");
    expect(r.hitX / spec.lbp).toBeCloseTo(share, 2);
    // The same blow: course, angle, speed, run-in.
    for (const k of [
      "side",
      "angleDeg",
      "speedKn",
      "approachS",
      "path",
    ] as const)
      expect(r[k]).toBe(story.rammer![k]);
    // The Empress's bow, worked out by the ram model for that blow.
    expect(r.bowXM).toBeCloseTo(bowOf(story).stemX, 6);
    expect(r.bowXM).not.toBe(story.rammer!.bowXM);
    expect(r.crushM).toBeGreaterThan(0);
    expect(r.approachM).toBeGreaterThan(0);
    expect(Number.isFinite(r.crushM!)).toBe(true);
  });

  it("keeps the Hawke in the Olympic's story for the Storstad", () => {
    expect(specFor("storstad", "olympic").rammer?.kind).toBe("hawke");
  });
});

describe("a crossover's end card", () => {
  const track = (outcome: SimTrack["outcome"], extra: Partial<SimTrack> = {}) =>
    ({
      frames: [],
      events: [],
      outcome,
      sankAtT: null,
      brokeAtT: null,
      breakX: null,
      endT: 3600,
      ...extra,
    }) as SimTrack;

  it.each(WRECK_IDS.filter((id) => id !== "titanic"))(
    "never tells the %s's own story lines for the Titanic",
    (wreck) => {
      const spec = specFor("titanic", wreck);
      for (const outcome of [
        "floated",
        "aground",
        "capsized",
        "sank",
      ] as const) {
        const w = endWords(
          track(outcome, outcome === "sank" ? { sankAtT: 1800 } : {}),
          spec,
          2
        );
        const text = [w.title, ...w.lines].join(" ");
        expect(text).toMatch(/Titanic/);
        expect(text).not.toMatch(/On the real (night|morning|afternoon)/);
        expect(text).not.toMatch(/never reached the bay/);
      }
    }
  );

  it("adds whose story it was to the history note", () => {
    expect(historyNote(specFor("britannic", "titanic"))).toMatch(
      /^This was the Titanic's night with the Britannic in it instead\. What really happened: the real Titanic/
    );
  });
});

describe("the fire's hoses on another ship (hosesFor)", () => {
  const story = getShip("normandie");
  const host = getShip("titanic");

  it("pours only into her boxes that have an id, never a missing one", () => {
    const mixed = {
      ...host,
      superstructure: host.superstructure.map((b, k) =>
        k === 0 ? { ...b, id: undefined } : { ...b, id: `box-${k + 1}` }
      ),
    };
    const hoses = hosesFor(mixed, story);
    expect(hoses.length).toBe(story.hoses!.length);
    const named = mixed.superstructure.slice(1).map((b) => b.id);
    for (const h of hoses) {
      expect(h.into).toEqual(named);
      expect(h.m3s).toBeGreaterThan(0);
    }
  });

  it("gives no hoses to a ship with no named boxes", () => {
    const bare = {
      ...host,
      superstructure: host.superstructure.map((b) => ({ ...b, id: undefined })),
    };
    expect(hosesFor(bare, story)).toEqual([]);
  });
});

describe("the Lexington's bulkheads", () => {
  it("reach her hangar deck in any other story, her second deck in her own", () => {
    const own = getShip("lexington");
    const other = specFor("lexington", "titanic");
    const inner = (c: { aftBulkheadTopZ: number }, i: number) =>
      i > 0 ? c.aftBulkheadTopZ : -Infinity;
    const ownTop = Math.max(...own.compartments.map(inner));
    const otherTop = Math.max(...other.compartments.map(inner));
    expect(ownTop).toBeLessThan(otherTop - 3);
    expect(other.compartments.map((c) => c.id)).toEqual(
      own.compartments.map((c) => c.id)
    );
  });
});
