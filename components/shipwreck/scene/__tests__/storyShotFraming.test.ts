import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { getShip, SHIP_IDS, WRECK_IDS } from "@/lib/shipwreck/ships";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import {
  FOG_CLEAR_SHARE,
  FRAME_MAX_M,
  framePoints,
  framesBySize,
  hullBoxesFor,
  pointsInFrame,
  shotView,
  threeToShip,
  type ShotContext,
  type ShotId,
  type V3,
} from "../cameraMath";
import { EMPRESS_SHOTS } from "../empressShots";
import { HERITAGE_SHOTS } from "../heritageShots";
import { TRIUMPH_SHOTS } from "../triumphShots";
import { ENDURANCE_SHOTS } from "../enduranceShots";
import { DORIA_SHOTS } from "../doriaShots";
import { NORMANDIE_SHOTS } from "../normandieShots";
import { HARBOUR_SHOTS } from "../harbourShots";
import { GALE_SHOTS } from "../galeShots";
import { QUARRY_SHOTS } from "../quarryShots";
import { PEARL_SHOTS } from "../pearlShots";
import { VASA_SHOTS } from "../vasaShots";
import { CORAL_SHOTS } from "../coralShots";
import { FELICITY_SHOTS } from "../felicityShots";
import { TOY_SHOTS } from "../toyShots";
import { ARABIA_SHOTS } from "../arabiaShots";
import { ICECREAM_SHOTS } from "../icecreamShots";
import { POSEIDON_SHOTS } from "../poseidonShots";

/**
 * Seas upgrades R6: the giants (the Icon, the Legend, the Wonder) are
 * framed by their own size in every story shot that stands off them, on
 * iPad landscape and a phone either way up; every other ship keeps her
 * story shots exactly: the positions in the fixture were written by the
 * cameras before the giants were framed. `PIN_SHOTS_UPDATE=1` rewrites it
 * (only after a change meant to move those ships' cameras).
 */

const FIXTURE = join(__dirname, "fixtures", "storyShotsPinned.json");

/** The giants, framed by their own size: not pinned here. */
const GIANTS: readonly ShipId[] = ["icon", "legend", "wonder"];

const TITANIC_SHOTS: readonly ShotId[] = [
  "establishing",
  "along-hull",
  "lifeboat",
  "wide-starboard",
  "night-bow",
  "night-boats",
  "night-stern",
  "break",
  "plunge",
  "follow-bow",
  "wreck",
];
const AFTERNOON_SHOTS: readonly ShotId[] = [
  "afternoon",
  "run-in",
  "hit",
  "list",
  "boats",
  "port-boats",
  "bow-down",
  "grounded",
  "on-floor",
];

/** A story's shots (a story with none of its own uses the Titanic's). */
function shotsOf(story: WreckId): readonly ShotId[] {
  switch (story) {
    case "lusitania":
    case "carpathia":
      return AFTERNOON_SHOTS;
    case "britannic":
      return ["morning", "turn", ...AFTERNOON_SHOTS.slice(2)];
    case "olympic":
      return [...AFTERNOON_SHOTS, "hawke-astern", "stern-down"];
    case "fitzgerald":
      return [
        "storm",
        "storm-beam",
        "deck",
        "sisters",
        "going",
        "dive",
        "strike",
        "stern-roll",
        "parts",
        "astern",
      ];
    case "concordia":
      return [
        "giglio",
        "giglio-strike",
        "giglio-drift",
        "giglio-boats",
        "giglio-aground",
      ];
    case "poseidon":
      return POSEIDON_SHOTS;
    case "normandie":
      return NORMANDIE_SHOTS;
    case "empress":
      return EMPRESS_SHOTS;
    case "heritage":
      return HERITAGE_SHOTS;
    case "triumph":
      return TRIUMPH_SHOTS;
    case "endurance":
      return [...ENDURANCE_SHOTS, "follow-bow", "wreck"];
    case "doria":
      return DORIA_SHOTS;
    case "elizabeth":
      return HARBOUR_SHOTS;
    case "mary":
      return GALE_SHOTS;
    case "winterhaven":
      return QUARRY_SHOTS;
    case "arizona":
      return PEARL_SHOTS;
    case "vasa":
      return VASA_SHOTS;
    case "lexington":
      return CORAL_SHOTS;
    case "felicity":
      return FELICITY_SHOTS;
    case "tokio":
      return TOY_SHOTS;
    case "arabia":
      return ARABIA_SHOTS;
    case "icecream":
      return ICECREAM_SHOTS;
    default:
      return TITANIC_SHOTS;
  }
}

const deg = Math.PI / 180;

/** Her poses: afloat; listed and down by the head; broken, stern up. */
function posesOf(hull: ShipId): Record<string, BodyPose[]> {
  const z = -getShip(hull).draught;
  const whole = (roll: number, pitch: number): BodyPose => ({
    part: "whole",
    x: 30,
    y: -12,
    z,
    roll: roll * deg,
    pitch: pitch * deg,
    yaw: 8 * deg,
  });
  return {
    afloat: [whole(0, 0)],
    listing: [whole(22, 6)],
    broken: [
      { ...whole(4, 40), part: "bow", z: z - 60 },
      { ...whole(-3, -25), part: "stern", z: z + 4 },
    ],
  };
}

const LENSES = [
  { aspect: 1180 / 820, fovDeg: 42 },
  { aspect: 390 / 844, fovDeg: 42 },
  { aspect: 844 / 390, fovDeg: 42 },
] as const;

function ctxOf(
  hull: ShipId,
  story: WreckId,
  bodies: BodyPose[],
  t: number
): ShotContext {
  return {
    t,
    wall: 0,
    bodies,
    breakX: bodies.length > 1 ? -20 : null,
    seaDepthM: getShip(story).seaDepthM,
    ship: story,
    hull,
    hitX: -20,
    hitT: 0,
    rammerAt: [40, 6, 160],
    hitAt: [10, 0, 20],
  };
}

type Pinned = Record<string, number[]>;

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Besides her own ship, each story's shots are pinned for these hulls. */
const SAMPLE_HULLS: readonly ShipId[] = [
  "titanic",
  "carpathia",
  "concordia",
  "normandie",
  "heritage",
  "fitzgerald",
];

/**
 * Story shots: key → [pos, target], rounded to the millimetre. `dense`:
 * every hull but the giants, every pose and both times; else her own ship
 * and the sample hulls, one pose and time each (cycled).
 */
function views(lens?: (typeof LENSES)[number], dense = false): Pinned {
  const out: Pinned = {};
  const all = SHIP_IDS.filter((id) => !GIANTS.includes(id));
  let i = 0;
  for (const story of WRECK_IDS) {
    const hulls = dense
      ? all
      : [story, ...SAMPLE_HULLS.filter((h) => h !== story)];
    for (const hull of hulls) {
      const poses = Object.entries(posesOf(hull));
      for (const shot of shotsOf(story)) {
        const picked = dense ? poses : [poses[i % poses.length]];
        const times = dense ? [40, 2400] : [i % 2 === 0 ? 40 : 2400];
        i += 1;
        for (const [poseName, bodies] of picked)
          for (const t of times) {
            const ctx = ctxOf(hull, story, bodies, t);
            const v = shotView(shot, lens ? { ...ctx, lens } : ctx);
            out[[hull, story, poseName, shot, t].join("/")] = [
              ...v.pos,
              ...v.target,
            ].map(round);
          }
      }
    }
  }
  return out;
}

describe("story shots of every ship but the giants (seas upgrades R6)", () => {
  if (process.env.PIN_SHOTS_UPDATE === "1")
    writeFileSync(FIXTURE, JSON.stringify(views()) + "\n");
  const pinned = JSON.parse(readFileSync(FIXTURE, "utf8")) as Pinned;

  it("pins hundreds of shots", () => {
    expect(Object.keys(pinned).length).toBeGreaterThan(500);
  });

  it("are where they were, with no screen shape given", () => {
    expect(views()).toEqual(pinned);
  });

  for (const lens of LENSES)
    it(`are where they were on a ${lens.aspect.toFixed(2)} screen`, () => {
      expect(views(lens)).toEqual(pinned);
      // And every hull, pose and time: the screen's shape changes none.
      expect(views(lens, true)).toEqual(views(undefined, true));
    });
});

describe("the giants framed by their own size (seas upgrades R6)", () => {
  /** Her poses besides `posesOf`'s: hard over, and keel up (the wave). */
  const giantPoses = (hull: ShipId): Record<string, BodyPose[]> => {
    const z = -getShip(hull).draught;
    const base = posesOf(hull);
    const over = { ...base.afloat[0], roll: 60 * deg, z: z - 4 };
    return {
      ...base,
      over: [over],
      "keel-up": [{ ...base.afloat[0], roll: 180 * deg, z: 14 }],
    };
  };

  it("are the Icon class and the Wonder, nobody else", () => {
    expect(SHIP_IDS.filter(framesBySize)).toEqual(GIANTS);
  });

  for (const hull of GIANTS)
    it(`holds the ${hull} whole in every story shot off her, on every screen`, () => {
      const boxes = hullBoxesFor(hull);
      let framed = 0;
      for (const story of WRECK_IDS)
        for (const [poseName, bodies] of Object.entries(giantPoses(hull)))
          for (const shot of shotsOf(story))
            for (const t of [-30, 40, 2400])
              for (const lens of LENSES) {
                const ctx = ctxOf(hull, story, bodies, t);
                const v = shotView(shot, { ...ctx, lens });
                const old = shotView(shot, ctx);
                const where = `${story}/${poseName}/${shot}/${t}/${lens.aspect.toFixed(2)}`;
                if (!v.framed) {
                  // On board or under the sea: the story's shot.
                  expect([where, v]).toEqual([where, old]);
                  continue;
                }
                framed += 1;
                // Her above-water box inside the frustum.
                const tan = Math.tan((lens.fovDeg * Math.PI) / 360);
                const pts = framePoints(bodies, hull, ctx.breakX);
                const inFrame = pointsInFrame(
                  v.pos,
                  v.target,
                  pts,
                  tan * lens.aspect,
                  tan
                );
                expect([where, inFrame]).toEqual([where, true]);
                // Within the furthest a shot stands.
                const far = Math.hypot(
                  v.pos[0] - v.target[0],
                  v.pos[1] - v.target[1],
                  v.pos[2] - v.target[2]
                );
                expect([where, far <= FRAME_MAX_M + 1e-6]).toEqual([
                  where,
                  true,
                ]);
                // The story's own target (or, too far off her for a
                // narrow screen, her middle), and the shot's way across.
                if (v.target.some((n, i) => n !== old.target[i])) {
                  for (let i = 0; i < 3; i += 1) {
                    const ns = pts.map((p) => p[i]);
                    expect(v.target[i]).toBeGreaterThanOrEqual(Math.min(...ns));
                    expect(v.target[i]).toBeLessThanOrEqual(Math.max(...ns));
                  }
                }
                const a = [v.pos[0] - v.target[0], v.pos[2] - v.target[2]];
                const b = [
                  old.pos[0] - old.target[0],
                  old.pos[2] - old.target[2],
                ];
                const cross = a[0] * b[1] - a[1] * b[0];
                const dot = a[0] * b[0] + a[1] * b[1];
                const la = Math.hypot(a[0], a[1]);
                const lb = Math.hypot(b[0], b[1]);
                expect(Math.abs(cross)).toBeLessThan(1e-6 * la * lb + 1e-6);
                expect(dot).toBeGreaterThanOrEqual(-1e-6);
                // Above the sea, and never inside her.
                expect([where, v.pos[1] >= 0]).toEqual([where, true]);
                const inside = bodies.some((body) => {
                  const q = threeToShip(body, v.pos);
                  return boxes.some(
                    (x) =>
                      q[0] > x.x[0] &&
                      q[0] < x.x[1] &&
                      q[1] > x.y[0] &&
                      q[1] < x.y[1] &&
                      q[2] > x.z[0] &&
                      q[2] < x.z[1]
                  );
                });
                expect([where, inside]).toEqual([where, false]);
              }
      expect(framed).toBeGreaterThan(1000);
    });

  it("fits her tighter than a story's shot did on a phone held upright", () => {
    // The Lusitania's list shot, the Icon afloat: the story's own (×2.2)
    // crops her across a 390 px screen; framed, all of her shows.
    const ctx = ctxOf("icon", "lusitania", posesOf("icon").afloat, 600);
    const lens = LENSES[1];
    const tan = Math.tan((lens.fovDeg * Math.PI) / 360);
    const pts = framePoints(ctx.bodies, "icon", null);
    const old = shotView("list", ctx);
    const v = shotView("list", { ...ctx, lens });
    expect(
      pointsInFrame(old.pos, old.target, pts, tan * lens.aspect, tan)
    ).toBe(false);
    expect(pointsInFrame(v.pos, v.target, pts, tan * lens.aspect, tan)).toBe(
      true
    );
  });

  it("stays where the fog lets her be seen, looking at her middle", () => {
    // The Empress's fog (600 m): on a phone held upright the Wonder would
    // need over a kilometre, lost in the fog; she stays within
    // `clearM` and the shot turns to her middle (cropped, but seen).
    const clearM = 600 * FOG_CLEAR_SHARE;
    const bodies = posesOf("wonder").afloat;
    const pts = framePoints(bodies, "wonder", null);
    const mid = (i: number) => {
      const ns = pts.map((p) => p[i]);
      return (Math.min(...ns) + Math.max(...ns)) / 2;
    };
    for (const shot of EMPRESS_SHOTS) {
      const ctx = ctxOf("wonder", "empress", bodies, 8);
      const v = shotView(shot, { ...ctx, lens: { ...LENSES[1], clearM } });
      if (!v.framed) continue;
      const far = Math.hypot(
        v.pos[0] - v.target[0],
        v.pos[1] - v.target[1],
        v.pos[2] - v.target[2]
      );
      expect(far).toBeLessThanOrEqual(clearM + 1e-6);
      expect(v.target[0]).toBeCloseTo(mid(0), 6);
      expect(v.target[2]).toBeCloseTo(mid(2), 6);
    }
    // On an iPad she fits inside the fog's reach as she is.
    const ipad = shotView("fog-hit", {
      ...ctxOf("wonder", "empress", bodies, 8),
      lens: { ...LENSES[0], clearM },
    });
    const tan = Math.tan((LENSES[0].fovDeg * Math.PI) / 360);
    expect(
      pointsInFrame(ipad.pos, ipad.target, pts, tan * LENSES[0].aspect, tan)
    ).toBe(true);
  });

  it("holds only what of her is above the sea", () => {
    const icon = getShip("icon");
    const sunk: BodyPose = {
      part: "whole",
      x: 0,
      y: 0,
      z: -400,
      roll: 0,
      pitch: 0,
      yaw: 0,
    };
    expect(framePoints([sunk], "icon", null)).toEqual([]);
    const afloat: BodyPose = { ...sunk, z: -icon.draught };
    const pts: V3[] = framePoints([afloat], "icon", null);
    expect(pts.length).toBeGreaterThan(4);
    for (const p of pts) expect(p[1]).toBeGreaterThanOrEqual(0);
    const xs = pts.map((p) => p[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(360);
  });
});
