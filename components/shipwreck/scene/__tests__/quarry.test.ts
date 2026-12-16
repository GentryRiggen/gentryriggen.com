import { dollarPeoplePlan } from "@/lib/shipwreck/leaky/people";
import { getShip, specFor } from "@/lib/shipwreck/ships";
import { leaksPluggedSpec } from "@/lib/shipwreck/ships/leaksPlugged";
import { lakeScaleFor } from "@/lib/shipwreck/ships/quarry";
import type { ShipId, ShipSpec } from "@/lib/shipwreck/ships/types";
import { winterhaven } from "@/lib/shipwreck/ships/winterhaven";
import { simulate, whatIfOpenings } from "@/lib/shipwreck/sim/run";
import { sampleTrack, type SimTrack } from "@/lib/shipwreck/sim/track";
import {
  cinematicShot,
  groundFor,
  lifeboatView,
  shipToThree,
  shotView,
  underwaterView,
  type ShotContext,
  type View,
} from "../cameraMath";
import {
  BUBBLE_POOL,
  BubbleBuffer,
  LeakBubbles,
  type BubbleScene,
} from "../leakBubbles";
import {
  BUOYS,
  CRANE,
  LEDGE_PEOPLE,
  QUARRY_DEPTH_M,
  QUARRY_SHORE,
  quarryGround,
  SHED,
  shoreNear,
} from "../quarryLayout";
import {
  buildCraneGeometry,
  buildMotorboatGeometry,
  buildQuarryGeometry,
} from "../quarryMesh";
import { QUARRY_SHOTS, quarryShot } from "../quarryShots";

/**
 * The $1 Yacht's quarry (README "The $1 Yacht's quarry"): the lake has room
 * for her whole story, and for a bigger ship's; every camera stays out of
 * the rock; her shots follow her own moments; and her bubbles are the same
 * for the same shown second.
 */

const real = simulate(winterhaven, winterhaven.realNight, {});
const plugged = leaksPluggedSpec(winterhaven);
const guests: ShipId[] = ["titanic", "vasa"];

const runs: [string, ShipSpec, SimTrack][] = [
  ["her real morning", winterhaven, real],
  [
    "her bow leaking",
    winterhaven,
    simulate(winterhaven, whatIfOpenings(winterhaven, ["bow"]), {}),
  ],
  [
    "her cabin leaking",
    winterhaven,
    simulate(winterhaven, whatIfOpenings(winterhaven, ["cabin"]), {}),
  ],
  ["every leak plugged", plugged, simulate(plugged, [], {})],
  ...guests.map((id): [string, ShipSpec, SimTrack] => {
    const spec = specFor(id, "winterhaven");
    return [`the ${id} there`, spec, simulate(spec, spec.realNight, {})];
  }),
];

function contextAt(spec: ShipSpec, track: SimTrack, t: number): ShotContext {
  return {
    ship: "winterhaven",
    hull: spec.id,
    t,
    wall: t * 0.7,
    bodies: sampleTrack(track, t).bodies,
    breakX: track.breakX,
    seaDepthM: spec.seaDepthM,
  };
}

describe("the quarry's layout", () => {
  it("is a closed lake round her, the ledge on her port side", () => {
    expect(shoreNear(0, 0).inland).toBeLessThan(-18);
    const ledge = QUARRY_SHORE.filter((p) => p.ledge > 0.9);
    expect(ledge.length).toBeGreaterThan(30);
    for (const p of ledge) {
      expect(p.z).toBeLessThan(0);
      expect(p.top).toBeLessThan(3.2);
    }
    // Rock or trees every way: no open horizon.
    const ground = quarryGround(1);
    for (let a = 0; a < 64; a += 1) {
      const c = Math.cos((a / 64) * Math.PI * 2);
      const s = Math.sin((a / 64) * Math.PI * 2);
      let highest = -99;
      for (let r = 10; r < 400; r += 4)
        highest = Math.max(highest, ground(c * r, s * r));
      expect(highest).toBeGreaterThan(8);
    }
  });

  it("stands the crane, the shed and the people on the ledge", () => {
    for (const p of [CRANE, SHED, ...LEDGE_PEOPLE]) {
      const { point, inland } = shoreNear(p.x, p.z);
      expect(inland).toBeGreaterThan(1.5);
      expect(inland).toBeLessThan(point.woods - 8);
    }
    for (const b of BUOYS) expect(shoreNear(b.x, b.z).inland).toBeLessThan(-4);
    expect(BUOYS.map((b) => b.digit).sort()).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
  });

  it("builds sound meshes within its budget", () => {
    const geos = [
      buildQuarryGeometry("high"),
      buildCraneGeometry(33, 25),
      buildMotorboatGeometry(),
    ];
    let triangles = 0;
    for (const g of geos) {
      const pos = g.getAttribute("position");
      const nor = g.getAttribute("normal");
      triangles += pos.count / 3;
      for (let i = 0; i < pos.count; i += 1) {
        expect(Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))).toBe(
          true
        );
        const l = Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i));
        if (Math.abs(l - 1) > 0.01) throw new Error(`normal ${i}: ${l}`);
      }
      g.dispose();
    }
    expect(triangles).toBeLessThan(40000);
  });
});

describe.each(runs)("the lake with %s", (_name, spec, track) => {
  const k = lakeScaleFor(spec, winterhaven);

  it("keeps her clear of the rock and the buoys", () => {
    for (let i = 0; i < track.frames.length; i += 10)
      for (const b of track.frames[i].bodies)
        for (const u of [-0.5, -0.25, 0, 0.25, 0.5])
          for (const v of [-0.5, 0.5]) {
            const p = shipToThree(b, [
              u * spec.loa,
              v * spec.beam,
              spec.draught,
            ]);
            const x = p[0] / k;
            const z = p[2] / k;
            expect(shoreNear(x, z).inland).toBeLessThan(-6);
            for (const q of BUOYS)
              expect(Math.hypot(q.x - x, q.z - z)).toBeGreaterThan(q.r + 1.5);
          }
  });

  it("never stands a camera in the rock, the trees or the bottom", () => {
    const ground = groundFor("winterhaven", spec);
    if (!ground) throw new Error("no ground");
    const clear = (v: View, what: string) => {
      const g = ground(v.pos[0], v.pos[2]);
      if (v.pos[1] < g + 2)
        throw new Error(`${what}: ${v.pos.join(", ")} over ${g}`);
    };
    const calm = spec.leaksPlugged === true;
    for (let t = -15; t <= track.endT; t += track.endT / 120) {
      const ctx = contextAt(spec, track, Math.max(0, t));
      ctx.t = t;
      const shot = cinematicShot(track, t, "winterhaven", true, calm);
      expect(QUARRY_SHOTS).toContain(shot);
      clear(shotView(shot, ctx), `${shot} at ${t}`);
      clear(lifeboatView(ctx), `the boat camera at ${t}`);
      clear(underwaterView(ctx), `the under-water camera at ${t}`);
    }
  });
});

describe("her shots", () => {
  it("follow her real morning: launch to the bottom of the lake", () => {
    const seen: string[] = [];
    for (let t = -15; t <= real.endT; t += 0.5) {
      const shot = quarryShot(real, t);
      if (seen[seen.length - 1] !== shot) seen.push(shot);
    }
    expect(seen).toEqual([
      "quarry-launch",
      "quarry-ledge",
      "quarry-leak",
      "quarry-jump",
      "quarry-tip",
      "quarry-bow",
      "quarry-gone",
      "quarry-under",
    ]);
  });

  it("has the jumps on camera", () => {
    const plan = dollarPeoplePlan(real, winterhaven);
    if (!plan) throw new Error("no plan");
    expect(quarryShot(real, plan.firstJumpT)).toBe("quarry-jump");
    for (const j of plan.jumps.slice(0, 3))
      expect(quarryShot(real, j.jumpT)).toBe("quarry-tip");
    expect(quarryShot(real, plan.jumps[4].jumpT)).toBe("quarry-bow");
  });

  it("only floats and drives off with every leak plugged, or on the title", () => {
    const [, spec, track] = runs[3];
    expect(spec.leaksPlugged).toBe(true);
    for (let t = 40; t < track.endT; t += 10)
      expect(cinematicShot(track, t, "winterhaven", false, true)).toBe(
        "quarry-float"
      );
    expect(cinematicShot(track, 0, "winterhaven", false)).toBe("quarry-float");
  });

  it("grow with the lake for a bigger ship", () => {
    const at = (hull: ShipId) => {
      const ctx = contextAt({ ...winterhaven, id: hull }, real, 60);
      const v = shotView("quarry-leak", ctx);
      return Math.hypot(
        v.pos[0] - v.target[0],
        v.pos[1] - v.target[1],
        v.pos[2] - v.target[2]
      );
    };
    expect(at("titanic") / at("winterhaven")).toBeCloseTo(
      getShip("titanic").loa / 17,
      1
    );
  });

  it("knows the lake's floor and its trees", () => {
    const ground = quarryGround(2);
    expect(ground(0, 0)).toBe(-QUARRY_DEPTH_M * 2);
    expect(ground(0, -140)).toBeGreaterThan(30);
  });
});

describe("her bubbles", () => {
  const plan = dollarPeoplePlan(real, winterhaven);
  const scene = (t: number, people = true): BubbleScene => ({
    spec: winterhaven,
    track: real,
    pose: sampleTrack(real, t).bodies[0],
    t,
    seaY: () => 0,
    people: people ? { plan } : null,
  });

  it("are the same for the same second, whatever came before", () => {
    const a = new BubbleBuffer();
    const b = new BubbleBuffer();
    const one = new LeakBubbles();
    const two = new LeakBubbles();
    two.update(scene(20), b);
    two.update(scene(240), b);
    for (const t of [12, 97.4, 141, 190, 236]) {
      one.update(scene(t), a);
      two.update(scene(t), b);
      expect(a.n).toBeGreaterThan(10);
      expect(b.n).toBe(a.n);
      const drawn = (o: BubbleBuffer) => Array.from(o.place.slice(0, o.n * 4));
      expect(drawn(b)).toEqual(drawn(a));
    }
  });

  it("are finite, within the pool, and over by the end", () => {
    const out = new BubbleBuffer();
    const fx = new LeakBubbles();
    let most = 0;
    for (let t = -15; t <= real.endT + 40; t += 0.5) {
      fx.update(scene(Math.min(t, real.endT + 40)), out);
      most = Math.max(most, out.n);
      for (let i = 0; i < out.n * 4; i += 1)
        if (!Number.isFinite(out.place[i])) throw new Error(`at ${t}`);
    }
    expect(most).toBeLessThan(BUBBLE_POOL);
    expect(most).toBeGreaterThan(80);
    fx.update(scene(real.endT + 40), out);
    expect(out.n).toBe(0);
  });

  it("none when nothing leaks", () => {
    const [, spec, track] = runs[3];
    const out = new BubbleBuffer();
    new LeakBubbles().update(
      {
        ...scene(90, false),
        spec,
        track,
        pose: sampleTrack(track, 90).bodies[0],
      },
      out
    );
    expect(out.n).toBe(0);
  });
});
