import { layout, freeSockets } from "../build/layout";
import { placePart, swapCockpit, type PlaneDesign } from "../build/design";
import { testPlane } from "./fixtures";
import { drawnBounds, drawnDepth } from "./drawnBounds";

/**
 * Brute force (0.3.0): the starter and the starter with the big cockpit, any
 * wing, `wheels-big` on every socket it may take, then a mirrored `twin-prop`
 * on every socket it may take. Whatever the builder accepts must not clip:
 * the DRAWN bounds (blades and blur discs included, not the catalog boxes) of
 * a wheel and a pod stay apart. 0.2.0 laid out the same (no pair clipped; the
 * 0.2.0 picture's pod only hides the tyre from that camera angle: the
 * nearest accepted pair is 0.06 m apart, a pod on a wing tip beside wheels
 * under that wing).
 */
const ids = (prefix: string) => {
  let n = 0;
  return () => `${prefix}${n++}`;
};
const free = (d: PlaneDesign) =>
  freeSockets(layout(d.parts)).map((f) => [f.owner, f.socket.id] as const);

function bases(): PlaneDesign[] {
  const out: PlaneDesign[] = [];
  for (const wing of ["wing-small", "wing-big", "wing-biplane"] as const) {
    for (const cockpit of ["cockpit", "cockpit-big"] as const) {
      let d = testPlane();
      d = {
        ...d,
        parts: d.parts.filter(
          (p) => !p.part.startsWith("wing-") && p.part !== "wheels-small"
        ),
      };
      const w = placePart(d, wing, "root", "wing-r", {
        mirror: true,
        uid: ids("b"),
        now: 1,
      });
      if (!w.ok) continue;
      d = w.design;
      if (cockpit === "cockpit-big") {
        const s = swapCockpit(d, "cockpit-big", 1);
        if (!s.ok) continue;
        d = s.design;
      }
      out.push(d);
    }
  }
  return out;
}

describe("wheels and twin pods", () => {
  it("no accepted big-wheels / twin-prop pair clips in its drawn bounds", () => {
    let accepted = 0;
    const clips: string[] = [];
    for (const base of bases()) {
      for (const [wo, ws] of free(base)) {
        const w = placePart(base, "wheels-big", wo, ws, {
          mirror: true,
          uid: ids("w"),
          now: 1,
        });
        if (!w.ok) continue;
        for (const [to, ts] of free(w.design)) {
          const t = placePart(w.design, "twin-prop", to, ts, {
            mirror: true,
            uid: (
              (n) => () =>
                `t${n++}`
            )(0),
            now: 1,
          });
          if (!t.ok) continue;
          accepted++;
          const L = layout(t.design.parts);
          for (const a of L.filter((r) => r.def.id === "wheels-big"))
            for (const b of L.filter((r) => r.def.id === "twin-prop"))
              if (drawnDepth(drawnBounds(a), drawnBounds(b)) > 0)
                clips.push(`${wo}/${ws} + ${to}/${ts}`);
        }
      }
    }
    expect(accepted).toBeGreaterThan(20);
    expect(clips).toEqual([]);
  });
});
