import {
  SHIP_IDS,
  SHIPS,
  getShip,
  olympic,
  specFor,
  titanic,
} from "../../ships";
import { HAWKE } from "../../ram/hawke";
import {
  captionContext,
  captionFor,
  endWords,
  historyNote,
  outcomeOf,
} from "../../story";
import { simulate, whatIfOpenings, whatIfSpots, type SimProbe } from "../run";
import type { SimTrack } from "../track";

/**
 * The Olympic's afternoon (spec R1–R6, R9, R12): the HMS Hawke crash of
 * 20 September 1911. She floods the two spaces that really flooded,
 * settles by the stern and reaches Cowes Roads afloat, by physics.
 * A sims-lane test (jest.sims.js): it plays her whole run.
 */

/** Bulkhead P (814 ft from the forward perpendicular). */
const BH_P = (425 - 814) * 0.3048;

let track: SimTrack;
/** Each flooded cell's water level (earth z; the sea is 0) at the end. */
const levels = new Map<string, number>();

beforeAll(() => {
  track = simulate(olympic, olympic.realNight, {
    probe: (p: SimProbe) => {
      for (const c of p.bodies[0].cells)
        if (c.comp >= 0 && c.water > 0)
          levels.set(olympic.compartments[c.comp].id, c.level);
    },
  });
});

/** Aft draught less forward draught (m) of a frame, at her perpendiculars. */
const sternDown = (f: SimTrack["frames"][number]) =>
  -olympic.lbp * Math.tan(f.bodies[0].pitch);

describe("the Olympic's afternoon", () => {
  it("is in the registry, after the Titanic", () => {
    expect(getShip("olympic")).toBe(olympic);
    expect(SHIPS.olympic).toBe(olympic);
    expect(SHIP_IDS.slice(0, 2)).toEqual(["titanic", "olympic"]);
  });

  it("runs her real afternoon to floated", () => {
    expect(track.outcome).toBe("floated");
    expect(track.brokeAtT).toBeNull();
    expect(track.sankAtT).toBeNull();
    const kinds = track.events.map((e) => e.kind);
    expect(kinds).toContain("sheltered");
    // She has settled (floating steady) before she reaches shelter.
    expect(kinds.indexOf("floating-steady")).toBeGreaterThan(-1);
    expect(kinds.indexOf("floating-steady")).toBeLessThan(
      kinds.indexOf("sheltered")
    );
    expect(track.endT).toBe(olympic.shelter!.t);
  });

  it("floods what really flooded", () => {
    const last = track.frames[track.frames.length - 1];
    const fill = (id: string) =>
      last.water[olympic.compartments.findIndex((c) => c.id === id)];
    // The back peak and the back shaft tunnel fill to the sea's level
    // (their bulkhead tops are high above it, so that is about a fifth and
    // a third of each space up to its tops: a share of the volume over
    // 50% would need the sea over her D deck aft).
    for (const id of ["aft-peak", "tunnel-2"]) {
      expect(Math.abs(levels.get(id)!)).toBeLessThan(0.05);
    }
    expect(fill("aft-peak")).toBeGreaterThan(0.15);
    expect(fill("tunnel-2")).toBeGreaterThan(0.3);
    // In a few minutes, not the whole run.
    const at = track.frames.find((f) => f.t >= 600)!;
    expect(at.water[0]).toBeGreaterThan(0.95 * fill("aft-peak"));
    expect(at.water[1]).toBeGreaterThan(0.95 * fill("tunnel-2"));
    // Nothing else.
    olympic.compartments.forEach((c, i) => {
      if (c.id === "aft-peak" || c.id === "tunnel-2") return;
      expect(last.water[i]).toBeLessThan(0.02);
    });
  });

  it("settles a little by the stern", () => {
    const first = track.frames[0];
    const last = track.frames[track.frames.length - 1];
    const more = sternDown(last) - sternDown(first);
    // "Stern down several feet" [WB]: 1.92 m with the copied compartments,
    // over R4's 1.5 m (the header of olympic.ts says why); up to 7 ft.
    expect(more).toBeGreaterThan(0.6);
    expect(more).toBeLessThan(2.1);
    expect(Math.abs(last.listDeg)).toBeLessThan(2);
    expect(Math.abs(last.listDeg - first.listDeg)).toBeLessThan(0.5);
  });

  it("has her rammer", () => {
    const r = olympic.rammer!;
    expect(r).toMatchObject({ kind: "hawke", side: "starboard" });
    expect(Math.abs(r.hitX - BH_P)).toBeLessThan(3);
    expect(r.speedKn).toBe(17);
    expect(r.angleDeg).toBe(30);
    expect(r.approachS).toBe(olympic.preRollS);
    expect(HAWKE.name).toBe("HMS Hawke");
    // Every hole on the side the Hawke struck, by where it struck.
    for (const o of olympic.realNight) {
      expect(o.side).toBe(r.side);
      expect(Math.abs(o.x - r.hitX)).toBeLessThan(4);
    }
  });

  it("cause and clock", () => {
    expect(olympic.cause).toBe("collision");
    expect(olympic.clockStartS).toBe(12 * 3600 + 46 * 60);
    expect(olympic.seaDepthM).toBe(20);
    expect(olympic.scripted.length).toBe(0);
    expect(olympic.shelter!.name).toBe("Cowes Roads");
  });

  it("is the Titanic's copy, never sharing her arrays (R1)", () => {
    expect(olympic.compartments).toEqual(titanic.compartments);
    expect(olympic.compartments).not.toBe(titanic.compartments);
    expect(olympic.stations).toEqual(titanic.stations);
    expect(olympic.stations).not.toBe(titanic.stations);
    expect(olympic.stations[0]).not.toBe(titanic.stations[0]);
    expect(olympic.superstructure).toEqual(titanic.superstructure);
    expect(olympic.superstructure).not.toBe(titanic.superstructure);
    expect(olympic.decks).toEqual(titanic.decks);
    expect(olympic.decks).not.toBe(titanic.decks);
    expect(olympic.funnels).toEqual(titanic.funnels);
    expect(olympic.funnels).not.toBe(titanic.funnels);
    for (const k of [
      "lbp",
      "loa",
      "beam",
      "depth",
      "draught",
      "displacementT",
      "kg",
      "lcg",
      "tcg",
    ] as const)
      expect(olympic[k]).toBe(titanic[k]);
    expect(olympic.name).toBe("Olympic");
    expect(olympic.year).toBe(1911);
  });
});

describe("the Olympic's words on her real run (R7, R8)", () => {
  it("captions it calmly and ends at home, never sinking", () => {
    const words = track.events.map((e) =>
      captionFor(e, olympic, {
        ...captionContext(track, e.t, e),
        openings: olympic.realNight,
      })
    );
    expect(words).toEqual([
      "12:46 PM — The navy ship HMS Hawke turns the wrong way and bumps hard into her back end. Water comes into two rooms there.",
      "1:21 PM — The water stops rising. She has settled a little at the stern, and her walls are holding.",
      "1:26 PM — She drops her anchor in Cowes Roads, off the town of Cowes. She is safe!",
    ]);
    const end = endWords(track, olympic, 2, { realSpot: true });
    expect(outcomeOf(track)).toBe("floated");
    expect(end.title).toBe("She made it home!");
    const all = [...words, end.title, ...end.lines, historyNote(olympic)];
    for (const line of all) {
      expect(line).not.toMatch(/attack|fight|shot|gun|kill/i);
      expect(line).not.toMatch(/sank|broke/i);
    }
  });

  it("a What if that sinks another ship in the Hawke crash says so (R13, R15)", () => {
    // The Carpathia with every chip opened: she sinks in 20 m of sea.
    const spec = specFor("carpathia", "olympic");
    const ids = whatIfSpots(spec);
    const run = simulate(spec, whatIfOpenings(spec, ids));
    expect(run.outcome).toBe("sank");
    const end = endWords(run, spec, ids.length);
    expect(end.lines[0]).toMatch(/ after HMS Hawke hit her\. /);
    expect(end.lines[1]).toMatch(/^The real Olympic stayed afloat\. /);
    expect(end.lines.join(" ")).not.toMatch(/did not/);
  });
});
