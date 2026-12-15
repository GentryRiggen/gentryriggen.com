import {
  ENDURANCE_TIMES as T,
  endurance,
} from "@/lib/shipwreck/ships/endurance";
import { specFor } from "@/lib/shipwreck/ships";
import { iceLetsGoSpec } from "@/lib/shipwreck/ships/iceLetsGo";
import { slowMoSpeedIn, slowMoWindows } from "@/lib/shipwreck/playback";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import {
  DECK_HEAVES,
  ENDURANCE_CRACKS,
  chipAt,
  enduranceChips,
  enduranceCracksGeometry,
} from "../enduranceCracks";

const geo = enduranceCracksGeometry(endurance);
const pos = geo.getAttribute("position");
const win = geo.getAttribute("aWin");
/** Triangles shown at `t`. */
const shownAt = (t: number) => {
  let n = 0;
  for (let i = 0; i < win.count; i += 3)
    if (t >= win.getX(i) && t < win.getY(i)) n += 1;
  return n;
};

describe("the ice cracking the Endurance", () => {
  it("is whole before the squeeze and more broken at each one after", () => {
    expect(shownAt(T.squeeze - 1)).toBe(0);
    const n = [T.squeeze, T.planks, T.climax, T.mastsFall].map((t) =>
      shownAt(t + 12)
    );
    for (let i = 0; i < n.length; i += 1)
      expect(n[i]).toBeGreaterThan(i ? n[i - 1] : 50);
  });

  it("cracks both her sides, and shows a triangle all at once", () => {
    for (const side of ["port", "starboard"])
      expect(
        ENDURANCE_CRACKS.filter((k) => k.side === side).length
      ).toBeGreaterThan(5);
    for (let i = 0; i < win.count; i += 3)
      for (const j of [1, 2]) {
        expect(win.getX(i + j)).toBe(win.getX(i));
        expect(win.getY(i + j)).toBe(win.getY(i));
      }
  });

  it("stays on her: finite, along her hull, by her sides and deck", () => {
    for (let i = 0; i < pos.count; i += 1) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      expect(Number.isFinite(x + y + z)).toBe(true);
      expect(Math.abs(x)).toBeLessThan(23);
      expect(Math.abs(z)).toBeLessThan(endurance.beam / 2 + 1.5);
      expect(y).toBeGreaterThan(endurance.draught - 0.5);
      expect(y).toBeLessThan(10);
    }
  });

  it("heaves her deck clear of her houses", () => {
    for (const hv of DECK_HEAVES)
      for (const s of endurance.superstructure)
        expect(hv.x1 <= s.fromX || hv.x0 >= s.toX).toBe(true);
  });

  it("throws splinters out onto the ice", () => {
    const at: [number, number, number] = [0, 0, 0];
    for (const k of enduranceChips(endurance)) {
      expect(chipAt(k, k.t - 0.1, at)).toBe(false);
      expect(chipAt(k, k.t + 60, at)).toBe(true);
      expect(at[1]).toBeCloseTo(0.05);
      expect(Math.abs(at[2])).toBeGreaterThan(4);
    }
  });

  it("plays each big crack in slow-mo, in her own story only", () => {
    const track = {
      events: [],
      frames: [],
      brokeAtT: null,
      sankAtT: null,
    } as unknown as SimTrack;
    const at = endurance.iceGrip?.cracksAtT;
    expect(at).toEqual([T.squeeze, T.planks, T.climax]);
    const w = slowMoWindows(track, { crackTimesS: at });
    expect(slowMoSpeedIn(w, T.climax + 1)).toBe(1);
    expect(slowMoSpeedIn(w, T.climax + 60)).toBeNull();
    expect(iceLetsGoSpec(endurance).iceGrip).toBeUndefined();
    expect(specFor("titanic", "endurance").iceGrip?.cracksAtT).toBeUndefined();
  });
});
