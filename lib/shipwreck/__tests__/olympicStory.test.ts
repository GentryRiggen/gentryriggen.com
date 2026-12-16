import { PLACE_IDS, PLACES, PLACES_BY_SHIP } from "../places";
import { rammerTurnAtS } from "../ram/motion";
import { rammerHitXFor } from "../ram/hit";
import { SHIP_IDS, getShip, specFor } from "../ships";
import { olympic } from "../ships/olympic";
import { titanic } from "../ships/titanic";
import { SIM_EVENT_KINDS, type SimEvent } from "../sim/events";
import { whatIfOpenings, whatIfRealIds, whatIfSpots } from "../sim/run";
import type { SimFrame, SimTrack } from "../sim/track";
import {
  captionContext,
  captionFor,
  captionText,
  endWords,
  historyNote,
  runInCaption,
  sinceText,
  storyOf,
  timelineMarks,
} from "../story";
import { sameIds, spotAria } from "../whatIf";

/** Never in her story: it was an accident (spec R8). */
const VIOLENT = /attack|fight|shot|gun|kill/i;
/** Never in her real run (R7). */
const SANK = /sank|broke/i;

const ev = (kind: SimEvent["kind"], t: number): SimEvent =>
  ({ kind, t, realT: t }) as SimEvent;

/** A frame with only what the words read. */
const frame = (t: number, trimDeg: number, grounded = false): SimFrame =>
  ({
    t,
    realT: t,
    trimDeg,
    listDeg: -1.3,
    groundedParts: grounded ? ["whole"] : [],
    bodies: [],
    water: [],
    waterAboardT: 1428,
    power: 1,
  }) as unknown as SimFrame;

const track = (extra: Partial<SimTrack>): SimTrack =>
  ({
    frames: [],
    events: [],
    outcome: "floated",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: 2400,
    ...extra,
  }) as SimTrack;

/** Her real afternoon as the sim plays it (sim/__tests__/olympic.test.ts):
 *  hit at 0, steady at 35 min, Cowes Roads at 40, 0.42° by the stern. */
const REAL = track({
  frames: [
    frame(0, 0),
    frame(600, -0.42),
    frame(2100, -0.42),
    frame(2400, -0.42),
  ],
  events: [
    ev("collision", 0),
    ev("floating-steady", 2100),
    ev("sheltered", 2400),
  ],
});

describe("the Olympic's words", () => {
  it("names HMS Hawke for her story and every ship in it", () => {
    const want = {
      cause: "HMS Hawke",
      justHit: "Just hit by HMS Hawke",
      justBefore: "Just before HMS Hawke",
      period: "afternoon",
      realLabel: "The real afternoon",
    };
    expect(storyOf(olympic)).toEqual(want);
    expect(storyOf({ cause: "collision" })).toEqual(want);
    expect(storyOf(specFor("titanic", "olympic"))).toEqual(want);
    expect(sinceText(-10, olympic)).toBe("Just before HMS Hawke");
    expect(sinceText(20, olympic)).toBe("Just hit by HMS Hawke");
    expect(sinceText(12 * 60, olympic)).toBe("12 min after HMS Hawke");
  });

  it("tells her real afternoon home, with no sinking words", () => {
    const w = endWords(REAL, olympic, 2, { realSpot: true });
    expect(w.outcome).toBe("floated");
    expect(w.title).toBe("She made it home!");
    const text = w.lines.join(" ");
    for (const word of ["two rooms", "stern", "Cowes", "Southampton"])
      expect(text).toContain(word);
    expect([w.title, ...w.lines].join(" ")).not.toMatch(SANK);
    expect(historyNote(olympic)).not.toMatch(SANK);
  });

  it("has a history note: nobody hurt, mended at Belfast, the Titanic's shaft", () => {
    const note = historyNote(olympic);
    expect(note).toMatch(/^What really happened: /);
    expect(note).toContain("nobody was hurt");
    expect(note).toContain("Belfast");
    expect(note).toContain("Titanic");
    expect(historyNote(specFor("carpathia", "olympic"))).toMatch(
      /^This was the Olympic's afternoon with the Carpathia in it instead\. What really happened: nobody was hurt/
    );
  });

  it("captions her real afternoon calmly", () => {
    const say = (e: SimEvent) =>
      captionFor(e, olympic, {
        ...captionContext(REAL, e.t, e),
        openings: olympic.realNight,
      });
    const lines = REAL.events.map(say);
    expect(lines).toEqual([
      "12:46 PM — The navy ship HMS Hawke turns the wrong way and bumps hard into her back end. Water comes into two rooms there.",
      "1:21 PM — The water stops rising. She has settled a little at the stern, and her walls are holding.",
      "1:26 PM — She drops her anchor in Cowes Roads, off the town of Cowes. She is safe!",
    ]);
    // Without the run's holes: her real ones.
    expect(captionText(ev("collision", 0), olympic)).toBe(
      lines[0]!.slice("12:46 PM — ".length)
    );
    const run = runInCaption(olympic);
    expect(run).toContain("HMS Hawke");
    // Two run-in lines: beside her, then turning in as her helm goes over.
    expect(runInCaption(olympic, 1, -30)).toBe(run);
    const turn = rammerTurnAtS(olympic.rammer!);
    expect(runInCaption(olympic, 1, turn - 0.1)).toBe(run);
    const turning = runInCaption(olympic, 1, turn);
    expect(turning).toBe("HMS Hawke turns toward her!");
    expect(runInCaption(olympic, 1, -0.1)).toBe(turning);
    for (const line of [...lines, run, turning]) {
      expect(line).not.toMatch(VIOLENT);
      expect(line).not.toMatch(SANK);
    }
  });

  it("never uses violent words in any caption", () => {
    const contexts = [
      {},
      { sternUnder: true },
      { sunk: true },
      { first: false },
      { onFloor: true },
      { trimDeg: 1 },
    ];
    for (const kind of SIM_EVENT_KINDS)
      for (const ctx of contexts)
        for (const ship of [olympic, specFor("titanic", "olympic")]) {
          const text = captionText({ kind, index: 0 }, ship, ctx);
          if (text) expect(text).not.toMatch(VIOLENT);
        }
    // Nobody left her: no boats, rockets or steam (R9).
    for (const kind of ["rocket", "boat-lowered", "last-boat", "steam-start"])
      expect(
        captionText({ kind: kind as SimEvent["kind"], index: 0 }, olympic)
      ).toBeNull();
  });

  it("marks Cowes Roads on her timeline", () => {
    const marks = timelineMarks(REAL, olympic);
    expect(marks.map((m) => m.label)).toEqual([
      "Stays afloat, 1:21 PM",
      "Cowes Roads, 1:26 PM",
    ]);
    // A ship without a shelter of her own never borrows another's place
    // (once "Whitefish Bay", the Fitzgerald's: 1.52.1).
    expect(
      timelineMarks(track({ events: [ev("sheltered", 60)] }), titanic)[0].label
    ).toBe("She made it, 11:41 PM");
  });

  it("words a What if that floats, rests on the floor, or sinks", () => {
    const floats = endWords(REAL, olympic, 3);
    expect(floats.title).toBe("She stayed afloat!");
    expect(floats.lines[0]).toBe(
      "With 3 holes, her walls held. The water filled only the rooms HMS Hawke opened, and she floated on."
    );
    expect(floats.lines[1]).toMatch(/^On the real afternoon only two rooms/);
    const floor = endWords(
      track({ frames: [frame(2400, -1.2, true)] }),
      olympic,
      6
    );
    expect(floor.title).toBe("She came to rest on the sea floor.");
    expect(floor.lines[0]).toBe(
      "The sea off Cowes is only 20 m (66 feet) deep, so her stern came to rest on the bottom while the rest of her stayed above the water."
    );
    const broke = endWords(
      track({ frames: [frame(9000, 0.2, true)], brokeAtT: 2373 }),
      olympic,
      8
    );
    expect(broke.title).toBe("She broke in two on the sea floor.");
    expect(broke.lines[0]).toMatch(
      /^She broke in two 40 minutes after HMS Hawke hit her\./
    );
    const sank = endWords(
      track({
        outcome: "sank",
        sankAtT: 1800,
        events: [ev("collision", 0), ev("stern-under", 1800)],
      }),
      olympic,
      10
    );
    expect(sank.title).toBe("Olympic sank at 1:16 PM");
    expect(sank.lines[0]).toBe(
      "She sank 30 minutes after HMS Hawke hit her. She lies 20 m (66 feet) down."
    );
  });

  it("does not say she has sunk when her bow floats on", () => {
    const stern = ev("stern-under", 720);
    const caption = (outcome: SimTrack["outcome"]) => {
      const t = track({ outcome, events: [stern] });
      return captionFor(stern, olympic, captionContext(t, stern.t, stern));
    };
    expect(caption("floated")).toMatch(/— Her stern goes under\.$/);
    expect(caption("sank")).toMatch(/— The stern goes under\. She has sunk\.$/);
  });

  it("matches the real spots in any tap order", () => {
    expect(sameIds(["tunnel-2", "aft-peak"], whatIfRealIds(olympic))).toBe(
      true
    );
    expect(sameIds(["aft-peak"], whatIfRealIds(olympic))).toBe(false);
    expect(sameIds(["aft-peak", "x"], whatIfRealIds(olympic))).toBe(false);
  });

  it("speaks each What-if chip as HMS Hawke's bow", () => {
    expect(spotAria(olympic, "aft-peak", true)).toBe(
      "Back peak: HMS Hawke's bow hits here"
    );
    expect(spotAria(olympic, "aft-peak", false)).toBe("Back peak: not hit");
    expect(whatIfSpots(olympic)).toHaveLength(olympic.compartments.length);
    expect(whatIfRealIds(olympic)).toEqual(["aft-peak", "tunnel-2"]);
  });

  it("opens her real holes for real chips and a gash for the rest (R16)", () => {
    expect(whatIfOpenings(olympic, ["aft-peak", "tunnel-2"])).toEqual(
      olympic.realNight
    );
    const engine = olympic.compartments.find((c) => c.id === "engine")!;
    const tunnel = olympic.realNight.find(
      (o) => o.compartmentId === "tunnel-2"
    )!;
    expect(whatIfOpenings(olympic, ["engine"])).toEqual([
      {
        compartmentId: "engine",
        areaM2: tunnel.areaM2,
        zLow: tunnel.zLow,
        zHigh: tunnel.zHigh,
        x: (engine.fromX + engine.toX) / 2,
        side: "starboard",
      },
    ]);
  });

  it("strikes the aftmost chosen chip (R16)", () => {
    const mid = (id: string) => {
      const c = olympic.compartments.find((k) => k.id === id)!;
      return (c.fromX + c.toX) / 2;
    };
    expect(rammerHitXFor(olympic, [])).toBe(olympic.rammer!.hitX);
    expect(rammerHitXFor(olympic, ["engine", "tunnel-1"])).toBe(
      mid("tunnel-1")
    );
    // Her real chips: where the real Hawke struck.
    expect(rammerHitXFor(olympic, ["tunnel-2", "aft-peak"])).toBe(
      olympic.rammer!.hitX
    );
    // The real hit is not in the back shaft tunnel: its middle.
    expect(rammerHitXFor(olympic, ["tunnel-2"])).toBe(mid("tunnel-2"));
    // Crossovers strike at her own share of the length.
    const t = specFor("titanic", "olympic");
    expect(rammerHitXFor(t, [])).toBe(t.rammer!.hitX);
  });
});

describe("another ship in the Hawke crash", () => {
  const OTHERS = SHIP_IDS.filter((id) => id !== "olympic");

  it.each(OTHERS)(
    "the %s that floats is told the real Olympic did too",
    (id) => {
      const w = endWords(REAL, specFor(id, "olympic"), 2, { realSpot: true });
      const name = getShip(id).name;
      expect([
        `The ${name} stayed afloat!`,
        `The HMHS ${name} stayed afloat!`,
      ]).toContain(w.title);
      expect(w.lines[0]).toBe(
        "The water stayed in the rooms HMS Hawke opened, and she floated on."
      );
      expect(w.lines[1]).toMatch(
        /^Just like the real Olympic, she stayed afloat\. /
      );
      expect([w.title, ...w.lines].join(" ")).not.toMatch(/afloat too/);
      expect(w.lines[1]).toContain(name);
      expect([w.title, ...w.lines].join(" ")).not.toMatch(/did not/);
    }
  );

  it("the one that sinks says so, after HMS Hawke hit her", () => {
    const w = endWords(
      track({
        outcome: "sank",
        sankAtT: 500,
        events: [ev("collision", 0), ev("stern-under", 500)],
      }),
      specFor("carpathia", "olympic"),
      11
    );
    expect(w.title).toBe("Carpathia sank at 12:54 PM");
    expect(w.lines[0]).toBe(
      "She sank 8 minutes after HMS Hawke hit her. She lies 20 m (66 feet) down."
    );
    expect(w.lines[1]).toMatch(
      /^The real Olympic stayed afloat\. The Carpathia is a different ship/
    );
    expect(w.lines.join(" ")).not.toMatch(/did not/);
  });

  it("the one on the floor rests there, never 'did not'", () => {
    const w = endWords(
      track({ frames: [frame(2400, -1.5, true)] }),
      specFor("lusitania", "olympic"),
      10
    );
    expect(w.title).toBe("The Lusitania came to rest on the sea floor");
    expect(w.lines[1]).toMatch(/^The real Olympic stayed afloat\. /);
    expect(w.lines.join(" ")).not.toMatch(/did not/);
  });

  it("other stories keep their words", () => {
    const w = endWords(REAL, specFor("olympic", "titanic"), 2);
    expect(w.title).toBe("The Olympic stayed afloat!");
    expect(w.lines[1]).toMatch(/^The real Titanic did not\. /);
  });
});

describe("the Olympic's boats in other ships' stories", () => {
  const boats = (s: { scripted: readonly { kind: string }[] }) =>
    s.scripted.filter((e) => e.kind === "boat-lowered").length;

  it("lowers none in her own story, and nobody does in it (R9)", () => {
    expect(olympic.scripted).toEqual([]);
    for (const id of SHIP_IDS) expect(boats(specFor(id, "olympic"))).toBe(0);
  });

  it("lowers her 20 boats as the Titanic would elsewhere", () => {
    const t = specFor("titanic", "carpathia");
    expect(boats(titanic)).toBe(20);
    expect(specFor("olympic", "titanic").scripted).toEqual(titanic.scripted);
    const o = specFor("olympic", "carpathia");
    expect(boats(o)).toBe(20);
    expect(o.scripted.map((e) => [e.kind, e.t, e.index])).toEqual(
      t.scripted.map((e) => [e.kind, e.t, e.index])
    );
  });
});

describe("the Olympic's places", () => {
  it("names her places as the Titanic's, with her own facts", () => {
    const places = PLACES_BY_SHIP.olympic;
    expect(places.map((p) => p.id)).toEqual([...PLACE_IDS]);
    places.forEach((p, k) => {
      const t = PLACES[PLACE_IDS[k]];
      expect(p.label).toBe(t.label);
      expect(p.at).toEqual(t.at);
      expect(p.compartmentId).toBe(t.compartmentId);
      expect(p.fact).not.toMatch(/iceberg/);
      expect(p.fact).not.toMatch(VIOLENT);
    });
    // The Titanic's are untouched.
    expect(PLACES_BY_SHIP.titanic.map((p) => p.fact)).toEqual(
      PLACE_IDS.map((id) => PLACES[id].fact)
    );
  });
});
