import {
  Q_ID,
  add,
  cross,
  dot,
  len,
  lerp,
  norm,
  qConj,
  qFromAxisAngle,
  qFromTo,
  qIntegrate,
  qMul,
  qRotate,
  scale,
  sub,
  v3,
} from "../math";

function expectVec(a: { x: number; y: number; z: number }, b: typeof a) {
  expect(a.x).toBeCloseTo(b.x, 5);
  expect(a.y).toBeCloseTo(b.y, 5);
  expect(a.z).toBeCloseTo(b.z, 5);
}

describe("vec3", () => {
  it("does the basics", () => {
    expectVec(add(v3(1, 2, 3), v3(1, 1, 1)), v3(2, 3, 4));
    expectVec(sub(v3(1, 2, 3), v3(1, 1, 1)), v3(0, 1, 2));
    expectVec(scale(v3(1, 2, 3), 2), v3(2, 4, 6));
    expect(dot(v3(1, 2, 3), v3(4, 5, 6))).toBe(32);
    expectVec(cross(v3(1, 0, 0), v3(0, 1, 0)), v3(0, 0, 1));
    expect(len(v3(3, 4, 0))).toBe(5);
    expectVec(norm(v3(0, 0, 9)), v3(0, 0, 1));
    expectVec(norm(v3(0, 0, 0)), v3(0, 0, 0));
    expectVec(lerp(v3(0, 0, 0), v3(2, 4, 6), 0.5), v3(1, 2, 3));
  });
});

describe("quaternions", () => {
  it("rotates +x to -z about +y by 90 degrees", () => {
    const q = qFromAxisAngle(v3(0, 1, 0), Math.PI / 2);
    expectVec(qRotate(q, v3(1, 0, 0)), v3(0, 0, -1));
  });

  it("identity and conjugate", () => {
    const q = qFromAxisAngle(norm(v3(1, 2, 3)), 0.7);
    expectVec(qRotate(Q_ID, v3(1, 2, 3)), v3(1, 2, 3));
    expectVec(qRotate(qMul(q, qConj(q)), v3(1, 2, 3)), v3(1, 2, 3));
  });

  it("composes right to left", () => {
    const a = qFromAxisAngle(v3(0, 1, 0), Math.PI / 2);
    const b = qFromAxisAngle(v3(0, 0, 1), Math.PI / 2);
    const v = v3(1, 0, 0);
    expectVec(qRotate(qMul(a, b), v), qRotate(a, qRotate(b, v)));
  });

  it("qFromTo rotates one vector onto another, including opposites", () => {
    const cases: [ReturnType<typeof v3>, ReturnType<typeof v3>][] = [
      [v3(1, 0, 0), v3(0, 1, 0)],
      [v3(0, 0, -1), v3(0, 0, 1)],
      [v3(1, 0, 0), v3(-1, 0, 0)],
      [v3(0, 1, 0), v3(0, -1, 0)],
      [v3(1, 2, 3), v3(-2, 0.5, 1)],
      [v3(0, 1, 0), v3(0, 1, 0)],
    ];
    for (const [a, b] of cases) {
      expectVec(qRotate(qFromTo(a, b), norm(a)), norm(b));
    }
  });

  it("qIntegrate of 1 rad/s about z for 1 s is about 1 rad", () => {
    let q = Q_ID;
    for (let i = 0; i < 60; i++) q = qIntegrate(q, v3(0, 0, 1), 1 / 60);
    const r = qRotate(q, v3(1, 0, 0));
    expect(r.x).toBeCloseTo(Math.cos(1), 3);
    expect(r.y).toBeCloseTo(Math.sin(1), 3);
    expect(Math.hypot(q.x, q.y, q.z, q.w)).toBeCloseTo(1, 9);
  });
});
