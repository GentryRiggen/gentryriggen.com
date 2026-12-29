import { createPace, keepInTub, onTheFloor } from "../pace";
import {
  bathSpec,
  createBathRunner,
  MAX_POKES,
  pokeOpenings,
  SIEVE_POKES,
  type Poke,
} from "../run";
import { isInTub, printScale } from "../tub";
import { getShip, SHIP_IDS } from "../../ships";
import type { ShipId } from "../../ships/types";
import type { SimTrack } from "../../sim/track";

jest.setTimeout(120_000);

function run(...args: Parameters<typeof createBathRunner>): SimTrack {
  const runner = createBathRunner(...args);
  while (!runner.advance(1000));
  return runner.track();
}

/** Holes all along her near side, as a child would poke them. */
function pokes(ship: ShipId, n: number, draughts = 0.6): Poke[] {
  const spec = getShip(ship);
  const from = spec.compartments[0].fromX;
  const to = spec.compartments[spec.compartments.length - 1].toX;
  return Array.from({ length: n }, (_, i) => ({
    x: from + ((i + 0.5) / n) * (to - from),
    y: -spec.beam / 2,
    z: spec.draught * draughts,
  }));
}

/** In the tub from start to end, and a minute or so long. */
function check(ship: ShipId, track: SimTrack) {
  const spec = getShip(ship);
  const k = printScale(spec.loa);
  const pace = createPace(track, spec.loa);
  expect(pace.total).toBeGreaterThan(8);
  expect(pace.total).toBeLessThan(80);
  for (const f of track.frames) {
    const bodies = keepInTub(f.bodies, spec.loa, []);
    onTheFloor(bodies, spec, track.breakX ?? 0, -spec.loa);
    for (const b of bodies) {
      const ends =
        b.part === "bow"
          ? [0, 0.5]
          : b.part === "stern"
            ? [-0.5, 0]
            : [-0.5, 0.5];
      for (const e of ends) {
        const d = e * spec.loa * Math.cos(b.pitch);
        const x = (b.x + d * Math.cos(b.yaw)) * k;
        const y = (b.y + d * Math.sin(b.yaw)) * k;
        expect(isInTub(x, y, 2)).toBe(true);
      }
    }
  }
}

it("a big liner shrugs off one hole", () => {
  for (const ship of ["titanic", "mary", "icon"] as const)
    expect(run(ship, "holes", pokes(ship, 1)).outcome).toBe("floated");
});

describe.each(SHIP_IDS)("%s in the bath", (ship) => {
  it("snaps in two on the ice cube", () => {
    const track = run(ship, "ice");
    expect(track.outcome).toBe("sank");
    expect(track.brokeAtT).not.toBeNull();
    check(ship, track);
  });
  it("goes down after the duck's bonk", () => {
    const track = run(ship, "duck");
    expect(track.outcome).toBe("sank");
    check(ship, track);
  });
  it("turns upside down in the big splash", () => {
    const track = run(ship, "splash");
    expect(track.outcome).toBe("sank");
    const roll = track.frames[track.frames.length - 1].bodies[0].roll;
    expect(Math.cos(roll)).toBeLessThan(-0.5);
    check(ship, track);
  });
  it("always sinks once she is a sieve", () => {
    for (const o of pokeOpenings(
      bathSpec(ship, "holes"),
      pokes(ship, SIEVE_POKES)
    ))
      expect(o.zHigh).toBeGreaterThan(o.zLow);
    const all = run(ship, "holes", pokes(ship, SIEVE_POKES));
    expect(all.outcome).toBe("sank");
    check(ship, all);
  });
  it("sinks as a sieve with every hole over the water", () => {
    for (const n of [SIEVE_POKES, MAX_POKES]) {
      const all = run(ship, "holes", pokes(ship, n, 1.35));
      expect(all.outcome).toBe("sank");
      check(ship, all);
    }
  });
});
