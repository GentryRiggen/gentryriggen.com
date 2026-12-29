import type { BodyPose } from "../../sim/track";
import {
  flatten,
  floaty,
  Ripples,
  rollFrame,
  stepFloaty,
  toPart,
} from "../flat";
import { GOOS, gooOf, nextGoo } from "../goo";

const run = (r: Ripples, s: number) => {
  for (let t = 0; t < s; t += 1 / 60) r.step(1 / 60);
};

describe("the 2D bath's water", () => {
  it.each(GOOS)("$name: a splash spreads, keeps its volume and dies", (goo) => {
    const r = new Ripples();
    r.damp = goo.damp;
    r.speed = goo.speed;
    r.calm = 0;
    r.push(20, 300, 5);
    run(r, 0.3);
    let sum = 0;
    let most = 0;
    for (let x = -62; x <= 62; x += 0.5) {
      sum += r.heightAt(x);
      most = Math.max(most, Math.abs(r.heightAt(x)));
    }
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThan(16);
    expect(Math.abs(sum / 249)).toBeLessThan(0.1);
    run(r, 8);
    for (let x = -62; x <= 62; x += 4)
      expect(Math.abs(r.heightAt(x))).toBeLessThan(0.15);
  });

  it("stays put when it is hammered", () => {
    const r = new Ripples();
    for (let i = 0; i < 300; i += 1) {
      r.push((i * 37) % 60, 400, 3);
      r.step(1 / 60);
    }
    for (let x = -62; x <= 62; x += 1)
      expect(Math.abs(r.heightAt(x))).toBeLessThan(30);
  });
});

describe("things to pick up", () => {
  it("fall in from the air with a splash, then float home", () => {
    const f = floaty(10, 26);
    let hardest = 0;
    for (let t = 0; t < 12; t += 1 / 60)
      hardest = Math.max(hardest, stepFloaty(f, 0, 0, 1 / 60));
    expect(hardest).toBeGreaterThan(60);
    expect(Math.abs(f.y)).toBeLessThan(0.4);
    expect(Math.abs(f.x)).toBeLessThan(0.5);
  });

  it("pop up again from under the water", () => {
    const f = floaty(0, -18);
    let top = -18;
    for (let t = 0; t < 2; t += 1 / 60) {
      stepFloaty(f, 0, 0, 1 / 60);
      top = Math.max(top, f.y);
    }
    expect(top).toBeGreaterThan(5);
  });

  it("stay in the tub, and where a finger holds them", () => {
    const f = floaty(40, 10);
    f.vx = 400;
    for (let t = 0; t < 1; t += 1 / 60) {
      stepFloaty(f, 0, 0, 1 / 60);
      expect(Math.abs(f.x)).toBeLessThanOrEqual(55);
    }
    const held = { ...floaty(5, 20), isHeld: true };
    stepFloaty(held, 0, 0, 1 / 60);
    expect(held).toMatchObject({ x: 5, y: 20 });
  });
});

describe("her from the side", () => {
  const body = (over: Partial<BodyPose>): BodyPose => ({
    part: "whole",
    x: 0,
    y: 0,
    z: 0,
    pitch: 0,
    roll: 0,
    yaw: 0,
    ...over,
  });

  it("keeps her bow ahead of her stern whichever way she has turned", () => {
    for (const yaw of [0, 1, Math.PI / 2, 3]) {
      const d = 20;
      const [bow, stern] = flatten(
        [
          body({
            part: "bow",
            x: d * Math.cos(yaw),
            y: d * Math.sin(yaw),
            yaw,
          }),
          body({ part: "stern", yaw }),
        ],
        0.1,
        []
      );
      expect(bow.x - stern.x).toBeCloseTo(2);
    }
  });

  it("finds the picture of her turn", () => {
    expect(rollFrame(0, 36)).toBe(0);
    expect(rollFrame(Math.PI, 36)).toBe(18);
    expect(rollFrame(-0.18, 36)).toBe(35);
    expect(rollFrame(-7 * Math.PI, 36)).toBe(18);
  });

  it("finds a finger on her however she is tipped", () => {
    // Bow down 90 degrees: along her is straight down.
    const [along, up] = toPart({ x: 3, y: 4, pitch: Math.PI / 2 }, 3, -6);
    expect(along).toBeCloseTo(10);
    expect(up).toBeCloseTo(0);
  });
});

it("goes round every filling of the tub and back to water", () => {
  let id = GOOS[0].id as ReturnType<typeof nextGoo>;
  const seen = GOOS.map(() => (id = nextGoo(id)));
  expect(new Set(seen).size).toBe(GOOS.length);
  expect(id).toBe("water");
  expect(gooOf("custard").id).toBe("water");
});
