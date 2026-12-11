import { SHIP_IDS, WRECK_IDS, getShip, specFor } from "../ships";
import { shownAtClock, storyClockS, storyDay } from "../ships/clockLapse";
import { titanic } from "../ships/titanic";
import { fireNeverStartsSpec } from "../ships/fireNeverStarts";
import {
  TRIUMPH_CALM_TIMES,
  TRIUMPH_TIMES,
  TRIUMPH_LIST_MASS_T,
  triumph,
} from "../ships/triumph";
import { SIM_EVENT_KINDS, type SimEvent } from "../sim/events";
import { whatIfOpenings, whatIfRealIds, whatIfSpots } from "../sim/run";
import type { SimFrame, SimTrack } from "../sim/track";
import {
  ADRIFT_MOMENT_KINDS,
  CALM_MOMENT_KINDS,
  STORY_SURVIVED,
  captionContext,
  captionEventsBetween,
  captionFor,
  captionText,
  endWords,
  historyNote,
  sinceText,
  storyClockText,
  storyOf,
  timelineMarks,
} from "../story";

/** Never in her real run (spec R12). */
const SANK = /sank|sink|broke|drown/i;
/** Never in her story: nothing struck her (R1). */
const ICEBERG = /iceberg|torpedo|rock|crash|hit by/i;

const ev = (kind: SimEvent["kind"], t: number): SimEvent =>
  ({ kind, t, realT: t }) as SimEvent;

/** A frame with only what the words read. */
const frame = (t: number): SimFrame =>
  ({
    t,
    realT: t,
    trimDeg: 0,
    listDeg: 5,
    groundedParts: [],
    bodies: [],
    water: [],
    waterAboardT: 0,
    power: 0.25,
  }) as unknown as SimFrame;

/** Her real days as the sim plays them (sim/__tests__/triumph.test.ts):
 *  a frame a minute to her shelter at 4,500. */
const REAL = {
  frames: Array.from({ length: 76 }, (_, i) => frame(i * 60)),
  events: [
    ev("collision", 0),
    ev("lights-out", 5),
    ev("floating-steady", 4499),
    ev("sheltered", 4500),
  ],
  outcome: "floated",
  sankAtT: null,
  brokeAtT: null,
  breakX: null,
  endT: 4500,
} as unknown as SimTrack;

describe("the Carnival Triumph in the registry", () => {
  it("comes after the Poseidon, with a story of her own", () => {
    expect(getShip("triumph")).toBe(triumph);
    expect(SHIP_IDS.indexOf("triumph")).toBe(SHIP_IDS.indexOf("poseidon") + 1);
    expect(WRECK_IDS).toContain("triumph");
    expect(triumph.cause).toBe("adrift");
    expect(triumph.realNight).toEqual([]);
    expect(triumph.scripted).toEqual([]);
    expect(STORY_SURVIVED).toContain("triumph");
  });

  it("has no What-if spots yet, and nothing opens", () => {
    expect(whatIfSpots(triumph)).toEqual([]);
    expect(whatIfRealIds(triumph)).toEqual([]);
    expect(whatIfOpenings(triumph, [])).toEqual([]);
  });
});

describe("her story clock (R3)", () => {
  it("runs the time-lapse: days in shown minutes", () => {
    expect(storyClockS(triumph, 0)).toBe(0);
    expect(storyClockS(triumph, 600)).toBe(3600);
    expect(storyClockText(triumph, 0)).toBe("Day 1 · 5:27 AM");
    expect(storyClockText(triumph, TRIUMPH_TIMES.docked)).toBe(
      "Day 5 · 9:15 PM"
    );
    expect(storyClockText(triumph, 4500)).toBe("Day 5 · 9:45 PM");
    expect(storyDay(triumph, TRIUMPH_TIMES.tugsArrive)).toBe(2);
    // The clock only ever moves forward.
    for (let t = 0; t < 4500; t += 30)
      expect(storyClockS(triumph, t + 30)).toBeGreaterThan(
        storyClockS(triumph, t)
      );
  });

  it("maps a clock time back to its shown second", () => {
    for (const t of [0, 300, 600, 1234, 3600, 4200, 4500])
      expect(shownAtClock(triumph, storyClockS(triumph, t))).toBeCloseTo(t, 6);
  });

  it("leaves every other ship's clock alone", () => {
    expect(storyClockS(titanic, 1234)).toBe(1234);
    expect(storyClockText(titanic, 0)).toBe("11:40 PM");
  });

  it("is copied by every ship in her story, the list weight by mass", () => {
    for (const id of SHIP_IDS.filter((s) => s !== "triumph")) {
      const spec = specFor(id, "triumph");
      expect(spec.clockLapse).toBe(triumph.clockLapse);
      expect(spec.cause).toBe("adrift");
      expect(spec.blackout?.atT).toBe(triumph.blackout?.atT);
      const host = getShip(id);
      expect(spec.heel?.muster?.massT).toBeCloseTo(
        (TRIUMPH_LIST_MASS_T * host.displacementT) / triumph.displacementT,
        6
      );
    }
    // Her own fire never follows her into another story.
    expect(specFor("triumph", "titanic").blackout?.atT).toBeUndefined();
    expect(specFor("triumph", "titanic").clockLapse).toBeUndefined();
  });
});

describe("her words (R8, R12)", () => {
  it("names the fire for her story and every ship in it", () => {
    const want = {
      cause: "the fire",
      justHit: "The fire has started",
      justBefore: "Just before the fire",
      period: "days adrift",
      realLabel: "The real days adrift",
    };
    expect(storyOf(triumph)).toEqual(want);
    expect(storyOf(specFor("icon", "triumph"))).toEqual(want);
    expect(sinceText(0, triumph)).toBe("The fire has started");
    expect(sinceText(600, triumph)).toMatch(/since the fire started$/);
    expect(sinceText(TRIUMPH_TIMES.docked, triumph)).toMatch(
      /^4 days .* since the fire$/
    );
  });

  it("captions every moment of her days, kindly, in order", () => {
    const evs = captionEventsBetween(REAL, triumph, -1, 4500);
    const kinds = evs.map((e) => e.kind);
    for (const k of ADRIFT_MOMENT_KINDS) expect(kinds).toContain(k);
    for (let i = 1; i < evs.length; i += 1)
      expect(evs[i].t).toBeGreaterThanOrEqual(evs[i - 1].t);
    // Floating steady says nothing: her shelter follows it at once.
    const said = evs.filter((e) => e.kind !== "floating-steady");
    expect(
      captionFor(
        ev("floating-steady", 4499),
        triumph,
        captionContext(REAL, 4499)
      )
    ).toBeNull();
    const lines = said.map((e) =>
      captionFor(e, triumph, captionContext(REAL, e.t, e))
    );
    expect(lines[0]).toMatch(/^Day 1 · 5:27 AM — .*fire/);
    for (const line of lines) {
      expect(line).not.toBeNull();
      expect(line).toMatch(/^Day \d · \d{1,2}:\d\d [AP]M — /);
      expect(line).not.toMatch(SANK);
      expect(line).not.toMatch(ICEBERG);
    }
    const text = lines.join(" ");
    for (const word of [
      "Nobody was hurt",
      "PEE-YEW",
      "poop deck",
      "Tent City",
      "onion",
      "Twang",
      "Mobile",
      "Valentine",
    ])
      expect(text).toContain(word);
  });

  it("never falls back to another story's words", () => {
    for (const kind of SIM_EVENT_KINDS)
      for (const ship of [triumph, specFor("titanic", "triumph")]) {
        const text = captionText({ kind, index: 0 }, ship, {});
        if (text) expect(text).not.toMatch(ICEBERG);
      }
    // Nobody left her: no boats, rockets or steam.
    for (const kind of ["rocket", "boat-lowered", "last-boat", "steam-start"])
      expect(
        captionText({ kind: kind as SimEvent["kind"], index: 0 }, triumph)
      ).toBeNull();
  });

  it("marks her lights and Mobile on the timeline, on her clock", () => {
    expect(timelineMarks(REAL, triumph).map((m) => m.label)).toEqual([
      "Lights out, Day 1 · 5:27 AM",
      "Mobile, Alabama, Day 5 · 9:45 PM",
    ]);
  });

  it("ends with everyone home, never sinking words", () => {
    const w = endWords(REAL, triumph, 0, { realSpot: true });
    expect(w.outcome).toBe("floated");
    expect(w.title).toBe("Everyone got home!");
    const text = w.lines.join(" ");
    for (const word of ["nobody was hurt", "Mobile", "Valentine"])
      expect(text).toContain(word);
    expect([w.title, ...w.lines].join(" ")).not.toMatch(SANK);
  });

  it("has a history note: an accident, everyone home, still sailing", () => {
    const note = historyNote(triumph);
    expect(note).toMatch(/^What really happened: /);
    for (const word of ["4,229", "Carnival Sunrise", "sailing"])
      expect(note).toContain(word);
    expect(note).not.toMatch(SANK);
  });

  it("ends a ship in her story just like the real Carnival Triumph", () => {
    for (const id of ["titanic", "icon"] as const) {
      const spec = specFor(id, "triumph");
      const w = endWords(REAL, spec, 0);
      expect(w.title).toBe(`The ${getShip(id).name} got home!`);
      expect(w.lines[1]).toMatch(
        /^Just like the real Carnival Triumph, she stayed afloat\. /
      );
      // No crash in her story, so no "only scratched her".
      expect(w.lines.join(" ")).not.toMatch(/scratched|crash/);
    }
  });
});

/** The calm run as the sim plays it (sim/__tests__/triumph.test.ts): a
 *  frame a minute to her shelter in Galveston at 2,120, her lights on. */
const CALM = {
  frames: Array.from({ length: 37 }, (_, i) => ({
    ...frame(Math.min(i * 60, 2120)),
    listDeg: 0,
    power: 1,
  })),
  events: [
    ev("collision", 0),
    ev("floating-steady", 2119),
    ev("sheltered", 2120),
  ],
  outcome: "floated",
  sankAtT: null,
  brokeAtT: null,
  breakX: null,
  endT: 2120,
} as unknown as SimTrack;

describe('her What if "The fire never starts" (R11)', () => {
  const calm = fireNeverStartsSpec(triumph);

  it("is her spec with no fire, home to Galveston on Monday morning", () => {
    expect(fireNeverStartsSpec(triumph)).toBe(calm);
    expect(calm.fireNeverStarts).toBe(true);
    expect(calm.blackout?.atT).toBeUndefined();
    expect(calm.heel?.muster).toBeUndefined();
    expect(calm.shelter).toEqual({
      t: TRIUMPH_CALM_TIMES.shelter,
      name: "Galveston, Texas",
    });
    expect(storyClockText(calm, TRIUMPH_CALM_TIMES.docked)).toBe(
      "Day 2 · 7:00 AM"
    );
    // The night passes at the real days' rate.
    const rate = (s: typeof triumph, t: number) =>
      storyClockS(s, t + 1) - storyClockS(s, t);
    expect(rate(calm, 900)).toBeCloseTo(rate(triumph, 900), 0);
    // Her path heads straight on and stops at the pier.
    const path = calm.headway!.path!;
    expect(path[path.length - 1][0]).toBe(TRIUMPH_CALM_TIMES.docked);
    for (let i = 1; i < path.length; i += 1) {
      expect(path[i][1]).toBeGreaterThanOrEqual(path[i - 1][1]);
      expect(path[i][2]).toBe(0);
    }
    // Any other story is left alone.
    expect(fireNeverStartsSpec(titanic)).toBe(titanic);
  });

  it("works for any ship in her story", () => {
    for (const id of ["titanic", "icon"] as const) {
      const spec = fireNeverStartsSpec(specFor(id, "triumph"));
      expect(spec.fireNeverStarts).toBe(true);
      expect(spec.blackout?.atT).toBeUndefined();
      expect(spec.heel?.muster).toBeUndefined();
      expect(spec.shelter?.name).toBe("Galveston, Texas");
      const w = endWords(CALM, spec, 0);
      expect(w.title).toBe(`The ${getShip(id).name} got home on time!`);
      expect(w.lines.join(" ")).toContain("fuel pipe leaked");
      expect([w.title, ...w.lines].join(" ")).not.toMatch(SANK);
    }
  });

  it("captions a calm day and night, never the fire's days", () => {
    const evs = captionEventsBetween(CALM, calm, -1, 2120);
    const kinds = evs.map((e) => e.kind);
    for (const k of CALM_MOMENT_KINDS) expect(kinds).toContain(k);
    for (const k of ADRIFT_MOMENT_KINDS) expect(kinds).not.toContain(k);
    const lines = evs
      .map((e) => captionFor(e, calm, captionContext(CALM, e.t, e)))
      .filter((l): l is string => l !== null);
    const text = lines.join(" ");
    for (const word of [
      "no fire",
      "lights stay on",
      "quiet night",
      "Galveston",
    ])
      expect(text).toContain(word);
    for (const word of ["PEE-YEW", "tug", "Mobile", "Tent City", "Valentine"])
      expect(text).not.toContain(word);
    expect(text).not.toMatch(SANK);
    expect(text).not.toMatch(ICEBERG);
    expect(sinceText(0, calm)).toBe("Sailing home");
    expect(sinceText(900, calm)).toMatch(/sailing home$/);
    expect(sinceText(900, calm)).not.toContain("fire");
  });

  it("marks Galveston on the timeline, and no lights going out", () => {
    expect(timelineMarks(CALM, calm).map((m) => m.label)).toEqual([
      "Galveston, Texas, Day 2 · 7:30 AM",
    ]);
  });

  it('ends "She got home on time!", with the honest why', () => {
    const w = endWords(CALM, calm, 0);
    expect(w.outcome).toBe("floated");
    expect(w.title).toBe("She got home on time!");
    const text = w.lines.join(" ");
    for (const word of ["Galveston", "fuel pipe leaked", "Monday morning"])
      expect(text).toContain(word);
    expect([w.title, ...w.lines].join(" ")).not.toMatch(SANK);
  });
});
