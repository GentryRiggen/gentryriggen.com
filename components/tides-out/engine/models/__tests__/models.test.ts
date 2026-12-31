import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { FOOTPRINTS, LANDMARK_IDS, THROUGHS } from "@/lib/tides-out/landmarks";
import {
  buildDriver,
  buildItem,
  buildLandmark,
  buildProp,
  buildTopper,
  type Model,
} from "..";
import { rise } from "../kit";

const all: [string, () => Model, number][] = [
  // Home is paved in real stones, and only one of it is ever drawn.
  ...Object.entries(buildLandmark).map((x) =>
    row(x[0] === "lighthouse" ? 24000 : 15000)(x)
  ),
  ...Object.entries(buildProp).map(row(2000)),
  ...Object.entries(buildTopper).map(row(5000)),
  ...Object.entries(buildDriver).map(row(6000)),
  ...Object.entries(buildItem).map(row(9000)),
];
function row(most: number) {
  return ([id, build]: [string, () => Model]): [
    string,
    () => Model,
    number,
  ] => [id, build, most];
}

describe("the models", () => {
  it.each(all)("%s is sound and not too heavy", (_id, build, most) => {
    const m = build();
    let all = 0;
    for (const g of [m.body, m.glow]) {
      if (!g) continue;
      for (const name of ["position", "normal", "color"])
        expect(g.getAttribute(name).array.every(Number.isFinite)).toBe(true);
      g.computeBoundingBox();
      // Its foot is on the ground, or a little under it.
      if (g === m.body) {
        expect(g.boundingBox!.min.y).toBeLessThan(0.6);
        expect(g.index!.count / 3).toBeLessThanOrEqual(most);
      }
      all += g.index!.count / 3;
      g.dispose();
    }
    // What glows is drawn as well.
    expect(all).toBeLessThanOrEqual(most * 1.2);
  });
});

describe.each(LANDMARK_IDS)("%s as it is drawn", (id) => {
  const mesh = new Mesh(
    buildLandmark[id]().body,
    new MeshBasicMaterial({ side: DoubleSide })
  );
  const ray = new Raycaster();
  const hits = (from: Vector3, to: Vector3, far: number) => {
    ray.set(from, to);
    ray.far = far;
    return ray.intersectObject(mesh);
  };

  it("has its ramps where the wheels are", () => {
    const off: string[] = [];
    for (const [i, r] of FOOTPRINTS[id].ramps.entries())
      for (let k = 0.06; k < 0.97; k += 0.1)
        for (const w of [-0.36, -0.12, 0.12, 0.36]) {
          const [c, s] = [Math.cos(r.yaw), Math.sin(r.yaw)];
          const u = (k - 0.5) * r.long;
          const v = w * r.wide;
          const y = (r.base ?? 0) + r.high * rise(k);
          const from = new Vector3(
            r.x + u * c - v * s,
            y + 5,
            r.z + u * s + v * c
          );
          const top = hits(from, new Vector3(0, -1, 0), 30)[0];
          const d = top ? top.point.y - y : -99;
          if (d < -0.8 || d > 0.6)
            off.push(`${i}: k ${k.toFixed(2)} w ${w}: ${d.toFixed(2)}`);
        }
    expect(off).toEqual([]);
  });

  it("has nothing in the way through", () => {
    const off: string[] = [];
    for (const t of THROUGHS[id] ?? []) {
      const way = new Vector3(Math.cos(t.yaw), 0, Math.sin(t.yaw));
      for (let w = -8.5; w <= 8.5; w += 1.7)
        for (const y of [1.4, 3, 5, 7, 9, 11]) {
          // Its corners may be round.
          if (Math.abs(w) > 7.5 && y > 9.5) continue;
          const from = new Vector3(
            t.x - (way.x * t.long) / 2 - way.z * w,
            y,
            t.z - (way.z * t.long) / 2 + way.x * w
          );
          const hit = hits(from, way, t.long)[0];
          if (hit)
            off.push(
              `${hit.point
                .toArray()
                .map((x) => x.toFixed(1))
                .join(" ")}`
            );
        }
    }
    expect(off).toEqual([]);
  });
});
