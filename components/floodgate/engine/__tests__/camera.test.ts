import { Vector3 } from "three";
import { HALF, isOnMap } from "@/lib/floodgate/grid";
import { FINEST } from "@/lib/floodgate/session";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { Eye, fineFrom, type Dot, type Spot3 } from "../camera";

/** The land stays under the fingers, and limits give and spring back. */

const [W, H] = [1133, 744];
/** Gentle hills, so the fingers hold places at different heights. */
const top = (x: number, z: number) =>
  isOnMap(x, z) ? 4 + 2 * Math.sin(x * 0.1) : -99;

function eyeAt(near: number): Eye {
  const eye = new Eye();
  eye.resize(W, H);
  const corners = [-1, 1].flatMap((x) =>
    [-1, 1].map((z) => new Vector3(x * HALF, 8, z * HALF))
  );
  eye.open(VALLEYS.creek, corners, top);
  eye.cut(eye.poseOf(0, 0, near));
  eye.update(1 / 60, false);
  return eye;
}
/** Where the ray through a dot meets the land. */
function landAt(eye: Eye, at: Dot): Spot3 {
  const c = eye.camera;
  const d = new Vector3((at.x / W) * 2 - 1, 1 - (at.y / H) * 2, 0.5)
    .unproject(c)
    .sub(c.position)
    .normalize();
  const p = c.position.clone();
  while (p.y > top(p.x, p.z) && p.y > -20) p.addScaledVector(d, 0.02);
  return { x: p.x, y: p.y, z: p.z };
}
function dotOf(eye: Eye, s: Spot3): Dot {
  const v = new Vector3(s.x, s.y, s.z).project(eye.camera);
  return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
}
function swipe(eye: Eye, a: Dot[], b: Dot[], frames = 20, canTurn = true) {
  const held = a.map((d) => landAt(eye, d));
  eye.grab(a, (d) => held[a.indexOf(d)]);
  let at = a;
  for (let i = 1; i <= frames; i += 1) {
    at = a.map((p, n) => ({
      x: p.x + ((b[n].x - p.x) * i) / frames,
      y: p.y + ((b[n].y - p.y) * i) / frames,
    }));
    eye.drag(at, canTurn);
    eye.update(1 / 60, false);
  }
  return held;
}

const d = (x: number, y: number): Dot => ({ x, y });

describe("two fingers on the land", () => {
  it.each([
    ["drag", [d(450, 350), d(650, 380)], [d(520, 410), d(720, 440)]],
    ["pinch", [d(480, 380), d(640, 420)], [d(420, 340), d(700, 460)]],
    ["twist", [d(480, 400), d(660, 400)], [d(520, 330), d(620, 490)]],
    ["spread apart", [d(400, 300), d(720, 480)], [d(460, 350), d(680, 440)]],
  ])("%s: what they hold stays under them", (_, a, b) => {
    const eye = eyeAt(0.55);
    const held = swipe(eye, a, b);
    held.forEach((s, i) => {
      const at = dotOf(eye, s);
      expect(Math.hypot(at.x - b[i].x, at.y - b[i].y)).toBeLessThan(1.5);
    });
  });

  it("doesn't move the picture as they come down or go up", () => {
    const eye = eyeAt(0.4);
    const s = landAt(eye, d(300, 500));
    const was = dotOf(eye, s);
    swipe(eye, [d(500, 380), d(640, 380)], [d(500, 380), d(640, 380)]);
    eye.letGo();
    for (let i = 0; i < 60; i += 1) eye.update(1 / 60, false);
    const now = dotOf(eye, s);
    expect(Math.hypot(now.x - was.x, now.y - was.y)).toBeLessThan(1.5);
  });

  it("gives past its limits, and springs back", () => {
    const eye = eyeAt(0.9);
    swipe(eye, [d(100, 100), d(1000, 640)], [d(500, 360), d(560, 390)]);
    const held = eye.share;
    expect(held).toBeGreaterThan(1.12);
    expect(held).toBeLessThan(1.4);
    eye.letGo();
    for (let i = 0; i < 90; i += 1) eye.update(1 / 60, false);
    expect(eye.share).toBeCloseTo(1.1, 2);
  });

  it("glides on after a flick, and a touch stops it", () => {
    const eye = eyeAt(0.35);
    swipe(eye, [d(500, 380)], [d(600, 380)], 6);
    const from = eye.pose;
    eye.letGo();
    for (let i = 0; i < 12; i += 1) eye.update(1 / 60, false);
    const on = eye.pose;
    expect(Math.hypot(on.x - from.x, on.z - from.z)).toBeGreaterThan(2);
    eye.halt();
    eye.update(1 / 60, false);
    expect(eye.pose.x).toBeCloseTo(on.x, 5);
  });
});

it("a move that is stopped halfway stays as it is", () => {
  const eye = eyeAt(1);
  eye.lookAt(20, 20, 0.3);
  for (let i = 0; i < 20; i += 1) eye.update(1 / 60, false);
  const was = eye.pose;
  eye.halt();
  for (let i = 0; i < 5; i += 1) eye.update(1 / 60, false);
  expect(eye.pose.pitch).toBeCloseTo(was.pitch, 4);
  expect(eye.pose.far).toBeCloseTo(was.far, 4);
});

it("gives a finer hand the closer it is, and the usual one from the usual place", () => {
  expect(fineFrom(300, 180)).toBe(1);
  expect(fineFrom(180, 180)).toBe(1);
  let was = 1;
  for (let far = 170; far > 36; far -= 10) {
    const now = fineFrom(far, 180);
    expect(now).toBeLessThan(was);
    was = now;
  }
  expect(fineFrom(1, 180)).toBeCloseTo(FINEST);

  const eye = eyeAt(1);
  expect(eye.fine).toBe(1);
  eye.cut(eye.poseOf(0, 0, 0.12));
  eye.update(1 / 60, false);
  expect(eye.fine).toBeLessThan(0.7);
});
