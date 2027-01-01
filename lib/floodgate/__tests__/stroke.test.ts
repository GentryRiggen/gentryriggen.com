/** One quick swipe is a whole trench or a whole dam, in the real valleys. */
import { heightAt, waterAt } from "../sim";
import { VALLEYS } from "../valleys";
import { playIn, type Line } from "./player";

const bridge = VALLEYS.creek.things.find((t) => t.kind === "bridge")!;

it("makes a dam in one swipe across a river bed", () => {
  const p = playIn("creek");
  p.stroke("stone", [
    [bridge.x - 14, bridge.z - 8],
    [bridge.x + 14, bridge.z - 8],
  ]);
  p.pull(1).wait(25);
  // The river stands behind it, and hardly any is below.
  expect(waterAt(p.s.field, bridge.x, bridge.z + 10)).toBeLessThan(0.3);
});

it("digs a trench that never runs uphill, up a slope and over a hump", () => {
  const p = playIn("creek");
  const { field } = p.s;
  const line: Line = [
    [-30, 50],
    [-45, 38],
  ];
  p.stroke("dig", line);
  const floor = Array.from({ length: 10 }, (_, i) => {
    const u = i / 9;
    return heightAt(field, -30 - 15 * u, 50 - 12 * u);
  });
  floor.forEach((y, i) => {
    if (i > 0) expect(y).toBeLessThan(floor[i - 1] + 0.6);
  });
});

it("leads a thread of water through a fine ditch, where a broad one is a stream", () => {
  const ditch = (size: number) => {
    const p = playIn("creek").pull(1).wait(20).hand(size);
    p.stroke("dig", [
      [-2, 5],
      [7, 8.5],
      [15, 9.8],
    ]);
    p.wait(20);
    // Across it, halfway: how much of it is wet.
    let wet = 0;
    for (let z = 2; z < 15; z += 0.5)
      if (waterAt(p.s.field, 7, z) > 0.05) wet += 0.5;
    const isAwake = p.waitFor(() => p.count("goal") > 0, 60);
    return { wet, isAwake };
  };
  const [broad, fine] = [ditch(1), ditch(0.5)];
  expect(fine.wet).toBeGreaterThan(0);
  expect(fine.wet).toBeLessThan(broad.wet * 0.75);
  expect(fine.isAwake).toBe(true);
});
