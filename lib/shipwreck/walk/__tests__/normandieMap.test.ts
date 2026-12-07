import { createHullSurface } from "@/components/shipwreck/model/hullSurface";
import {
  normandieRecipe,
  STERN_ROUND_M,
} from "@/components/shipwreck/model/normandieRecipe";
import { signedArea } from "../../interior/kit";
import { normandie } from "../../ships/normandie";
import type { BodyPose } from "../../sim/track";
import {
  NORMANDIE_SPOTS,
  NORMANDIE_WALK,
  normandieDeckEdge,
} from "../normandieDecks";
import { interiorFor, walkMapFor } from "../registry";
import { stepWalker, type StepContext, type WalkerState } from "../step";
import { floorZ, insideBlocker, pointInPolygon, WALK_RADIUS_M } from "../types";

const map = NORMANDIE_WALK;
const area = (id: string) => map.areas.find((a) => a.id === id)!;
const recipe = normandieRecipe(normandie);

describe("the Normandie's walk map", () => {
  it("is hers, open decks only (no rooms yet)", () => {
    expect(walkMapFor("normandie")).toBe(map);
    expect(interiorFor("normandie")).toBeNull();
    expect(map.areas.map((a) => a.id)).toEqual([
      "boat-deck",
      "sun-deck",
      "foredeck",
      "stern-deck",
    ]);
  });

  it("draws her deck edge as the model's hull does, round stern included", () => {
    const hull = createHullSurface(
      normandie,
      undefined,
      undefined,
      undefined,
      STERN_ROUND_M
    );
    for (let x = -154; x <= 158; x += 2)
      expect([
        x,
        Math.abs(normandieDeckEdge(x) - hull.topHalfBreadth(x)) < 0.2,
      ]).toEqual([x, true]);
  });

  it("lays areas on her decks, inside her beam, counter-clockwise", () => {
    const decks = normandie.decks.map((d) => d.name);
    for (const a of map.areas) {
      expect(decks).toContain(a.deck);
      expect(signedArea(a.outline)).toBeGreaterThan(0);
      for (const [, y] of a.outline)
        expect(Math.abs(y)).toBeLessThanOrEqual(normandie.beam / 2);
    }
  });

  it("rails only her sides over the river; edges over a lower deck are walls", () => {
    const boat = area("boat-deck");
    const walls = new Set(boat.wallEdges);
    const n = boat.outline.length;
    for (let i = 0; i < n; i += 1) {
      const a = boat.outline[i];
      const b = boat.outline[(i + 1) % n];
      const mx = (a[0] + b[0]) / 2;
      // Midships along her side: a railing. The terrace aft: a wall.
      if (Math.abs(mx) < 40 && Math.sign(a[1]) === Math.sign(b[1]))
        expect([i, walls.has(i)]).toEqual([i, false]);
      if (mx < -112) expect([i, walls.has(i)]).toEqual([i, true]);
    }
    expect(area("sun-deck").wallEdges).toHaveLength(
      area("sun-deck").outline.length
    );
  });

  it("blocks the boat deck's house, the sun deck's house, the wheelhouse, the funnels and the masts the recipe draws", () => {
    const hit = (id: string, x: number, y: number) =>
      insideBlocker(map, id, [x, y], 0);
    const house = (id: string) => recipe.houses.find((h) => h.id === id)!;
    for (const x of [-90, -40, 0, 40, 80])
      expect([x, hit("boat-deck", x, 0)]).toEqual([x, true]);
    for (const x of [-60, -36, 8, 52, 66])
      expect([x, hit("sun-deck", x, 0)]).toEqual([x, true]);
    const wh = house("wheelhouse");
    expect(hit("sun-deck", (wh.x0 + wh.x1) / 2 - 0.5, 0)).toBe(true);
    const shelter = house("sun-shelter");
    expect(hit("sun-deck", (shelter.x0 + shelter.x1) / 2, 0)).toBe(true);
    for (const f of normandie.funnels)
      expect(hit("sun-deck", f.x, 0)).toBe(true);
    const [fore, main] = recipe.masts;
    expect(hit("foredeck", fore.x, 0)).toBe(true);
    expect(hit("boat-deck", main.x, 0)).toBe(true);
    for (const h of recipe.hatches)
      expect(hit("foredeck", (h.x0 + h.x1) / 2, 0)).toBe(true);
  });

  it("blocks the foot of every davit the recipe draws", () => {
    expect(recipe.davits).toHaveLength(56);
    for (const d of recipe.davits) {
      const y = Math.sign(d.footY) * (Math.abs(d.footY) - 0.25);
      expect([d.x, insideBlocker(map, "boat-deck", [d.x, y], 0)]).toEqual([
        d.x,
        true,
      ]);
    }
  });

  it("keeps a promenade at least 2.5 m wide beside the boat deck's house", () => {
    for (let x = -90; x <= 80; x += 5)
      for (const s of [1, -1]) {
        let clear = 0;
        for (let y = 13; y < 18; y += 0.1)
          if (
            pointInPolygon([x, s * y], area("boat-deck").outline) &&
            !insideBlocker(map, "boat-deck", [x, s * y], 0)
          )
            clear += 0.1;
        expect([x, s, clear > 2.5]).toEqual([x, s, true]);
      }
  });

  it("puts every blocker, stair end, spot and the spawn on clear deck", () => {
    for (const b of map.blockers) {
      const c =
        b.kind === "circle"
          ? b.at
          : ([(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2] as const);
      expect([b, pointInPolygon(c, area(b.area).outline)]).toEqual([b, true]);
    }
    const stands = [
      ...map.stairs.flatMap((s) => [s.from, s.to]),
      ...NORMANDIE_SPOTS.map((s) => ({ area: s.area, at: s.at })),
      { area: map.spawn.area, at: map.spawn.at },
    ];
    for (const e of stands) {
      expect(pointInPolygon(e.at, area(e.area).outline)).toBe(true);
      expect([e, insideBlocker(map, e.area, e.at, WALK_RADIUS_M)]).toEqual([
        e,
        false,
      ]);
    }
  });

  it("joins decks of different heights with its ladders, and reaches every deck from the spawn", () => {
    for (const s of map.stairs) {
      const dz =
        floorZ(map, s.to.area, s.to.at[0], normandie) -
        floorZ(map, s.from.area, s.from.at[0], normandie);
      expect([s.id, Math.abs(dz) > 1]).toEqual([s.id, true]);
    }
    const seen = new Set([map.spawn.area]);
    for (let grew = true; grew;) {
      grew = false;
      for (const s of map.stairs)
        if (seen.has(s.from.area) !== seen.has(s.to.area)) {
          seen.add(s.from.area).add(s.to.area);
          grew = true;
        }
    }
    expect([...seen].sort()).toEqual(map.areas.map((a) => a.id).sort());
  });

  it("leans as the Concordia does, and ends the walk as she rolls over", () => {
    expect(map.heelFeel).toBe(true);
    expect(map.eyesShipUp).toBe(true);
    expect(map.walkEndsAtHeelDeg).toBe(40);
  });

  it("never leaves an outline or gets held in a corner (a seeded random walk on every deck)", () => {
    const pose: BodyPose = {
      part: "whole",
      x: 0,
      y: 0,
      z: -9,
      pitch: 0,
      roll: 0,
      yaw: 0,
    };
    const ctx: StepContext = {
      map,
      spec: normandie,
      pose,
      breakX: null,
      seaZ: () => -1000,
    };
    let seed = 11;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (const a of map.areas) {
      const start = map.stairs
        .flatMap((st) => [st.from, st.to])
        .find((e) => e.area === a.id)!;
      let w: WalkerState = {
        part: "whole",
        area: a.id,
        x: start.at[0],
        y: start.at[1],
        yaw: 0,
      };
      let input = { forward: 1, strafe: 0, lookDx: 0, lookDy: 0 };
      let stuck = 0;
      for (let i = 0; i < 60 * 20; i += 1) {
        if (i % 30 === 0)
          input = {
            forward: rnd() * 2 - 1,
            strafe: rnd() * 2 - 1,
            lookDx: (rnd() * 2 - 1) * 200,
            lookDy: 0,
          };
        const r = stepWalker(w, input, ctx, 1 / 60);
        input = { ...input, lookDx: 0 };
        const moved = Math.hypot(r.state.x - w.x, r.state.y - w.y);
        w = r.state;
        expect([
          a.id,
          i,
          pointInPolygon([w.x, w.y], area(w.area).outline),
        ]).toEqual([a.id, i, true]);
        expect(r.inWater).toBeNull();
        stuck = moved < 1e-4 ? stuck + 1 : 0;
        expect([a.id, i, stuck < 60 * 3]).toEqual([a.id, i, true]);
      }
    }
  });
});
