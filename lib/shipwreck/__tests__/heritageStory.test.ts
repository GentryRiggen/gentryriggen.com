import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { helpFor, liveryHelp, type HelpTopic } from "../help";
import { bowStaysSpec, steeringWorksSpec } from "../playback";
import { ramRun } from "../ram/ramSpec";
import { heritage, specFor } from "../ships";
import type { Opening, ShipSpec } from "../ships/types";
import { simulate, type SimOptions } from "../sim/run";
import type { SimTrack } from "../sim/track";
import {
  RAM_LATE_S,
  RIVER_TURN_S,
  captionContext,
  captionText,
  collisionMoments,
  endWords,
  historyNote,
  isRiverCrash,
  isShipRammerStory,
  rammerName,
  runInCaption,
  sinceText,
  storyOf,
  timelineMarks,
} from "../story";
import { timesOf } from "../times";
import { bowStaysOpenings, collisionToggles } from "../whatIf";

/**
 * The American Heritage's words (spec R13): a sunny day on the big river,
 * an accident with a tanker whose steering broke; nobody died, and no
 * numbers of people hurt, no hospital, no names of people, no blame. The
 * rammer's name in every collision word; the words follow the sim's
 * outcome (What ifs and crossovers end differently), and "Steering works"
 * (R9) has the tanker steam safely past.
 */

/** Harm, blame or hospital words, never in a child's words (only "nobody
 *  died", the history's own line, may speak of dying). */
const UNKIND =
  /\b(dead|deaths?|kill\w*|drown\w*|scream\w*|victims?|bodies|lives|lost|trapped|panic\w*|hurt|injur\w*|hospital\w*|blame\w*|fault|careless\w*|enemy|attack\w*)\b/i;
/** A number next to people: none, ever (R13). */
const PEOPLE_COUNT =
  /\d[\d,]*\s*(people|passengers?|crew|persons?|aboard|hurt|injured)/i;

function kind(text: string | null) {
  if (text === null) return;
  expect(text).not.toMatch(UNKIND);
  expect(text).not.toMatch(PEOPLE_COUNT);
  expect(text).not.toMatch(/\bdie[ds]?\b/i);
}

/** Every caption of a run: its events and the crash's moments, in order. */
function captionsOf(
  track: SimTrack,
  ship: ShipSpec,
  openings: readonly Opening[]
): string[] {
  const all = [
    ...track.events,
    ...collisionMoments(track, ship, openings),
  ].sort((a, b) => a.t - b.t);
  return all
    .map((e, index) =>
      captionText({ ...e, index }, ship, {
        ...captionContext(track, e.t),
        openings,
      })
    )
    .filter((t): t is string => t !== null);
}

function run(
  spec: ShipSpec,
  openings: readonly Opening[],
  opts: SimOptions = {}
) {
  return simulate(spec, openings, opts);
}

const real = run(heritage, heritage.realNight);
const steerSpec = steeringWorksSpec(heritage);
const steer = run(steerSpec, []);
const staysSpec = bowStaysSpec(heritage);
const staysOpenings = bowStaysOpenings(heritage.realNight);
const stays = run(staysSpec, staysOpenings);
const doors = run(heritage, heritage.realNight, { doorsClosed: true });
const swap = specFor("asphalt", "heritage");
const swapped = run(swap, swap.realNight);

describe("the American Heritage's story words", () => {
  it("names the Atlantic Asphalt, in the afternoon", () => {
    const s = storyOf(heritage);
    expect(s.cause).toBe("the Atlantic Asphalt");
    expect(s.justHit).toBe("Just hit by the Atlantic Asphalt");
    expect(s.period).toBe("afternoon");
    expect(s.realLabel).toBe("The real afternoon");
    expect(sinceText(600, heritage)).toBe("10 min after the Atlantic Asphalt");
    expect(rammerName(heritage)).toBe("the Atlantic Asphalt");
    expect(isShipRammerStory(heritage)).toBe(true);
    expect(isRiverCrash(heritage)).toBe(true);
    expect(isRiverCrash(specFor("heritage", "empress"))).toBe(false);
    expect(isRiverCrash(ramRun("titanic", "asphalt").target)).toBe(false);
  });

  it("runs in on a sunny river: passengers, broken steering, no stopping", () => {
    const at = (t: number) => runInCaption(heritage, 1, t);
    expect(at(-29)).toMatch(/sunny day on the big river/);
    expect(at(-29)).toMatch(/tied up at the wharf/);
    expect(at(-29)).toMatch(/passengers are getting off/);
    expect(at(-RIVER_TURN_S + 1)).toMatch(
      /big tanker, the Atlantic Asphalt,.*steering breaks.*toward the bank/
    );
    expect(at(-RAM_LATE_S + 1)).toBe(
      "The Atlantic Asphalt can't stop in time!"
    );
    for (const t of [-29, -15, -1]) kind(at(t));
  });

  it("captions her real afternoon kindly, in the order it happens", () => {
    const words = captionsOf(real, heritage, heritage.realNight);
    for (const w of words) kind(w);
    expect(words[0]).toMatch(
      /^Bump! The Atlantic Asphalt's bow crashes into her left side/
    );
    const again = words.findIndex((w) => /pushes into her again/.test(w));
    const leans = words.findIndex((w) => /leans over toward the river/.test(w));
    const side = words.findIndex((w) =>
      /lies down on her side at the wharf/.test(w)
    );
    expect(again).toBe(1);
    expect(leans).toBeGreaterThan(again);
    expect(side).toBeGreaterThan(leans);
    expect(words.join(" ")).not.toMatch(/fog|night|sea\b/i);
    expect(words[words.length - 1]).toMatch(/on her side at the wharf/);
  });

  it("marks the river bed, not rocks, and no 'stays afloat' on her side", () => {
    const labels = timelineMarks(real, heritage).map((m) => m.label);
    expect(labels.join(" ")).toMatch(/On the river bed/);
    expect(labels.join(" ")).not.toMatch(/rocks|Stays afloat/);
  });

  it("ends her real afternoon on her side at the wharf, and why", () => {
    const end = endWords(real, heritage, heritage.realNight.length, {
      realSpot: true,
    });
    expect(end.outcome).toBe("aground");
    expect(end.title).toMatch(/^She lay down on her side at 12:\d\d PM$/);
    expect(end.lines[0]).toMatch(/minutes after the Atlantic Asphalt hit her/);
    expect(end.lines[0]).toMatch(/at the wharf/);
    expect(end.lines.join(" ")).toMatch(/leaned over toward the river/);
    for (const l of [end.title, ...end.lines]) kind(l);
  });

  it("keeps the tanker's bow in the hole when she stays in", () => {
    const words = captionsOf(stays, staysSpec, staysOpenings);
    expect(words[0]).toMatch(/stays pressed in, like a plug/);
    expect(words.join(" ")).not.toMatch(/pushes into her again/);
    const end = endWords(stays, staysSpec, staysOpenings.length, {
      bowStays: true,
    });
    expect(end.lines.join(" ")).toMatch(/bow kept in the hole/);
    for (const l of [end.title, ...end.lines]) kind(l);
  });

  it("stays afloat with her inside doors shut, and says so", () => {
    expect(doors.outcome).toBe("floated");
    const end = endWords(doors, heritage, 1, { doorsClosed: true });
    expect(end.title).toBe("She stayed afloat!");
    expect(end.lines[0]).toMatch(/inside doors shut/);
    expect(end.lines[1]).toMatch(/real afternoon she lay down on her side/);
  });

  it("tells what really happened: everyone off, nobody died, no blame", () => {
    const note = historyNote(heritage);
    expect(note).toMatch(/nobody died/);
    expect(note).toMatch(/helped out of the river by the crews of boats/);
    expect(note).toMatch(/Atlantic Asphalt floated and was fine/);
    expect(note).toMatch(/still checking why/);
    expect(note).toMatch(/workers are taking her apart/);
    expect(note).not.toMatch(UNKIND);
    expect(note).not.toMatch(PEOPLE_COUNT);
    expect(note).not.toMatch(/\d/);
  });
});

describe("Steering works (R9): the tanker steams past", () => {
  it("opens no hole, and she floats upright at the wharf", () => {
    expect(steer.outcome).toBe("floated");
    const last = steer.frames[steer.frames.length - 1];
    expect(Math.abs(last.listDeg)).toBeLessThan(1);
    expect(last.waterAboardT).toBeLessThan(1);
  });

  it("says she steams past, never a bump", () => {
    expect(storyOf(steerSpec).justHit).toBe("The Atlantic Asphalt steams past");
    expect(runInCaption(steerSpec, 1, -RIVER_TURN_S + 1)).toMatch(
      /steering works/
    );
    expect(runInCaption(steerSpec, 1, -1)).toBe(
      "The Atlantic Asphalt steams safely past."
    );
    const words = captionsOf(steer, steerSpec, []);
    expect(words.join(" ")).not.toMatch(/Bump|hole|leans/);
    const end = endWords(steer, steerSpec, 0);
    expect(end.title).toBe("She stayed safe at the wharf!");
    expect(end.lines[0]).toMatch(/steering worked/);
    for (const w of [...words, end.title, ...end.lines]) kind(w);
  });

  it("records nothing of the blow: no collision event, no mark", () => {
    expect(steer.events.map((e) => e.kind)).not.toContain("collision");
    expect(timelineMarks(steer, steerSpec).map((m) => m.kind)).not.toContain(
      "collision"
    );
    // The real afternoon still has its blow at t = 0.
    expect(real.events[0]).toEqual({ t: 0, realT: 0, kind: "collision" });
  });

  it("works for a ship in her story too: no hole, the tanker passes", () => {
    const storstad = steeringWorksSpec(specFor("storstad", "heritage"));
    const t = run(storstad, []);
    expect(t.events.map((e) => e.kind)).not.toContain("collision");
    expect(t.frames[t.frames.length - 1].waterAboardT).toBeLessThan(1);
    const end = endWords(t, storstad, 0);
    expect(end.title).toBe("The Storstad stayed safe at the wharf!");
    expect(end.lines.join(" ")).toMatch(/never touched her/);
  });
});

describe("the toggles (R9)", () => {
  it("offers Steering works first in her story, and nowhere else", () => {
    const toggles = collisionToggles(heritage);
    expect(toggles.map((t) => t.id)).toEqual([
      "steering",
      "portholes",
      "doors",
      "backs-out",
    ]);
    const steering = toggles[0];
    expect(steering.label(true)).toBe("Steering breaks");
    expect(steering.label(false)).toBe("Steering works");
    // The tanker's short name fits the button.
    expect(toggles[3].label(true)).toBe("Tanker backs out");
    expect(toggles[3].aria(true)).toMatch(/Atlantic Asphalt/);
    for (const t of toggles) kind(t.help);
    // A ship in her story has it too; the Empress's night does not.
    expect(
      collisionToggles(specFor("titanic", "heritage")).map((t) => t.id)
    ).toContain("steering");
    expect(
      collisionToggles(specFor("heritage", "empress")).map((t) => t.id)
    ).not.toContain("steering");
  });
});

describe("the Atlantic Asphalt struck instead (the swap, R8)", () => {
  it("names the riverboat as the ship that hits her", () => {
    expect(rammerName(swap)).toBe("the Heritage");
    expect(runInCaption(swap, 1, -29)).toMatch(
      /The Atlantic Asphalt is tied up at the wharf\.$/
    );
    expect(runInCaption(swap, 1, -10)).toMatch(
      /paddlewheel riverboat, the American Heritage/
    );
    const words = captionsOf(swapped, swap, swap.realNight);
    expect(words[0]).toMatch(/Heritage's bow crashes/);
    for (const w of words) kind(w);
  });

  it("says it was the other way round in real life", () => {
    const end = endWords(swapped, swap, swap.realNight.length);
    expect(end.lines.join(" ")).toMatch(
      /real life it was the Atlantic Asphalt's bow that hit the American Heritage/
    );
    expect(historyNote(swap)).toMatch(/^This never really happened/);
    for (const l of [end.title, ...end.lines]) kind(l);
  });
});

describe("help, paints, times and the parent lines", () => {
  it("words every help card for the river, kindly", () => {
    const topics: HelpTopic[] = ["controls", "water", "bow", "lean", "power"];
    for (const t of topics) {
      const h = helpFor(t, null, heritage);
      for (const l of [h.title, ...h.lines]) kind(l);
      expect(h.lines.join(" ")).not.toMatch(/fog|night|boiler/i);
    }
    expect(helpFor("water", null, heritage).lines[1]).toMatch(
      /Atlantic Asphalt's bow/
    );
    expect(helpFor("controls", null, heritage).lines.join(" ")).toMatch(
      /Pilothouse/
    );
  });

  it("says what each real paint was", () => {
    expect(liveryHelp(heritage, "acl-2026")?.lines[0]).toMatch(
      /American Cruise Lines/
    );
    const asphalt = specFor("asphalt", "heritage");
    expect(liveryHelp(asphalt, "asphalt-2017")?.lines[0]).toMatch(/green hull/);
  });

  it("gives her real time as 12:28 in the afternoon", () => {
    expect(timesOf("heritage")[0].label).toBe("Real: 12:28 in the afternoon");
  });

  it("tells the grown-ups what happened, with no names of people", () => {
    for (const id of ["heritage", "asphalt"] as const) {
      const shown = "and nobody is ever shown hurt";
      expect(PARENT_LINES[id]).toContain(shown);
      const facts = PARENT_LINES[id].replace(shown, "");
      expect(facts).toMatch(/nobody died/);
      // Grown-ups may read "lost her steering"; still no harm or blame.
      expect(facts).not.toMatch(
        /\b(hurt|injur\w*|hospital\w*|blame\w*|fault|careless\w*)\b/i
      );
      expect(PARENT_LINES[id]).not.toMatch(PEOPLE_COUNT);
    }
  });
});
