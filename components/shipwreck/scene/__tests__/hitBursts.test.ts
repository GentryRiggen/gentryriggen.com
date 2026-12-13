import { hitTimeS } from "@/lib/shipwreck/playback";
import { SHIPS, WRECK_IDS, specFor } from "@/lib/shipwreck/ships";
import {
  hullOpenings,
  type Opening,
  type ShipSpec,
} from "@/lib/shipwreck/ships/types";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import { buildHull } from "@/lib/shipwreck/sim/geometry";
import {
  torpedoHits,
  torpedoHitXs,
  whatIfOpenings,
  whatIfRealIds,
  whatIfSpots,
} from "@/lib/shipwreck/sim/run";
import type { SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import { hitColumnTimes } from "../afternoonEffects";
import {
  FX_BUDGET,
  FX_POOL,
  FxBuffer,
  type DamageFxFrame,
} from "../damageFx/fxFrame";
import {
  BURST_LIFE_S,
  HitBursts,
  SCRAPE_S,
  SHAKE_M,
  SHAKE_S,
  burstAmount,
  hitsOf,
  impactShakeAt,
  shakeOf,
  type HitEvent,
} from "../damageFx/hitBursts";
import type { SceneRuntime } from "../runtime";

/** Her run's first moments without running the sim: the events her spec
 *  makes certain (the collision at 0, her scripted explosions, an air
 *  raid's magazine blast) and two frames of her floating level. */
function syntheticTrack(spec: ShipSpec): SimTrack {
  const events: SimEvent[] = [];
  if (!spec.rammer?.passBy) events.push({ t: 0, realT: 0, kind: "collision" });
  for (const e of spec.scripted)
    if (e.kind === "explosion")
      events.push({ t: e.t, realT: e.t, kind: "explosion" });
  if (spec.bomb)
    events.push({
      t: spec.bomb.blastT,
      realT: spec.bomb.blastT,
      kind: "explosion",
    });
  const frame = (t: number): SimFrame => ({
    t,
    realT: t,
    bodies: [{ part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }],
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: [],
  });
  return {
    frames: [frame(-60), frame(10000)],
    events: events.sort((a, b) => a.t - b.t),
    outcome: "floated",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: 10000,
  };
}

/** The store's `hits` for her real run (the 1.1 rule's first hole). */
function storeHitXs(spec: ShipSpec, openings: readonly Opening[]): number[] {
  if (spec.cause !== "torpedo" && spec.cause !== "mine") return [];
  const hole = openings.find((o) => o.side === "starboard" && (o.t ?? 0) === 0);
  return hole ? [hole.x] : [];
}

function realHits(spec: ShipSpec): HitEvent[] {
  const openings = hullOpenings(spec.realNight);
  return hitsOf(spec, syntheticTrack(spec), openings, {
    hitXs: storeHitXs(spec, openings),
    hull: buildHull(spec),
  });
}

const uniqueTimes = (openings: readonly Opening[]) =>
  [...new Set(openings.map((o) => o.t ?? 0))].sort((a, b) => a - b);

const HIT_CAUSES = new Set<ShipSpec["cause"]>([
  "iceberg",
  "torpedo",
  "mine",
  "collision",
  "rocks",
  "bomb",
]);

describe("hitsOf: every story ship's hits", () => {
  it.each(WRECK_IDS.map((id) => [id]))("%s", (id) => {
    const spec = SHIPS[id];
    const hits = realHits(spec);
    const openings = hullOpenings(spec.realNight);
    if (!HIT_CAUSES.has(spec.cause)) {
      expect(hits).toEqual([]);
      return;
    }
    expect(hits.length).toBeGreaterThan(0);
    for (let k = 1; k < hits.length; k += 1)
      expect(hits[k].t).toBeGreaterThanOrEqual(hits[k - 1].t);
    for (const h of hits) {
      expect(Number.isFinite(h.x + h.y + h.z + h.t)).toBe(true);
      // On her own side of her, outside her hull.
      expect(Math.sign(h.y)).toBe(h.side === "port" ? 1 : -1);
      expect(h.strength).toBeGreaterThan(0);
      expect(h.strength).toBeLessThanOrEqual(1);
    }
    const times = hits.map((h) => h.t);
    switch (spec.cause) {
      case "iceberg": {
        // Down her side, forward first, over the scrape.
        expect(times[0]).toBe(0);
        expect(times[times.length - 1]).toBeCloseTo(SCRAPE_S, 6);
        for (let k = 1; k < hits.length; k += 1)
          expect(hits[k].x).toBeLessThan(hits[k - 1].x);
        const xs = openings.map((o) => o.x);
        expect(hits[0].x).toBe(Math.max(...xs));
        expect(hits[hits.length - 1].x).toBe(Math.min(...xs));
        break;
      }
      case "rocks":
        expect(times).toEqual(uniqueTimes(openings));
        expect(hits.map((h) => h.x)).toEqual(
          [...openings].sort((a, b) => (a.t ?? 0) - (b.t ?? 0)).map((o) => o.x)
        );
        break;
      case "torpedo":
        if (spec.torpedo) {
          // Her own hits: when and where the sim lands each torpedo.
          const real = torpedoHits(spec, whatIfRealIds(spec));
          expect(times).toEqual(real.map((h) => h.t).sort((a, b) => a - b));
          expect(times).toEqual(uniqueTimes(openings));
          const byT = [...real].sort((a, b) => a.t - b.t);
          hits.forEach((h, k) => {
            expect(h.x).toBeCloseTo(byT[k].x, 0);
            expect(h.side).toBe(spec.torpedo!.side);
          });
        } else {
          expect(times).toEqual([0]);
          expect(hits[0].x).toBe(storeHitXs(spec, openings)[0]);
        }
        break;
      case "mine": {
        expect(times).toEqual(uniqueTimes(openings));
        const blast = syntheticTrack(spec).events.find(
          (e) => e.kind === "explosion"
        );
        expect(times[0]).toBe(blast?.t);
        break;
      }
      case "collision":
        expect(times).toEqual([0]);
        expect(hits[0].kind).toBe("ram");
        expect(hits[0].x).toBe(spec.rammer!.hitX);
        expect(hits[0].side).toBe(spec.rammer!.side);
        break;
      case "bomb": {
        const bomb = spec.bomb!;
        expect(times).toEqual(
          [...bomb.nearMisses.map((m) => m.t), bomb.blastT].sort(
            (a, b) => a - b
          )
        );
        break;
      }
    }
  });
});

describe("hitsOf: other runs", () => {
  it("a torpedo ship's What if: one per hit at hitTimeS (the store's hits)", () => {
    const spec = SHIPS.lusitania;
    const ids = whatIfSpots(spec).slice(0, 3);
    const openings = hullOpenings(whatIfOpenings(spec, ids));
    const xs = torpedoHitXs(spec, ids);
    expect(xs.length).toBe(3);
    const hits = hitsOf(spec, syntheticTrack(spec), openings, { hitXs: xs });
    expect(hits.map((h) => h.t)).toEqual(xs.map((_, k) => hitTimeS(k, 3)));
    expect(hits.map((h) => h.x)).toEqual(xs);
  });

  it("a mine What if: as the afternoon's columns (hitColumnTimes)", () => {
    const spec = SHIPS.britannic;
    const ids = whatIfSpots(spec).slice(0, 2);
    const openings = hullOpenings(whatIfOpenings(spec, ids));
    const track = syntheticTrack(spec);
    const hits = hitsOf(spec, track, openings);
    expect(hits.map((h) => h.t)).toEqual(
      hitColumnTimes("mine", track.events, 2)
    );
  });

  it("the berg in another ship's story scrapes down her side too", () => {
    const spec = specFor("icon", "titanic");
    expect(spec.cause).toBe("iceberg");
    const hits = hitsOf(
      spec,
      syntheticTrack(spec),
      hullOpenings(spec.realNight)
    );
    expect(hits.length).toBeGreaterThan(1);
    expect(hits.every((h) => h.kind === "iceberg")).toBe(true);
  });

  it("a giant in the Lusitania's story is torpedoed at 0", () => {
    const spec = specFor("icon", "lusitania");
    const openings = hullOpenings(spec.realNight);
    const hits = hitsOf(spec, syntheticTrack(spec), openings, {
      hitXs: storeHitXs(spec, openings),
    });
    expect(hits.map((h) => [h.kind, h.t])).toEqual([["torpedo", 0]]);
  });

  it("no blow, no hit: a rammer steaming past, a rock missed", () => {
    const heritage = SHIPS.heritage;
    const passBy: ShipSpec = {
      ...heritage,
      rammer: { ...heritage.rammer!, passBy: true },
    };
    expect(hitsOf(passBy, syntheticTrack(passBy), [])).toEqual([]);
    const concordia = SHIPS.concordia;
    const noEvents = { ...syntheticTrack(concordia), events: [] };
    expect(
      hitsOf(concordia, noEvents, hullOpenings(concordia.realNight))
    ).toEqual([]);
  });

  it("no openings, no hit", () => {
    for (const id of WRECK_IDS) {
      const spec = SHIPS[id];
      const hits = hitsOf(spec, syntheticTrack(spec), []);
      // A bomb's near misses are in the water whatever her holes.
      expect(hits.every((h) => h.kind === "bomb")).toBe(true);
    }
  });
});

function fxFrame(
  spec: ShipSpec,
  t: number,
  over: Partial<DamageFxFrame> = {}
): DamageFxFrame {
  const track = syntheticTrack(spec);
  const openings = hullOpenings(spec.realNight);
  return {
    spec,
    hull: buildHull(spec),
    track,
    frame: track.frames[0],
    t,
    wall: 3.7,
    played: 3.7,
    dt: 1 / 60,
    quality: "high",
    reducedMotion: false,
    day: false,
    openings,
    hits: storeHitXs(spec, openings),
    seaY: () => 0,
    runtime: {} as SceneRuntime,
    ...over,
  };
}

function drawAt(
  fx: HitBursts,
  spec: ShipSpec,
  t: number,
  over: Partial<DamageFxFrame> = {}
): FxBuffer {
  const out = new FxBuffer(FX_POOL);
  fx.update(fxFrame(spec, t, over), out);
  return out;
}

describe("HitBursts: the bursts", () => {
  const spec = SHIPS.lusitania;
  const hull = buildHull(spec);

  it("burstAmount: nothing before, full just after, nothing after its life", () => {
    for (const kind of Object.keys(BURST_LIFE_S) as HitEvent["kind"][]) {
      const life = BURST_LIFE_S[kind];
      expect(burstAmount(kind, -0.01)).toBe(0);
      expect(burstAmount(kind, 0.2)).toBeGreaterThan(0.9);
      expect(burstAmount(kind, life / 2)).toBeLessThan(burstAmount(kind, 0.2));
      expect(burstAmount(kind, life)).toBe(0);
      expect(life).toBeGreaterThanOrEqual(6);
      expect(life).toBeLessThanOrEqual(8);
    }
  });

  it("draws nothing before the hit, a burst after it, nothing once over", () => {
    const fx = new HitBursts(spec, hull);
    expect(drawAt(fx, spec, -1).n).toBe(0);
    const just = drawAt(fx, spec, 0.4);
    expect(just.n).toBeGreaterThan(50);
    expect(just.n).toBeLessThanOrEqual(FX_BUDGET.high.hits);
    expect(drawAt(fx, spec, 4).n).toBeGreaterThan(0);
    expect(drawAt(fx, spec, BURST_LIFE_S.torpedo + 0.1).n).toBe(0);
  });

  it("stays in each tier's budget, finite, at the hole on the sea", () => {
    const fx = new HitBursts(spec, hull);
    const hit = realHits(spec)[0];
    for (const quality of ["high", "medium", "low"] as const) {
      const out = drawAt(fx, spec, 1, { quality });
      expect(out.n).toBeGreaterThan(0);
      expect(out.n).toBeLessThanOrEqual(FX_BUDGET[quality].hits);
      for (let i = 0; i < out.n; i += 1) {
        const x = out.P[i * 3];
        const y = out.P[i * 3 + 1];
        const z = out.P[i * 3 + 2];
        expect(Number.isFinite(x + y + z + out.S[i] + out.C[i * 4 + 3])).toBe(
          true
        );
        // Three's x is her x, three's z her −y (she lies level at 0).
        expect(Math.hypot(x - hit.x, z + hit.y)).toBeLessThan(60);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThan(40);
      }
    }
  });

  it("is the same frame for the same time (seeking), whatever came before", () => {
    const a = drawAt(new HitBursts(spec, hull), spec, 2.5);
    const fx = new HitBursts(spec, hull);
    drawAt(fx, spec, 6);
    const b = drawAt(fx, spec, 2.5);
    expect(b.n).toBe(a.n);
    expect(Array.from(b.P.slice(0, b.n * 3))).toEqual(
      Array.from(a.P.slice(0, a.n * 3))
    );
  });

  it("by day (the afternoon's column stands there) throws only low spray", () => {
    const fx = new HitBursts(spec, hull);
    const top = (out: FxBuffer) => {
      let m = 0;
      for (let i = 0; i < out.n; i += 1) m = Math.max(m, out.P[i * 3 + 1]);
      return m;
    };
    const night = top(drawAt(fx, spec, 1.5, { day: false }));
    const day = top(drawAt(fx, spec, 1.5, { day: true }));
    expect(night).toBeGreaterThan(10);
    expect(day).toBeLessThan(night / 2);
  });

  it("reduced motion: calmer (lower) spray", () => {
    const fx = new HitBursts(spec, hull);
    const top = (out: FxBuffer) => {
      let m = 0;
      for (let i = 0; i < out.n; i += 1) m = Math.max(m, out.P[i * 3 + 1]);
      return m;
    };
    expect(top(drawAt(fx, spec, 1, { reducedMotion: true }))).toBeLessThan(
      top(drawAt(fx, spec, 1))
    );
  });

  it("the Titanic's berg bursts down her side over the scrape", () => {
    const titanic = SHIPS.titanic;
    const fx = new HitBursts(titanic, buildHull(titanic));
    expect(drawAt(fx, titanic, -0.5).n).toBe(0);
    expect(drawAt(fx, titanic, 0.5).n).toBeGreaterThan(0);
    expect(drawAt(fx, titanic, SCRAPE_S).n).toBeGreaterThan(0);
    expect(drawAt(fx, titanic, SCRAPE_S + BURST_LIFE_S.iceberg + 0.1).n).toBe(
      0
    );
  });
});

describe("the jolt", () => {
  it("peaks just after a hit and dies away to 0 within SHAKE_S", () => {
    const hit: HitEvent = {
      t: 5,
      kind: "torpedo",
      x: 0,
      y: -10,
      z: 9,
      side: "starboard",
      strength: 1,
    };
    expect(shakeOf([hit], 4.99)).toBe(0);
    const peak = shakeOf([hit], 5.06);
    expect(peak).toBeCloseTo(SHAKE_M.torpedo, 1);
    let last = peak;
    for (let a = 0.1; a < SHAKE_S.torpedo; a += 0.1) {
      const v = shakeOf([hit], 5 + a);
      expect(v).toBeLessThanOrEqual(last + 1e-9);
      last = v;
    }
    expect(shakeOf([hit], 5 + SHAKE_S.torpedo)).toBe(0);
  });

  it("the berg's is a gentle rumble; a torpedo's a jolt (from the frame)", () => {
    const titanic = SHIPS.titanic;
    const berg = impactShakeAt(fxFrame(titanic, 0.1));
    expect(berg).toBeGreaterThan(0.05);
    expect(berg).toBeLessThanOrEqual(0.16);
    const lus = SHIPS.lusitania;
    expect(impactShakeAt(fxFrame(lus, 0.1))).toBeGreaterThan(0.4);
    expect(impactShakeAt(fxFrame(lus, 3))).toBe(0);
    expect(impactShakeAt(fxFrame(lus, -1))).toBe(0);
  });

  it("no hits, no jolt", () => {
    const spec = SHIPS.elizabeth;
    for (const t of [0, 1, 100])
      expect(impactShakeAt(fxFrame(spec, t))).toBe(0);
  });
});
