import { Vector3 } from "three";
import { layout } from "@/lib/wingworks/build/layout";
import { starterPlane } from "@/lib/wingworks/starter";
import { isStillPiece, mergePlane } from "../look/mergePlane";
import { partPieces } from "../look/partShapes";

const parts = layout(starterPlane("t", 0).parts);

const count = (g: {
  geometry: { getAttribute(n: string): { count: number } };
}) => g.geometry.getAttribute("position").count;
const verts = (entries: ReturnType<typeof mergePlane>, paint?: string) =>
  entries
    .filter((e) => !paint || e.paint === paint)
    .reduce((n, e) => n + count(e), 0);

/** Non-indexed vertex count of a piece. */
const flatCount = (p: ReturnType<typeof partPieces>[number]) =>
  p.geometry.index
    ? p.geometry.index.count
    : p.geometry.getAttribute("position").count;

describe("mergePlane", () => {
  it("makes one geometry per paint for the starter", () => {
    const merged = mergePlane(parts);
    const expected = new Map<string, number>();
    for (const r of parts)
      for (const p of partPieces(r.def.id))
        if (isStillPiece(p))
          expected.set(p.paint, (expected.get(p.paint) ?? 0) + flatCount(p));
    expect(merged.map((m) => m.paint)).toEqual([...expected.keys()].sort());
    for (const m of merged) expect(count(m)).toBe(expected.get(m.paint));
  });

  it("takes a part's pieces out when it is left out", () => {
    const wing = parts.find((r) => r.placed.part === "wing-small")!;
    const only = new Set(
      parts.map((r) => r.placed.uid).filter((u) => u !== wing.placed.uid)
    );
    expect(verts(mergePlane(parts, only), "white")).toBeLessThan(
      verts(mergePlane(parts), "white")
    );
  });

  it("keeps a mirrored part's faces outward", () => {
    const left = parts.filter((r) => r.mirrored);
    expect(left.length).toBeGreaterThan(0);
    const merged = mergePlane(left);
    let checked = 0;
    for (const m of merged) {
      const pos = m.geometry.getAttribute("position");
      const nor = m.geometry.getAttribute("normal");
      for (let t = 0; t < pos.count; t += 3) {
        const a = new Vector3().fromBufferAttribute(pos, t);
        const b = new Vector3().fromBufferAttribute(pos, t + 1);
        const c = new Vector3().fromBufferAttribute(pos, t + 2);
        const face = b.sub(a).cross(c.sub(a));
        if (face.lengthSq() < 1e-12) continue;
        const n = new Vector3().fromBufferAttribute(nor, t);
        expect(face.dot(n)).toBeGreaterThan(0);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("leaves the moving pieces out", () => {
    const moving = parts
      .flatMap((r) => partPieces(r.def.id))
      .filter((p) => !isStillPiece(p));
    expect(moving.length).toBeGreaterThan(0);
    const all = parts
      .flatMap((r) => partPieces(r.def.id))
      .reduce((n, p) => n + flatCount(p), 0);
    const movingCount = moving.reduce((n, p) => n + flatCount(p), 0);
    expect(verts(mergePlane(parts))).toBe(all - movingCount);
  });
});
