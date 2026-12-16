import { ramRun } from "../ram/ramSpec";
import { getShip, specFor } from "../ships";
import type { SimEvent } from "../sim/events";
import type { SimFrame, SimTrack } from "../sim/track";
import {
  RAM_LATE_S,
  captionText,
  endWords,
  ramEndWords,
  ramFate,
  ramHistoryNote,
  ramOutcomeOf,
  ramSank,
  runEndT,
  runInCaption,
  storyEndT,
} from "../story";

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
  kinds: SimEvent["kind"][] = [],
  extra: Partial<SimTrack> = {}
): SimTrack {
  return {
    frames: [frame(0), frame(600, kinds.includes("bow-lands"))],
    events: kinds.map((kind, k) => ({ t: 100 + k, realT: 100 + k, kind })),
    outcome,
    sankAtT: outcome === "sank" ? 480 : null,
    brokeAtT: null,
    breakX: null,
    endT: 2400,
    ...extra,
  };
}

const SANK = () => track("sank", ["bow-under", "stern-under"]);
const FLOOR = () =>
  track("floated", ["bow-lands", "stern-lands", "floating-steady"]);
const AFLOAT = () => track("floated", ["floating-steady", "sheltered"]);

describe("ramFate (R18: sank from the track, not the shelter rule)", () => {
  it("reads each track's fate", () => {
    expect(ramFate(SANK())).toBe("sank");
    expect(ramFate(FLOOR())).toBe("floor");
    expect(ramFate(AFLOAT())).toBe("afloat");
    // Broken on the floor at the shelter: sunk.
    expect(ramFate(track("floated", [], { brokeAtT: 300 }))).toBe("floor");
    // One end down and under: sunk; one end only touching: afloat.
    expect(ramFate(track("floated", ["bow-lands", "bow-under"]))).toBe("floor");
    expect(ramFate(track("floated", ["stern-lands"]))).toBe("afloat");
    expect(ramSank("floor")).toBe(true);
    expect(ramSank("sank")).toBe(true);
    expect(ramSank("afloat")).toBe(false);
  });
});

/** Floated at the shelter, but rolled to `deg` (the Heritage struck by a
 *  liner: keel up on her tall upperworks). */
const ROLLED = (deg: number) => {
  const t = AFLOAT();
  return {
    ...t,
    frames: [frame(0), { ...frame(600), listDeg: deg }],
  };
};

describe("ramFate: rolled past 90° is capsized, not afloat (1.39)", () => {
  it("reads her end past 90° as capsized, either way and keel up", () => {
    expect(ramFate(ROLLED(95))).toBe("capsized");
    expect(ramFate(ROLLED(-110))).toBe("capsized");
    expect(ramFate(ROLLED(178))).toBe("capsized");
    // On her side but not past it, and listing: still afloat.
    expect(ramFate(ROLLED(85))).toBe("afloat");
    expect(ramFate(ROLLED(-45))).toBe("afloat");
    expect(ramSank("capsized")).toBe(true);
  });

  it("records it as capsized and says she turned over", () => {
    const run = ramRun("heritage", "titanic");
    expect(ramOutcomeOf(ROLLED(150))).toBe("capsized");
    const w = ramEndWords(ROLLED(150), AFLOAT(), run.target, run.rammer!);
    expect(w.outcome).toBe("capsized");
    expect(w.title).toBe("The Heritage turned over");
    expect(w.lines[0]).toMatch(/rolled right over/);
    expect(w.lines[0]).not.toMatch(/floated on/);
    // Both down, one turned over and one sunk.
    expect(
      ramEndWords(ROLLED(150), SANK(), run.target, run.rammer!).title
    ).toBe("The Heritage turned over, and the Titanic sank");
  });
});

/** Floated when the run ended, her water still rising (no shelter). */
const FILLING = () => track("floated", [], { stillFilling: true });

describe("ramFate: still filling at the end is not afloat", () => {
  it("reads a struck ship still taking water at the end as filling", () => {
    expect(ramFate(FILLING())).toBe("filling");
    // Not sunk (she has not gone down), but not safe either.
    expect(ramSank("filling")).toBe(false);
    // Lost anyway: the floor and a capsize still come first.
    expect(
      ramFate(
        track("floated", ["bow-lands", "stern-lands"], { stillFilling: true })
      )
    ).toBe("floor");
    expect(ramFate({ ...ROLLED(150), stillFilling: true })).toBe("capsized");
  });

  it("never says she stayed afloat while she was still filling", () => {
    const run = ramRun("lusitania", "titanic", { stopped: true });
    const both = ramEndWords(FILLING(), AFLOAT(), run.target, run.rammer!);
    expect(both.title).toBe("The Lusitania was still filling with water");
    expect(both.title).not.toMatch(/stayed afloat/);
    expect(both.lines[0]).toMatch(/still pouring into the Lusitania/);
    expect(both.lines[0]).not.toMatch(/floated on/);
    // She was still afloat when the run ended: the sim's ending.
    expect(both.outcome).toBe("floated");
    const rammerSank = ramEndWords(FILLING(), SANK(), run.target, run.rammer!);
    expect(rammerSank.title).toBe(
      "The Titanic sank, and the Lusitania was still filling with water"
    );
    // A steady struck ship keeps 2.0's words.
    expect(ramEndWords(AFLOAT(), AFLOAT(), run.target, run.rammer!).title).toBe(
      "Both ships stayed afloat!"
    );
  });
});

describe("ramOutcomeOf (the ending a ram run records)", () => {
  it("records a struck ship on the floor as sunk, or broken in two", () => {
    expect(ramOutcomeOf(FLOOR())).toBe("sank");
    expect(ramOutcomeOf(track("floated", [], { brokeAtT: 300 }))).toBe(
      "broke-in-two"
    );
  });

  it("keeps every other ending the sim's", () => {
    expect(ramOutcomeOf(AFLOAT())).toBe("floated");
    expect(ramOutcomeOf(SANK())).toBe("sank");
    expect(ramOutcomeOf(SANK())).toBe(
      endWords(SANK(), getShip("olympic"), 2).outcome
    );
    expect(ramOutcomeOf(track("sank", [], { brokeAtT: 100 }))).toBe(
      "broke-in-two"
    );
  });
});

describe("runEndT (R19: the later of the two ships' ends)", () => {
  const sankAt = (t: number) => ({
    ...track("sank", ["stern-under"]),
    frames: [frame(0), frame(t)],
  });

  it("is hers alone outside a ram run, and null until done", () => {
    expect(runEndT(SANK(), null, true)).toBe(storyEndT(SANK(), true));
    expect(runEndT(SANK(), SANK(), false)).toBeNull();
  });

  it("waits for a rammer that sinks after her", () => {
    expect(runEndT(sankAt(600), sankAt(1500), true)).toBe(1500);
    expect(runEndT(sankAt(1500), sankAt(600), true)).toBe(1500);
  });
});

describe("ram mode's end card (R18)", () => {
  const run = ramRun("titanic", "fitzgerald");
  const words = (t: SimTrack, r: SimTrack) =>
    ramEndWords(t, r, run.target, run.rammer!);

  it("says both sank", () => {
    const w = words(SANK(), FLOOR());
    expect(w.title).toBe("Both ships sank");
    expect(w.outcome).toBe("sank");
    expect(w.lines.join(" ")).toMatch(/Titanic sank .* after the Fitzgerald/);
    expect(w.lines.join(" ")).toMatch(/settled onto the bottom too/);
  });

  it("says only the struck ship sank, the floor counting as sunk", () => {
    const w = words(FLOOR(), AFLOAT());
    expect(w.title).toBe("The Titanic sank");
    // Sunk on the floor: "Look at the wreck", and no `floated` ending.
    expect(w.outcome).toBe("sank");
    expect(w.lines[0]).toMatch(/settled onto the bottom/);
    expect(w.lines[0]).toMatch(/only 20/);
    expect(w.lines[1]).toMatch(/Fitzgerald's front .* floated on/);
  });

  it("says only the rammer sank", () => {
    const w = words(AFLOAT(), SANK());
    expect(w.title).toBe("The Fitzgerald sank, the Titanic stayed afloat");
    expect(w.lines[1]).toBe(
      "The Fitzgerald's crumpled front filled with water, and she sank."
    );
  });

  it("says both stayed afloat, an accident with nobody hurt", () => {
    const w = words(AFLOAT(), AFLOAT());
    expect(w.title).toBe("Both ships stayed afloat!");
    expect(w.lines).toContain("It was an accident, and nobody was hurt.");
    expect(w.lines.join(" ")).not.toMatch(/attack/i);
  });

  it("names the Poseidon as made up, rammer or rammed", () => {
    const p = ramRun("poseidon", "titanic");
    const w = ramEndWords(AFLOAT(), AFLOAT(), p.target, p.rammer!);
    expect(w.lines).toContain("The Poseidon is a made-up ship from a film.");
    const q = ramRun("titanic", "poseidon");
    expect(
      ramEndWords(AFLOAT(), AFLOAT(), q.target, q.rammer!).lines
    ).toContain("The Poseidon is a made-up ship from a film.");
  });

  it("says the Icon of the Seas has never sunk, rammer or rammed", () => {
    const never =
      "The real Icon of the Seas has never sunk: she is sailing today. This was pretend.";
    const p = ramRun("icon", "titanic");
    expect(ramEndWords(SANK(), AFLOAT(), p.target, p.rammer!).lines).toContain(
      never
    );
    const q = ramRun("titanic", "icon");
    expect(
      ramEndWords(AFLOAT(), AFLOAT(), q.target, q.rammer!).lines
    ).toContain(never);
    const r = ramRun("titanic", "fitzgerald");
    expect(
      ramEndWords(AFLOAT(), AFLOAT(), r.target, r.rammer!).lines.join(" ")
    ).not.toMatch(/sailing today/);
  });

  it("says the wall behind her bow held only when her crush opened one room", () => {
    const rooms = (r: ReturnType<typeof ramRun>) =>
      new Set(r.rammer!.realNight.map((o) => o.compartmentId)).size;
    // The Fitzgerald's short crush into the Titanic: her fore peak only.
    expect(rooms(run)).toBe(1);
    expect(words(AFLOAT(), AFLOAT()).lines[1]).toMatch(
      /the wall behind it held/
    );
    // The Titanic's long crush into the Fitzgerald opens several.
    const long = ramRun("fitzgerald", "titanic");
    expect(rooms(long)).toBeGreaterThan(1);
    const w = ramEndWords(AFLOAT(), AFLOAT(), long.target, long.rammer!);
    expect(w.lines[1]).toBe(
      "The Titanic's front was crumpled and took in water, but she floated on."
    );
  });

  it("says a hole above the water let none in", () => {
    // The Concordia's flared bow into the Titanic's overhanging stern: the
    // hole is all in her counter, over her waterline.
    const c = ramRun("titanic", "concordia", { hitCompartmentId: "aft-peak" });
    const w = ramEndWords(AFLOAT(), AFLOAT(), c.target, c.rammer!);
    expect(w.lines[0]).toBe(
      "The hole in her side was above the water, so she floated on."
    );
  });

  it("history: it never happened, then the Olympic's afternoon", () => {
    expect(ramHistoryNote(run.target, run.rammer!)).toMatch(
      /^This never really happened: it was the Olympic's afternoon with the Fitzgerald bumping into the Titanic instead of HMS Hawke\. What really happened: nobody was hurt/
    );
    const o = ramRun("olympic", "carpathia");
    expect(ramHistoryNote(o.target, o.rammer!)).toMatch(
      /the Carpathia bumping into her instead/
    );
  });

  it("leaves the Hawke crash's own words alone", () => {
    const olympic = getShip("olympic");
    expect(endWords(AFLOAT(), olympic, 2, { realSpot: true }).title).toBe(
      "She made it home!"
    );
  });
});

describe("ram mode's captions (R18)", () => {
  it("runs in straight at her side, then can't stop in time", () => {
    const run = ramRun("titanic", "fitzgerald");
    expect(runInCaption(run.target, 1, -25)).toBe(
      "The Fitzgerald steams straight at the Titanic's right side."
    );
    expect(runInCaption(run.target, 1, -RAM_LATE_S + 1)).toBe(
      "Oh no! The Fitzgerald can't stop in time!"
    );
    const port = ramRun("titanic", "fitzgerald", { side: "port" });
    expect(runInCaption(port.target, 1, -25)).toMatch(/left side\.$/);
    const stopped = ramRun("titanic", "fitzgerald", { stopped: true });
    expect(runInCaption(stopped.target, 1, -25)).toBe(
      "The Titanic has stopped. The Fitzgerald steams straight at her right side."
    );
  });

  it("names a made-up ship in the first caption", () => {
    const run = ramRun("titanic", "poseidon");
    expect(runInCaption(run.target, 1, -25)).toBe(
      "The Poseidon steams straight at the Titanic's right side. The Poseidon is a made-up ship from a film."
    );
  });

  it("bumps, then says what floods", () => {
    const run = ramRun("titanic", "fitzgerald");
    expect(captionText({ kind: "collision" }, run.target)).toMatch(
      /^Bump! The Fitzgerald's bow hits her\. Water comes into (two|three|four) rooms\.$/
    );
    const high = ramRun("titanic", "concordia", {
      hitCompartmentId: "aft-peak",
    });
    expect(captionText({ kind: "collision" }, high.target)).toBe(
      "Bump! The Concordia's bow hits her. The hole is high up, above the water, so no water comes in."
    );
    expect(
      captionText({ kind: "collision" }, run.target, { openings: [] })
    ).toBe("Bump! The Fitzgerald's bow hits her. It only dents her side.");
  });

  it("keeps the Hawke's words for HMS Hawke", () => {
    const story = specFor("titanic", "olympic");
    expect(runInCaption(story, 1, -100)).toMatch(/HMS Hawke beside her/);
    expect(captionText({ kind: "collision" }, story)).toMatch(
      /^The navy ship HMS Hawke/
    );
  });
});

describe("the $1 Yacht in ram mode (her R9)", () => {
  const wordsOf = (t: SimTrack, run: ReturnType<typeof ramRun>) => {
    const w = ramEndWords(t, AFLOAT(), run.target, run.rammer!);
    return { title: w.title, text: w.lines.join(" ") };
  };

  it("is holed by a liner, whose bow takes no harm", () => {
    const run = ramRun("winterhaven", "titanic");
    expect(captionText({ kind: "collision" }, run.target)).toMatch(
      /^BONK! The Titanic did not even notice\./
    );
    const { title, text } = wordsOf(SANK(), run);
    expect(title).toBe("BONK! The $1 Yacht sank");
    expect(text).toMatch(/Total damage: \$1\.00/);
    expect(text).toMatch(/nobody was hurt/);
    expect(run.rammer!.realNight).toEqual([]);
  });

  it("is cracked over the water, or only pushed, by a smaller or slower one", () => {
    const slow = ramRun("winterhaven", "titanic", { speed: "slow" });
    expect(captionText({ kind: "collision" }, slow.target)).toMatch(
      /only over the water/
    );
    expect(wordsOf(AFLOAT(), slow).text).toMatch(/crack in her side/);
    const vasa = ramRun("winterhaven", "vasa");
    expect(captionText({ kind: "collision" }, vasa.target)).toMatch(
      /a little push/
    );
    expect(wordsOf(AFLOAT(), vasa).text).toMatch(/only pushed along/);
  });

  it("bounces off a big ship", () => {
    const run = ramRun("titanic", "winterhaven");
    expect(captionText({ kind: "collision" }, run.target)).toBe(
      "Bonk! The $1 Yacht bounces off. The Titanic did not feel a thing."
    );
    expect(wordsOf(AFLOAT(), run).text).toMatch(/like a bath toy/);
  });
});
