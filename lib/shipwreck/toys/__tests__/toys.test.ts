import {
  boxAt,
  buildAvalanche,
  shipMatrixAt,
} from "@/components/shipwreck/scene/toys/avalanche";
import { toySceneCues } from "@/components/shipwreck/audio/toyCues";
import { toysInTheSea } from "@/components/shipwreck/ui/ToyCounter";
import { Matrix4, Quaternion, Vector3 } from "three";
import { getShip } from "../../ships";
import { lashedSpec } from "../../ships/lashed";
import { simulate } from "../../sim/run";
import {
  BOXES_LOST,
  CARGO,
  CARGO_WAVES,
  TOY_BOX_COLOUR,
  TOYS_PER_BOX,
  boxesOfWave,
} from "../cargo";
import { BEACH_HALF_M, LITTER, beachFinds, beachLayout } from "../beach";
import { rollPeaks, spillOf } from "../spill";
import { toyEnd, toyMoments } from "../words";

const tokio = getShip("tokio");
const storm = simulate(tokio, []);
const spill = spillOf(storm, tokio)!;

describe("the toy spill", () => {
  it("rolls her about 60° one way, then about 40° back, and she sails on", () => {
    const peaks = rollPeaks(storm)!;
    expect(Math.abs(peaks.first.listDeg)).toBeGreaterThan(56);
    expect(Math.abs(peaks.first.listDeg)).toBeLessThan(64);
    expect(Math.abs(peaks.back!.listDeg)).toBeGreaterThan(36);
    expect(Math.abs(peaks.back!.listDeg)).toBeLessThan(44);
    expect(storm.outcome).toBe("floated");
  });

  it("loses 62 containers to a wave, one of them yellow and full of toys", () => {
    expect(CARGO_WAVES).toBeGreaterThanOrEqual(5);
    for (let w = 1; w <= CARGO_WAVES; w += 1) {
      const lost = boxesOfWave(w).map((i) => CARGO[i]);
      expect(lost).toHaveLength(BOXES_LOST);
      expect(lost.filter((b) => b.isToyBox)).toHaveLength(1);
    }
    for (const b of CARGO) expect(b.colour === TOY_BOX_COLOUR).toBe(b.isToyBox);
  });

  it("throws every box clear of her side, into the sea", () => {
    const fall = buildAvalanche(storm, tokio, spill, 1);
    expect(fall.flights).toHaveLength(BOXES_LOST);
    const m = new Matrix4();
    const p = new Vector3();
    const q = new Quaternion();
    for (const f of fall.flights) {
      expect(f.looseT).toBeLessThan(f.edgeT);
      expect(f.edgeT).toBeLessThan(f.splashT);
      shipMatrixAt(storm, tokio, spill.t + 12, 0, m);
      if (boxAt(f, spill.side, spill.t + 30, m, () => 0, p, q)) {
        const hers = p.clone().applyMatrix4(m.clone().invert());
        expect(Math.abs(hers.z)).toBeGreaterThan(tokio.beam / 2);
      }
    }
  });

  it("holds them all with the extra-strong chains, or in the smaller wave", () => {
    expect(spillOf(storm, lashedSpec(tokio))).toBeNull();
    const smaller = simulate(tokio, [], { wave: "smaller" });
    expect(spillOf(smaller, tokio)).toBeNull();
    expect(toyMoments(smaller, tokio)).toEqual([]);
    expect(toyEnd(smaller, tokio, "smaller").title).toMatch(/stayed aboard/);
    expect(toyEnd(storm, tokio, "real").title).toMatch(/got away/);
  });

  it("counts up to the real number, and past it with each more wave", () => {
    expect(toysInTheSea(spill, spill.t, 0)).toBe(0);
    expect(toysInTheSea(spill, spill.burstT + 60, 0)).toBe(TOYS_PER_BOX);
    expect(toysInTheSea(spill, spill.t, 1)).toBe(TOYS_PER_BOX);
    expect(toysInTheSea(spill, spill.burstT + 60, 2)).toBe(3 * TOYS_PER_BOX);
  });

  it("squeaks only while the ducks are out, and never in a held run", () => {
    const squeaks = (ducks: boolean) =>
      toySceneCues(storm, tokio, ducks).filter((c) => c.cue === "duckSqueak");
    expect(squeaks(false)).toHaveLength(0);
    expect(squeaks(true).length).toBeGreaterThan(8);
    expect(toySceneCues(storm, lashedSpec(tokio), true)).toEqual([]);
  });
});

describe("the beach", () => {
  it("lays all eight toys and the litter apart, on the sand, every tide", () => {
    expect(beachFinds()).toHaveLength(8);
    for (let tide = 0; tide < 30; tide += 1) {
      const things = beachLayout(tide);
      expect(new Set(things.map((t) => t.id)).size).toBe(8 + LITTER.length);
      const xs = things.map((t) => t.x).sort((a, b) => a - b);
      expect(xs[0]).toBeGreaterThan(-BEACH_HALF_M);
      expect(xs[xs.length - 1]).toBeLessThan(BEACH_HALF_M);
      for (let i = 1; i < xs.length; i += 1)
        expect(xs[i] - xs[i - 1]).toBeGreaterThan(1);
    }
  });
});
