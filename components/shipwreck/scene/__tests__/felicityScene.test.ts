import { CARS_ABOARD, CARS_TOTAL } from "@/lib/shipwreck/felicity/carsToasted";
import {
  FELICITY_DECK_Z,
  FELICITY_TIMES,
  felicity,
} from "@/lib/shipwreck/ships/felicity";
import { specFor } from "@/lib/shipwreck/ships";
import { shotView, type ShotContext } from "../cameraMath";
import { fireVents, parkedCars } from "../felicityLayout";
import { FELICITY_SHOTS, felicityShot } from "../felicityShots";

describe("the Felicity Ace's burning cars", () => {
  it("parks all 3,965, the right number of each make, inside her", () => {
    const cars = parkedCars(felicity);
    expect(cars).toHaveLength(CARS_TOTAL);
    for (const [make, n] of Object.entries(CARS_ABOARD))
      expect(cars.filter((c) => c.make === make)).toHaveLength(n);
    for (const c of cars) {
      expect(Math.abs(c.y)).toBeLessThan(felicity.beam / 2);
      expect(c.z).toBeGreaterThanOrEqual(FELICITY_DECK_Z[c.deck]);
    }
  });

  it("finds somewhere for the fire to show on her and on any ship there", () => {
    for (const s of [
      felicity,
      specFor("titanic", "felicity"),
      specFor("vasa", "felicity"),
    ]) {
      const vents = fireVents(s);
      expect(vents.length).toBeGreaterThan(8);
      for (const v of vents)
        expect([v.x, v.y, v.z].every(Number.isFinite)).toBe(true);
    }
  });
});

describe("the Felicity Ace's shots", () => {
  const track = { sankAtT: 5256 };

  it("plays every shot in her two weeks (the calm one before them)", () => {
    const seen = new Set<string>();
    for (let t = -10; t < 5400; t += 5) seen.add(felicityShot(track, t));
    expect([...seen].sort()).toEqual([...FELICITY_SHOTS].sort());
  });

  it("shows the alarms, the tugs, her lean and her going in their turn", () => {
    expect(felicityShot(track, 330)).toBe("cars-chorus");
    expect(felicityShot(track, FELICITY_TIMES.tugsArrive + 10)).toBe(
      "cars-tugs"
    );
    expect(felicityShot(track, 4100)).toBe("cars-list");
    expect(felicityShot(track, 5200)).toBe("cars-going");
    expect(felicityShot({ sankAtT: null }, 4100, true)).not.toBe("cars-fire");
  });

  it("keeps every camera above the sea and off her deck", () => {
    const ctx: ShotContext = {
      t: 0,
      wall: 0,
      bodies: [
        {
          part: "whole",
          x: 0,
          y: 0,
          z: -felicity.draught,
          roll: 0,
          pitch: 0,
          yaw: 0,
        },
      ],
      breakX: null,
      seaDepthM: 3000,
      ship: "felicity",
    } as unknown as ShotContext;
    for (const shot of FELICITY_SHOTS) {
      const v = shotView(shot, ctx);
      expect(v.pos[1]).toBeGreaterThan(0.5);
    }
  });
});
