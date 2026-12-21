import { createFlight, type FlightState } from "@/lib/wingworks/sim/flight";
import { HOME } from "@/lib/wingworks/world/home";
import { starterPlane } from "@/lib/wingworks/starter";
import { createFlightHooks } from "../flight/flightHooks";

function hooks() {
  const sim: FlightState = createFlight(starterPlane("t", 1), HOME);
  const { hooks: h, held } = createFlightHooks({
    sim,
    handle: () => undefined,
    settle: () => sim.phase,
    renderInfo: () => ({ calls: 0, triangles: 0 }),
  });
  return { sim, h, held };
}

describe("flight test hook place", () => {
  it("puts the plane in level flight there, and hold stops it", () => {
    const { h, held } = hooks();
    h.place({ x: 100, y: 150, z: -200, heading: Math.PI / 2, hold: true });
    const w = h.where();
    expect(Math.hypot(w.x - 100, w.y - 150, w.z + 200)).toBeLessThan(0.5);
    expect(Math.abs(w.heading - Math.PI / 2)).toBeLessThan(0.01);
    expect(h.phase()).toBe("flying");
    expect(held()).toBe(true);
    h.fastForward(2);
    const still = h.where();
    expect(still.x).toBe(w.x);
    expect(still.y).toBe(w.y);
    expect(still.z).toBe(w.z);
    h.place({ x: 100, y: 150, z: -200, heading: Math.PI / 2 });
    expect(held()).toBe(false);
    h.fastForward(2);
    const moved = h.where();
    expect(Math.hypot(moved.x - 100, moved.z + 200)).toBeGreaterThan(20);
  });
});
