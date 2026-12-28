import { duckBill, duckBody } from "@/lib/planet-smasher/duck";
import { duckGeometry } from "../duckModel";

describe("the duck model", () => {
  const g = duckGeometry();
  const pos = g.attributes.position;

  it("is one light mesh, built once", () => {
    expect(duckGeometry()).toBe(g);
    expect(g.index!.count / 3).toBeLessThan(16000);
    for (let i = 0; i < pos.array.length; i++) {
      expect(Number.isFinite(pos.array[i])).toBe(true);
    }
  });

  it("has faces that point outwards", () => {
    const idx = g.index!;
    const nor = g.attributes.normal;
    let wrong = 0;
    for (let t = 0; t < idx.count; t += 3) {
      const [a, b, c] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
      const e1 = [0, 1, 2].map(
        (k) => pos.getComponent(b, k) - pos.getComponent(a, k)
      );
      const e2 = [0, 1, 2].map(
        (k) => pos.getComponent(c, k) - pos.getComponent(a, k)
      );
      const f = [
        e1[1] * e2[2] - e1[2] * e2[1],
        e1[2] * e2[0] - e1[0] * e2[2],
        e1[0] * e2[1] - e1[1] * e2[0],
      ];
      const dot = f[0] * nor.getX(a) + f[1] * nor.getY(a) + f[2] * nor.getZ(a);
      if (dot < 0) wrong++;
    }
    expect(wrong / (idx.count / 3)).toBeLessThan(0.02);
  });

  it("lies on the shape its crater is cut from", () => {
    // The painted eyes stand up from the head by a little more than 0.05.
    for (let i = 0; i < pos.count; i += 7) {
      const p = [pos.getX(i), pos.getY(i), pos.getZ(i)] as const;
      const d = Math.min(Math.abs(duckBody(...p)), Math.abs(duckBill(...p)));
      expect(d).toBeLessThan(0.06);
    }
  });
});
