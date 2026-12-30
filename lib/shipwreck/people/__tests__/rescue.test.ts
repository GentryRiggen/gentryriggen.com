import {
  barOf,
  RESCUE_BAR,
  rescueRealS,
  rescuersFor,
  timeOfBar,
  type RescueTime,
} from "@/lib/shipwreck/people/rescue";
import { SHIP_IDS, WRECK_IDS } from "@/lib/shipwreck/ships";
import { isAtRunEnd } from "@/lib/shipwreck/story";
import type { SimTrack } from "@/lib/shipwreck/sim/track";

/** After a night of 950 shown seconds, 80 more for the big ship. */
const AFTER: RescueTime = {
  ship: "carpathia",
  from: 940,
  to: 1020,
  clockS: 6000,
};

describe("the big ship's part of the timeline (1.84)", () => {
  it("is a fifth of the bar, and the bar goes back and forth", () => {
    expect(barOf(-5, -5, 1020, AFTER)).toBe(0);
    expect(barOf(940, -5, 1020, AFTER)).toBeCloseTo(1 - RESCUE_BAR);
    expect(barOf(1020, -5, 1020, AFTER)).toBeCloseTo(1);
    for (let f = 0; f <= 1; f += 0.05)
      expect(barOf(timeOfBar(f, -5, 1020, AFTER), -5, 1020, AFTER)).toBeCloseTo(
        f
      );
  });

  it("leaves the bar alone without one, or with one inside the run", () => {
    expect(barOf(50, 0, 100, null)).toBe(0.5);
    expect(barOf(50, 0, 100, { ...AFTER, clockS: null })).toBe(0.5);
  });

  it("moves the story's clock on, never back", () => {
    let was = 0;
    for (let t = 930; t <= 1020; t += 1) {
      const s = rescueRealS(AFTER, t);
      expect(s).toBeGreaterThanOrEqual(was);
      was = s;
    }
    expect(was).toBeCloseTo(6080);
    expect(rescueRealS({ ...AFTER, clockS: null }, 1000)).toBe(0);
  });

  it("is the end of the run", () => {
    const track = { frames: [{ t: 0 }], events: [], endT: 950 };
    const s = {
      track: track as unknown as SimTrack,
      rammerTrack: null,
      done: true,
      preview: false,
    };
    expect(isAtRunEnd({ ...s, t: 1000, rescue: AFTER })).toBe(false);
    expect(isAtRunEnd({ ...s, t: 1020, rescue: AFTER })).toBe(true);
  });

  it("has a ship for every ship where one can get in, never herself", () => {
    // Small boats fetch them in a slip, a harbour berth, a lake, the ice
    // and the shallows off a beach.
    const small = [
      "normandie",
      "arizona",
      "winterhaven",
      "endurance",
      "revenge",
      "arabia",
      "icecream",
    ];
    for (const ship of SHIP_IDS)
      for (const story of WRECK_IDS) {
        const by = rescuersFor(ship, story);
        expect(by.length > 0).toBe(!small.includes(story));
        expect(by).not.toContain(ship);
      }
    expect(rescuersFor("titanic", "titanic")[0]).toBe("carpathia");
  });
});
