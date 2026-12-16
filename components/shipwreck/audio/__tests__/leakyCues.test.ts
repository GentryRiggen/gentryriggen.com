import { dollarPeoplePlan, peopleMoments } from "@/lib/shipwreck/leaky/people";
import { specFor } from "@/lib/shipwreck/ships";
import { leaksPluggedSpec } from "@/lib/shipwreck/ships/leaksPlugged";
import { winterhaven } from "@/lib/shipwreck/ships/winterhaven";
import { simulate } from "@/lib/shipwreck/sim/run";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { bedTargets, LAKE_LAP } from "../beds";
import { createCueScheduler, type Cue } from "../cues";
import { createLeakyCues, leakySceneCues } from "../leakyCues";

/** The $1 Yacht's morning in sounds: from her run, and no sea, no steam. */

const real = simulate(winterhaven, winterhaven.realNight, {});

/** Her whole run through the scheduler at `speed`: each cue, when. */
function hear(track: SimTrack, speed: number) {
  const out: { t: number; cue: Cue }[] = [];
  let t = -15;
  const s = createCueScheduler((cue) => out.push({ t, cue }));
  const scene = leakySceneCues(track, winterhaven);
  const step = 0.1 * speed;
  for (let k = 0; t <= track.endT; k += 1) {
    s.update(track.events, track.frames, {
      t,
      playing: true,
      speed,
      snapId: 0,
      underwater: false,
      now: 100 + k * 0.1,
      ship: "winterhaven",
      sails: true,
      scene,
    });
    expect(s.bed.steam).toBe(false);
    t += step;
  }
  return out;
}

describe("the $1 Yacht's sounds", () => {
  it("rings the till, creaks the crane, drips, splashes, gulps and burps", () => {
    const heard = hear(real, 1);
    const of = (cue: Cue) => heard.filter((h) => h.cue === cue);
    expect(heard[0].cue).toBe("chaChing");
    expect(of("craneCreak").every((h) => h.t < 0)).toBe(true);
    expect(of("craneCreak").length).toBeGreaterThanOrEqual(2);
    expect(of("drip").length).toBeGreaterThan(10);
    expect(of("bubble").length).toBeGreaterThan(10);
    // Her drips come before her glugs, and both before the last of her.
    expect(of("drip").pop()!.t).toBeLessThan(of("bubble")[0].t);
    expect(of("gulp")).toHaveLength(1);
    expect(of("gulp")[0].t).toBeCloseTo(real.sankAtT!, 0);
    expect(of("burp")[0].t).toBeGreaterThan(of("gulp")[0].t);
    // No crash, sea, whistle, rockets or boats.
    for (const cue of ["scrape", "plunge", "whistle", "rocket", "davit"])
      expect(of(cue as Cue)).toEqual([]);
  });

  it("splashes once for each jump, as it happens, at any speed", () => {
    const plan = dollarPeoplePlan(real, winterhaven);
    const splashes = peopleMoments(plan).filter((m) => m.kind === "splash");
    expect(splashes).toHaveLength(5);
    for (const speed of [1, 8]) {
      const heard = hear(real, speed)
        .filter((h) => h.cue === "splash" && h.t > 5)
        .map((h) => h.t);
      expect(heard).toHaveLength(5);
      splashes.forEach((m, i) =>
        expect(Math.abs(heard[i] - m.t)).toBeLessThanOrEqual(0.1 * speed + 0.01)
      );
    }
    // The cheer waits for all five.
    const cheer = hear(real, 1).find((h) => h.cue === "cheer")!;
    expect(cheer.t).toBeGreaterThanOrEqual(plan!.allSafeT - 0.01);
  });

  it("never floods the ear at a fast speed", () => {
    const fills = hear(real, 30).filter((h) =>
      ["drip", "bubble"].includes(h.cue)
    );
    expect(fills.length).toBeLessThan(20);
  });

  it("makes no drip with every leak plugged, and cheers at the end", () => {
    const spec = leaksPluggedSpec(winterhaven);
    const cues = leakySceneCues(simulate(spec, [], {}), spec).map((c) => c.cue);
    expect(cues).not.toContain("drip");
    expect(cues).not.toContain("splash");
    expect(cues[cues.length - 1]).toBe("cheer");
  });

  it("keeps the till and the crane hers, and other stories silent", () => {
    const guest = specFor("vasa", "winterhaven");
    const cues = leakySceneCues(simulate(guest, guest.realNight, {}), guest);
    expect(cues.some((c) => c.cue === "chaChing")).toBe(false);
    expect(cues.some((c) => c.cue === "drip")).toBe(true);
    expect(leakySceneCues(real, specFor("winterhaven", "titanic"))).toEqual([]);
  });

  it("works a run's sounds out once", () => {
    const cues = createLeakyCues();
    expect(cues(real, winterhaven)).toBe(cues(real, winterhaven));
  });

  it("hears a still lake: no engines, a little lapping", () => {
    const base = {
      steam: false,
      power: 1,
      strain: 0,
      underwater: false,
      speed: 1,
    };
    const lake = bedTargets({ ...base, ship: "winterhaven" }, true);
    const sea = bedTargets({ ...base, ship: "titanic" }, true);
    expect(lake.sea).toBeCloseTo(sea.sea * LAKE_LAP, 9);
    expect(lake.engines + lake.wind + lake.hum + lake.steam).toBe(0);
  });
});
