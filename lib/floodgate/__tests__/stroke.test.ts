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
