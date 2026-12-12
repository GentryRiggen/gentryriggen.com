import { helpFor } from "../help";
import {
  DORIA_PLACE_IDS,
  PLACES_BY_SHIP,
  STOCKHOLM_PLACE_IDS,
  placeFor,
} from "../places";
import { steeringWorksSpec } from "../playback";
import { getShip, specFor } from "../ships";
import { DORIA_TIMES, doria } from "../ships/doria";
import { stockholm } from "../ships/stockholm";
import { tanksFullSpec } from "../ships/tanksFull";
import { buildHull } from "../sim/geometry";
import type { SimEvent } from "../sim/events";
import type { SimFrame, SimTrack } from "../sim/track";
import {
  DORIA_MOMENT_KINDS,
  DORIA_RADAR_S,
  DORIA_RESCUE,
  RAM_LATE_S,
  captionEventsBetween,
  captionText,
  endWords,
  historyNote,
  isDoriaStory,
  runInCaption,
  sinceText,
  storyClockText,
  storyOf,
  timelineMarks,
} from "../story";
import { collisionToggles } from "../whatIf";

/**
 * The Andrea Doria's words (her spec's R9, R11): her clock, captions and
 * moments, timeline marks, end cards, history notes, help and places, on
 * tracks shaped like the sim's (sim/__tests__/doria.test.ts, sims lane).
 */

/** Never in her words: numbers of people lost, or the river. */
const GRIM = /\b(died|dead|killed|lost their|drown\w*|bod(y|ies)|victims?)\b/i;
const RIVER = /river|wharf/i;

const ev = (kind: SimEvent["kind"], t: number, index?: number): SimEvent =>
  ({
    kind,
    t,
    realT: t,
    ...(index !== undefined ? { index } : {}),
  }) as SimEvent;

const frame = (t: number, listDeg: number): SimFrame =>
  ({
    t,
    realT: t,
    trimDeg: 0,
    listDeg,
    groundedParts: [],
    bodies: [],
    water: [],
    waterAboardT: 1000,
    power: 1,
  }) as unknown as SimFrame;

/** Frames every 10 shown s to `end`, listing as her real run does. */
function frames(end: number, list: (t: number) => number): SimFrame[] {
  const out: SimFrame[] = [];
  for (let t = 0; t <= end; t += 10) out.push(frame(t, list(t)));
  return out;
}

/** Her real run (the sim: on her side at 8:21 AM, gone at 10:01 AM). */
const GONE_T = 6553.6;
const SANK_TRACK = {
  frames: frames(GONE_T + 60, (t) => (t < 4650 ? 20 : t < 5500 ? 60 : 90)),
  events: [
    ev("collision", 0),
    ...doria.scripted.map((e) => ev("boat-lowered", e.t, e.index)),
    ev("last-boat", 1912.5, 14),
    ev("lights-out", 6045),
    ev("bow-under", 6473.3),
    ev("bow-lands", 6488.5),
    ev("stern-under", GONE_T),
    ev("stern-lands", GONE_T),
  ],
  outcome: "sank",
  sankAtT: GONE_T,
  brokeAtT: null,
  breakX: null,
  endT: GONE_T + 60,
} as unknown as SimTrack;

/** "Tanks filled with sea water": about 8 deg, steady by 12:37 AM. */
const FULL_TRACK = {
  frames: frames(2000, () => 7.6),
  events: [ev("collision", 0), ev("floating-steady", 1184.5)],
  outcome: "floated",
  sankAtT: null,
  brokeAtT: null,
  breakX: null,
  endT: 2000,
} as unknown as SimTrack;

/** "They pass the right way": no blow, no water. */
const PASS_TRACK = {
  frames: frames(900, () => 0),
  events: [ev("floating-steady", 787.5)],
  outcome: "floated",
  sankAtT: null,
  brokeAtT: null,
  breakX: null,
  endT: 900,
} as unknown as SimTrack;

describe("her dated clock", () => {
  it("names the night of 25 July 1956, a Wednesday, and the morning after", () => {
    expect(storyClockText(doria, 0)).toBe("Wed 25 Jul · 11:10 PM");
    expect(storyClockText(doria, DORIA_TIMES.ileDeFrance)).toBe(
      "Thu 26 Jul · 2:00 AM"
    );
    expect(storyClockText(doria, DORIA_TIMES.ileLeaves)).toBe(
      "Thu 26 Jul · 5:45 AM"
    );
  });

  it("counts the time since the blow on her clock, not in shown seconds", () => {
    expect(sinceText(DORIA_TIMES.ileDeFrance, doria)).toBe(
      "2 h 50 min after the Stockholm"
    );
    expect(sinceText(DORIA_TIMES.ileDeFrance, steeringWorksSpec(doria))).toBe(
      "2 h 50 min since they passed"
    );
  });

  it("is a night collision story, at sea, for her and every ship in it", () => {
    expect(storyOf(doria).period).toBe("night");
    expect(storyOf(doria).realLabel).toBe("The real night");
    expect(isDoriaStory(doria)).toBe(true);
    expect(isDoriaStory(specFor("stockholm", "doria"))).toBe(true);
    expect(isDoriaStory(specFor("titanic", "doria"))).toBe(true);
    expect(isDoriaStory(getShip("empress"))).toBe(false);
  });
});

describe("her run-in (R11)", () => {
  it("is fog at sea, the wrong turns on radar, then the Stockholm", () => {
    const say = (t: number) => runInCaption(doria, 1, t)!;
    expect(say(-30)).toMatch(/last night at sea before New York/);
    expect(say(-30)).toMatch(/fog/);
    expect(say(-DORIA_RADAR_S)).toMatch(/radar/);
    expect(say(-DORIA_RADAR_S)).toMatch(/One turns left, the other/);
    expect(say(-RAM_LATE_S)).toBe(
      "The Stockholm comes out of the fog, straight at her right side!"
    );
  });

  it("turns both ships right when they pass the right way", () => {
    const pass = steeringWorksSpec(doria);
    expect(runInCaption(pass, 1, -DORIA_RADAR_S)).toMatch(/both turn right/);
    expect(runInCaption(pass, 1, -2)).toMatch(/safely past/);
  });
});

describe("her captions (R11)", () => {
  const all = captionEventsBetween(
    SANK_TRACK,
    doria,
    -1,
    SANK_TRACK.endT,
    doria.realNight
  );
  const words = all.map((e) =>
    captionText(e, doria, {
      openings: doria.realNight,
      first: SANK_TRACK.events.find((x) => x.kind === e.kind) === e,
      listDeg: 20,
      sunk: e.t >= GONE_T,
      sternUnder: e.t >= GONE_T,
      restListDeg: 90,
    })
  );

  it("tells her night in order, plainly, without people lost or a river", () => {
    const said = words.filter((w): w is string => w !== null);
    for (const w of said) {
      expect(w).not.toMatch(GRIM);
      expect(w).not.toMatch(RIVER);
    }
    const at = (re: RegExp) => said.findIndex((w) => re.test(w));
    const order = [
      /strong ice bow crashes into her right side.*empty fuel tanks/,
      /SOS/,
      /high side can't come down/,
      /first rescue ships/,
      /Île de France arrives and turns on all her lights/,
      /All eight boats on her low side/,
      /Nobody is left on board/,
      /steams away for New York, full of the people she rescued/,
      /Planes fly over/,
      /She is gone/,
    ].map(at);
    for (const i of order) expect(i).toBeGreaterThanOrEqual(0);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("says only the first of her eight boats", () => {
    const boats = all
      .map((e, i) => (e.kind === "boat-lowered" ? words[i] : undefined))
      .filter((w) => w !== undefined);
    expect(boats.length).toBe(8);
    expect(boats.filter((w) => w !== null).length).toBe(1);
  });

  it("has her moments at her clock's times, none after she is gone", () => {
    const kinds = all.map((e) => e.kind);
    for (const k of DORIA_MOMENT_KINDS) expect(kinds).toContain(k);
    const short = { ...SANK_TRACK, sankAtT: DORIA_TIMES.allOff - 1 };
    const early = captionEventsBetween(short, doria, -1, 1e9).map(
      (e) => e.kind
    );
    expect(early).toContain("doria-ile");
    expect(early).not.toContain("doria-all-off");
    expect(early).not.toContain("doria-planes");
  });

  it("has no moments when the ships pass the right way", () => {
    const pass = steeringWorksSpec(doria);
    const kinds = captionEventsBetween(PASS_TRACK, pass, -1, 1e9).map(
      (e) => e.kind
    );
    expect(kinds).toEqual(["floating-steady"]);
    expect(captionText({ kind: "floating-steady" }, pass)).toMatch(
      /toward New York/
    );
    expect(captionText({ kind: "collision" }, pass)).toMatch(/passes safely/);
  });

  it("never says the high side's boats stay up with her tanks full", () => {
    const full = tanksFullSpec(doria);
    const first = captionText({ kind: "boat-lowered", index: 6 }, full, {
      first: true,
    });
    expect(first).not.toMatch(/high side/);
    expect(captionText({ kind: "leaning" }, full, { listDeg: 8 })).not.toMatch(
      /empty/
    );
  });

  it("speaks of the sea, not a river, for a ship in her story", () => {
    const spec = specFor("titanic", "doria");
    for (const kind of ["bridge-under", "stern-lands", "backs-out"] as const)
      expect(
        captionText({ kind }, spec, { sunk: true, restListDeg: 90 })
      ).not.toMatch(RIVER);
    expect(captionText({ kind: "collision" }, spec)).toMatch(/strong ice bow/);
  });
});

describe("her timeline marks", () => {
  it("are her boats, the Île de France, her roll and her sinking", () => {
    const marks = timelineMarks(SANK_TRACK, doria);
    expect(marks.map((m) => m.kind)).toEqual([
      "boat",
      "rescue",
      "capsized",
      "sinks",
    ]);
    expect(marks[1].label).toBe("Île de France, Thu 26 Jul · 2:00 AM");
    expect(marks[2].label).toMatch(/^Rolls over/);
  });

  it("stop where a floated run's story ends, and are none when they pass", () => {
    const full = tanksFullSpec(doria);
    expect(timelineMarks(FULL_TRACK, full).map((m) => m.kind)).toEqual([
      "afloat",
    ]);
    expect(timelineMarks(PASS_TRACK, steeringWorksSpec(doria))).toEqual([]);
  });
});

describe("her end cards (R11, R9)", () => {
  it("leads her real night with the rescue, never a death toll", () => {
    const w = endWords(SANK_TRACK, doria, 2, { realSpot: true });
    expect(w.title).toBe("About 1,660 people were saved!");
    expect(w.lines[0]).toBe(DORIA_RESCUE);
    expect(w.lines[0]).toMatch(
      /Île de France.*Stockholm herself.*Thomas.*Cape Ann.*Edward H\. Allen/
    );
    // Her clock's hours (10 h 51 min), not shown seconds.
    expect(w.lines[1]).toMatch(/10 hours 51 minutes after the Stockholm/);
    expect(w.lines[1]).toMatch(/10:01 AM/);
    expect(w.lines[1]).toMatch(/on her right side/);
    for (const l of [w.title, ...w.lines]) expect(l).not.toMatch(GRIM);
  });

  it("sails her on to New York when the ships pass the right way", () => {
    const w = endWords(PASS_TRACK, steeringWorksSpec(doria), 0, {});
    expect(w.title).toBe("She made it to New York!");
    expect(w.lines[0]).toMatch(/left side to left side/);
    expect(w.lines[1]).toMatch(/1,660/);
  });

  it("says what the physics gave with her tanks full", () => {
    const w = endWords(FULL_TRACK, tanksFullSpec(doria), 2, {
      tanksFull: true,
    });
    expect(w.title).toBe("She stayed afloat!");
    expect(w.lines[0]).toMatch(/full of sea water.*about 8°/);
  });

  it("names a What if's sinking on her clock, with her real night", () => {
    const w = endWords(SANK_TRACK, doria, 3, { realSpot: false });
    expect(w.title).toBe("Andrea Doria sank at 10:01 AM");
    expect(w.lines[1]).toMatch(/10:09 AM/);
  });

  it("tells the Stockholm, struck instead, that she really struck", () => {
    const spec = specFor("stockholm", "doria");
    const w = endWords(SANK_TRACK, spec, 2, {});
    expect(w.title).toBe("Stockholm sank at 10:01\u00a0AM");
    expect(w.lines[1]).toMatch(
      /In real life it was the Stockholm's bow that hit the Andrea Doria/
    );
    expect(historyNote(spec)).toMatch(
      /^This never really happened: in real life it was the Stockholm that bumped into the Andrea Doria\./
    );
    const pass = endWords(PASS_TRACK, steeringWorksSpec(spec), 0, {});
    expect(pass.title).toBe("The Stockholm sailed on safely!");
    expect(pass.lines[1]).toMatch(/turned toward each other/);
  });

  it("counts a crossover's hours on her clock", () => {
    const w = endWords(SANK_TRACK, specFor("titanic", "doria"), 2, {});
    expect(w.lines[0]).toMatch(/10 hours 51 minutes after/);
  });
});

describe("her history note", () => {
  it("tells of the Stockholm's long life and her wreck today", () => {
    const note = historyNote(doria);
    expect(note).toMatch(/545/);
    expect(note).toMatch(/new bow/);
    expect(note).toMatch(/70 more years/);
    expect(note).toMatch(/Astoria/);
    expect(note).toMatch(/Ghent/);
    expect(note).toMatch(/right side about 75 m down/);
    expect(note).toMatch(/Mount Everest of diving/);
    expect(note).not.toMatch(GRIM);
  });
});

describe("her What if (R9)", () => {
  it("offers how the ships turn, her tanks and the Stockholm backing out", () => {
    const t = collisionToggles(doria);
    expect(t.map((x) => x.id)).toEqual(["steering", "tanks", "backs-out"]);
    expect(t[0].label(false)).toBe("They pass the right way");
    expect(t[1].label(false)).toBe("Tanks filled with sea water");
    expect(t[1].icon).toBe("tank");
    // A ship in her story chooses how they turn, not the Doria's tanks.
    const other = collisionToggles(specFor("titanic", "doria"));
    expect(other.map((x) => x.id)).toContain("steering");
    expect(other.map((x) => x.id)).not.toContain("tanks");
  });
});

describe("her help cards", () => {
  it("speak of the sea and her empty tanks", () => {
    const lean = helpFor("lean", null, doria);
    expect(lean.lines.join(" ")).toMatch(/fuel tanks were nearly empty/);
    for (const topic of ["water", "bow", "lean", "power", "controls"] as const)
      expect(helpFor(topic, null, doria).lines.join(" ")).not.toMatch(RIVER);
    expect(helpFor("controls", null, doria).lines.join(" ")).toMatch(
      /11 hours/
    );
  });
});

describe("her places and the Stockholm's", () => {
  it("are inside each ship, in rooms she has", () => {
    for (const [spec, ids] of [
      [doria, DORIA_PLACE_IDS],
      [stockholm, STOCKHOLM_PLACE_IDS],
    ] as const) {
      const hull = buildHull(spec);
      const places = PLACES_BY_SHIP[spec.id];
      expect(places.map((p) => p.id)).toEqual([...ids]);
      for (const p of places) {
        expect(p.fact.length).toBeGreaterThan(30);
        expect(p.fact).not.toMatch(GRIM);
        expect(p.floorZ).toBeLessThanOrEqual(p.at[2]);
        expect(p.at[0]).toBeGreaterThan(hull.xMin);
        expect(p.at[0]).toBeLessThan(hull.xMax);
        if (p.compartmentId) {
          const c = spec.compartments.find((k) => k.id === p.compartmentId)!;
          expect(c).toBeDefined();
          expect(p.at[0]).toBeGreaterThanOrEqual(c.fromX);
          expect(p.at[0]).toBeLessThanOrEqual(c.toX);
        }
      }
    }
    // The tanks the Stockholm's bow broke into.
    expect(placeFor("doria", "fuel-tanks")?.compartmentId).toBe("deep-stbd");
    expect(doria.realNight.map((o) => o.compartmentId)).toContain("deep-stbd");
  });
});
