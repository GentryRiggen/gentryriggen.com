import { PARENT_LINES } from "@/components/shipwreck/parentLine";
import { bowStaysSpec } from "../playback";
import { ramRun } from "../ram/ramSpec";
import { empress, specFor } from "../ships";
import type { Opening, ShipSpec } from "../ships/types";
import { simulate } from "../sim/run";
import type { SimTrack } from "../sim/track";
import {
  FOG_SEEN_S,
  RAM_LATE_S,
  captionContext,
  captionText,
  collisionMoments,
  endWords,
  historyNote,
  isShipRammerStory,
  rammerName,
  runInCaption,
  sinceText,
  storyOf,
} from "../story";
import { bowStaysOpenings } from "../whatIf";

/**
 * The Empress of Ireland's words (spec R14): an accident in fog, nobody
 * hurt, no numbers of people; the rammer's name in every collision word
 * (ram mode means a ram run only).
 */

/** Words for people, harm or attacks (the Arizona's list). */
const UNKIND =
  /\b(die[ds]?|dying|dead|deaths?|kill\w*|drown\w*|scream\w*|people|passengers?|crew|sailors?|men|children|victims?|bodies|lives|lost|trapped|panic\w*|hurt|injured|enemy|attack\w*)\b/i;
/** Her loss of life, never in a child's words. */
const TOLL = /1,0[0-9]{2}|1012|1,012/;

function kind(text: string | null) {
  if (text === null) return;
  expect(text).not.toMatch(UNKIND);
  expect(text).not.toMatch(TOLL);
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

const real = simulate(empress, empress.realNight);
const staysSpec = bowStaysSpec(empress);
const staysOpenings = bowStaysOpenings(empress.realNight);
const stays = simulate(staysSpec, staysOpenings);
const swap = specFor("storstad", "empress");
const swapped = simulate(swap, swap.realNight);

describe("the Empress's story words", () => {
  it("names the Storstad, at night", () => {
    const s = storyOf(empress);
    expect(s.cause).toBe("the Storstad");
    expect(s.justHit).toBe("Just hit by the Storstad");
    expect(s.period).toBe("night");
    expect(s.realLabel).toBe("The real night");
    expect(sinceText(600, empress)).toMatch(/after the Storstad/);
    expect(rammerName(empress)).toBe("the Storstad");
    expect(isShipRammerStory(empress)).toBe(true);
  });

  it("runs in through the fog to a ship that can't stop", () => {
    const at = (t: number) => runInCaption(empress, 1, t);
    expect(at(-60)).toMatch(/fog/i);
    expect(at(-60)).toMatch(/stopped/);
    expect(at(-FOG_SEEN_S + 1)).toMatch(/coal ship, the Storstad/);
    expect(at(-FOG_SEEN_S + 1)).toMatch(/right side/);
    expect(at(-RAM_LATE_S + 1)).toBe("The Storstad can't stop in time!");
    for (const t of [-60, -10, -1]) kind(at(t));
  });

  it("captions her real night kindly, in the order it happens", () => {
    const words = captionsOf(real, empress, empress.realNight);
    for (const w of words) kind(w);
    expect(words[0]).toMatch(/Storstad's bow crashes into her right side/);
    expect(words[0]).toMatch(/between her funnels/);
    expect(words[0]).toMatch(/two big rooms/);
    const backs = words.findIndex((w) => /backs away into the fog/.test(w));
    const leans = words.findIndex((w) => /leans over to her right/.test(w));
    const side = words.findIndex((w) => /onto her right side/.test(w));
    expect(backs).toBe(1);
    expect(leans).toBeGreaterThan(backs);
    expect(side).toBeGreaterThan(leans);
    expect(words[words.length - 1]).toMatch(/on her side on the river bed/);
  });

  it("has the backing out, the lean and the roll as moments", () => {
    const kinds = collisionMoments(real, empress, empress.realNight).map(
      (m) => m.kind
    );
    expect(kinds).toEqual(["backs-out", "leaning", "on-her-side"]);
    // No hole: nothing to back out of.
    expect(
      collisionMoments(real, empress, []).map((m) => m.kind)
    ).not.toContain("backs-out");
    // Another story: none.
    expect(collisionMoments(real, specFor("empress", "olympic"))).toEqual([]);
  });

  it("ends her real night with the time, the river bed and why", () => {
    const end = endWords(real, empress, empress.realNight.length, {
      realSpot: true,
    });
    expect(end.outcome).toBe("sank");
    expect(end.title).toMatch(/^Empress of Ireland sank at \d:\d\d AM$/);
    expect(end.lines[0]).toMatch(/minutes after the Storstad hit her/);
    expect(end.lines[0]).toMatch(/on her side on the river bed, 40\sm/);
    expect(end.lines.join(" ")).toMatch(/portholes/);
    for (const l of [end.title, ...end.lines]) kind(l);
  });

  it("keeps the Storstad's bow in the hole when she stays in", () => {
    const words = captionsOf(stays, staysSpec, staysOpenings);
    expect(words[0]).toMatch(/stays in the hole, like a plug/);
    expect(words.join(" ")).not.toMatch(/backs away/);
    expect(stays.sankAtT ?? Infinity).toBeGreaterThan(real.sankAtT ?? 0);
    const end = endWords(stays, staysSpec, staysOpenings.length, {
      bowStays: true,
    });
    expect(end.lines.join(" ")).toMatch(/bow kept in the hole/);
    expect(end.lines.join(" ")).toMatch(/real night she sank in about 14/);
    for (const l of [end.title, ...end.lines]) kind(l);
  });

  it("tells what really happened: an accident, the Storstad afloat", () => {
    const note = historyNote(empress);
    expect(note).toMatch(/accident in thick fog/);
    expect(note).toMatch(/Storstad.*stayed afloat/);
    expect(note).toMatch(/divers visit her today/);
    kind(note);
  });
});

describe("the Storstad struck instead (the swap, R9)", () => {
  it("names the Empress as the ship that hits her", () => {
    expect(rammerName(swap)).toBe("the Empress of Ireland");
    expect(storyOf(swap).cause).toBe("the Empress of Ireland");
    expect(runInCaption(swap, 1, -60)).toMatch(/The Storstad has stopped/);
    const words = captionsOf(swapped, swap, swap.realNight);
    expect(words[0]).toMatch(/Empress of Ireland's bow crashes/);
    // One funnel: never "between her funnels".
    expect(words[0]).not.toMatch(/funnels/);
    for (const w of words) kind(w);
  });

  it("says it was the other way round in real life", () => {
    const end = endWords(swapped, swap, swap.realNight.length);
    expect(end.lines.join(" ")).toMatch(
      /real life it was the Storstad's bow that hit the Empress of Ireland/
    );
    expect(historyNote(swap)).toMatch(/^This never really happened/);
    for (const l of [end.title, ...end.lines, historyNote(swap)]) kind(l);
  });
});

describe("every collision word takes the rammer's name", () => {
  it("names the Storstad in another ship's crash with her", () => {
    const titanic = specFor("titanic", "empress");
    expect(storyOf(titanic).cause).toBe("the Storstad");
    expect(runInCaption(titanic, 1, -60)).toMatch(/The Titanic has stopped/);
    expect(captionText({ kind: "collision", index: 0 }, titanic, {})).toMatch(
      /^Bump! The Storstad's bow/
    );
  });

  it("keeps HMS Hawke for the Empress in the Olympic's afternoon", () => {
    const olympic = specFor("empress", "olympic");
    expect(storyOf(olympic).cause).toBe("HMS Hawke");
    expect(storyOf(olympic).period).toBe("afternoon");
    expect(isShipRammerStory(olympic)).toBe(false);
  });

  it("names ram mode's rammer, the Storstad or the Empress", () => {
    for (const [rammer, name] of [
      ["storstad", "The Storstad"],
      ["empress", "The Empress of Ireland"],
    ] as const) {
      const { target } = ramRun("titanic", rammer);
      expect(isShipRammerStory(target)).toBe(false);
      expect(runInCaption(target, 1, -RAM_LATE_S + 1)).toBe(
        `Oh no! ${name} can't stop in time!`
      );
      expect(captionText({ kind: "collision", index: 0 }, target, {})).toMatch(
        new RegExp(`^Bump! ${name}'s bow hits her`)
      );
    }
  });
});

describe("the parent lines", () => {
  it("say what happened and what the game shows", () => {
    expect(PARENT_LINES.empress).toMatch(/1,012 people died/);
    for (const id of ["storstad", "empress"] as const)
      expect(PARENT_LINES[id]).toMatch(
        /a big ship comes and picks up every one of them.*nobody is ever shown hurt/
      );
  });
});
