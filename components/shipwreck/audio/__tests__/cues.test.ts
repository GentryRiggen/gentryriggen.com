import type { SimEvent, SimEventKind } from "@/lib/shipwreck/sim/events";
import type { StormSpec } from "@/lib/shipwreck/ships/types";
import type { SimFrame } from "@/lib/shipwreck/sim/track";
import { ARIZONA_BOMB } from "@/lib/shipwreck/ships/arizona";
import { TRIUMPH_TIMES } from "@/lib/shipwreck/ships/triumph";
import { FELICITY_TIMES } from "@/lib/shipwreck/ships/felicity";
import { ENDURANCE_TIMES } from "@/lib/shipwreck/ships/endurance";
import { DORIA_TIMES } from "@/lib/shipwreck/ships/doria";
import { mary } from "@/lib/shipwreck/ships/mary";
import { LEXINGTON_TIMES } from "@/lib/shipwreck/ships/lexington";
import { specFor } from "@/lib/shipwreck/ships";
import { stageStory } from "@/lib/shipwreck/playback";
import { VASA_GUSTS } from "@/lib/shipwreck/ships/vasa";
import { SALUTE_T } from "@/components/shipwreck/scene/vasaMoments";
import { simulate } from "@/lib/shipwreck/sim/run";
import { ENDURANCE_SCENE_CUES } from "@/components/shipwreck/scene/enduranceIce";
import {
  ARIZONA_EVENT_CUES,
  BRITANNIC_EVENT_CUES,
  CARPATHIA_EVENT_CUES,
  CARPATHIA_GULL_RARITY,
  CUE_GAP_S,
  DORIA_CUES,
  DORIA_EVENT_CUES,
  EVENT_CUES,
  LUSITANIA_EVENT_CUES,
  FITZGERALD_EVENT_CUES,
  OLYMPIC_EVENT_CUES,
  EMPRESS_EVENT_CUES,
  HERITAGE_EVENT_CUES,
  MARY_EVENT_CUES,
  windAt,
  eventCuesFor,
  vasaGustWind,
  vasaSceneCues,
  VASA_EVENT_CUES,
  createCueScheduler,
  frameNear,
  lexingtonFireBed,
  LIST_CREAK_FROM_DEG,
  LIST_CREAK_FULL_DEG,
  LIST_CREAK_SHIPS,
  NORMANDIE_EVENT_CUES,
  TRIUMPH_CUES,
  INSIDE_CREAK_FROM_DEG,
  INSIDE_CREAK_MIN_S,
  INSIDE_CREAK_SPREAD_S,
  type Cue,
  type CueInput,
} from "../cues";

function ev(t: number, kind: SimEventKind): SimEvent {
  return { t, realT: t, kind };
}
function frame(t: number, trimDeg: number, power = 1): SimFrame {
  return { t, trimDeg, power } as SimFrame;
}
function input(over: Partial<CueInput>): CueInput {
  return {
    t: 0,
    playing: true,
    speed: 1,
    snapId: 0,
    underwater: false,
    now: 100,
    ...over,
  };
}

function setup(events: SimEvent[], frames: SimFrame[] = [frame(0, 0)]) {
  const played: Cue[] = [];
  const s = createCueScheduler((cue) => played.push(cue));
  const run = (over: Partial<CueInput>) =>
    s.update(events, frames, input(over));
  return { s, played, run };
}

describe("event to cue", () => {
  it("gives the Arizona the planes, the bomb's whistle and the boom", () => {
    expect(eventCuesFor("arizona")).toBe(ARIZONA_EVENT_CUES);
    expect(ARIZONA_EVENT_CUES.collision).toBe("planes");
    expect(ARIZONA_EVENT_CUES["torpedo-hit"]).toBe("bombFall");
    expect(ARIZONA_EVENT_CUES.explosion).toBe("boom");
    expect(ARIZONA_EVENT_CUES.rocket).toBeUndefined();
  });

  it("sounds each later formation and near miss as the Arizona's time passes them", () => {
    const played: Cue[] = [];
    const s = createCueScheduler((cue) => played.push(cue));
    const frames = [frame(0, 0)];
    const events: SimEvent[] = [];
    // Playing at x1, a step a second (a big jump is a seek: silent).
    for (let t = 0; t <= 640; t += 1)
      s.update(events, frames, input({ t, now: 100 + t, ship: "arizona" }));
    expect(played).toContain("planes");
    expect(played).toContain("bombFall");
    expect(ARIZONA_BOMB.passes.length).toBeGreaterThan(1);
  });

  it("plays the Carnival Triumph's glug, horns, twang and applause at her times", () => {
    const played: Cue[] = [];
    const s = createCueScheduler((cue) => played.push(cue));
    const frames = [frame(0, 0)];
    const events: SimEvent[] = [];
    const fire: number[] = [];
    // Playing at x1, a step a second (a big jump is a seek: silent).
    for (let t = 0; t <= TRIUMPH_TIMES.docked + 10; t += 1) {
      s.update(events, frames, input({ t, now: 100 + t, ship: "triumph" }));
      fire.push(s.bed.fire ?? 0);
    }
    expect(played).toEqual(TRIUMPH_CUES.map((c) => c.cue));
    expect(played).toEqual([
      "glug",
      "tugHorn",
      "twang",
      "tugHorn",
      "tugHorn",
      "applause",
    ]);
    // Her fire is a gentle bed while it burns, then quiet.
    expect(Math.max(...fire)).toBeGreaterThan(0.3);
    expect(Math.max(...fire)).toBeLessThanOrEqual(0.5);
    expect(fire[TRIUMPH_TIMES.flamesOut + 1]).toBe(0);
  });

  it("plays the Felicity Ace's alarm chorus, pops and tugs, and no cars in her place", () => {
    const listen = (over: Partial<CueInput>) => {
      const played: Cue[] = [];
      const s = createCueScheduler((cue) => played.push(cue));
      const frames = [frame(0, 0)];
      const events: SimEvent[] = [];
      let fire = 0;
      for (let t = 0; t <= FELICITY_TIMES.towStarts + 10; t += 1) {
        s.update(
          events,
          frames,
          input({ t, now: 100 + t, ship: "felicity", ...over })
        );
        fire = Math.max(fire, s.bed.fire ?? 0);
      }
      return { played, fire };
    };
    const hers = listen({ cars: true });
    for (const c of ["alarmWee", "alarmHonk", "alarmChirp", "tyrePop"] as const)
      expect(hers.played.filter((x) => x === c).length).toBeGreaterThan(20);
    expect(hers.played.filter((x) => x === "tugHorn")).toHaveLength(2);
    expect(hers.fire).toBeGreaterThan(0.5);
    const other = listen({ cars: false });
    expect(new Set(other.played)).toEqual(new Set<Cue>(["tugHorn"]));
    expect(other.fire).toBeGreaterThan(0.5);
    const calm = listen({ cars: true, noFire: true });
    expect(calm.fire).toBe(0);
    expect(calm.played.some((c) => c.startsWith("alarm"))).toBe(false);
  });

  it("keeps the Carnival Triumph's sounds to her story, and silent on a seek", () => {
    const played: Cue[] = [];
    const s = createCueScheduler((cue) => played.push(cue));
    const frames = [frame(0, 0)];
    const events: SimEvent[] = [];
    for (let t = 0; t <= 800; t += 1)
      s.update(events, frames, input({ t, now: 100 + t, ship: "titanic" }));
    expect(played).toEqual([]);
    s.update(events, frames, input({ t: 0, now: 1000, ship: "triumph" }));
    s.update(events, frames, input({ t: 1, now: 1001, ship: "triumph" }));
    s.update(
      events,
      frames,
      input({
        t: TRIUMPH_TIMES.docked + 5,
        now: 1002,
        snapId: 1,
        ship: "triumph",
      })
    );
    expect(played).toEqual([]);
  });

  it("plays the Endurance's ice cracks, masts' crash and penguins at her times", () => {
    const played: Cue[] = [];
    const s = createCueScheduler((cue) => played.push(cue));
    const frames = [frame(0, 0)];
    const events: SimEvent[] = [];
    // At x30: 30 shown s each wall second, a step a tenth of a second.
    for (let k = 0; k * 3 <= ENDURANCE_TIMES.release + 60; k += 1)
      s.update(
        events,
        frames,
        input({ t: k * 3, now: 100 + k * 0.1, speed: 30, ship: "endurance" })
      );
    const own = played.filter((c) => c !== "timbers");
    expect(own).toEqual(ENDURANCE_SCENE_CUES.map((c) => c.cue));
    expect(own).toContain("crack");
    expect(own).toContain("mastCrash");
    expect(own).toContain("penguin");
    // Her timbers groan while the floes squeeze her, even at x30.
    expect(played.filter((c) => c === "timbers").length).toBeGreaterThan(20);
  });

  describe("the Vasa's afternoon", () => {
    // Her sea comes aboard at 104 s and she is past 45° at 117 s.
    const vasaFrames = [
      { t: 0, trimDeg: 0, power: 1, listDeg: -3, waterAboardT: 0 },
      { t: 104, trimDeg: 0, power: 1, listDeg: -14, waterAboardT: 2 },
      { t: 117, trimDeg: 0, power: 1, listDeg: -50, waterAboardT: 90 },
    ] as SimFrame[];

    function play(noGusts: boolean): Cue[] {
      const played: Cue[] = [];
      const s = createCueScheduler((cue) => played.push(cue));
      const events: SimEvent[] = [];
      for (let k = 0; -60 + k <= 130; k += 1)
        s.update(
          events,
          vasaFrames,
          input({
            t: -60 + k,
            now: 100 + k * 0.1,
            speed: 10,
            ship: "vasa",
            noGusts,
          })
        );
      return played;
    }

    it("has no scrape, rockets or electric lights", () => {
      expect(eventCuesFor("vasa")).toBe(VASA_EVENT_CUES);
      expect(VASA_EVENT_CUES.collision).toBeUndefined();
      expect(VASA_EVENT_CUES.rocket).toBeUndefined();
      expect(VASA_EVENT_CUES["lights-out"]).toBeUndefined();
    });

    it("fires the salute, then each gust, the sea at her ports and her timbers", () => {
      expect(vasaSceneCues(vasaFrames)).toEqual([
        { t: SALUTE_T, cue: "cannon" },
        ...VASA_GUSTS.map((g) => ({ t: g.t, cue: "gust" })),
        { t: 104, cue: "rush" },
        { t: 117, cue: "timbers" },
      ]);
      const own = play(false).filter((c) => c !== "creak" && c !== "gull");
      expect(own).toEqual([
        "cannon",
        ...VASA_GUSTS.map(() => "gust"),
        "rush",
        "timbers",
      ]);
    });

    it("has no gusts' wind in the breeze-alone What if", () => {
      const own = play(true).filter((c) => c !== "creak" && c !== "gull");
      expect(own).toEqual(["cannon", "rush", "timbers"]);
    });

    it("swells her wind bed with each gust, the stronger gust louder", () => {
      const [g1, g2] = VASA_GUSTS;
      expect(vasaGustWind(g1.t - 1)).toBe(0);
      const at1 = vasaGustWind(g1.t + g1.riseS + 1);
      const at2 = vasaGustWind(g2.t + g2.riseS + 1);
      expect(at1).toBeGreaterThan(0.5);
      expect(at2).toBeGreaterThan(at1);
      expect(vasaGustWind(g2.t + g2.riseS + 1, true)).toBe(0);
    });
  });

  it("keeps the Endurance's ice sounds silent on a seek", () => {
    const played: Cue[] = [];
    const s = createCueScheduler((cue) => played.push(cue));
    const frames = [frame(0, 0)];
    const events: SimEvent[] = [];
    s.update(events, frames, input({ t: 0, now: 1000, ship: "endurance" }));
    s.update(
      events,
      frames,
      input({
        t: ENDURANCE_TIMES.mastsFall + 60,
        now: 1000.01,
        snapId: 1,
        playing: false,
        ship: "endurance",
      })
    );
    expect(played).toEqual([]);
  });

  it("gives the Olympic the iceberg's crunch at the Hawke's blow, no rockets or davits", () => {
    expect(eventCuesFor("olympic")).toBe(OLYMPIC_EVENT_CUES);
    expect(OLYMPIC_EVENT_CUES.collision).toBe(EVENT_CUES.collision);
    expect(OLYMPIC_EVENT_CUES.rocket).toBeUndefined();
    expect(OLYMPIC_EVENT_CUES["boat-lowered"]).toBeUndefined();
    expect(OLYMPIC_EVENT_CUES["last-boat"]).toBeUndefined();
    expect(OLYMPIC_EVENT_CUES["bow-lands"]).toBe(EVENT_CUES["bow-lands"]);
  });

  it("gives the Storstad crash the Olympic's crunch, no rockets or davits", () => {
    expect(eventCuesFor("empress")).toBe(EMPRESS_EVENT_CUES);
    expect(EMPRESS_EVENT_CUES.collision).toBe("scrape");
    expect(EMPRESS_EVENT_CUES.rocket).toBeUndefined();
    expect(EMPRESS_EVENT_CUES["boat-lowered"]).toBeUndefined();
    expect(EMPRESS_EVENT_CUES["lights-out"]).toBe("powerDown");
    expect(EMPRESS_EVENT_CUES["stern-under"]).toBe("plunge");
  });

  it("gives the Andrea Doria the crunch and her davits, no rockets", () => {
    expect(eventCuesFor("doria")).toBe(DORIA_EVENT_CUES);
    expect(DORIA_EVENT_CUES.collision).toBe("scrape");
    expect(DORIA_EVENT_CUES.rocket).toBeUndefined();
    expect(DORIA_EVENT_CUES["boat-lowered"]).toBe(EVENT_CUES["boat-lowered"]);
  });

  it("plays the Île de France's whistles and the planes at her times", () => {
    const played: Cue[] = [];
    const s = createCueScheduler((cue) => played.push(cue));
    const frames = [frame(0, 0)];
    // One list for the whole run (a new list is a new run: silent).
    const events: SimEvent[] = [];
    for (let t = 0; t <= DORIA_TIMES.planes + 5; t += 1)
      s.update(events, frames, input({ t, now: 100 + t, ship: "doria" }));
    expect(played).toEqual(DORIA_CUES.map((c) => c.cue));
    expect(played).toEqual(["whistle", "whistle", "planes"]);
    // Passing the right way, her night never comes.
    const quiet: Cue[] = [];
    const q = createCueScheduler((cue) => quiet.push(cue));
    for (let t = 0; t <= DORIA_TIMES.planes + 5; t += 1)
      q.update(
        events,
        frames,
        input({ t, now: 100 + t, ship: "doria", noBlow: true })
      );
    expect(quiet).toEqual([]);
  });

  it("gives the Atlantic Asphalt crash the Olympic's crunch, no rockets or davits", () => {
    expect(eventCuesFor("heritage")).toBe(HERITAGE_EVENT_CUES);
    expect(HERITAGE_EVENT_CUES.collision).toBe("scrape");
    expect(HERITAGE_EVENT_CUES.rocket).toBeUndefined();
    expect(HERITAGE_EVENT_CUES["boat-lowered"]).toBeUndefined();
  });

  it("stays quiet at the blow when the tanker steams past (steering works)", () => {
    const { played, run } = setup([ev(0, "collision"), ev(20, "breakup")]);
    run({ t: 0, ship: "heritage", noBlow: true });
    run({ t: 0.5, now: 100.1, ship: "heritage", noBlow: true });
    expect(played).toEqual([]);
    run({ t: 25, now: 110, ship: "heritage", noBlow: true });
    expect(played).toEqual(["breakup"]);
  });

  it("maps the story's events to cues and ignores the rest", () => {
    expect(EVENT_CUES.collision).toBe("scrape");
    expect(EVENT_CUES.breakup).toBe("breakup");
    expect(EVENT_CUES["funnel-falls"]).toBe("funnel");
    expect(EVENT_CUES["bow-lands"]).toBe("thud");
    expect(EVENT_CUES["steam-start"]).toBeUndefined();
    expect(EVENT_CUES["floating-steady"]).toBeUndefined();
  });

  it("fires the cue as the shown time passes the event", () => {
    const { played, run } = setup([ev(5, "collision"), ev(20, "breakup")]);
    run({ t: 0 });
    run({ t: 4, now: 101 });
    expect(played).toEqual([]);
    run({ t: 6, now: 102 });
    expect(played).toEqual(["scrape"]);
    run({ t: 25, now: 110 });
    expect(played).toEqual(["scrape", "breakup"]);
  });

  it("sounds the scrape for a collision at t = 0 when a run starts", () => {
    // The sim puts the collision at the very start of the night.
    const { played, run } = setup([ev(0, "collision"), ev(20, "breakup")]);
    run({ t: 0 });
    expect(played).toEqual([]);
    run({ t: 0.5, now: 100.1 });
    expect(played).toEqual(["scrape"]);
    // Watch again: a new run's collision at 0 sounds again.
    const second = [ev(0, "collision")];
    const s2 = createCueScheduler((c) => played.push(c));
    s2.update(second, [frame(0, 0)], input({ t: 0, now: 200 }));
    s2.update(second, [frame(0, 0)], input({ t: 0.03, now: 200.1 }));
    expect(played).toEqual(["scrape", "scrape"]);
  });

  it("does not replay the collision on a scrub back to the start", () => {
    const { played, run } = setup([ev(0, "collision")]);
    run({ t: 0 });
    run({ t: 30, now: 101 });
    expect(played).toEqual(["scrape"]);
    run({ t: 0, now: 120 });
    run({ t: 0.5, now: 120.1 });
    expect(played).toEqual(["scrape"]);
  });

  it("makes no cue while paused, and no replay of old events on resume", () => {
    const { played, run } = setup([ev(5, "collision")]);
    run({ t: 0 });
    run({ t: 6, playing: false, now: 101 });
    expect(played).toEqual([]);
  });
});

describe("seeks", () => {
  it("never sounds the events a seek skipped", () => {
    const { played, run } = setup([
      ev(5, "collision"),
      ev(300, "breakup"),
      ev(900, "bow-lands"),
    ]);
    run({ t: 0 });
    run({ t: 400, snapId: 1, now: 101 });
    expect(played).toEqual([]);
    run({ t: 1000, snapId: 1, now: 110 });
    expect(played).toEqual(["thud"]);
  });

  it("treats going backwards as a seek and lets the events sound again", () => {
    const { played, run } = setup([ev(5, "collision")]);
    run({ t: 0 });
    run({ t: 6, now: 101 });
    run({ t: 2, snapId: 1, now: 120 });
    run({ t: 6, snapId: 1, now: 130 });
    expect(played).toEqual(["scrape", "scrape"]);
  });

  it("restores the held steam state at the new position", () => {
    const events = [ev(10, "steam-start"), ev(50, "steam-stop")];
    const { s, run } = setup(events);
    run({ t: 0 });
    run({ t: 30, snapId: 1, now: 101 });
    expect(s.bed.steam).toBe(true);
    run({ t: 80, snapId: 2, now: 102 });
    expect(s.bed.steam).toBe(false);
  });

  it("lets off no steam for a ship with no engines (the Vasa)", () => {
    const events = [ev(10, "steam-start"), ev(50, "steam-stop")];
    const { s, run } = setup(events);
    run({ t: 0, sails: true });
    run({ t: 11, now: 101, sails: true });
    expect(s.bed.steam).toBe(false);
    expect(s.bed.sails).toBe(true);
    // The same story on a steamship vents.
    run({ t: 12, now: 102 });
    expect(s.bed.steam).toBe(true);
    expect(s.bed.sails).toBe(false);
  });

  it("starts over for a new run", () => {
    const first = [ev(5, "collision")];
    const second = [ev(5, "collision")];
    const played: Cue[] = [];
    const s = createCueScheduler((c) => played.push(c));
    const frames = [frame(0, 0)];
    s.update(first, frames, input({ t: 0 }));
    s.update(first, frames, input({ t: 6, now: 101 }));
    s.update(second, frames, input({ t: 0, snapId: 1, now: 120 }));
    s.update(second, frames, input({ t: 6, snapId: 1, now: 130 }));
    expect(played).toEqual(["scrape", "scrape"]);
  });
});

describe("rate limiting", () => {
  it("spaces repeats of a cue by its gap on the wall clock", () => {
    const { played, run } = setup([
      ev(1, "rocket"),
      ev(2, "rocket"),
      ev(3, "rocket"),
    ]);
    run({ t: 0, now: 100 });
    run({ t: 1.5, now: 100.1 });
    run({ t: 2.5, now: 100.2 });
    expect(played).toEqual(["rocket"]);
    run({ t: 3.5, now: 100 + CUE_GAP_S.rocket + 0.5 });
    expect(played).toEqual(["rocket", "rocket"]);
  });
});

describe("speed thinning", () => {
  const events = [ev(1, "rocket"), ev(2, "boat-lowered"), ev(3, "breakup")];

  it("plays the short cues at x10", () => {
    const { played, run } = setup(events);
    run({ t: 0, speed: 10 });
    run({ t: 3.5, speed: 10, now: 101 });
    expect(played).toEqual(["rocket", "davit", "breakup"]);
  });

  it("drops the short cues at x30 and x100 but keeps the long ones", () => {
    for (const speed of [30, 100]) {
      const { played, run } = setup(events);
      run({ t: 0, speed });
      run({ t: 3.5, speed, now: 101 });
      expect(played).toEqual(["breakup"]);
    }
  });
});

describe("hull groans", () => {
  // Trim 0 until t=50, then 3 degrees at t=100, 25 at t=200.
  const frames = Array.from({ length: 201 }, (_, k) =>
    frame(k, k < 50 ? 0 : k <= 100 ? 3 : 3 + ((k - 100) * 22) / 100)
  );

  it("is silent while she is level", () => {
    const { s, played, run } = setup([], frames);
    run({ t: 10, now: 100 });
    run({ t: 11, now: 110 });
    expect(played).toEqual([]);
    expect(s.bed.strain).toBe(0);
  });

  it("creaks faster and louder as the trim grows", () => {
    const gaps = (t: number) => {
      const times: number[] = [];
      const none: SimEvent[] = [];
      const s = createCueScheduler(() => times.push(now));
      let now = 100;
      for (; now < 160; now += 0.5) {
        s.update(none, frames, input({ t, now }));
      }
      return times.length;
    };
    expect(gaps(200)).toBeGreaterThan(gaps(105));
    expect(gaps(105)).toBeGreaterThan(0);
  });

  it("makes far-off creaks under water, none at x30", () => {
    const { played, run } = setup([], frames);
    run({ t: 200, underwater: true, now: 100 });
    expect(played).toEqual(["creakFar"]);
    const fast = setup([], frames);
    fast.run({ t: 200, underwater: true, speed: 30, now: 100 });
    expect(fast.played).toEqual([]);
  });

  it("follows the power for the machinery hum", () => {
    const { s, run } = setup([], [frame(0, 0, 1), frame(50, 0, 0)]);
    run({ t: 0 });
    expect(s.bed.power).toBe(1);
    run({ t: 60, now: 101 });
    expect(s.bed.power).toBe(0);
  });
});

describe("her list creaks (the Concordia)", () => {
  const listed = (listDeg: number): SimFrame =>
    ({ t: 0, trimDeg: 0, listDeg, power: 1 }) as SimFrame;

  it("strains with her list, not just her trim", () => {
    expect(LIST_CREAK_SHIPS).toEqual([
      "concordia",
      "normandie",
      "heritage",
      "doria",
      "elizabeth",
      "mary",
      "tokio",
      "vasa",
      "felicity",
      "revenge",
      "arabia",
    ]);
    expect(LIST_CREAK_FROM_DEG).toBe(5);
    expect(LIST_CREAK_FULL_DEG).toBe(40);
    const { s, played, run } = setup([], [listed(30)]);
    run({ t: 0, ship: "concordia" });
    expect(s.bed.strain).toBeGreaterThan(0.5);
    expect(s.bed.strain).toBeCloseTo((30 - 5) / (40 - 5), 9);
    expect(played).toEqual(["creak"]);
    // Upright, silent; over 40°, full.
    const level = setup([], [listed(3)]);
    level.run({ t: 0, ship: "concordia" });
    expect(level.s.bed.strain).toBe(0);
    const over = setup([], [listed(-65)]);
    over.run({ t: 0, ship: "concordia" });
    expect(over.s.bed.strain).toBe(1);
  });

  it("keeps the larger of her trim and list strain", () => {
    const f = { t: 0, trimDeg: 25, listDeg: 6, power: 1 } as SimFrame;
    const { s, run } = setup([], [f]);
    run({ t: 0, ship: "concordia" });
    expect(s.bed.strain).toBe(1);
  });

  it("leaves the Titanic's strain on her trim alone", () => {
    const { s, played, run } = setup([], [listed(30)]);
    run({ t: 0, ship: "titanic" });
    expect(s.bed.strain).toBe(0);
    expect(played).toEqual([]);
    const t = setup(
      [],
      [{ t: 0, trimDeg: 10, listDeg: 30, power: 1 } as SimFrame]
    );
    t.run({ t: 0 });
    expect(t.s.bed.strain).toBeCloseTo((10 - 2) / (25 - 2), 9);
  });
});

describe("frameNear", () => {
  it("finds the nearest later frame without allocating", () => {
    const frames = [frame(0, 0), frame(10, 1), frame(20, 2)];
    expect(frameNear(frames, 12)?.t).toBe(20);
    expect(frameNear(frames, -5)?.t).toBe(0);
    expect(frameNear([], 1)).toBeNull();
  });
});

describe("the afternoon (Lusitania)", () => {
  it("leaves the Titanic's mapping exactly as it was", () => {
    expect(eventCuesFor("titanic")).toBe(EVENT_CUES);
    expect(EVENT_CUES).toEqual({
      collision: "scrape",
      rocket: "rocket",
      "boat-lowered": "davit",
      "last-boat": "davit",
      "forecastle-under": "rush",
      "bridge-under": "rush",
      "funnel-falls": "funnel",
      "lights-out": "powerDown",
      breakup: "breakup",
      "bow-under": "plunge",
      "stern-under": "plunge",
      "bow-lands": "thud",
      "stern-lands": "thud",
    });
  });

  it("gives her a muffled torpedo thud, a deeper second explosion, no rocket", () => {
    const m = eventCuesFor("lusitania");
    expect(m).toBe(LUSITANIA_EVENT_CUES);
    expect(m.collision).toBe("torpedo");
    expect(m.explosion).toBe("boom");
    expect(m.rocket).toBeUndefined();
    expect(Object.values(m)).not.toContain("scrape");
    expect(m["funnel-falls"]).toBe("funnel");
    expect(m["boat-lowered"]).toBe("davit");
    expect(m["stern-under"]).toBe("plunge");
    expect(m["lights-out"]).toBe("powerDown");
  });

  it("sounds the torpedo, then the second explosion, for her", () => {
    const played: Cue[] = [];
    const s = createCueScheduler((c) => played.push(c));
    const evs = [ev(0, "collision"), ev(8, "explosion"), ev(9, "rocket")];
    const fr = [frame(0, 0)];
    const at = (t: number, now: number) =>
      s.update(evs, fr, input({ t, now, ship: "lusitania" }));
    at(0, 100);
    at(0.5, 100.5);
    at(8.5, 110);
    at(9.5, 111);
    expect(played.filter((c) => c !== "gull")).toEqual(["torpedo", "boom"]);
  });

  it("has distant gulls above water, sparse, never under water", () => {
    const count = (underwater: boolean, ship: "titanic" | "lusitania") => {
      const played: Cue[] = [];
      const s = createCueScheduler((c) => played.push(c));
      const none: SimEvent[] = [];
      for (let now = 100; now < 200; now += 0.5)
        s.update(none, [frame(0, 0)], input({ now, underwater, ship }));
      return played.filter((c) => c === "gull").length;
    };
    const n = count(false, "lusitania");
    expect(n).toBeGreaterThan(3);
    expect(n).toBeLessThan(15);
    expect(count(true, "lusitania")).toBe(0);
    expect(count(false, "titanic")).toBe(0);
  });

  it("exposes the ship on the held state", () => {
    const s = createCueScheduler(() => {});
    s.update([], [frame(0, 0)], input({ ship: "lusitania" }));
    expect(s.bed.ship).toBe("lusitania");
    s.update([], [frame(0, 0)], input({}));
    expect(s.bed.ship).toBe("titanic");
  });
});

describe("walking cues", () => {
  const walkCues = (played: Cue[]) =>
    played.filter((c) => c === "splash" || c === "scrape");
  type Walk = NonNullable<CueInput["walk"]>;
  const walk = (over: Partial<Walk>): Walk => ({
    phase: "deck",
    splash: 0,
    ...over,
  });

  it("has a splash cue with a 2 s gap", () => {
    expect(CUE_GAP_S.splash).toBe(2);
  });

  it("going in fires splash once", () => {
    const { played, run } = setup([]);
    run({ playing: false, now: 100, walk: walk({ splash: 3 }) });
    run({ playing: false, now: 100.2, walk: walk({ splash: 3 }) });
    expect(walkCues(played)).toEqual([]);
    run({
      playing: false,
      now: 100.4,
      walk: walk({ phase: "water", splash: 4 }),
    });
    for (let now = 100.6; now < 110; now += 0.2)
      run({ playing: false, now, walk: walk({ phase: "water", splash: 4 }) });
    expect(walkCues(played)).toEqual(["splash"]);
  });

  it("never scrapes on deck, however steep", () => {
    const { played, run } = setup([]);
    for (let now = 100; now < 110; now += 0.2)
      run({ playing: false, now, walk: walk({}) });
    expect(walkCues(played)).toEqual([]);
  });

  it("no walk cues when walk is off", () => {
    const { played, run } = setup([]);
    for (let now = 100; now < 110; now += 0.2)
      run({
        playing: false,
        now,
        walk: walk({ phase: "off", splash: Math.floor(now) }),
      });
    run({ playing: false, now: 111 });
    expect(walkCues(played)).toEqual([]);
  });
});

describe("sound inside her (the Concordia's rooms)", () => {
  const listFrame = (listDeg: number) =>
    ({ t: 0, trimDeg: 0, listDeg, power: 1 }) as SimFrame;
  const inside = (wet: number) => ({
    phase: "deck" as const,
    splash: 0,
    inside: true,
    wet,
  });
  /** Plays 100 s of the walk at 5 Hz; returns the cues and the held wet. */
  function play(
    ship: "concordia" | "titanic",
    listDeg: number,
    walk: CueInput["walk"]
  ) {
    const played: Cue[] = [];
    const stamps: number[] = [];
    const s = createCueScheduler((c) => {
      played.push(c);
      stamps.push(now);
    });
    let now = 100;
    for (; now < 200; now += 0.2)
      s.update(
        [],
        [listFrame(listDeg)],
        input({ now, ship, playing: false, walk })
      );
    return { played, stamps, s };
  }

  it("makes the wash bed follow how wet it is around them, only inside her", () => {
    for (const wet of [0, 0.5, 1])
      expect(play("concordia", 0, inside(wet)).s.bed.wet).toBeCloseTo(wet, 9);
    expect(play("concordia", 0, inside(2)).s.bed.wet).toBe(1);
    // On her open deck, or off the walk: none.
    expect(
      play("concordia", 0, { phase: "deck", splash: 0, inside: false, wet: 1 })
        .s.bed.wet
    ).toBe(0);
    expect(play("concordia", 0, undefined).s.bed.wet).toBe(0);
    // The Titanic's beds are as they were: nothing from the water inside.
    expect(play("titanic", 0, inside(1)).s.bed.wet).toBe(0);
  });

  it("groans far off every 4 to 8 s over 15° of heel, and never under it", () => {
    expect(INSIDE_CREAK_FROM_DEG).toBe(15);
    const over = play("concordia", 20, inside(0));
    const far = over.played.filter((c) => c === "creakFar");
    const at = over.stamps.filter((_, i) => over.played[i] === "creakFar");
    expect(far.length).toBeGreaterThanOrEqual(
      100 / (INSIDE_CREAK_MIN_S + INSIDE_CREAK_SPREAD_S) - 1
    );
    expect(far.length).toBeLessThanOrEqual(100 / INSIDE_CREAK_MIN_S + 1);
    for (let i = 1; i < at.length; i += 1) {
      expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(
        INSIDE_CREAK_MIN_S - 0.01
      );
      expect(at[i] - at[i - 1]).toBeLessThanOrEqual(
        INSIDE_CREAK_MIN_S + INSIDE_CREAK_SPREAD_S + 0.21
      );
    }
    expect(
      play("concordia", 14.9, inside(0)).played.filter((c) => c === "creakFar")
    ).toEqual([]);
    // Not inside her (on her deck), and not the Titanic's rooms: none.
    expect(
      play("concordia", 30, { phase: "deck", splash: 0, inside: false }).played
    ).not.toContain("creakFar");
    expect(play("titanic", 30, inside(1)).played).not.toContain("creakFar");
  });
});

describe("the Edmund Fitzgerald's sounds", () => {
  const storm = {
    components: [],
    hsM: 7,
    windKn: 50,
    ramp: [
      [0, 0.5],
      [1000, 1],
    ],
    groups: [{ t: 100, heightM: 5, count: 3, periodS: 10, dirDeg: 0 }],
  } as unknown as StormSpec;

  it("maps her events: a quiet swell for the collision, no scrape, rocket or whistle", () => {
    const m = eventCuesFor("fitzgerald");
    expect(m).toBe(FITZGERALD_EVENT_CUES);
    expect(m.collision).toBe("swell");
    expect(m["hatch-fails"]).toBe("hatch");
    expect(m.breakup).toBe("breakup");
    expect(m["bow-under"]).toBe("plunge");
    expect(m["stern-lands"]).toBe("thud");
    expect(m.rocket).toBeUndefined();
    expect(m["funnel-falls"]).toBeUndefined();
    expect(Object.values(m)).not.toContain("scrape");
    expect(Object.values(m)).not.toContain("funnel");
    expect(Object.values(m)).not.toContain("rocket");
  });

  it("leaves the Titanic's and the Lusitania's maps alone", () => {
    expect(eventCuesFor("titanic")).toBe(EVENT_CUES);
    expect(eventCuesFor("lusitania")).toBe(LUSITANIA_EVENT_CUES);
  });

  it("sounds a hatch at most once per gap, not 21 in a burst", () => {
    const evs = Array.from({ length: 21 }, (_, k) => ({
      ...ev(10 + k * 0.1, "hatch-fails"),
      index: k + 1,
    }));
    const { played, run } = setup(evs);
    run({ t: 0, ship: "fitzgerald" });
    run({ t: 20, now: 101, ship: "fitzgerald" });
    expect(played.filter((c) => c === "hatch")).toHaveLength(1);
  });

  it("breaks a wave group's crash once per big sea", () => {
    const { played, run } = setup([]);
    const at = (t: number, now: number) =>
      run({ t, now, ship: "fitzgerald", storm, stormScale: 1 });
    at(0, 100);
    at(99, 101);
    at(101, 110);
    at(111, 120);
    at(125, 130);
    expect(played.filter((c) => c === "waveCrash")).toHaveLength(3);
  });

  it("does not replay crashes skipped by a seek", () => {
    const { played, run } = setup([]);
    run({ t: 0, ship: "fitzgerald", storm, stormScale: 1 });
    run({ t: 200, now: 101, snapId: 1, ship: "fitzgerald", storm });
    expect(played).toEqual([]);
  });

  it("raises the wind with the sea's ramp and the storm scale", () => {
    expect(windAt(undefined, 1, 0)).toBe(0);
    const early = windAt(storm, 1, 0);
    const late = windAt(storm, 1, 1000);
    expect(late).toBeGreaterThan(early);
    expect(windAt(storm, 0.6, 1000)).toBeLessThan(late);
    expect(late).toBeLessThanOrEqual(1);
    const { s, run } = setup([]);
    run({ t: 1000, ship: "fitzgerald", storm, stormScale: 1 });
    expect(s.bed.wind).toBeCloseTo(late, 6);
  });

  it("plays the torpedo cue once per staggered hit, and once for one hit", () => {
    const count = (hits: number) => {
      const played: Cue[] = [];
      const s = createCueScheduler((c) => played.push(c));
      const evs = [ev(0, "collision")];
      const fr = [frame(0, 0)];
      let now = 100;
      for (const t of [0, 0.5, 3.2, 3.5, 6.2, 7, 12]) {
        now += t === 0 ? 0 : 3;
        s.update(evs, fr, input({ t, now, ship: "lusitania", hits }));
      }
      return played.filter((c) => c === "torpedo").length;
    };
    expect(count(1)).toBe(1);
    expect(count(3)).toBe(3);
  });

  it("plays every staggered hit at x10, inside the torpedo's wall-clock gap", () => {
    const played: { cue: Cue; t: number }[] = [];
    let t = 0;
    const s = createCueScheduler((cue) => played.push({ cue, t }));
    const evs = [ev(0, "collision")];
    const fr = [frame(0, 0)];
    // 20 updates a second of wall clock at x10: 0.5 s of sim each.
    for (let k = 0; k <= 30; k += 1) {
      t = k * 0.5;
      s.update(
        evs,
        fr,
        input({ t, now: 100 + k * 0.05, speed: 10, ship: "lusitania", hits: 3 })
      );
    }
    // The first with the collision as playback moves, the rest at their times.
    const hits = played.filter((p) => p.cue === "torpedo").map((p) => p.t);
    expect(hits).toEqual([0.5, 3, 6]);
  });

  it("centres a wave group's crashes on its biggest crest", () => {
    const at: number[] = [];
    let t = 0;
    const s = createCueScheduler((cue) => {
      if (cue === "waveCrash") at.push(t);
    });
    const none: SimEvent[] = [];
    const fr = [frame(0, 0)];
    for (let k = 0; k <= 140; k += 1) {
      t = k;
      s.update(
        none,
        fr,
        input({ t, now: 100 + k, ship: "fitzgerald", storm, stormScale: 1 })
      );
    }
    // Group at t = 100, three seas 10 s apart: 90, 100, 110.
    expect(at).toEqual([90, 100, 110]);
  });
});

describe("the Britannic's morning", () => {
  it("maps the mine, her whistle and the funnels, with no scrape or rocket", () => {
    const m = eventCuesFor("britannic");
    expect(m).toBe(BRITANNIC_EVENT_CUES);
    expect(m.explosion).toBe("mine");
    expect(m.radio).toBe("whistle");
    expect(m.collision).toBeUndefined();
    expect(m.rocket).toBeUndefined();
    expect(m["funnel-falls"]).toBe("funnel");
    expect(m["boat-lowered"]).toBe("davit");
    expect(m["stern-under"]).toBe("plunge");
    expect(Object.values(m)).not.toContain("scrape");
    expect(Object.values(m)).not.toContain("rocket");
  });

  it("leaves every other ship's mapping as it was", () => {
    expect(eventCuesFor("titanic")).toEqual({
      collision: "scrape",
      rocket: "rocket",
      "boat-lowered": "davit",
      "last-boat": "davit",
      "forecastle-under": "rush",
      "bridge-under": "rush",
      "funnel-falls": "funnel",
      "lights-out": "powerDown",
      breakup: "breakup",
      "bow-under": "plunge",
      "stern-under": "plunge",
      "bow-lands": "thud",
      "stern-lands": "thud",
    });
    expect(eventCuesFor("lusitania")).toEqual({
      ...EVENT_CUES,
      collision: "torpedo",
      explosion: "boom",
      rocket: undefined,
    });
    expect(eventCuesFor("fitzgerald")).toEqual({
      collision: "swell",
      "hatch-fails": "hatch",
      "lights-out": "powerDown",
      breakup: "breakup",
      "bow-under": "plunge",
      "stern-under": "plunge",
      "bow-lands": "thud",
      "stern-lands": "thud",
    });
  });

  it("keeps the Poseidon's events silent, and every other ship's map as it was", () => {
    expect(eventCuesFor("poseidon")).toEqual({});
    expect(Object.keys(eventCuesFor("poseidon"))).toHaveLength(0);
    // The Concordia still has the Titanic's, not hers.
    expect(eventCuesFor("concordia")).toBe(EVENT_CUES);
    expect(eventCuesFor("titanic")).toBe(EVENT_CUES);
    expect(eventCuesFor("carpathia")).toBe(CARPATHIA_EVENT_CUES);
  });

  it("sounds the mine once at the start, then her whistle at 9:00", () => {
    const evs = [
      ev(0, "collision"),
      ev(0, "explosion"),
      ev(3600, "radio"),
      ev(3700, "funnel-falls"),
    ];
    const { played, run } = setup(evs);
    run({ t: 0, ship: "britannic" });
    run({ t: 1, now: 101, ship: "britannic" });
    expect(played).toEqual(["mine"]);
    run({ t: 3601, now: 200, snapId: 0, ship: "britannic", speed: 1 });
    expect(played.filter((c) => c !== "gull")).toEqual(["mine", "whistle"]);
    run({ t: 3701, now: 201, ship: "britannic" });
    expect(played.filter((c) => c !== "gull")).toEqual([
      "mine",
      "whistle",
      "funnel",
    ]);
  });

  it("blows no whistle and drops no funnel for a sailing ship in her story", () => {
    const evs = [
      ev(0, "collision"),
      ev(0, "explosion"),
      ev(3600, "radio"),
      ev(3700, "funnel-falls"),
    ];
    const { played, run } = setup(evs);
    const vasa = { ship: "britannic" as const, sails: true };
    run({ t: 0, ...vasa });
    run({ t: 1, now: 101, ...vasa });
    run({ t: 3601, now: 200, ...vasa });
    run({ t: 3701, now: 201, ...vasa });
    expect(played.filter((c) => c !== "gull")).toEqual(["mine"]);
  });

  it("makes no cue for events she never reaches or that a seek skips", () => {
    const evs = [ev(0, "explosion"), ev(3600, "radio")];
    const { played, run } = setup(evs);
    run({ t: 100, ship: "britannic" });
    run({ t: 5000, now: 110, snapId: 1, ship: "britannic" });
    // Jumped past the 9:00 whistle: nothing sounds for it.
    expect(played.filter((c) => c !== "gull")).toEqual([]);
    // A What if where she is gone early: no radio event, no whistle.
    const gone = setup([
      ev(0, "explosion"),
      ev(500, "stern-under"),
      ev(1000, "boat-lowered"),
      ev(3600, "radio"),
    ]);
    gone.run({ t: 0, ship: "britannic" });
    gone.run({ t: 600, now: 110, ship: "britannic" });
    gone.run({ t: 4000, now: 130, ship: "britannic" });
    expect(gone.played.filter((c) => c !== "gull")).toEqual(["mine", "plunge"]);
    // Seeking past her end makes the same silence.
    const seek = setup([ev(500, "stern-under"), ev(3600, "radio")]);
    seek.run({ t: 0, ship: "britannic" });
    seek.run({ t: 3000, now: 110, snapId: 1, ship: "britannic" });
    seek.run({ t: 3700, now: 120, ship: "britannic" });
    expect(seek.played).not.toContain("whistle");
  });

  it("still sounds her seabed thuds and breakup after stern-under", () => {
    const { played, run } = setup([
      ev(500, "stern-under"),
      ev(510, "breakup"),
      ev(520, "bow-lands"),
      ev(530, "stern-lands"),
      ev(540, "radio"),
      ev(550, "boat-lowered"),
    ]);
    run({ t: 0, ship: "britannic" });
    run({ t: 525, now: 110, ship: "britannic" });
    run({ t: 600, now: 120, ship: "britannic" });
    expect(played.filter((c) => c !== "gull")).toEqual([
      "plunge",
      "breakup",
      "thud",
      "thud",
    ]);
  });

  it("has gulls while she is upright, none under water or on a ship that has none", () => {
    const count = (underwater: boolean, ship: "titanic" | "britannic") => {
      const played: Cue[] = [];
      const s = createCueScheduler((c) => played.push(c));
      const none: SimEvent[] = [];
      for (let now = 100; now < 200; now += 0.5)
        s.update(none, [frame(0, 0)], input({ now, underwater, ship }));
      return played.filter((c) => c === "gull").length;
    };
    expect(count(false, "britannic")).toBeGreaterThan(3);
    expect(count(true, "britannic")).toBe(0);
    expect(count(false, "titanic")).toBe(0);
  });

  it("carries her way to the held state", () => {
    const s = createCueScheduler(() => {});
    s.update([], [frame(0, 0)], input({ ship: "britannic", way: 0.3 }));
    expect(s.bed.way).toBe(0.3);
  });

  it("follows her power on the held state", () => {
    const s = createCueScheduler(() => {});
    s.update([], [frame(0, 0, 0.4)], input({ ship: "britannic" }));
    expect(s.bed.ship).toBe("britannic");
    expect(s.bed.power).toBe(0.4);
  });
});

describe("the Carpathia's morning", () => {
  const hit = (t: number, index: number): SimEvent => ({
    t,
    realT: t,
    kind: "torpedo-hit",
    index,
  });

  it("maps her hits, rockets and bow-first end, with no scrape or voices", () => {
    const m = eventCuesFor("carpathia");
    expect(m).toBe(CARPATHIA_EVENT_CUES);
    expect(m.collision).toBe("hardHit");
    expect(m.rocket).toBe("rocket");
    expect(m["bow-under"]).toBe("bowDown");
    expect(m["stern-under"]).toBeUndefined();
    expect(Object.values(m)).not.toContain("scrape");
  });

  it("sounds the double thud, the engine-room rumble 8 s later, then the 10:50 hit", () => {
    const { played, run } = setup([
      ev(0, "collision"),
      hit(8, 2),
      ev(1000, "rocket"),
      hit(5100, 3),
    ]);
    run({ t: 0, ship: "carpathia" });
    run({ t: 1, now: 101, ship: "carpathia" });
    expect(played).toEqual(["hardHit"]);
    run({ t: 9, now: 102, ship: "carpathia" });
    expect(played.filter((c) => c !== "gull")).toEqual(["hardHit", "boom"]);
    run({ t: 1001, now: 200, ship: "carpathia" });
    run({ t: 5101, now: 300, ship: "carpathia" });
    expect(played.filter((c) => c !== "gull")).toEqual([
      "hardHit",
      "boom",
      "rocket",
      "hardHit",
    ]);
  });

  it("goes down bow first and a seek makes no cue", () => {
    const { played, run } = setup([hit(8, 2), ev(6000, "bow-under")]);
    run({ t: 0, ship: "carpathia" });
    run({ t: 5999, now: 101, snapId: 1, ship: "carpathia" });
    run({ t: 6000.5, now: 102, snapId: 1, ship: "carpathia" });
    expect(played.filter((c) => c !== "gull")).toEqual(["bowDown"]);
  });

  it("sounds her going down on a stern-first What-if too, once", () => {
    const stern = setup([
      hit(8, 2),
      ev(6000, "stern-under"),
      ev(6100, "bow-under"),
    ]);
    stern.run({ t: 0, ship: "carpathia" });
    stern.run({ t: 5999, now: 101, snapId: 1, ship: "carpathia" });
    stern.run({ t: 6000.5, now: 102, snapId: 1, ship: "carpathia" });
    expect(stern.played.filter((c) => c !== "gull")).toEqual(["bowDown"]);
    stern.run({ t: 6100.5, now: 200, snapId: 1, ship: "carpathia" });
    expect(stern.played.filter((c) => c !== "gull")).toEqual(["bowDown"]);
    // Bow first: the stern's going after is quiet.
    const bow = setup([
      hit(8, 2),
      ev(6000, "bow-under"),
      ev(6100, "stern-under"),
    ]);
    bow.run({ t: 0, ship: "carpathia" });
    bow.run({ t: 5999, now: 101, snapId: 1, ship: "carpathia" });
    bow.run({ t: 6000.5, now: 102, snapId: 1, ship: "carpathia" });
    expect(bow.played.filter((c) => c !== "gull")).toEqual(["bowDown"]);
    bow.run({ t: 6100.5, now: 200, snapId: 1, ship: "carpathia" });
    expect(bow.played.filter((c) => c !== "gull")).toEqual(["bowDown"]);
  });

  it("does not change the Titanic or Lusitania for a torpedo-hit", () => {
    for (const ship of ["titanic", "lusitania"] as const) {
      const { played, run } = setup([hit(8, 2)]);
      run({ t: 0, ship });
      run({ t: 9, now: 101, ship });
      expect(played).toEqual([]);
    }
  });

  it("has gulls, but rarer than the Britannic's, none under water", () => {
    const count = (ship: "carpathia" | "britannic", underwater = false) => {
      const played: Cue[] = [];
      const s = createCueScheduler((c) => played.push(c));
      const none: SimEvent[] = [];
      for (let now = 100; now < 400; now += 0.5)
        s.update(none, [frame(0, 0)], input({ now, underwater, ship }));
      return played.filter((c) => c === "gull").length;
    };
    expect(count("carpathia")).toBeGreaterThan(2);
    expect(count("carpathia") * (CARPATHIA_GULL_RARITY - 1)).toBeLessThan(
      count("britannic")
    );
    expect(count("carpathia", true)).toBe(0);
  });

  it("is quiet when paused", () => {
    const { played, run } = setup([hit(8, 2)]);
    run({ t: 0, ship: "carpathia" });
    run({ t: 9, now: 101, ship: "carpathia", playing: false });
    expect(played).toEqual([]);
  });
});

describe("the fire at Pier 88 (R21)", () => {
  const hosing = (t: number, on: boolean): SimFrame =>
    ({
      t,
      trimDeg: 0,
      listDeg: 0,
      power: 1,
      hoseM3s: on ? [0.2, 0.1] : [0, 0],
    }) as SimFrame;

  it("makes no crash as the fire starts, and no boats or rockets", () => {
    expect(eventCuesFor("normandie")).toBe(NORMANDIE_EVENT_CUES);
    expect(NORMANDIE_EVENT_CUES.collision).toBeUndefined();
    expect(NORMANDIE_EVENT_CUES.rocket).toBeUndefined();
    expect(NORMANDIE_EVENT_CUES["boat-lowered"]).toBeUndefined();
    expect(NORMANDIE_EVENT_CUES["bow-lands"]).toBe(EVENT_CUES["bow-lands"]);
    const { played, run } = setup([ev(0, "collision")]);
    run({ t: 0, ship: "normandie" });
    run({ t: 2, now: 101, ship: "normandie" });
    expect(played).toEqual([]);
  });

  it("roars while she burns and rushes while the hoses run", () => {
    const { s, run } = setup([], [hosing(3600, true)]);
    run({ t: 3600, ship: "normandie" });
    expect(s.bed.fire).toBeCloseTo(1, 6);
    expect(s.bed.hose).toBe(1);
    const late = setup([], [hosing(30000, false)]);
    late.run({ t: 30000, ship: "normandie" });
    expect(late.s.bed.fire).toBe(0);
    expect(late.s.bed.hose).toBe(0);
    // Every other story: no fire.
    const other = setup([], [hosing(3600, false)]);
    other.run({ t: 3600, ship: "titanic" });
    expect(other.s.bed.fire).toBe(0);
  });
});

describe("the Queen Mary's gale", () => {
  const track = simulate(mary, []);
  const storm = track.storm!;
  const rogue = storm.groups!.find((g) => g.ride === false)!;

  it("makes no cue of her events (the wave's coming is not a blow on her)", () => {
    expect(eventCuesFor("mary")).toBe(MARY_EVENT_CUES);
    expect(MARY_EVENT_CUES).toEqual({});
  });

  it("crashes the giant wave on her once, as its crest reaches her", () => {
    const played: [Cue, number][] = [];
    let at = 0;
    const s = createCueScheduler((cue) => played.push([cue, at]));
    for (let t = -60; t <= 60; t += 0.5) {
      at = t;
      s.update(
        track.events,
        track.frames,
        input({ t, now: 200 + t, ship: "mary", storm, stormScale: 1 })
      );
    }
    const crashes = played.filter(([c]) => c === "waveCrash");
    expect(crashes).toHaveLength(1);
    expect(crashes[0][1]).toBeGreaterThanOrEqual(rogue.t);
    expect(crashes[0][1]).toBeLessThan(rogue.t + 0.5);
    // Nothing of the Titanic's (no scrape, no rockets).
    expect(played.map(([c]) => c)).not.toContain("scrape");
  });

  it("creaks as she heels over to the wave, not in the gale before it", () => {
    expect(LIST_CREAK_SHIPS).toContain("mary");
    const { s, run } = setup([], track.frames);
    run({ t: -10, ship: "mary", storm });
    expect(s.bed.strain).toBe(0);
    const peak = track.frames.reduce((a, f) =>
      Math.abs(f.listDeg) > Math.abs(a.listDeg) ? f : a
    );
    run({ t: peak.t, now: 101, ship: "mary", storm });
    expect(s.bed.strain).toBeGreaterThan(0.8);
  });
});

describe("the Lexington's Coral Sea in another ship", () => {
  it("plays her attack's sounds when another ship plays her story", () => {
    // The stage's story names the cues (useShipwreckSound: `stageStory`),
    // so the Titanic in her story hears her planes, bombs and torpedoes.
    const spec = specFor("titanic", "lexington");
    const ship = stageStory({ ship: spec.id, wreck: spec.story ?? null });
    expect(ship).toBe("lexington");
    const played: Cue[] = [];
    const s = createCueScheduler((cue) => played.push(cue));
    const events = [ev(0, "collision")];
    const end = LEXINGTON_TIMES.attackOver;
    for (let k = 0; k <= 40; k += 1)
      s.update(
        events,
        [frame(0, 0)],
        input({
          t: -1 + ((end + 1) * k) / 40,
          now: 100 + k * 5,
          speed: 10,
          ship,
        })
      );
    expect(played).toContain("torpedo");
    expect(played).toContain("planes");
    expect(played).toContain("bombFall");
  });

  it("stops her fire's roar as a ship in her story goes under, with no last blast", () => {
    const blasts: SimEvent[] = [0, 1, 2, 3, 4].map((index) => ({
      ...ev(LEXINGTON_TIMES.blast1 + index * 600, "explosion"),
      index,
    }));
    const events = [...blasts, ev(LEXINGTON_TIMES.sunk + 600, "stern-under")];
    expect(lexingtonFireBed(events, LEXINGTON_TIMES.sunk)).toBeGreaterThan(0);
    expect(lexingtonFireBed(events, LEXINGTON_TIMES.sunk + 601)).toBe(0);
  });
});
