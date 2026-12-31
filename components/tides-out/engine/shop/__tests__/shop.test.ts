import type { BufferGeometry } from "three";
import {
  EXHAUST_IDS,
  KIT_IDS,
  RIM_IDS,
  TYRE_IDS,
} from "@/lib/tides-out/custom";
import { CAR_SPECS } from "../../cars";
import { Fit } from "../fit";
import { buildExhaust, buildKit } from "../kits";
import { buildRim } from "../rims";

const isSound = (g: BufferGeometry) =>
  Array.from(g.getAttribute("position").array).every(Number.isFinite) &&
  Array.from(g.getAttribute("normal").array).every(Number.isFinite);

it("builds every rim in every tyre, inside its own wheel", () => {
  for (const rim of RIM_IDS)
    for (const tyre of TYRE_IDS) {
      if (rim === "none") continue;
      const { body } = buildRim(rim, tyre);
      expect(isSound(body)).toBe(true);
      body.computeBoundingBox();
      const { min, max } = body.boundingBox!;
      expect(Math.max(max.x, -min.x, max.y, -min.y)).toBeLessThan(1.02);
      expect(max.z).toBeLessThan(0.62);
      const name = `${rim} ${tyre}`;
      const heavy = body.index!.count / 3 >= 2400;
      expect([name, heavy]).toEqual([name, false]);
    }
});

it("fits every part to every car, near enough to be bolted on", () => {
  const loose: string[] = [];
  for (const spec of Object.values(CAR_SPECS)) {
    const g = spec.build().body;
    g.computeBoundingBox();
    const box = g.boundingBox!;
    const f = new Fit(spec, g);
    const parts: [string, BufferGeometry][] = [];
    for (const id of KIT_IDS)
      // (The saucer has no wheels to put arches over: `CarView` leaves them.)
      if (id !== "hydraulics" && (id !== "arches" || spec.wheels.length))
        parts.push([id, buildKit(id, f, 1, 1).body]);
    for (const id of EXHAUST_IDS)
      if (id !== "none") {
        const { body, outlets } = buildExhaust(id, f);
        expect(outlets.length).toBeGreaterThan(0);
        parts.push([id, body]);
      }
    for (const [id, part] of parts) {
      if (!part.getAttribute("position").count) continue;
      const name = `${spec.id} ${id}`;
      expect([name, isSound(part)]).toEqual([name, true]);
      part.computeBoundingBox();
      const { min, max } = part.boundingBox!;
      const near =
        max.x < box.max.x + 2.5 &&
        min.x > box.min.x - 2 &&
        max.z < box.max.z + 3 &&
        min.y > 0;
      if (!near) loose.push(name);
    }
  }
  expect(loose).toEqual([]);
});
