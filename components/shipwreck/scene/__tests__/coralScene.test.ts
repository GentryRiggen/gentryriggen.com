import type { SimEvent } from "@/lib/shipwreck/sim/events";
import {
  LEX_EXPLOSION,
  LEXINGTON_TIMES as T,
  lexington,
} from "@/lib/shipwreck/ships/lexington";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import {
  blastLook,
  blastTimes,
  bombsFor,
  boatAt,
  escortAt,
  ESCORTS,
  explosionsOf,
  fireAt,
  isPhelpsHit,
  isVapourBlast,
  raftAt,
  type Craft,
  type FleetMoments,
} from "../coralMoments";
import { CORAL_SHOT_TIMES, CORAL_SHOTS, coralShot } from "../coralShots";
import {
  eventCuesFor,
  LEXINGTON_SCENE_CUES,
  lexingtonCueFor,
  lexingtonFireBed,
} from "@/components/shipwreck/audio/cues";
import { bedTargets } from "@/components/shipwreck/audio/beds";

const HALF_BEAM = lexington.beam / 2;
const BLASTS = [T.blast1, T.blast2, T.blast3, T.blast4, T.blast5];
const PHELPS = [T.phelps, T.phelps + 150, T.phelps + 480];

/** Her story's events, as her sim writes them (the parts the scene reads). */
function storyEvents(): SimEvent[] {
  return [
    { t: 0, kind: "collision" },
    ...BLASTS.map((t, index) => ({ t, kind: "explosion" as const, index })),
    { t: T.abandon, kind: "boat-lowered" },
    ...PHELPS.map((t, k) => ({
      t,
      kind: "explosion" as const,
      index: LEX_EXPLOSION.firstPhelps + k,
    })),
    { t: T.sunk, kind: "explosion", index: LEX_EXPLOSION.sinking },
  ] as SimEvent[];
}

describe("the Lexington's moments", () => {
  it("sorts her explosions into blasts, the Phelps's hits and the sinking", () => {
    for (let i = 0; i < 5; i += 1) expect(isVapourBlast(i)).toBe(true);
    for (let i = 5; i < 8; i += 1) expect(isPhelpsHit(i)).toBe(true);
    expect(isVapourBlast(LEX_EXPLOSION.sinking)).toBe(false);
    expect(isPhelpsHit(LEX_EXPLOSION.sinking)).toBe(false);
    // The 12:47 blast is the biggest; the Phelps's hits are water.
    const sizes = [0, 1, 2, 3, 4].map((i) => blastLook(i).r);
    expect(Math.max(...sizes)).toBe(blastLook(0).r);
    expect(blastLook(5).water).toBe(true);
  });

  it("grows the fire forward then aft from the blasts, burning to the end", () => {
    const b = blastTimes(explosionsOf(storyEvents()));
    expect(fireAt(b, T.blast1 - 1).k).toBe(0);
    const early = fireAt(b, T.blast1 + 200);
    const late = fireAt(b, T.blast5 + 10);
    expect(early.k).toBeGreaterThan(0);
    expect(late.k).toBeGreaterThan(early.k);
    expect(late.aft).toBeLessThan(early.aft);
    expect(fireAt(b, T.sunk - 1).k).toBe(1);
    // A run with no blasts has no fire.
    expect(fireAt([], 5000).k).toBe(0);
  });

  it("drops two bomb hits on her and the rest as near misses", () => {
    const bombs = bombsFor(lexington);
    expect(bombs.filter((x) => !x.water)).toHaveLength(2);
    expect(bombs.filter((x) => x.water).length).toBeGreaterThan(0);
    // Every bomb falls in the attack, before it was over.
    for (const x of bombs) {
      expect(x.t).toBeGreaterThan(0);
      expect(x.t).toBeLessThan(T.attackOver);
    }
    // On another ship (a crossover) the hits land on her deck.
    for (const x of bombsFor(titanic))
      expect(Math.abs(x.x)).toBeLessThanOrEqual(titanic.lbp / 2);
  });

  it("brings three destroyers alongside at abandon ship, and the Phelps off her side", () => {
    const m: FleetMoments = {
      abandon: T.abandon,
      phelps: [
        { t: PHELPS[0], side: "port", x: 20 },
        { t: PHELPS[1], side: "port", x: -20 },
        { t: PHELPS[2], side: "starboard", x: 0 },
      ],
    };
    const out: [number, number, number] = [0, 0, 0];
    let alongside = 0;
    ESCORTS.forEach((e, k) => {
      escortAt(k, T.abandon + 30, m, HALF_BEAM, out);
      if (Math.hypot(out[0], out[1]) < 150) alongside += 1;
    });
    expect(alongside).toBe(3);
    const phelps = ESCORTS.findIndex((e) => e.phelps);
    escortAt(phelps, PHELPS[0], m, HALF_BEAM, out);
    expect(out[1]).toBeGreaterThan(HALF_BEAM + 500);
    escortAt(phelps, PHELPS[2], m, HALF_BEAM, out);
    expect(out[1]).toBeLessThan(-(HALF_BEAM + 500));
  });

  it("puts boats and rafts on the water only from abandon ship", () => {
    const c: Craft = { x: 0, y: 0, heading: 0, shown: 0 };
    expect(boatAt(0, T.abandon, T.abandon - 1, HALF_BEAM, c).shown).toBe(0);
    expect(boatAt(0, T.abandon, T.abandon + 60, HALF_BEAM, c).shown).toBe(1);
    expect(raftAt(0, 10, T.abandon, T.abandon - 1, HALF_BEAM, c).shown).toBe(0);
    raftAt(0, 10, T.abandon, T.abandon + 60, HALF_BEAM, c);
    expect(c.shown).toBeGreaterThan(0);
    expect(Math.abs(c.y)).toBeGreaterThan(HALF_BEAM);
  });
});

describe("the Lexington's shots", () => {
  const track = { events: storyEvents(), sankAtT: T.sunk };

  it("follows her day from the fleet to the sea where she went", () => {
    const at = (t: number) => coralShot(track, t);
    expect(at(-80)).toBe("coral-fleet");
    expect(at(0)).toBe("coral-torpedo");
    expect(at(80)).toBe("coral-bombs");
    expect(at(600)).toBe("coral-steaming");
    expect(at(T.blast1 + 1)).toBe("coral-blast");
    expect(["coral-fire", "coral-fire-wide"]).toContain(at(T.blast1 + 120));
    expect(at(T.abandon)).toBe("coral-abandon");
    expect(at(T.phelps)).toBe("coral-phelps");
    expect(at(T.sunk - 10)).toBe("coral-sinking");
    expect(at(T.sunk + CORAL_SHOT_TIMES.gone + 1)).toBe("coral-gone");
  });

  it("uses every shot in her story", () => {
    const seen = new Set<string>();
    for (let t = -90; t < T.end; t += 5) seen.add(coralShot(track, t));
    for (const s of CORAL_SHOTS) expect(seen).toContain(s);
  });
});

describe("the Lexington's sounds", () => {
  it("thuds for torpedoes and booms for her blasts", () => {
    expect(eventCuesFor("lexington").collision).toBe("torpedo");
    const ev = storyEvents();
    const blast = ev.find((e) => e.kind === "explosion" && e.index === 0)!;
    const phelps = ev.find(
      (e) => e.kind === "explosion" && e.index === LEX_EXPLOSION.firstPhelps
    )!;
    expect(lexingtonCueFor(blast)).toBe("boom");
    expect(lexingtonCueFor(phelps)).toBe("torpedo");
  });

  it("flies the planes over and whistles the bombs down in the attack", () => {
    const cues = LEXINGTON_SCENE_CUES;
    expect(cues.some((c) => c.cue === "planes")).toBe(true);
    expect(cues.filter((c) => c.cue === "bombFall")).toHaveLength(
      bombsFor(lexington).length
    );
    for (let i = 1; i < cues.length; i += 1)
      expect(cues[i].t).toBeGreaterThanOrEqual(cues[i - 1].t);
    for (const c of cues) expect(c.t).toBeLessThan(T.attackOver);
  });

  it("roars with her fire until she goes under", () => {
    const ev = storyEvents();
    expect(lexingtonFireBed(ev, T.blast1 - 1)).toBe(0);
    expect(lexingtonFireBed(ev, T.blast5)).toBeGreaterThan(0.5);
    expect(lexingtonFireBed(ev, T.sunk + 1)).toBe(0);
  });

  it("is a day bed with a breeze, her engines following her way", () => {
    const base = {
      steam: false,
      underwater: false,
      speed: 1,
      power: 1,
      strain: 0,
      ship: "lexington" as const,
    };
    const going = bedTargets({ ...base, way: 1 }, true);
    const stopped = bedTargets({ ...base, way: 0 }, true);
    expect(going.night).toBe(0);
    expect(going.wind).toBeGreaterThan(0);
    expect(going.engines).toBeGreaterThan(0);
    expect(stopped.engines).toBe(0);
  });
});
