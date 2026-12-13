import { helpFor } from "../../help";
import { specFor } from "../../ships";
import type { SimEvent } from "../../sim/events";
import type { SimFrame, SimTrack } from "../../sim/track";
import {
  FOG_SEEN_S,
  RAM_LATE_S,
  captionText,
  isShipRammerStory,
  ramEndWords,
  ramHistoryNote,
  runInCaption,
} from "../../story";
import { collisionToggles } from "../../whatIf";
import {
  RAM_SEAS,
  isRamMode,
  isRamSea,
  isRamSpec,
  ramRun,
  ramSeaOf,
  ramSeaOfChoice,
} from "../ramSpec";

/**
 * Ram mode's sea (2.0): the Hawke crash's (the default, every earlier run
 * unchanged: `ramPinned.test.ts`) or the Empress's fog on the St.
 * Lawrence. Fast lane: no sim runs here.
 */

function frame(t: number, grounded = false): SimFrame {
  return {
    t,
    realT: t,
    bodies: [{ part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }],
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: grounded ? ["whole"] : [],
  };
}

function track(
  outcome: SimTrack["outcome"],
  kinds: SimEvent["kind"][] = []
): SimTrack {
  return {
    frames: [frame(0), frame(600, kinds.includes("bow-lands"))],
    events: kinds.map((kind, k) => ({ t: 100 + k, realT: 100 + k, kind })),
    outcome,
    sankAtT: outcome === "sank" ? 480 : null,
    brokeAtT: null,
    breakX: null,
    endT: 2400,
  };
}

const FLOOR = () =>
  track("floated", ["bow-lands", "stern-lands", "floating-steady"]);
const AFLOAT = () => track("floated", ["floating-steady"]);

describe("the ram sea's choice", () => {
  it("is the Hawke's or the Empress's; anything else is the Hawke's", () => {
    expect(RAM_SEAS).toEqual(["olympic", "empress"]);
    expect(isRamSea("empress")).toBe(true);
    expect(isRamSea("titanic")).toBe(false);
    expect(ramSeaOfChoice({})).toBe("olympic");
    expect(ramSeaOfChoice({ sea: "empress" })).toBe("empress");
    expect(ramSeaOfChoice({ sea: "atlantis" as unknown as "olympic" })).toBe(
      "olympic"
    );
  });

  it("leaves the default sea's run as it was (one cache entry)", () => {
    const run = ramRun("titanic", "fitzgerald");
    expect(ramRun("titanic", "fitzgerald", { sea: "olympic" })).toBe(run);
    expect(run.target.story).toBe("olympic");
    expect(run.target.shelter?.name).toBe("Cowes Roads");
    expect(ramSeaOf(run.target)).toBe("olympic");
  });
});

describe("a ram run in the Empress's sea", () => {
  const run = ramRun("titanic", "fitzgerald", { sea: "empress" });
  const story = specFor("titanic", "empress");

  it("puts the struck ship in the Empress's story, her rammer marked", () => {
    const t = run.target;
    expect(t).not.toBe(ramRun("titanic", "fitzgerald").target);
    expect(ramRun("titanic", "fitzgerald", { sea: "empress" })).toBe(run);
    expect(t.story).toBe("empress");
    expect(t.cause).toBe("collision");
    expect(t.seaDepthM).toBe(story.seaDepthM);
    expect(t.seaDepthM).toBe(40);
    expect(t.clockStartS).toBe(story.clockStartS);
    expect(t.shelter).toBeUndefined();
    expect(t.rammer?.kind).toBe("fitzgerald");
    expect(t.rammer?.ram).toBe(true);
    expect(t.rammer?.holdS).toBeUndefined();
    expect(isRamSpec(t)).toBe(true);
    expect(ramSeaOf(t)).toBe("empress");
    // Not the Storstad's story: no Storstad toggles, no Storstad words.
    expect(isShipRammerStory(t)).toBe(false);
    expect(collisionToggles(t)).toEqual([]);
    // The story's own Storstad spec is still the Storstad crash.
    expect(isRamSpec(story)).toBe(false);
    expect(isShipRammerStory(story)).toBe(true);
  });

  it("puts the rammer in the same sea with no rammer of her own", () => {
    const r = run.rammer!;
    expect(r.story).toBe("empress");
    expect(r.seaDepthM).toBe(40);
    expect(r.rammer).toBeUndefined();
    expect(r.realNight.length).toBeGreaterThan(0);
  });

  it("works with the Empress struck, and with the Storstad either way", () => {
    const empress = ramRun("empress", "fitzgerald", { sea: "empress" });
    expect(empress.target.id).toBe("empress");
    expect(empress.target.rammer?.kind).toBe("fitzgerald");
    expect(ramSeaOf(empress.target)).toBe("empress");
    expect(isShipRammerStory(empress.target)).toBe(false);

    const real = ramRun("empress", "storstad", { sea: "empress" });
    expect(real.target.rammer?.kind).toBe("storstad");
    expect(real.target.rammer?.ram).toBe(true);
    expect(real.rammer!.id).toBe("storstad");
    expect(real.rammer!.rammer).toBeUndefined();

    const swap = ramRun("storstad", "empress", { sea: "empress" });
    expect(swap.target.id).toBe("storstad");
    expect(swap.target.story).toBe("empress");
    expect(swap.target.rammer?.kind).toBe("empress");
    expect(ramSeaOf(swap.target)).toBe("empress");
    expect(swap.rammer!.id).toBe("empress");
    expect(swap.rammer!.rammer).toBeUndefined();
  });

  it("plays the Hawke crash for HMS Hawke or her own ship, whatever the sea", () => {
    expect(isRamMode("titanic", "hawke")).toBe(false);
    const hawke = ramRun("titanic", "hawke", { sea: "empress" });
    expect(hawke.target).toBe(specFor("titanic", "olympic"));
    expect(hawke.rammer).toBeNull();
    const own = ramRun("empress", "empress", { sea: "empress" });
    expect(own.target).toBe(specFor("empress", "olympic"));
    expect(own.rammer).toBeNull();
  });
});

describe("the Empress sea's words", () => {
  const run = ramRun("titanic", "fitzgerald", { sea: "empress" });
  const t = run.target;

  it("opens in the fog, then the rammer comes out of it", () => {
    expect(runInCaption(t, 1, -(FOG_SEEN_S + 5))).toBe(
      "Thick fog lies on the river in the middle of the night. The Titanic steams on through it."
    );
    expect(runInCaption(t, 1, -(FOG_SEEN_S - 1))).toBe(
      "The Fitzgerald comes out of the fog! She steams straight at the Titanic's right side."
    );
    expect(runInCaption(t, 1, -RAM_LATE_S)).toBe(
      "Oh no! The Fitzgerald can't stop in time!"
    );
    const stopped = ramRun("titanic", "fitzgerald", {
      sea: "empress",
      stopped: true,
    }).target;
    expect(runInCaption(stopped, 1, -(FOG_SEEN_S + 5))).toMatch(
      /The Titanic has stopped to wait\.$/
    );
    // The Hawke's sea keeps its words.
    expect(runInCaption(ramRun("titanic", "fitzgerald").target, 1, -25)).toBe(
      "The Fitzgerald steams straight at the Titanic's right side."
    );
  });

  it("bumps in ram mode's words, then tells the river's", () => {
    expect(captionText({ kind: "collision" }, t)).toMatch(
      /^Bump! The Fitzgerald's bow hits her\./
    );
    expect(captionText({ kind: "bridge-under" }, t)).toBe(
      "The river reaches the bridge."
    );
    expect(
      captionText(
        { kind: "bridge-under" },
        ramRun("titanic", "fitzgerald").target
      )
    ).toBe("The sea reaches the bridge.");
  });

  it("gets the Empress night's help cards", () => {
    expect(helpFor("water", null, t).lines[0]).toMatch(/river water/);
    expect(
      helpFor("water", null, ramRun("titanic", "fitzgerald").target).lines[0]
    ).toMatch(/sea water/);
  });

  it("names the river on the end card", () => {
    const words = ramEndWords(FLOOR(), AFLOAT(), t, run.rammer!);
    const text = words.lines.join(" ");
    expect(text).toMatch(/The river there is only 40/);
    expect(text).not.toMatch(/Cowes/);
    const hawkeSea = ramRun("titanic", "fitzgerald");
    expect(
      ramEndWords(
        FLOOR(),
        AFLOAT(),
        hawkeSea.target,
        hawkeSea.rammer!
      ).lines.join(" ")
    ).toMatch(/The sea off Cowes is only 20/);
  });

  it("says what really happened instead of the Storstad", () => {
    expect(ramHistoryNote(t, run.rammer!)).toMatch(
      /^This never really happened: it was the Empress of Ireland's night in the fog with the Fitzgerald bumping into the Titanic instead of the Storstad\. What really happened: /
    );
    const empress = ramRun("empress", "fitzgerald", { sea: "empress" });
    expect(ramHistoryNote(empress.target, empress.rammer!)).toMatch(
      /with the Fitzgerald bumping into her instead of the Storstad\./
    );
    const storstad = ramRun("titanic", "storstad", { sea: "empress" });
    expect(ramHistoryNote(storstad.target, storstad.rammer!)).toMatch(
      /with the Storstad bumping into the Titanic instead of the Empress of Ireland\./
    );
    const real = ramRun("empress", "storstad", { sea: "empress" });
    expect(ramHistoryNote(real.target, real.rammer!)).toMatch(
      /^The Storstad really did bump into the Empress of Ireland that night\. This time you aimed her yourself\./
    );
    // The Hawke's sea keeps its note.
    const hawkeSea = ramRun("titanic", "fitzgerald");
    expect(ramHistoryNote(hawkeSea.target, hawkeSea.rammer!)).toMatch(
      /instead of HMS Hawke\./
    );
  });
});
