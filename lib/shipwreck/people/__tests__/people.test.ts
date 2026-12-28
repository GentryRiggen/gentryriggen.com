import { PARENT_LINES, parentLineFor } from "@/components/shipwreck/parentLine";
import { recipeFor } from "@/components/shipwreck/model/shipModel";
import { hasStoryPeople } from "@/components/shipwreck/scene/StoryPeople";
import { triumphDeckLayout } from "@/components/shipwreck/scene/triumphDeckLayout";
import { BOATS_NEAR, CAMP } from "@/components/shipwreck/scene/enduranceIce";
import {
  SHIP_IDS,
  WRECK_IDS,
  defaultWreckOf,
  getShip,
  specFor,
} from "../../ships";
import type { ShipId, ShipSpec, WreckId } from "../../ships/types";
import type { PeopleMode } from "../mode";
import type { BodyPose, SimFrame, SimTrack } from "../../sim/track";
import { shipToEarth } from "../../walk/slope";
import {
  BOARD_S,
  DECK_LIMIT_DEG,
  DECK_LIMIT_M,
  RIDER_CLEAR_M,
  boatPeoplePlan,
  boatPersonAt,
  boatSeats,
  isEmptyBoat,
  showsPeople,
  tiltDeg,
  type BoatPersonState,
} from "../boatPeople";
import {
  ENDURANCE_CREW,
  campPeople,
  olympicPeople,
  staysLevel,
  tentCityPeople,
} from "../storyPeople";

const RAD = Math.PI / 180;
/** The brief's list, on its own: never add a ship to the game's by accident. */
const NEVER: readonly WreckId[] = [
  "arizona",
  "lexington",
  "fitzgerald",
  "vasa",
  "normandie",
  "elizabeth",
  "mary",
];
/** Ships whose own runs lower boats. */
const LOWER: readonly ShipId[] = [
  "titanic",
  "lusitania",
  "carpathia",
  "britannic",
  "concordia",
  "doria",
];

/** A made-up run of hers: her own boats, a list and a settling as given. */
function track(
  spec: ShipSpec,
  listDeg: (t: number) => number,
  settleM: (t: number) => number = () => 0
): SimTrack {
  const events = spec.scripted.filter((e) => e.kind === "boat-lowered");
  const end = (events[events.length - 1]?.t ?? 0) + 600;
  const frames: SimFrame[] = [];
  for (let t = 0; t <= end; t += 5) {
    const body: BodyPose = {
      part: "whole",
      x: 0,
      y: 0,
      z: -spec.draught - settleM(t),
      pitch: 0,
      roll: listDeg(t) * RAD,
      yaw: 0.4,
    };
    frames.push({
      t,
      realT: t,
      bodies: [body],
      water: [],
      waterAboardT: 0,
      trimDeg: 0,
      listDeg: listDeg(t),
      power: 1,
      groundedParts: [],
    });
  }
  return {
    frames,
    events: events as SimTrack["events"],
    outcome: "sank",
    sankAtT: end,
    brokeAtT: null,
    breakX: null,
    endT: end,
  };
}

const state = (): BoatPersonState => ({ where: "none", u: 0 });

describe("who shows people", () => {
  it.each(NEVER)("shows nobody on the %s, nor in her story", (id) => {
    for (const ship of SHIP_IDS) expect(showsPeople(ship, id)).toBe(false);
    for (const story of WRECK_IDS)
      expect(showsPeople(id as ShipId, story)).toBe(false);
    expect(hasStoryPeople(getShip(id as ShipId))).toBe(false);
    const spec = getShip(id as ShipId);
    expect(
      boatPeoplePlan(
        track(spec, () => 0),
        id as ShipId,
        id,
        recipeFor(spec).boats
      )
    ).toBeNull();
  });

  it("leaves the $1 Yacht to her own people", () => {
    expect(showsPeople("winterhaven", "winterhaven")).toBe(false);
  });

  it.each(LOWER)("shows them on the %s", (id) => {
    expect(showsPeople(id, id as WreckId)).toBe(true);
  });
});

describe.each(LOWER)("the %s's boats", (id) => {
  const spec = getShip(id);
  const { boats } = recipeFor(spec);
  const rising = track(
    spec,
    (t) => t / 200,
    (t) => t / 900
  );
  const level = track(spec, () => 1);

  it("fills every boat before it moves, and leaves nobody on deck", () => {
    for (const run of [rising, level]) {
      const plan = boatPeoplePlan(run, id, id as WreckId, boats)!;
      expect(plan.length).toBeGreaterThan(0);
      const s = state();
      const last = Math.max(...plan.map((b) => b.tb));
      for (const b of plan)
        for (let k = 0; k < 14; k += 1) {
          expect(boatPersonAt(b, k, 14, b.tb, s).where).toBe("boat");
          expect(boatPersonAt(b, k, 14, last, s).where).toBe("boat");
        }
    }
  });

  it("has nobody on a deck that leans, or near the sea", () => {
    const plan = boatPeoplePlan(rising, id, id as WreckId, boats)!;
    const s = state();
    for (const b of plan) {
      if (b.gatherT === null) continue;
      for (const f of rising.frames) {
        const on = Array.from(
          { length: 14 },
          (_, k) => boatPersonAt(b, k, 14, f.t, s).where
        ).some((w) => w === "deck" || w === "stepping");
        if (!on) continue;
        const pose = f.bodies[0];
        const boat = boats[b.index];
        expect(tiltDeg(pose.pitch, pose.roll)).toBeLessThanOrEqual(
          DECK_LIMIT_DEG
        );
        expect(
          shipToEarth(pose, [boat.x, boat.y, boat.deckZ])[2]
        ).toBeGreaterThanOrEqual(DECK_LIMIT_M);
      }
    }
  });

  it("has no deck groups at all once she leans far", () => {
    const plan = boatPeoplePlan(
      track(spec, () => DECK_LIMIT_DEG + 2),
      id,
      id as WreckId,
      boats
    )!;
    expect(plan.every((b) => b.gatherT === null)).toBe(true);
  });

  it("gives every person a seat, the rider's place kept clear", () => {
    for (const boat of boats) {
      if (isEmptyBoat(boat)) continue;
      for (const ridden of [false, true]) {
        const seats = boatSeats(boat, 14, { ridden });
        expect(seats.length).toBeGreaterThanOrEqual(4);
        for (const [i, seat] of seats.entries()) {
          expect(Math.abs(seat.x)).toBeLessThan(boat.length / 2);
          expect(Math.abs(seat.z)).toBeLessThan(boat.beam / 2);
          if (ridden)
            expect(Math.hypot(seat.x, seat.z)).toBeGreaterThan(RIDER_CLEAR_M);
          for (const other of seats.slice(i + 1))
            expect(
              Math.hypot(seat.x - other.x, seat.z - other.z)
            ).toBeGreaterThan(0.3);
        }
      }
    }
  });
});

describe("the plan", () => {
  const spec = getShip("titanic");
  const { boats } = recipeFor(spec);
  const run = track(spec, () => 1);
  const plan = boatPeoplePlan(run, "titanic", "titanic", boats)!;

  it("is the same however the moment was reached", () => {
    const again = boatPeoplePlan(run, "titanic", "titanic", boats)!;
    expect(again).toEqual(plan);
    const b = plan.find((p) => p.gatherT !== null)!;
    const at = (t: number) => ({ ...boatPersonAt(b, 3, 14, t, state()) });
    const there = at(b.boardT + 20);
    at(b.tb + 500);
    expect(at(b.boardT + 20)).toEqual(there);
  });

  it("leaves the two boats on the officers' roof empty", () => {
    const empty = boats.filter(isEmptyBoat);
    expect(empty).toHaveLength(2);
    for (const b of empty)
      expect(plan.some((p) => p.index === b.index)).toBe(false);
  });

  it("goes when the rider's boat goes, nobody left stepping in", () => {
    const e = run.events.find((o) => o.index === plan[3].index)!;
    const at = e.t - 400;
    const ridden = boatPeoplePlan(run, "titanic", "titanic", boats, {
      index: e.index!,
      at,
    })!.find((b) => b.index === e.index)!;
    expect(ridden.tb).toBe(at);
    expect(ridden.gatherT).toBeNull();
    expect(boatPersonAt(ridden, 13, 14, at, state()).where).toBe("boat");
    expect(ridden.boardT).toBe(at - BOARD_S);
  });
});

describe("the stories where everyone lived", () => {
  it("gets the Felicity Ace's crew off before the story says so", () => {
    const spec = getShip("felicity");
    const [boat] = spec.sceneBoats!;
    const run = track(spec, () => 0);
    run.frames = track(getShip("titanic"), () => 0).frames;
    const plan = boatPeoplePlan(
      run,
      "felicity",
      "felicity",
      recipeFor(spec).boats,
      null,
      spec.sceneBoats
    )!;
    expect(plan).toHaveLength(1);
    expect(plan[0].tb).toBe(boat.t);
    expect(boat.t).toBeLessThan(spec.blackout!.atT!);
    // Hers alone: no other ship is lent her lifeboat's time.
    expect(specFor("felicity", "titanic").sceneBoats).toBeUndefined();
  });

  it("has all 28 of the Endurance's crew at the camp, none too close", () => {
    const people = campPeople(CAMP, BOATS_NEAR, []);
    const camp = people.filter((p) => p.to === Infinity);
    expect(camp).toHaveLength(ENDURANCE_CREW);
    expect(people.every((p) => p.on === "ice")).toBe(true);
    for (const p of camp) expect(Math.hypot(p.x, p.z)).toBeGreaterThan(80);
  });

  it("fills Tent City, and nobody with no fire", () => {
    const people = tentCityPeople(triumphDeckLayout(getShip("triumph")).items);
    expect(people.length).toBeGreaterThan(20);
    expect(tentCityPeople([])).toHaveLength(0);
  });

  it("lines the Olympic's rails inside them, on both sides", () => {
    const people = olympicPeople(getShip("olympic"));
    expect(people.length).toBeGreaterThan(30);
    const half = getShip("olympic").beam / 2;
    for (const p of people) expect(Math.abs(p.y)).toBeLessThan(half);
    expect(people.some((p) => p.y > 0)).toBe(true);
    expect(people.some((p) => p.y < 0)).toBe(true);
  });

  it("takes them off any ship that leans or sinks", () => {
    const spec = getShip("olympic");
    const level = {
      ...track(getShip("titanic"), () => 2),
      outcome: "floated" as const,
      sankAtT: null,
    };
    expect(staysLevel(level, true, 0)).toBe(true);
    expect(staysLevel({ ...level, outcome: "sank" }, true, 0)).toBe(false);
    const leans = track(getShip("titanic"), (t) => t / 100);
    expect(staysLevel({ ...leans, outcome: "floated" }, true, 0)).toBe(false);
    expect(hasStoryPeople(spec)).toBe(true);
  });
});

describe("the grown-ups' line", () => {
  const WATER = /into the water/;
  const SAFE = /picks? up every one of them.*nobody is ever shown hurt/;

  it("says what is shown for each choice, and only the ship when nobody is", () => {
    expect(PARENT_LINES.titanic).toMatch(/shows everybody jumping/);
    expect(
      parentLineFor("titanic", "titanic", "titanic", { mode: "splash" })
    ).toMatch(/getting away in her lifeboats/);
    expect(PARENT_LINES.titanic).toMatch(SAFE);
    for (const id of SHIP_IDS) {
      const story = defaultWreckOf(id);
      const line = (mode: PeopleMode) => parentLineFor(id, id, story, { mode });
      expect(line("off")).not.toMatch(
        /game shows (people|her crew|some of her)|lifeboats, never/
      );
      expect(line("boats")).not.toMatch(WATER);
      if (story !== "olympic" && story !== "triumph" && story !== "mary")
        expect(line("splash")).toMatch(WATER);
      for (const mode of ["splash", "everyone"] as const)
        if (WATER.test(line(mode))) expect(line(mode)).toMatch(SAFE);
      // Every ship has the choice, and says so (1.86).
      expect(line("everyone")).toMatch(WATER);
    }
  });

  it("names lifeboats only in a story that lowers some", () => {
    // (The 1.77 slip: the Icon, the Legend and the Wonder always did.)
    for (const ship of ["icon", "legend", "wonder"] as const) {
      for (const mode of ["boats", "splash"] as const) {
        expect(parentLineFor(ship, ship, "poseidon", { mode })).not.toMatch(
          /lifeboats/
        );
        expect(parentLineFor(ship, ship, "titanic", { mode })).toMatch(
          /lifeboats/
        );
      }
    }
  });

  it("holds for a ship in another's story", () => {
    expect(
      parentLineFor("titanic", "arizona", "titanic", { mode: "off" })
    ).toMatch(/shows only the ship\./);
    expect(
      parentLineFor("titanic", "arizona", "titanic", { mode: "everyone" })
    ).toMatch(/That part is made up/);
    expect(
      parentLineFor("olympic", "titanic", "olympic", {
        isRam: true,
        mode: "splash",
      })
    ).toMatch(/If she tips over or sinks/);
    expect(
      parentLineFor("olympic", "titanic", "olympic", {
        isRam: true,
        mode: "boats",
      })
    ).toMatch(/shows only the ship\./);
    // Off the ships that stay up, everybody jumps for fun (1.81).
    for (const id of ["olympic", "triumph", "mary"] as const) {
      expect(PARENT_LINES[id]).toMatch(/just for fun, .*That never really/);
      expect(PARENT_LINES[id]).toMatch(SAFE);
      expect(parentLineFor(id, id, id, { mode: "splash" })).not.toMatch(WATER);
    }
    // Real history first: the Felicity Ace's crew had all left.
    expect(PARENT_LINES.felicity).toMatch(/are made up/);
  });
});
