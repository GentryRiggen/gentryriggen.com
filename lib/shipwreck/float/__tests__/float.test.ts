import { SHIP_IDS, specFor } from "../../ships";
import {
  createFloat,
  FIELD_M,
  floatsInStory,
  gapM,
  RIDES,
  ridesFor,
  startHop,
  stepFloat,
  whistle,
  type FloatInput,
  type FloatState,
} from "..";

const STILL: FloatInput = { forward: 0, strafe: 0, turn: 0, tilt: 0 };

/** Points the look at ride `i` and paddles until it is in reach. */
function paddleTo(s: FloatState, i: number, seconds = 60): boolean {
  for (let t = 0; t < seconds; t += 1 / 30) {
    const me = s.rides[s.on];
    const r = s.rides[i];
    s.look = Math.atan2(-(r.z - me.z), r.x - me.x);
    stepFloat(s, { ...STILL, forward: 1 }, 1 / 30);
    if (s.near === i) return true;
  }
  return false;
}

describe("floating on the wreckage", () => {
  it.each(SHIP_IDS)(
    "%s: the player starts on something and nothing overlaps",
    (id) => {
      const kinds = ridesFor(id);
      expect(new Set(kinds).size).toBe(kinds.length);
      expect(kinds).not.toContain("boat");
      for (const look of [0, 1.3, -2.8]) {
        const s = createFloat(kinds, look);
        s.rides.forEach((a, i) =>
          s.rides
            .slice(i + 1)
            .forEach((b) => expect(gapM(a, b)).toBeGreaterThan(0.3))
        );
      }
    }
  );

  it("every piece can be paddled to and hopped onto", () => {
    const s = createFloat(ridesFor("titanic"), 0.4);
    expect(startHop(s)).toBe(false);
    for (let i = 1; i < s.rides.length; i += 1) {
      expect(paddleTo(s, i)).toBe(true);
      expect(startHop(s)).toBe(true);
      let landed = false;
      for (let k = 0; k < 60 && !landed; k += 1)
        landed = stepFloat(s, STILL, 1 / 30).landed;
      expect(landed).toBe(true);
      expect(s.on).toBe(i);
    }
    expect(s.ridden).toHaveLength(s.rides.length);
  });

  it("a whistle brings one lifeboat, which stops in reach", () => {
    const s = createFloat(ridesFor("titanic"), 0);
    expect(whistle(s)).toBe(true);
    expect(whistle(s)).toBe(false);
    let here = false;
    for (let t = 0; t < 40 && !here; t += 1 / 30)
      here = stepFloat(s, STILL, 1 / 30).boatHere;
    expect(here).toBe(true);
    stepFloat(s, STILL, 1 / 30);
    expect(s.rides[s.near].kind).toBe("boat");
    startHop(s);
    expect(RIDES[s.rides[s.on].kind].name).toBe("The lifeboat");
  });

  it("nobody drifts out of the field", () => {
    const s = createFloat(ridesFor("vasa"), 0);
    for (let t = 0; t < 120; t += 1 / 15)
      stepFloat(s, { ...STILL, forward: 1 }, 1 / 15);
    const me = s.rides[s.on];
    expect(Math.hypot(me.x, me.z)).toBeLessThanOrEqual(FIELD_M + 3);
  });

  it("not at the Arizona's memorial, in the ice or in the lake", () => {
    expect(floatsInStory(specFor("titanic", "titanic"))).toBe(true);
    expect(floatsInStory(specFor("arizona", "titanic"))).toBe(false);
    expect(floatsInStory(specFor("titanic", "arizona"))).toBe(false);
    expect(floatsInStory(specFor("endurance", "endurance"))).toBe(false);
    expect(floatsInStory(specFor("winterhaven", "winterhaven"))).toBe(false);
  });
});
