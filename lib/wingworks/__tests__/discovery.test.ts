import { starterPlane } from "../starter";
import {
  createFlight,
  type FlightEvent,
  type FlightState,
} from "../sim/flight";
import { v3 } from "../math";
import { WORLD } from "../world/archipelago";
import {
  FIND_ABOVE,
  discoveriesFrom,
  totalStars,
  type DiscoveryId,
} from "../progress/discovery";

const NONE = new Set<DiscoveryId>();
const design = starterPlane("s", 1);

function landed(
  runway: string | null,
  where: "runway" | "water" | "field"
): FlightEvent[] {
  return [{ type: "landed", runway, where }];
}

/** A flying plane whose centre of mass is `dx` m east of the wreck, `up` m above its base. */
function flyingNear(dx: number, up: number): FlightState {
  const s = createFlight(design, WORLD);
  const w = WORLD.landmarks.find((l) => l.kind === "wreck")!;
  s.phase = "flying";
  s.mp.com = v3(0, 0, 0);
  s.pos = v3(w.pos.x + dx, w.pos.y + up, w.pos.z);
  return s;
}

describe("discoveries", () => {
  it("landing on a far runway finds the island", () => {
    const s = createFlight(design, WORLD);
    expect(discoveriesFrom(landed("palm", "runway"), s, WORLD, NONE)).toEqual([
      "land-palm",
    ]);
    expect(discoveriesFrom(landed("home", "runway"), s, WORLD, NONE)).toEqual(
      []
    );
    expect(discoveriesFrom(landed(null, "water"), s, WORLD, NONE)).toEqual([]);
    expect(discoveriesFrom(landed(null, "field"), s, WORLD, NONE)).toEqual([]);
  });

  it("flying close and low enough finds a landmark", () => {
    expect(discoveriesFrom([], flyingNear(100, 90), WORLD, NONE)).toEqual([
      "wreck",
    ]);
    expect(discoveriesFrom([], flyingNear(200, 90), WORLD, NONE)).toEqual([]);
    expect(
      discoveriesFrom([], flyingNear(100, 10 + FIND_ABOVE + 150), WORLD, NONE)
    ).toEqual([]);
    const rolling = flyingNear(100, 90);
    rolling.phase = "rolling";
    expect(discoveriesFrom([], rolling, WORLD, NONE)).toEqual([]);
  });

  it("finds nothing already found", () => {
    const have = new Set<DiscoveryId>(["wreck", "land-palm"]);
    expect(discoveriesFrom([], flyingNear(100, 90), WORLD, have)).toEqual([]);
    const s = createFlight(design, WORLD);
    expect(discoveriesFrom(landed("palm", "runway"), s, WORLD, have)).toEqual(
      []
    );
  });

  it("totalStars", () => {
    expect(totalStars({ "crate-next-door": 3, apples: 1 }, ["wreck"])).toBe(5);
  });
});
