import type { BufferAttribute, Mesh, Object3D, Texture } from "three";
import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import { createTitanicModel } from "../shipModel";

jest.mock("../textures", () => {
  const tex = () => new (jest.requireActual("three").Texture)() as Texture;
  return {
    acquireShipTextures: () => ({
      plateNormal: tex(),
      weathering: tex(),
      planks: tex(),
      names: tex(),
      dispose() {},
    }),
    releaseShipTextures() {},
    acquireDazzleTexture: () => tex(),
    releaseDazzleTexture() {},
  };
});

/** Every colour she draws, as one string to compare. */
function shown(root: Object3D): string {
  const out: string[] = [];
  root.traverseVisible((o) => {
    const c = (o as Mesh).geometry?.getAttribute("color") as
      BufferAttribute | undefined;
    if (!c) return;
    const a = c.array as Float32Array;
    out.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("hex"));
  });
  return out.sort().join("|");
}
function count(root: Object3D): number {
  let n = 0;
  root.traverse(() => (n += 1));
  return n;
}
const build = (id: (typeof SHIP_IDS)[number]) =>
  createTitanicModel(getShip(id), { quality: "low", breakX: null });

it.each(SHIP_IDS)(
  "%s: a car colour is the same whatever she wore before, and only one is kept",
  (id) => {
    const a = build(id);
    const h = a.handles;
    const base = h.livery!;
    const own = shown(h.root);
    h.setLivery("car-cherry-lime");
    expect(h.livery).toBe("car-cherry-lime");
    const objects = count(h.root);
    // Only her hull changes: her funnels must not go back to her own.
    h.setLivery("car-ocean-lime");
    const b = build(id);
    b.handles.setLivery("car-ocean-lime");
    expect(shown(h.root) === shown(b.handles.root)).toBe(true);
    for (const c of ["car-ink-mango", "car-snow-snow", "car-mint-ink"])
      h.setLivery(c);
    expect(count(h.root)).toBe(objects);
    h.setLivery(base);
    expect(shown(h.root) === own).toBe(true);
    a.dispose();
    b.dispose();
  }
);
