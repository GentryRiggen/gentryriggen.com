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

it("digs one even ditch, slowly or quickly, at once or in short strokes", () => {
  const Z = 20;
  const floors = (p: ReturnType<typeof playIn>) =>
    Array.from({ length: 10 }, (_, i) =>
      heightAt(p.s.field, 12 + (i * 20) / 9, Z)
    );
  const dig = (speed: number, ...strokes: [number, number][]) => {
    const p = playIn("creek");
    for (const [a, b] of strokes)
      p.stroke(
        "dig",
        [
          [a, Z],
          [b, Z],
        ],
        speed
      );
    return floors(p);
  };
  const quick = dig(40, [10, 34]);
  const slow = dig(6, [10, 34]);
  quick.forEach((y, i) => expect(Math.abs(y - slow[i])).toBeLessThan(0.5));
  const short = dig(25, [10, 17], [16, 23], [22, 29], [28, 34]);
  // Downhill all the way, and no pit at the far end.
  short.forEach((y, i) => {
    if (i > 0) expect(y).toBeLessThan(short[i - 1] + 0.2);
    expect(quick[i] - y).toBeLessThan(3);
  });
});

it("goes on to the bank with a wall that stops short of it", () => {
  const p = playIn("creek");
  p.stroke("stone", [
    [bridge.x - 4, bridge.z - 8],
    [bridge.x + 4, bridge.z - 8],
  ]);
  p.pull(1).wait(25);
  expect(waterAt(p.s.field, bridge.x, bridge.z + 10)).toBeLessThan(0.3);
});

it("starts a ditch in the river, and ends it in the fountain, from near", () => {
  const p = playIn("creek").pull(1).wait(20);
  p.stroke("dig", [
    [4, 6.5],
    [7, 8.5],
    [11, 9.3],
  ]);
  const isAwake = () =>
    p.s.goals.some((g) => g.goal.id === "fountain" && g.isDone);
  expect(p.waitFor(isAwake, 60)).toBe(true);
});

it("takes a wall down with the spade, to the ground and no further", () => {
  const line: Line = [
    [10, 20],
    [30, 20],
  ];
  for (const tool of ["stone", "pile"] as const) {
    const p = playIn("creek");
    const was = heightAt(p.s.field, 20, 20);
    p.stroke(tool, line);
    expect(heightAt(p.s.field, 20, 20) - was).toBeGreaterThan(1.2);
    p.stroke("dig", line);
    expect(Math.abs(heightAt(p.s.field, 20, 20) - was)).toBeLessThan(0.4);
  }
});
