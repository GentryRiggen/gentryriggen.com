import { SHIP_IDS, WRECK_IDS, getShip, specFor } from "../ships";
import {
  shownAtClock,
  storyClockS,
  storyDateText,
  storyDayText,
} from "../ships/clockLapse";
import {
  ENDURANCE_LEAD_PATH,
  ENDURANCE_LEAD_TIMES,
  ENDURANCE_RELEASE_T,
  ENDURANCE_TIMES,
  endurance,
} from "../ships/endurance";
import { iceLetsGoSpec } from "../ships/iceLetsGo";
import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { ICE_LETS_GO_TOGGLE } from "../whatIf";
import { helpFor, type HelpTopic } from "../help";
import { PLACES_BY_SHIP } from "../places";
import { titanic } from "../ships/titanic";
import { triumph } from "../ships/triumph";
import { SIM_EVENT_KINDS, type SimEvent } from "../sim/events";
import type { SimFrame, SimTrack } from "../sim/track";
import {
  CRUSHED_MOMENT_KINDS,
  LEAD_MOMENT_KINDS,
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

/** Never in her words: the crew's animals are left out (spec R6). */
const ANIMALS = /\bdogs?\b|\bcats?\b|pupp|chippy|kennel|sledge dog/i;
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

/** Her real month as the sim plays it: a frame every 10 s to her rest. */
const MONTH = {
  ...SANK_TRACK,
  frames: Array.from({ length: 501 }, (_, i) => frame(i * 10)),
  events: [
    ev("collision", 0),
    ...[0, 1, 2].map(
      (index) =>
        ({
          ...ev("boat-lowered", ENDURANCE_TIMES.boatsDown + index * 10),
          index,
        }) as SimEvent
    ),
    ev("lights-out", ENDURANCE_TIMES.lightCut),
    ev("bow-under", ENDURANCE_RELEASE_T + 20),
    ev("stern-under", 4921.4),
    ev("bow-lands", 4990),
  ],
} as unknown as SimTrack;

/** Every line of hers a child can read or hear. */
function allHerWords(): string[] {
  const lines: string[] = [];
  const free = iceLetsGoSpec(endurance);
  for (const ship of [endurance, free, specFor("titanic", "endurance")])
    for (const kind of [
      ...SIM_EVENT_KINDS,
      ...CRUSHED_MOMENT_KINDS,
      ...LEAD_MOMENT_KINDS,
    ])
      for (const index of [0, 1, 2]) {
        const text = captionText({ kind, index }, ship);
        if (text) lines.push(text);
      }
  for (const ship of [endurance, specFor("titanic", "endurance")]) {
    lines.push(...endWords(SANK_TRACK, ship, 0).lines);
    lines.push(endWords(SANK_TRACK, ship, 0).title);
    lines.push(historyNote(ship));
  }
  lines.push(...endWords(FREE_TRACK, free, 0).lines);
  for (const topic of [
    "controls",
    "water",
    "bow",
    "lean",
    "power",
  ] as HelpTopic[])
    for (const ship of [endurance, free])
      lines.push(...helpFor(topic, null, ship).lines);
  lines.push(PARENT_LINES.endurance);
  lines.push(
    ICE_LETS_GO_TOGGLE.help,
    ICE_LETS_GO_TOGGLE.aria(true),
    ICE_LETS_GO_TOGGLE.aria(false)
  );
  return lines;
}

/** The What if's run as the sim plays it (sim/__tests__/endurance.test.ts). */
const FREE_TRACK = {
  frames: Array.from({ length: 40 }, (_, i) => frame(i * 10)),
  events: [ev("collision", 0), ev("sheltered", ENDURANCE_LEAD_TIMES.shelter)],
  outcome: "floated",
  sankAtT: null,
  brokeAtT: null,
  breakX: null,
  endT: ENDURANCE_LEAD_TIMES.shelter,
} as unknown as SimTrack;

describe("her month in the ice, told (R6)", () => {
  it("captions every moment in order, on her dated clock", () => {
    const evs = captionEventsBetween(MONTH, endurance, -1, 5000);
    const kinds = evs.map((e) => e.kind);
    for (const k of CRUSHED_MOMENT_KINDS) expect(kinds).toContain(k);
    for (let i = 1; i < evs.length; i += 1)
      expect(evs[i].t).toBeGreaterThanOrEqual(evs[i - 1].t);
    const lines = evs
      .map((e) => captionFor(e, endurance, captionContext(MONTH, e.t, e)))
      .filter((l): l is string => l !== null);
    for (const line of lines)
      expect(line).toMatch(
        /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Oct|Nov) · \d{1,2}:\d\d [AP]M — /
      );
    const said = (kind: string) =>
      captionFor(
        evs.find((e) => e.kind === kind)!,
        endurance,
        captionContext(MONTH, 0)
      );
    expect(said("ice-heel")).toMatch(/^Mon 18 Oct · 4:45 PM — .*on her side/);
    expect(said("ice-everyone-off")).toMatch(
      /^Wed 27 Oct · 5:00 PM — “Everyone onto the ice!” calls Shackleton/
    );
    expect(said("bow-under")).toContain("She's going, boys!");
    const text = lines.join(" ");
    for (const word of [
      "five seconds",
      "pumps",
      "Eight emperor penguins",
      "James Caird",
      "rudder",
      "All 28 men",
      "tents are up",
      "shines from her back end",
      "masts",
      "Ocean Camp",
      "ice closes over her",
      "Everyone is safe on the ice",
    ])
      expect(text).toContain(word);
    // Everyone is safe before she goes.
    const safe = lines.findIndex((l) => l.includes("All 28 men"));
    const goes = lines.findIndex((l) => l.includes("She's going"));
    expect(safe).toBeGreaterThan(-1);
    expect(safe).toBeLessThan(goes);
  });

  it("keeps her masts' fall to herself; another ship hears the rest", () => {
    const titanicIn = specFor("titanic", "endurance");
    const kinds = captionEventsBetween(MONTH, titanicIn, -1, 5000).map(
      (e) => e.kind
    );
    expect(kinds).not.toContain("ice-masts");
    expect(kinds).toContain("ice-penguins");
    expect(captionText({ kind: "ice-everyone-off" }, titanicIn)).not.toContain(
      "Shackleton"
    );
  });

  it("marks her boats, her light and her sinking on her clock", () => {
    expect(timelineMarks(MONTH, endurance).map((m) => m.label)).toEqual([
      "Boats onto the ice, Tue 26 Oct · 9:00 PM",
      "Her light goes out, Thu 28 Oct · 3:00 AM",
      "Sinks, Sun 21 Nov · 4:55 PM",
    ]);
  });

  it("ends: everyone survived, the boats, South Georgia and home", () => {
    const w = endWords(SANK_TRACK, endurance, 0);
    expect(w.title).toBe("Everyone survived!");
    expect(w.lines[0]).toMatch(/sank bow first: Sun 21 Nov · 4:55 PM/);
    const text = w.lines.join(" ");
    for (const word of [
      "camped on the ice",
      "three little boats",
      "James Caird",
      "Elephant Island",
      "Six of them",
      "South Georgia",
      "every one of the 28 came home",
    ])
      expect(text).toContain(word);
    const note = historyNote(endurance);
    for (const word of ["Endurance22", "3,008", "upright", "gold", "monument"])
      expect(note).toContain(word);
  });

  it("ends a ship in her story just like the real Endurance", () => {
    const spec = specFor("titanic", "endurance");
    const sank = endWords(SANK_TRACK, spec, 0);
    expect(sank.title).toBe("Everyone survived!");
    expect(sank.lines[1]).toMatch(
      /^Just like the real Endurance, she sank, and everyone was safe\. /
    );
    const floated = endWords(FREE_TRACK, spec, 0);
    expect(floated.title).toBe("The Titanic stayed afloat!");
    expect(floated.lines[1]).toContain("all 28 of her crew came home");
  });

  it("never tells of the crew's animals, anywhere", () => {
    const text = allHerWords().join(" ");
    expect(text.length).toBeGreaterThan(3000);
    expect(text).not.toMatch(ANIMALS);
  });
});

describe('her What if "The ice lets go" (R8)', () => {
  const free = iceLetsGoSpec(endurance);

  it("is her spec with no squeeze, out along the lead to open water", () => {
    expect(iceLetsGoSpec(endurance)).toBe(free);
    expect(free.iceLetsGo).toBe(true);
    expect(free.realNight).toEqual([]);
    expect(free.iceGrip).toBeUndefined();
    expect(free.blackout?.atT).toBeUndefined();
    expect(free.shelter).toEqual({
      t: ENDURANCE_LEAD_TIMES.shelter,
      name: "Open water, on her way to South Georgia",
    });
    // The lead opens on Tuesday 19 October, with steam up that day [S].
    expect(storyClockText(free, ENDURANCE_LEAD_TIMES.lead)).toBe(
      "Tue 19 Oct · 4:00 PM"
    );
    expect(storyClockText(free, ENDURANCE_LEAD_TIMES.steam)).toBe(
      "Tue 19 Oct · 9:00 AM"
    );
    // Still in her pool until the lead opens, then straight ahead.
    const path = free.headway!.path!;
    for (const [t, x, y] of path) {
      if (t <= ENDURANCE_LEAD_TIMES.lead) expect(x).toBe(0);
      expect(y).toBe(0);
    }
    expect(path[path.length - 1][1]).toBeGreaterThan(300);
    expect(path).toBe(ENDURANCE_LEAD_PATH);
    // Any other story is left alone.
    expect(iceLetsGoSpec(triumph)).toBe(triumph);
  });

  it("captions steam up, the lead and open water, never the squeeze", () => {
    const evs = captionEventsBetween(FREE_TRACK, free, -1, 400);
    const kinds = evs.map((e) => e.kind);
    for (const k of LEAD_MOMENT_KINDS) expect(kinds).toContain(k);
    for (const k of CRUSHED_MOMENT_KINDS) expect(kinds).not.toContain(k);
    const text = evs
      .map((e) => captionFor(e, free, captionContext(FREE_TRACK, e.t, e)))
      .filter((l): l is string => l !== null)
      .join(" ");
    for (const word of ["get up steam", "open water", "South Georgia"])
      expect(text).toContain(word);
    for (const word of ["leak", "penguins", "Ocean Camp", "sank"])
      expect(text).not.toContain(word);
    expect(sinceText(ENDURANCE_LEAD_TIMES.sails, free)).toBe(
      "Steaming out of the ice"
    );
    expect(timelineMarks(FREE_TRACK, free).map((m) => m.label)).toEqual([
      "Open water, on her way to South Georgia, Tue 19 Oct · 4:30 PM",
    ]);
  });

  it('ends "She sailed out of the ice!", with the honest why', () => {
    const w = endWords(FREE_TRACK, free, 0);
    expect(w.outcome).toBe("floated");
    expect(w.title).toBe("She sailed out of the ice!");
    expect(w.lines[1]).toMatch(
      /^In real life no lane ever opened\. The ice held her until it crushed her, so the men had to be very brave/
    );
  });

  it("works for any ship in her story", () => {
    for (const id of ["titanic", "icon"] as const) {
      const spec = iceLetsGoSpec(specFor(id, "endurance"));
      expect(spec.iceLetsGo).toBe(true);
      expect(spec.realNight).toEqual([]);
      expect(spec.iceGrip).toBeUndefined();
      expect(spec.shelter?.name).toBe(
        "Open water, on her way to South Georgia"
      );
      const w = endWords(FREE_TRACK, spec, 0);
      expect(w.title).toBe(`The ${getShip(id).name} sailed out of the ice!`);
      expect(w.lines[1]).toContain("no lane ever opened");
    }
  });

  it("has a toggle whose words say what it does", () => {
    expect(ICE_LETS_GO_TOGGLE.label(true)).toBe("The ice holds her");
    expect(ICE_LETS_GO_TOGGLE.label(false)).toBe("The ice lets go");
    expect(helpFor("controls", null, free).lines[0]).toMatch(
      /^What if the ice had let the Endurance go\?/
    );
  });
});

describe("her places", () => {
  it("are her forecastle, crow's nest, wheel, stern, the Ritz and engine room", () => {
    const places = PLACES_BY_SHIP.endurance;
    expect(places.map((p) => p.id)).toEqual([
      "forecastle",
      "crows-nest",
      "wheel",
      "stern-star",
      "ritz",
      "engine-room",
    ]);
    for (const p of places) {
      const [x, y, z] = p.at;
      expect(p.fact.length).toBeGreaterThan(30);
      expect(p.fact).not.toMatch(ANIMALS);
      expect(p.floorZ).toBeLessThanOrEqual(z);
      expect(x).toBeGreaterThan(-22);
      expect(x).toBeLessThan(23);
      expect(Math.abs(y)).toBeLessThan(endurance.beam / 2);
      if (p.compartmentId) {
        const c = endurance.compartments.find((k) => k.id === p.compartmentId);
        expect(c).toBeDefined();
        expect(x).toBeGreaterThanOrEqual(c!.fromX);
        expect(x).toBeLessThanOrEqual(c!.toX);
        expect(z).toBeLessThan(endurance.sheerZ!(x));
      }
    }
  });
});
