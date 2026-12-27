import { peopleSplashCues } from "@/components/shipwreck/audio/peopleCues";
import { recipeFor } from "@/components/shipwreck/model/shipModel";
import { showsPeople } from "@/lib/shipwreck/people/boatPeople";
import { PEOPLE_MODES } from "@/lib/shipwreck/people/mode";
import {
  CRAFT_SIZE,
  DROP_MAX_M,
  craftAt,
  createSplashState,
  splashPersonAt,
  splashPlan,
  splashShotAt,
  type SplashPlan,
} from "@/lib/shipwreck/people/splash";
import { isInShip } from "@/lib/shipwreck/people/splashShape";
import {
  showsInWater,
  showsSplashes,
  splashBursts,
} from "@/lib/shipwreck/people/splashWindow";
import {
  rescueShipAt,
  rescuersFor,
  type RescueShipState,
} from "@/lib/shipwreck/people/rescue";
import { runEndT } from "@/lib/shipwreck/story";
import {
  SHIP_IDS,
  WRECK_IDS,
  defaultWreckOf,
  getShip,
  specFor,
} from "@/lib/shipwreck/ships";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";
import { simulate } from "@/lib/shipwreck/sim/run";
import { sampleTrack, type SimTrack } from "@/lib/shipwreck/sim/track";
import { earthToShip, type V3 } from "@/lib/shipwreck/walk/slope";
import { splashShapeOf } from "../shipShape";
import { surroundingsOf } from "../surroundings";

/**
 * People in the water (design 2026-12-25, "People in the water"), on real
 * runs: everyone who falls clears her, comes up and is in a boat before the
 * end, and nobody at all where the brief says so.
 */

interface Night {
  ship: ShipId;
  story: WreckId;
  track: SimTrack;
  shape: ReturnType<typeof splashShapeOf>;
  plan: SplashPlan;
  isBlocked: ReturnType<typeof surroundingsOf>;
  isEveryone: boolean;
}
const OPTS = { people: 54, crafts: 8, modern: false };
/** Everybody jumps (1.80), as `SplashPeople.ts` asks for it. */
const ALL = { people: 170, crafts: 25, modern: false, isEveryone: true };

function nightOf(
  ship: ShipId,
  isEveryone = false,
  story: WreckId = defaultWreckOf(ship)
): Night {
  const opts = isEveryone ? ALL : OPTS;
  const spec = specFor(ship, story === ship ? null : story);
  const track = simulate(spec, spec.realNight, {});
  const shape = splashShapeOf(recipeFor(spec));
  const isBlocked = surroundingsOf(spec, track, spec.realNight);
  const plan = splashPlan(track, ship, story, shape, { ...opts, isBlocked });
  if (!plan) throw new Error(`nobody comes off the ${ship}`);
  return { ship, story, track, shape, plan, isBlocked, isEveryone };
}

/** One that settles by the bow, one that rolls over and under, one that lies
 *  on her side ashore, one keel up, and one at a wharf. */
const SHIPS = [
  "lusitania",
  "britannic",
  "empress",
  "concordia",
  "poseidon",
  "heritage",
] as const;
const NIGHTS = SHIPS.map((id) => nightOf(id));
const CROWDS = (
  [
    ...SHIPS,
    "titanic",
    "storstad",
    // Ships that stay up (1.81).
    "olympic",
    "triumph",
    "icon",
    "wonder",
    "asphalt",
    "stockholm",
  ] as const
).map((id) => nightOf(id, true));

describe.each(
  [...NIGHTS, ...CROWDS].map(
    (n) => [n.isEveryone ? `${n.ship}'s crowd` : n.ship, n] as const
  )
)("the %s's people", (_id, n) => {
  const { plan, track, shape } = n;
  const end = track.frames[track.frames.length - 1].t;

  it("are a good many, one after another, in several ways", () => {
    expect(plan.people.length).toBeGreaterThanOrEqual(25);
    expect(new Set(plan.people.map((p) => p.kind)).size).toBeGreaterThan(3);
    for (const w of plan.windows) {
      const hits = plan.people
        .map((p) => p.hitT)
        .filter((t) => t >= w.from && t <= w.to)
        .sort((a, b) => a - b);
      // Never long with nothing to watch.
      for (let i = 1; i < hits.length; i += 1)
        expect(hits[i] - hits[i - 1]).toBeLessThan(9);
    }
  });

  it("all come up and are in a boat before the run ends", () => {
    for (const p of plan.people) {
      const order = [
        p.showT,
        p.leadT,
        p.jumpT,
        p.hitT,
        p.swimT,
        p.reachT,
        p.climbT,
        p.safeT,
      ];
      for (let i = 1; i < order.length; i += 1)
        expect(order[i]).toBeGreaterThanOrEqual(order[i - 1]);
      expect(p.safeT).toBeLessThan(end - 1);
      const c = plan.crafts[p.craft];
      expect(c).toBeDefined();
      expect(c.leaveT).toBeGreaterThan(p.safeT);
      const s = splashPersonAt(
        p,
        end,
        sampleTrack(track, end).bodies,
        createSplashState()
      );
      expect(s.where).toBe("boat");
    }
  });

  it("have a seat each, and climb in one at a time", () => {
    plan.crafts.forEach((c, i) => {
      const mine = plan.people.filter((p) => p.craft === i);
      expect(mine.length).toBeGreaterThan(0);
      expect(mine.length).toBeLessThanOrEqual(CRAFT_SIZE[c.kind].seats);
      expect(new Set(mine.map((p) => p.seat)).size).toBe(mine.length);
      const at = mine.map((p) => p.climbT).sort((a, b) => a - b);
      for (let k = 1; k < at.length; k += 1)
        expect(at[k] - at[k - 1]).toBeGreaterThan(1);
    });
  });

  it("never touch her on the way down or in the water, and never jump", () => {
    const s = createSplashState();
    const q: V3 = [0, 0, 0];
    for (const p of plan.people) {
      expect(p.p0[2]).toBeLessThanOrEqual(DROP_MAX_M);
      let was: V3 | null = null;
      for (let t = p.jumpT + 0.45; t < p.climbT; t += 0.1) {
        const { bodies } = sampleTrack(track, t);
        splashPersonAt(p, t, bodies, s);
        // (The scene brings a swimmer from where they bob up to the boat.)
        const c = plan.crafts[p.craft];
        const u = s.where === "swim" ? s.u * 0.9 : 0;
        const x = s.x + (c.x - s.x) * u;
        const y = s.y + (c.y - s.y) * u;
        for (const up of s.where === "air" ? [0.1, 0.9, 1.7] : [0.1])
          for (const b of bodies) {
            earthToShip(b, [x, y, s.z + up], q);
            const cut = track.breakX;
            expect(
              isInShip(
                shape,
                q[0],
                q[1],
                q[2],
                0,
                b.part === "bow" && cut !== null ? cut : -Infinity,
                b.part === "stern" && cut !== null ? cut : Infinity
              )
            ).toBe(false);
          }
        if (s.where !== "air")
          expect(n.isBlocked?.(x, y, t, 0) ?? false).toBe(false);
        // A tenth of a second is never more than a fall's 3 m.
        if (was)
          expect(Math.hypot(x - was[0], y - was[1], s.z - was[2])).toBeLessThan(
            3
          );
        was = [x, y, s.z];
      }
    }
  });

  it("the boats keep clear of her too, all the way", () => {
    const o = { shown: 0, x: 0, y: 0, yaw: 0, way: 0 };
    const q: V3 = [0, 0, 0];
    for (const c of plan.crafts)
      for (let t = c.showT; t <= end; t += 2) {
        craftAt(c, t, o);
        if (o.shown < 0.05) continue;
        for (const b of sampleTrack(track, t).bodies) {
          earthToShip(b, [o.x, o.y, 0.5], q);
          expect(isInShip(shape, q[0], q[1], q[2], 1)).toBe(false);
        }
      }
  });

  it("are the same at the same time, whichever way it is reached", () => {
    const again = splashPlan(track, n.ship, n.story, shape, {
      ...(n.isEveryone ? ALL : OPTS),
      isBlocked: n.isBlocked,
    });
    expect(again).toEqual(plan);
    const w = plan.windows[plan.windows.length - 1];
    const at = (t: number) =>
      plan.people.map((p) => ({
        ...splashPersonAt(
          p,
          t,
          sampleTrack(track, t).bodies,
          createSplashState()
        ),
      }));
    const ts = [w.from + 5, w.from + 12, w.to - 3];
    const forward = ts.map(at);
    const back = [...ts].reverse().map(at).reverse();
    expect(back).toEqual(forward);
  });

  it("are heard going in, and watched from clear of her", () => {
    const cues = peopleSplashCues(plan);
    expect(cues).toHaveLength(plan.people.length);
    expect(cues.every((c, i) => !i || c.t >= cues[i - 1].t)).toBe(true);
    expect(plan.shots.length).toBeGreaterThan(0);
    const out = { at: [0, 0, 0] as V3, look: [0, 0, 0] as V3 };
    const s = plan.shots[0];
    expect(splashShotAt(plan, (s.from + s.to) / 2, out)).toBe(true);
    expect(out.at[2]).toBeGreaterThan(5);
    expect(splashShotAt(plan, s.to + 5, out)).toBe(false);
  });
});

describe("everybody jumps (1.80)", () => {
  it.each(CROWDS.map((n) => [n.ship, n] as const))(
    "the %s: a crowd, bobbing about a good while",
    (_id, { plan }) => {
      expect(plan.people.length).toBeGreaterThanOrEqual(80);
      const bobs = plan.people
        .map((p) => p.swimT - p.holdT!)
        .sort((a, b) => a - b);
      expect(bobs[0]).toBeGreaterThanOrEqual(0);
      expect(bobs[Math.floor(bobs.length / 2)]).toBeGreaterThan(8);
      // A place each in the water.
      plan.people.forEach((p, i) =>
        plan.people
          .slice(0, i)
          .forEach((q) =>
            expect(
              Math.hypot(p.hold![0] - q.hold![0], p.hold![1] - q.hold![1])
            ).toBeGreaterThan(2)
          )
      );
    }
  );

  it("nobody stands in anybody else on deck", () => {
    for (const { plan } of CROWDS)
      plan.people.forEach((p, i) =>
        plan.people.slice(0, i).forEach((q) => {
          const isBoth = p.showT < q.leadT && q.showT < p.leadT;
          if (isBoth && p.part === q.part)
            expect(
              Math.hypot(...p.path[0].map((v, k) => v - q.path[0][k]))
            ).toBeGreaterThan(0.7);
        })
      );
  });
});

/** The big ship that comes for everybody (1.84), as the scene asks for it. */
const RESCUES = (
  ["titanic", "lusitania", "concordia", "vasa", "mary", "icon"] as const
).map((ship) => {
  const story = defaultWreckOf(ship);
  const spec = specFor(ship, story === ship ? null : story);
  const track = simulate(spec, spec.realNight, {});
  const shape = splashShapeOf(recipeFor(spec));
  const opts = {
    ...ALL,
    isBlocked: surroundingsOf(spec, track, spec.realNight),
    rescue: {
      people: 300,
      endT: runEndT(track, null, true) ?? undefined,
      by: rescuersFor(ship, story).map((id) => ({
        ship: id,
        shape: splashShapeOf(recipeFor(getShip(id))),
        draughtM: getShip(id).draught,
      })),
    },
  };
  const plan = splashPlan(track, ship, story, shape, opts);
  if (!plan?.rescue) throw new Error(`nobody comes for the ${ship}`);
  return { ship, track, shape, plan, rescue: plan.rescue };
});

describe.each(RESCUES.map((n) => [n.ship, n] as const))(
  "a big ship comes for the %s's people",
  (_id, { track, shape, plan, rescue }) => {
    const end = track.frames[track.frames.length - 1].t;

    it("and every one of them climbs her nets, none in a small boat", () => {
      expect(plan.people.length).toBeGreaterThanOrEqual(100);
      const last = plan.people.filter((p) => p.net);
      // (An early few may go with small boats, long before she comes.)
      expect(last.length).toBeGreaterThan(plan.people.length * 0.75);
      const s = createSplashState();
      const { bodies } = sampleTrack(track, Math.min(end, rescue.to));
      for (const p of plan.people) {
        splashPersonAt(p, rescue.to, bodies, s);
        expect(p.net ? ["rail", "none"] : ["boat", "none"]).toContain(s.where);
      }
    });

    it("clear of her all the way in", () => {
      const q: V3 = [0, 0, 0];
      const o: RescueShipState = { back: 0, way: 0, x: 0, y: 0 };
      const { bodies } = sampleTrack(track, Math.min(end, rescue.to));
      for (let t = rescue.from; t <= rescue.to; t += 3) {
        rescueShipAt(rescue, t, o);
        for (let u = -80; u <= 80; u += 10)
          for (const b of bodies) {
            earthToShip(
              b,
              [
                o.x + Math.cos(rescue.yaw) * u,
                o.y + Math.sin(rescue.yaw) * u,
                0.5,
              ],
              q
            );
            expect(isInShip(shape, q[0], q[1], q[2], 1)).toBe(false);
          }
      }
    });
  }
);

describe("where nobody falls in", () => {
  /** The brief's list, on its own: never add a ship to the game's. */
  const NEVER = ["arizona", "lexington", "fitzgerald"] as const;
  /** Real fires: nobody shown in the story, whoever plays it (1.84). */
  const NEVER_STORIES = ["normandie", "elizabeth", "endurance"] as const;

  it("is the excluded ships, as the ship or as the story", () => {
    const { track, shape } = NIGHTS[0];
    for (const id of NEVER)
      for (const other of SHIP_IDS) {
        expect(showsSplashes(id, other as WreckId)).toBe(false);
        if (WRECK_IDS.includes(id as WreckId))
          expect(showsSplashes(other, id)).toBe(false);
        // Even handed a run that sinks.
        expect(splashPlan(track, id, "lusitania", shape, OPTS)).toBeNull();
        expect(splashPlan(track, "lusitania", id, shape, OPTS)).toBeNull();
      }
    for (const story of NEVER_STORIES)
      for (const ship of SHIP_IDS)
        expect(showsSplashes(ship, story)).toBe(false);
    for (const id of ["vasa", "mary"] as const)
      expect(showsSplashes(id, id)).toBe(true);
    expect(showsSplashes("winterhaven", "winterhaven")).toBe(false);
    expect(showsSplashes("endurance", "endurance")).toBe(false);
    expect(showsPeople("endurance", "endurance")).toBe(true);
  });

  it("is every ship when the choice is Off or In the lifeboats", () => {
    for (const mode of PEOPLE_MODES)
      for (const ship of SHIP_IDS)
        for (const story of WRECK_IDS)
          expect(showsInWater(mode, ship, story)).toBe(
            (mode === "splash" || mode === "everyone") &&
              showsSplashes(ship, story)
          );
    expect(showsInWater("off", "titanic", "titanic")).toBe(false);
    expect(showsInWater("boats", "titanic", "titanic")).toBe(false);
    expect(showsInWater("splash", "titanic", "titanic")).toBe(true);
    expect(showsInWater("everyone", "titanic", "titanic")).toBe(true);
  });

  it("is a ship that stays up, unless everybody jumps", () => {
    const spec = specFor("olympic", null);
    const track = simulate(spec, spec.realNight, {});
    expect(splashBursts(track)).toHaveLength(0);
    expect(
      splashPlan(
        track,
        "olympic",
        "olympic",
        splashShapeOf(recipeFor(spec)),
        OPTS
      )
    ).toBeNull();
  });

  it("is a run still being worked out", () => {
    expect(
      splashPlan(null, "titanic", "titanic", NIGHTS[0].shape, OPTS)
    ).toBeNull();
  });
});
