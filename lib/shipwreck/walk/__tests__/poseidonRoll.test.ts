import { doorExit, roomsOpen } from "../../interior";
import { POSEIDON_INTERIOR } from "../../interior/poseidon";
import { poseidon } from "../../ships/poseidon";
import { sampleTrack, simulate, type SimTrack } from "../../sim";
import { stepWalker, type StepContext, type WalkerState } from "../step";
import { placeWalker, swimmerFrom } from "../swim";
import { POSEIDON_SPOTS } from "../poseidonDecks";
import {
  areaById,
  insideBlocker,
  pointInPolygon,
  walkMapFor,
  type WalkMap,
} from "..";

/**
 * The wave rolls her over (spec: 190° in 25 s from 23:58:00): her flags
 * (`closeAtHeelDeg` 20, `walkEndsAtHeelDeg` 30), never her id, decide what
 * happens to a walker. A bot walks the whole timeline from before the wave
 * to the end: on deck, in the ballroom and in the atrium. Nobody ever
 * stands off her floor or in a blocker, rooms close and walk them out onto
 * the deck, and at 30° each is in the sea with a finite place to swim from.
 * (The ballroom keel up is walked separately: `upsideDown.test.ts`.)
 */

const spec = poseidon;
const map = walkMapFor("poseidon") as WalkMap;
const interior = POSEIDON_INTERIOR;
const END_DEG = map.walkEndsAtHeelDeg as number;
const DT = 0.25;
const DRY = () => -1000;
let track: SimTrack;

beforeAll(() => {
  track = simulate(spec, spec.realNight);
});

function ctxFor(t: number): StepContext {
  const frame = sampleTrack(track, t);
  return {
    map,
    spec,
    pose: frame.bodies[0],
    breakX: null,
    seaZ: () => -1000,
    interiorsOpen: roomsOpen(interior, frame, false),
  };
}

/** Where each bot starts: the spawn, the ballroom's spot, the atrium's floor. */
const STARTS: [string, WalkerState][] = [
  [
    "on deck",
    {
      part: "whole",
      area: map.spawn.area,
      x: map.spawn.at[0],
      y: map.spawn.at[1],
      yaw: map.spawn.yaw,
    },
  ],
  [
    "in the ballroom",
    {
      part: "whole",
      area: "ballroom",
      x: POSEIDON_SPOTS[0].at[0],
      y: POSEIDON_SPOTS[0].at[1],
      yaw: POSEIDON_SPOTS[0].yaw,
    },
  ],
  [
    "in the atrium",
    { part: "whole", area: "atr-well", x: -41, y: -1, yaw: Math.PI },
  ],
];

describe("the wave rolling her over, a walker aboard", () => {
  it("rolls past her walk's end heel during the run", () => {
    const peak = Math.max(...track.frames.map((f) => Math.abs(f.listDeg)));
    expect(peak).toBeGreaterThan(END_DEG);
    expect(
      placeWalker(map, spec, sampleTrack(track, track.endT), null)
    ).toBeNull();
    // Before the wave she is upright and the spawn is dry.
    expect(
      placeWalker(map, spec, sampleTrack(track, track.frames[0].t), null)
    ).not.toBeNull();
  });

  it.each(STARTS)(
    "%s: never off her floor or in a blocker, ends in the sea",
    (_name, start) => {
      let w = start;
      let rooms = 0;
      let endedAt: number | null = null;
      for (let t = track.frames[0].t; t <= track.endT; t += DT) {
        const frame = sampleTrack(track, t);
        const pose = frame.bodies[0];
        if (Math.abs(frame.listDeg) >= END_DEG) {
          const sw = swimmerFrom(
            w,
            pose,
            spec,
            map,
            frame.listDeg > 0 ? -1 : 1
          );
          expect(Number.isFinite(sw.x) && Number.isFinite(sw.y)).toBe(true);
          endedAt = t;
          break;
        }
        const ctx = ctxFor(t);
        const area = areaById(map, w.area);
        expect(area).toBeDefined();
        if (area?.interior && !ctx.interiorsOpen) {
          // The rooms close: walked out onto the nearest dry door's outside.
          const out = doorExit(map, null, () => -1, [w.x, w.y]);
          expect(out).not.toBeNull();
          w = {
            part: "whole",
            area: out!.area,
            x: out!.at[0],
            y: out!.at[1],
            yaw: out!.yaw,
          };
          rooms += 1;
        }
        const r = stepWalker(
          w,
          { forward: 1, strafe: 0.3, lookDx: t % 6 < 3 ? 4 : -4, lookDy: 0 },
          { ...ctx, seaZ: DRY },
          DT
        );
        w = r.state;
        const here = areaById(map, w.area)!;
        expect(pointInPolygon([w.x, w.y], here.outline)).toBe(true);
        expect(insideBlocker(map, w.area, [w.x, w.y], 0)).toBe(false);
        expect(Math.abs(w.y)).toBeLessThanOrEqual(spec.beam / 2);
      }
      expect(endedAt).not.toBeNull();
      // Rooms close before the walk ends (20° before 30°).
      if (start.area === "atr-well") expect(rooms).toBe(1);
    }
  );
});
