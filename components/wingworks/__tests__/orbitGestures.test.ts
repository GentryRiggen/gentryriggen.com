import { createBridge, setHolding } from "../hangar/bridge";
import { orbitGestures, type OrbitGoal } from "../hangar/orbitGestures";

function setup(onGrab?: () => boolean) {
  const bridge = createBridge();
  const view: OrbitGoal = {
    goalAz: 1,
    goalEl: 0.3,
    goalDist: 10,
    framed: true,
    fit: 10,
  };
  const onTap = jest.fn();
  const g = orbitGestures({
    bridge,
    view,
    minEl: 0.05,
    maxEl: 1.3,
    onTap,
    onGrab,
  });
  const ev = (type: string, id: number, x: number, y: number) => ({
    type,
    pointerId: id,
    clientX: x,
    clientY: y,
  });
  return {
    bridge,
    view,
    onTap,
    down: (id: number, x: number, y: number) =>
      g.down(ev("pointerdown", id, x, y)),
    move: (id: number, x: number, y: number) =>
      g.move(ev("pointermove", id, x, y)),
    up: (id: number, x: number, y: number) => g.up(ev("pointerup", id, x, y)),
  };
}

describe("orbitGestures", () => {
  it("orbits with one finger and taps with a still one", () => {
    const t = setup();
    expect(t.down(1, 100, 100)).toBe(true);
    t.up(1, 101, 100);
    expect(t.onTap).toHaveBeenCalledWith(101, 100);
    t.down(1, 100, 100);
    t.move(1, 140, 100);
    t.move(1, 180, 100);
    t.up(1, 180, 100);
    expect(t.view.goalAz).toBeLessThan(1);
    expect(t.onTap).toHaveBeenCalledTimes(1);
  });

  it("ignores a finger on the view while a part is held", () => {
    const t = setup();
    setHolding(t.bridge, true);
    expect(t.down(2, 300, 300)).toBe(false);
    t.move(2, 400, 360);
    t.up(2, 400, 360);
    expect(t.view).toMatchObject({ goalAz: 1, goalEl: 0.3, goalDist: 10 });
    expect(t.onTap).not.toHaveBeenCalled();
  });

  it("ignores a second finger once the first has grabbed the selected part", () => {
    const grab = jest.fn(() => true);
    const t = setup(grab);
    // The page takes the first finger and starts carrying the part.
    expect(t.down(1, 100, 100)).toBe(false);
    setHolding(t.bridge, true);
    expect(t.down(2, 300, 300)).toBe(false);
    t.move(2, 380, 300);
    expect(grab).toHaveBeenCalledTimes(1);
    expect(t.view.goalAz).toBe(1);
  });

  it("keeps the view still if a part is picked up mid-orbit", () => {
    const t = setup();
    t.down(1, 100, 100);
    t.move(1, 140, 100);
    const az = t.view.goalAz;
    setHolding(t.bridge, true);
    t.move(1, 300, 100);
    setHolding(t.bridge, false);
    // No jump for the distance moved while held.
    t.move(1, 302, 100);
    expect(t.view.goalAz).toBeCloseTo(az - 2 * 0.0085);
    t.up(1, 302, 100);
    expect(t.onTap).not.toHaveBeenCalled();
  });

  it("pinches with two, then the finger left orbits after a dead zone and never taps", () => {
    const t = setup();
    t.down(1, 100, 100);
    t.down(2, 300, 100);
    t.move(2, 400, 100);
    expect(t.view.goalDist).toBeCloseTo(10 * (200 / 300));
    expect(t.view.framed).toBe(false);
    t.up(2, 400, 100);
    const az = t.view.goalAz;
    // A wobble as the other finger lifts does not turn the view.
    t.move(1, 104, 102);
    expect(t.view.goalAz).toBe(az);
    t.move(1, 130, 100);
    expect(t.view.goalAz).toBeLessThan(az);
    t.up(1, 130, 100);
    expect(t.onTap).not.toHaveBeenCalled();
  });
});
