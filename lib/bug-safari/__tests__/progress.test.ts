import {
  ALL_BUGS,
  BUG_IDS,
  BUGS,
  HIDEOUTS,
  PLACE_IDS,
  PLACES,
  bugsIn,
  trickBugs,
} from "../bugs";
import { RARES } from "../rare";
import { READY_TRICKS, TRICKS } from "../tricks";
import { BABIES } from "../babies";
import {
  callFor,
  helperTitle,
  helpsIn,
  LAND_RESCUES,
  RESCUE_COUNT,
  RESCUE_PLACES,
  RESCUE_WORDS,
  WATER_RESCUES,
} from "../helps";
import {
  isOpen,
  joinProgress,
  kindsMet,
  meet,
  newProgress,
  RANKS,
  rankFor,
  starsOf,
  type Progress,
} from "../progress";

const met = (count: number): Progress =>
  BUG_IDS.slice(0, count).reduce(
    (p, id) => meet(p, id).progress,
    newProgress()
  );

describe("the bugs", () => {
  it("puts somebody in every place", () => {
    for (const place of PLACE_IDS)
      expect(bugsIn(place).length).toBeGreaterThanOrEqual(5);
  });

  it("leaves nobody out who can be found, and nobody in who can't", () => {
    const places = PLACE_IDS.flatMap(bugsIn);
    expect(places.length + trickBugs().length).toBe(ALL_BUGS.length);
    for (const bug of trickBugs()) {
      expect(READY_TRICKS).toContain(bug.trick);
      expect(TRICKS[bug.trick!].bugs).toContain(bug.id);
    }
  });

  it("has a second hint for everybody who sits still and hides", () => {
    for (const bug of ALL_BUGS) {
      if (bug.way !== "perch") continue;
      const hint = HIDEOUTS[bug.id] ?? "";
      expect(hint).not.toBe("");
      expect(hint.length).toBeLessThanOrEqual(120);
    }
  });

  it("keeps what is read aloud short", () => {
    for (const bug of Object.values(BUGS)) {
      for (const text of [
        bug.clue,
        bug.outside,
        ...bug.secrets,
        ...bug.spots.map((s) => s.text),
      ]) {
        expect(text.length).toBeLessThanOrEqual(120);
      }
      expect(bug.spots).toHaveLength(3);
    }
  });
});

it("keeps the tricks' words short, and opens them with bugs that are there", () => {
  let last = 0;
  for (const id of READY_TRICKS) {
    const { hello, real, bugs, opensAt } = TRICKS[id];
    expect(hello.length).toBeLessThanOrEqual(120);
    expect(real.length).toBeLessThanOrEqual(120);
    expect(bugs.length).toBeGreaterThan(0);
    expect(opensAt).toBeGreaterThan(last);
    expect(opensAt).toBeLessThanOrEqual(30);
    last = opensAt;
  }
});

it("keeps the rare colours' words short", () => {
  for (const { text } of Object.values(RARES))
    expect(text.length).toBeLessThanOrEqual(120);
});

it("keeps the babies' and the rescues' words short too", () => {
  for (const text of [
    ...Object.values(BABIES).flatMap((baby) => [
      ...Object.values(baby.words),
      baby.ready,
      ...baby.eating,
      ...baby.waiting,
    ]),
    ...[...LAND_RESCUES, ...WATER_RESCUES].flatMap((help) => [
      help.ask,
      help.thanks,
    ]),
    ...Object.values(RESCUE_WORDS).flatMap((words) => [
      words.hello,
      words.done,
    ]),
  ])
    expect(text.length).toBeLessThanOrEqual(120);
});

describe("places", () => {
  it("opens each one with bugs from the places before it", () => {
    let there = 0;
    for (const id of PLACE_IDS) {
      expect(PLACES[id].opensAt).toBeLessThanOrEqual(there);
      there += bugsIn(id).length;
    }
  });

  it("says when one opens, once", () => {
    expect(meet(newProgress(), "ladybug").place).toBe("beach");
    const two: Progress = { ...met(2), seenPlaces: ["meadow", "beach"] };
    expect(isOpen(two, "pond")).toBe(false);
    const third = meet(two, BUG_IDS[2]);
    expect(third.place).toBe("pond");
    expect(isOpen(third.progress, "pond")).toBe(true);
    const seen: Progress = {
      ...third.progress,
      seenPlaces: ["meadow", "beach", "pond"],
    };
    expect(meet(seen, BUG_IDS[3]).place).toBeNull();
  });
});

describe("meeting a bug", () => {
  it("teaches three secrets, then no more", () => {
    let p = newProgress();
    const secrets = [];
    for (let i = 0; i < 4; i += 1) {
      const m = meet(p, "snail");
      secrets.push(m.secret);
      expect(m.isNew).toBe(i === 0);
      p = m.progress;
    }
    expect(secrets).toEqual([0, 1, 2, null]);
    expect(starsOf(p, "snail")).toBe(3);
    expect(kindsMet(p)).toBe(1);
  });

  it("gives a rank when it is reached, up to Champion", () => {
    expect(meet(newProgress(), "snail").rank?.name).toBe("Bug Spotter");
    expect(meet(met(1), BUG_IDS[1]).rank).toBeNull();
    expect(meet(met(4), BUG_IDS[4]).rank?.name).toBe("Bug Scout");
    expect(rankFor(26).name).toBe("Bug Professor");
    expect(rankFor(30).name).toBe("Bug Champion");
    expect(rankFor(BUG_IDS.length)).toBe(RANKS[RANKS.length - 1]);
    expect(RANKS[RANKS.length - 1].at).toBeLessThanOrEqual(ALL_BUGS.length);
  });
});

it("joins two saves without losing a bug", () => {
  const a: Progress = { ...met(2), name: "", raised: 1 };
  const b: Progress = {
    ...newProgress(),
    name: "Sam",
    met: { ladybug: 5, snail: 1 },
    helped: { flip: 2 },
  };
  const joined = joinProgress(a, b);
  expect(joined.met).toEqual({ ladybug: 5, monarch: 1, snail: 1 });
  expect(joined).toMatchObject({ name: "Sam", raised: 1, helped: { flip: 2 } });
});

it("puts every rescue somewhere", () => {
  for (const help of [...LAND_RESCUES, ...WATER_RESCUES]) {
    expect(help.places.length).toBeGreaterThan(0);
  }
});

describe("calls for help", () => {
  it("has five in trouble everywhere a call comes from, each only once", () => {
    for (const place of RESCUE_PLACES) {
      const call = callFor(place).map((help) => help.bug);
      expect(new Set(call).size).toBe(RESCUE_COUNT);
    }
  });

  it("has somebody in trouble in every place", () => {
    for (const place of PLACE_IDS)
      expect(helpsIn(place).length).toBeGreaterThan(0);
  });

  it("sends others the next time, where there are others", () => {
    const first = callFor("pond").map((help) => help.bug);
    const second = callFor("pond", first).map((help) => help.bug);
    expect(second.filter((bug) => first.includes(bug))).toEqual([]);
  });

  it("gives a title for being kind", () => {
    expect(helperTitle(0)).toBeNull();
    expect(helperTitle(9)?.name).toBe("Kind Helper");
    expect(helperTitle(25)?.name).toBe("Rescue Ranger");
  });
});
