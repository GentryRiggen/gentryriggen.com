import { britannic } from "../../ships/britannic";
import { concordia } from "../../ships/concordia";
import { titanic } from "../../ships/titanic";
import { roomWaterTargets, type EntryContext } from "../../interior";
import { sampleTrack, simulate, type SimTrack } from "../../sim";
import type { ShipId, ShipSpec } from "../../ships/types";
import {
  areaById,
  insideBlocker,
  pointInPolygon,
  spotsFor,
  walkMapFor,
  walkPlaces,
  WALK_RADIUS_M,
  type WalkMap,
} from "..";

const SHIPS = [titanic, concordia, britannic] as const;
const tracks = new Map<string, SimTrack>();
beforeAll(() => {
  for (const s of SHIPS) tracks.set(s.id, simulate(s, s.realNight));
});

function ctxAt(spec: ShipSpec, t: number): EntryContext {
  const track = tracks.get(spec.id) as SimTrack;
  return {
    map: walkMapFor(spec.id) as WalkMap,
    spec,
    frame: sampleTrack(track, t),
    target: roomWaterTargets(spec),
    breakX: track.breakX,
  };
}
const ids = (spec: ShipSpec, t: number) =>
  walkPlaces(spec.id, ctxAt(spec, t)).map((p) => p.id);

/** The first frame time at or after which `pred` holds. */
function firstT(
  spec: ShipSpec,
  pred: (f: ReturnType<typeof sampleTrack>) => boolean
): number {
  const track = tracks.get(spec.id) as SimTrack;
  for (let t = 0; t <= track.endT; t += 30)
    if (pred(sampleTrack(track, t))) return t;
  throw new Error("never");
}

describe("deck spots", () => {
  it("every deck spot stands on its area's floor inside its outline", () => {
    for (const spec of SHIPS) {
      const map = walkMapFor(spec.id) as WalkMap;
      expect(spotsFor(spec.id).length).toBe(3);
      for (const s of spotsFor(spec.id)) {
        const area = areaById(map, s.area);
        expect([s.id, area !== undefined]).toEqual([s.id, true]);
        if (!area) continue;
        expect([s.id, area.interior ?? false]).toEqual([s.id, false]);
        expect([s.id, pointInPolygon(s.at, area.outline)]).toEqual([
          s.id,
          true,
        ]);
        expect([s.id, insideBlocker(map, s.area, s.at, WALK_RADIUS_M)]).toEqual(
          [s.id, false]
        );
        expect(Number.isFinite(s.yaw)).toBe(true);
      }
    }
  });
});

describe("walkPlaces", () => {
  it("lists open rooms first, then deck spots", () => {
    expect(ids(titanic, 0)).toEqual([
      "grand-staircase",
      "suite",
      "third-class-cabin",
      "scotland-road",
      "bow",
      "boats",
      "stern",
    ]);
    const c = ids(concordia, 0);
    expect(c.slice(0, 5)).toEqual([
      "atrium",
      "stateroom",
      "low-cabin",
      "theatre",
      "squok",
    ]);
    expect(c.slice(5)).toEqual(["pool", "bow", "boats"]);
  });

  it("is empty before the night has a frame", () => {
    const ctx = { ...ctxAt(titanic, 0), frame: null };
    expect(walkPlaces("titanic", ctx)).toEqual([]);
  });

  it("hides a deck spot under wading depth", () => {
    const early = ids(titanic, 0);
    const late = ids(titanic, 8700);
    expect(early).toContain("bow");
    expect(late).not.toContain("bow");
    expect(late).toContain("stern");
  });

  it("after the break, rooms are gone and only standable deck spots show", () => {
    const t = firstT(titanic, (f) => f.bodies.length > 1);
    const after = ids(titanic, t);
    expect(after).not.toContain("grand-staircase");
    expect(after.length).toBeGreaterThan(0);
    // The piece a spot is on must be one that still exists.
    for (const p of walkPlaces("titanic", ctxAt(titanic, t))) {
      expect(p.inside).toBe(false);
    }
  });

  it("Concordia past her close angle shows only deck spots", () => {
    const t = firstT(concordia, (f) => Math.abs(f.listDeg ?? 0) >= 30);
    const places = walkPlaces("concordia", ctxAt(concordia, t));
    expect(places.length).toBeGreaterThan(0);
    expect(places.every((p) => !p.inside)).toBe(true);
  });

  it("Concordia has no places once walking has ended", () => {
    const t = firstT(concordia, (f) => Math.abs(f.listDeg ?? 0) >= 40);
    expect(ids(concordia, t)).toEqual([]);
  });

  it("a ship without spots or rooms has no places", () => {
    const ctx = ctxAt(titanic, 0);
    expect(walkPlaces("noWalk" as ShipId, ctx)).toEqual([]);
  });
});
