import { SHIP_IDS, WRECK_IDS, getShip, specFor } from "../ships";
import {
  shownAtClock,
  storyClockS,
  storyDateText,
  storyDayText,
} from "../ships/clockLapse";
import {
  ENDURANCE_RELEASE_T,
  ENDURANCE_TIMES,
  endurance,
} from "../ships/endurance";
import { titanic } from "../ships/titanic";
import { triumph } from "../ships/triumph";
import { SIM_EVENT_KINDS, type SimEvent } from "../sim/events";
import type { SimFrame, SimTrack } from "../sim/track";
import {
  STORY_SURVIVED,
  captionText,
  endWords,
  historyNote,
  sinceText,
  storyClockText,
  storyOf,
} from "../story";

/** Never in her words: the crew's animals are left out (spec R6). */
const ANIMALS = /\bdogs?\b|\bcat\b|puppies|Mrs\.? Chippy/i;
/** Never: nothing struck her. */
const STRUCK = /iceberg|torpedo|rock|crash|hit by/i;

const ev = (kind: SimEvent["kind"], t: number): SimEvent =>
  ({ kind, t, realT: t }) as SimEvent;

const frame = (t: number): SimFrame =>
  ({
    t,
    realT: t,
    trimDeg: 20,
    listDeg: 0,
    groundedParts: [],
    bodies: [],
    water: [],
    waterAboardT: 500,
    power: 0,
  }) as unknown as SimFrame;

/** Her real run as the sim plays it (sim/__tests__/endurance.test.ts). */
const SANK_TRACK = {
  frames: [frame(0), frame(4921)],
  events: [
    ev("collision", 0),
    ev("lights-out", ENDURANCE_TIMES.lightCut),
    ev("bow-under", ENDURANCE_RELEASE_T),
    ev("stern-under", 4921.4),
  ],
  outcome: "sank",
  sankAtT: 4921.4,
  brokeAtT: null,
  breakX: null,
  endT: 5002,
} as unknown as SimTrack;

describe("the Endurance in the registry", () => {
  it("is a wreck of her own, crushed by the ice", () => {
    expect(getShip("endurance")).toBe(endurance);
    expect(SHIP_IDS).toContain("endurance");
    expect(WRECK_IDS).toContain("endurance");
    expect(endurance.cause).toBe("crushed");
    // She sank, so her story is not one where the ship stayed afloat.
    expect(STORY_SURVIVED).not.toContain("endurance");
  });
});

describe("her dated clock (R5)", () => {
  it("names the day by its date: 18 October 1915 was a Monday", () => {
    expect(storyDateText(endurance, 0)).toBe("Mon 18 Oct");
    expect(storyClockText(endurance, 0)).toBe("Mon 18 Oct · 4:30 PM");
    expect(storyClockText(endurance, ENDURANCE_TIMES.abandon)).toBe(
      "Wed 27 Oct · 5:00 PM"
    );
    // Into November, a Sunday.
    expect(storyClockText(endurance, ENDURANCE_RELEASE_T)).toBe(
      "Sun 21 Nov · 4:55 PM"
    );
  });

  it("runs ×1 from the release", () => {
    const at = storyClockS(endurance, ENDURANCE_RELEASE_T);
    expect(storyClockS(endurance, ENDURANCE_RELEASE_T + 46) - at).toBeCloseTo(
      46,
      6
    );
    for (const t of [0, 300, 1234, 3000, 4600, 4875, 4921])
      expect(shownAtClock(endurance, storyClockS(endurance, t))).toBeCloseTo(
        t,
        6
      );
  });

  it("keeps Day N for a story with no date, and every other clock", () => {
    expect(storyDateText(triumph, 600)).toBeNull();
    expect(storyDayText(triumph, 0)).toBe("Day 1");
    expect(storyClockText(titanic, 0)).toBe("11:40 PM");
  });

  it("is copied by every ship in her story", () => {
    for (const id of SHIP_IDS.filter((s) => s !== "endurance")) {
      const spec = specFor(id, "endurance");
      expect(spec.cause).toBe("crushed");
      expect(spec.clockDate).toEqual(endurance.clockDate);
      expect(storyClockText(spec, ENDURANCE_TIMES.abandon)).toBe(
        "Wed 27 Oct · 5:00 PM"
      );
      expect(spec.iceGrip?.releaseT).toBe(ENDURANCE_RELEASE_T);
      // Her gear is hers: nothing is taken off another ship.
      expect(spec.cargoOff).toBeUndefined();
    }
  });
});

describe("her words (R6)", () => {
  it("names the ice for her story", () => {
    expect(storyOf(endurance)).toEqual({
      cause: "the ice",
      justHit: "The ice heels her over",
      justBefore: "Just before the ice moves",
      period: "days in the ice",
      realLabel: "The real days in the ice",
    });
    expect(sinceText(0, endurance)).toBe("Stuck in the ice");
    expect(sinceText(ENDURANCE_TIMES.abandon, endurance)).toMatch(
      /^9 days .* in the ice$/
    );
  });

  it("leads her end with everyone surviving", () => {
    const w = endWords(SANK_TRACK, endurance, 0);
    expect(w.title).toBe("Everyone survived!");
    expect(w.lines[0]).toMatch(/bow first/);
    expect(w.lines.join(" ")).toMatch(/every one of the 28 came home/);
    expect(historyNote(endurance)).toMatch(/everyone survived/);
  });

  it("never tells of her animals, or of anything striking her", () => {
    const lines: string[] = [];
    for (const kind of SIM_EVENT_KINDS)
      for (const index of [0, 1, 2]) {
        const text = captionText({ kind, index }, endurance);
        if (text) lines.push(text);
      }
    lines.push(...endWords(SANK_TRACK, endurance, 0).lines);
    lines.push(historyNote(endurance));
    const text = lines.join(" ");
    expect(text).toContain("James Caird");
    expect(text).not.toMatch(ANIMALS);
    expect(text).not.toMatch(STRUCK);
  });
});
