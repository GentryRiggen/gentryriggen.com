import { engineDirOf, layout } from "../build/layout";
import { starterPlane } from "../starter";
import { PARTS } from "../parts/catalog";
import type { PartId } from "../parts/types";
import {
  newDesign,
  overlaps,
  placePart,
  removePart,
  rotatePart,
  snapTargets,
  swapCockpit,
  type PlaneDesign,
} from "../build/design";

let serial = 0;
beforeEach(() => {
  serial = 0;
});
const nextUid = () => `n${++serial}`;
const opts = (mirror: boolean, uid = nextUid) => ({ mirror, uid, now: 5 });

function must(r: ReturnType<typeof placePart>): PlaneDesign {
  if (!r.ok) throw new Error(`failed: ${r.reason}`);
  return r.design;
}
const find = (d: PlaneDesign, uid: string) =>
  layout(d.parts).find((p) => p.placed.uid === uid)!;

describe("newDesign", () => {
  it("holds one cockpit called root", () => {
    const d = newDesign("a", "Zoom", 1);
    expect(d.parts).toHaveLength(1);
    expect(d.parts[0]).toMatchObject({ uid: "root", part: "cockpit" });
    expect(d.updatedAt).toBe(1);
  });
});

describe("placePart", () => {
  const base = newDesign("a", "Zoom", 1);

  it("mirrors a wing: two linked parts on opposite sides", () => {
    const r = placePart(base, "wing-small", "root", "wing-r", opts(true));
    if (!r.ok) throw new Error(r.reason);
    expect(r.placed).toHaveLength(2);
    const [a, b] = r.placed.map((u) =>
      r.design.parts.find((p) => p.uid === u)!
    );
    expect(a.twin).toBe(b.uid);
    expect(b.twin).toBe(a.uid);
    expect(b.socket).toBe("wing-l");
    const ra = find(r.design, a.uid);
    const rb = find(r.design, b.uid);
    expect(ra.pos.z).toBeGreaterThan(0);
    expect(rb.pos.z).toBeCloseTo(-ra.pos.z, 9);
    expect(r.design.updatedAt).toBe(5);
  });

  it("places one part with mirror off", () => {
    const r = placePart(base, "wing-small", "root", "wing-r", opts(false));
    if (!r.ok) throw new Error(r.reason);
    expect(r.placed).toHaveLength(1);
    expect(r.design.parts).toHaveLength(2);
    expect(r.design.parts[1].twin).toBeUndefined();
  });

  it("puts no twin on a centre-line socket without a partner", () => {
    const r = placePart(base, "fuselage", "root", "nose", opts(true));
    if (!r.ok) throw new Error(r.reason);
    expect(r.placed).toHaveLength(1);
  });

  it("refuses an occupied socket, either side", () => {
    const one = must(
      placePart(base, "wing-small", "root", "wing-r", opts(false))
    );
    const again = placePart(one, "wing-big", "root", "wing-r", opts(false));
    expect(again).toEqual({ ok: false, reason: "occupied" });
    const mirrored = placePart(one, "wing-small", "root", "wing-r", opts(true));
    expect(mirrored).toEqual({ ok: false, reason: "occupied" });
    const viaLeft = placePart(one, "wing-small", "root", "wing-l", opts(true));
    expect(viaLeft).toEqual({ ok: false, reason: "occupied" });
  });

  it("refuses a missing owner, socket or a mountless part", () => {
    expect(placePart(base, "wing-small", "nope", "x", opts(false))).toEqual({
      ok: false,
      reason: "no-socket",
    });
    expect(placePart(base, "wing-small", "root", "zzz", opts(false))).toEqual({
      ok: false,
      reason: "no-socket",
    });
    expect(placePart(base, "cockpit", "root", "nose", opts(false))).toEqual({
      ok: false,
      reason: "no-socket",
    });
  });

  it("refuses a part that would overlap another", () => {
    const one = must(placePart(base, "propeller", "root", "top", opts(false)));
    const r = placePart(one, "propeller", "root", "wing-r", opts(false));
    expect(r).toEqual({ ok: false, reason: "overlap" });
  });

  it("fails the whole placement when the twin overlaps", () => {
    // a propeller on the left wing's tip leaves the right side clear but
    // fouls a propeller under the left wing
    const wings = must(
      placePart(base, "wing-small", "root", "wing-r", opts(true))
    );
    const [right, left] = wings.parts.slice(1);
    const one = must(
      placePart(wings, "propeller", left.uid, "tip", opts(false))
    );
    const r = placePart(one, "propeller", right.uid, "under", opts(true));
    expect(r).toEqual({ ok: false, reason: "overlap" });
    const clear = placePart(wings, "propeller", right.uid, "under", opts(true));
    expect(clear.ok).toBe(true);
  });
});

describe("mirrored children", () => {
  it("puts a tank on each wing tip, symmetric", () => {
    let n = 0;
    const uid = () => `u${++n}`;
    const o = { mirror: true, uid, now: 2 };
    const wings = must(
      placePart(newDesign("a", "z", 1), "wing-small", "root", "wing-r", o)
    );
    const rightWing = wings.parts[1];
    const leftWing = wings.parts[2];
    const d = must(placePart(wings, "tank-small", rightWing.uid, "tip", o));
    const tanks = d.parts.filter((p) => p.part === "tank-small");
    expect(tanks).toHaveLength(2);
    expect(tanks.map((t) => t.parent).sort()).toEqual(
      [rightWing.uid, leftWing.uid].sort()
    );
    const [a, b] = tanks.map((t) => find(d, t.uid));
    expect(b.pos.z).toBeCloseTo(-a.pos.z, 9);
    expect(b.pos.x).toBeCloseTo(a.pos.x, 9);
    expect(b.pos.y).toBeCloseTo(a.pos.y, 9);
    expect(layout(d.parts)).toHaveLength(d.parts.length);
  });
});

describe("removePart", () => {
  it("removes a wing, its tip tank and both twins", () => {
    let n = 0;
    const o = { mirror: true, uid: () => `u${++n}`, now: 2 };
    const wings = must(
      placePart(newDesign("a", "z", 1), "wing-small", "root", "wing-r", o)
    );
    const d = must(
      placePart(wings, "tank-small", wings.parts[1].uid, "tip", o)
    );
    expect(d.parts).toHaveLength(5);
    const out = removePart(d, wings.parts[1].uid, 9);
    expect(out.parts.map((p) => p.uid)).toEqual(["root"]);
    expect(out.updatedAt).toBe(9);
    // removing the twin side does the same
    const out2 = removePart(d, wings.parts[2].uid, 9);
    expect(out2.parts.map((p) => p.uid)).toEqual(["root"]);
  });

  it("never removes the root", () => {
    const d = newDesign("a", "z", 1);
    expect(removePart(d, "root", 9)).toBe(d);
  });

  it("ignores an unknown uid", () => {
    const d = newDesign("a", "z", 1);
    expect(removePart(d, "ghost", 9)).toBe(d);
  });
});

describe("rotatePart", () => {
  it("cycles the pose and keeps a twin in step", () => {
    const base = must(
      placePart(
        newDesign("a", "z", 1),
        "wing-small",
        "root",
        "wing-r",
        opts(true)
      )
    );
    // wings have one pose: nothing changes
    expect(rotatePart(base, base.parts[1].uid, 3).parts[1].pose).toBe(0);

    const fus = must(
      placePart(newDesign("a", "z", 1), "fuselage", "root", "nose", opts(false))
    );
    const uid = fus.parts[1].uid;
    const poses = [1, 2, 3, 0].map((_, i) => {
      let d = fus;
      for (let k = 0; k <= i; k++) d = rotatePart(d, uid, 3);
      return d.parts[1].pose;
    });
    expect(poses).toEqual([1, 2, 3, 0]);
  });

  it("rotates both sides of a mirrored pair", () => {
    let n = 0;
    const o = { mirror: true, uid: () => `u${++n}`, now: 2 };
    const wings = must(
      placePart(newDesign("a", "z", 1), "wing-small", "root", "wing-r", o)
    );
    const d = must(placePart(wings, "cargo-box", wings.parts[1].uid, "tip", o));
    const box = d.parts.find((p) => p.part === "cargo-box")!;
    const turned = rotatePart(d, box.uid, 7);
    const boxes = turned.parts.filter((p) => p.part === "cargo-box");
    expect(boxes.map((b) => b.pose)).toEqual([1, 1]);
    const twinTurned = rotatePart(d, box.twin!, 7);
    expect(
      twinTurned.parts.filter((p) => p.part === "cargo-box").map((b) => b.pose)
    ).toEqual([1, 1]);
  });
});

describe("overlaps", () => {
  it("is empty for a plain cockpit and fuselage", () => {
    const d = must(
      placePart(newDesign("a", "z", 1), "fuselage", "root", "nose", opts(false))
    );
    expect(overlaps(layout(d.parts))).toEqual([]);
  });

  it("finds two crossing boxes that are not parent and child", () => {
    const parts = [
      ...newDesign("a", "z", 1).parts,
      {
        uid: "x",
        part: "propeller" as const,
        parent: "root",
        socket: "top",
        pose: 0,
      },
      {
        uid: "y",
        part: "propeller" as const,
        parent: "root",
        socket: "wing-r",
        pose: 0,
      },
    ];
    const hits = overlaps(layout(parts));
    expect(hits).toEqual([["x", "y"]]);
  });

  it("ignores parent and child, and allows touching", () => {
    const parts = [
      ...newDesign("a", "z", 1).parts,
      {
        uid: "f",
        part: "fuselage" as const,
        parent: "root",
        socket: "nose",
        pose: 0,
      },
    ];
    expect(overlaps(layout(parts))).toEqual([]);
  });
});

describe("snapTargets", () => {
  it("lists a wing's valid sockets, none occupied", () => {
    const d = must(
      placePart(
        newDesign("a", "z", 1),
        "wing-small",
        "root",
        "wing-r",
        opts(false)
      )
    );
    const t = snapTargets(d, "wing-small");
    expect(t.some((s) => s.owner === "root" && s.socket === "wing-r")).toBe(
      false
    );
    expect(t.some((s) => s.owner === "root" && s.socket === "wing-l")).toBe(
      true
    );
    for (const s of t) {
      expect(
        placePart(d, "wing-small", s.owner, s.socket, opts(false)).ok
      ).toBe(true);
    }
  });

  it("is empty for a part with no mount", () => {
    expect(snapTargets(newDesign("a", "z", 1), "cockpit")).toEqual([]);
  });

  it("leaves out a free socket whose space a part blocks", () => {
    const has = (d: PlaneDesign, socket: string) =>
      snapTargets(d, "propeller").some(
        (t) => t.owner === "root" && t.socket === socket
      );
    const empty = newDesign("a", "z", 1);
    expect(has(empty, "wing-r")).toBe(true);
    expect(has(empty, "wing-l")).toBe(true);
    // Side propellers sit in front of the nose, so one on the nose fouls
    // them; the tail is still clear.
    const blocked = must(
      placePart(empty, "propeller", "root", "nose", opts(false))
    );
    expect(has(blocked, "wing-r")).toBe(false);
    expect(has(blocked, "wing-l")).toBe(false);
    expect(has(blocked, "tail")).toBe(true);
  });
});

describe("swapCockpit", () => {
  const sig = (d: PlaneDesign) =>
    d.parts.map((p) => `${p.uid}:${p.parent}:${p.socket}:${p.pose}`).join("|");

  it("the big cockpit swaps in and keeps every part", () => {
    const d = starterPlane("s", 1);
    const r = swapCockpit(d, "cockpit-big", 9);
    if (!r.ok) throw new Error(r.reason);
    expect(r.design.parts.map((p) => p.uid)).toEqual(d.parts.map((p) => p.uid));
    for (const p of d.parts) {
      const q = r.design.parts.find((x) => x.uid === p.uid)!;
      expect(q.parent).toBe(p.parent);
      expect(q.socket).toBe(p.socket);
      expect(q.part).toBe(p.uid === "root" ? "cockpit-big" : p.part);
    }
    expect(overlaps(layout(r.design.parts))).toEqual([]);
    expect(r.design.updatedAt).toBe(9);
    const back = swapCockpit(r.design, "cockpit", 10);
    if (!back.ok) throw new Error(back.reason);
    expect(sig(back.design)).toBe(sig(d));
    const was = layout(d.parts);
    for (const b of layout(back.design.parts)) {
      const a = was.find((x) => x.placed.uid === b.placed.uid)!;
      expect(b.pos.x).toBeCloseTo(a.pos.x, 9);
      expect(b.pos.y).toBeCloseTo(a.pos.y, 9);
      expect(b.pos.z).toBeCloseTo(a.pos.z, 9);
    }
  });

  it("swapping to the cockpit already there changes nothing", () => {
    const d = starterPlane("s", 1);
    const r = swapCockpit(d, "cockpit", 9);
    expect(r.ok && r.design).toBe(d);
  });

  it("a swap that would cross parts is refused", () => {
    // Built on the big cockpit, a biplane wing clears big wheels by a
    // hair; on the small cockpit its root sits 20 cm closer and cuts them.
    const start = swapCockpit(newDesign("a", "z", 1), "cockpit-big", 1);
    if (!start.ok) throw new Error(start.reason);
    let d = must(
      placePart(start.design, "wheels-big", "root", "bottom", opts(false))
    );
    d = must(placePart(d, "wing-biplane", "root", "wing-r", opts(false)));
    expect(overlaps(layout(d.parts))).toEqual([]);
    expect(swapCockpit(d, "cockpit", 2)).toEqual({
      ok: false,
      reason: "overlap",
    });
  });

  it("every part on every cockpit socket, each with a child, swaps or is refused", () => {
    let d = newDesign("a", "z", 1);
    const on = (part: PartId, owner: string, socket: string) => {
      d = must(placePart(d, part, owner, socket, opts(false)));
      return d.parts[d.parts.length - 1].uid;
    };
    const nose = on("fuselage", "root", "nose");
    on("propeller", nose, "back");
    const tail = on("tail-cone", "root", "tail");
    on("tail-fin", tail, "fin");
    const right = on("wing-small", "root", "wing-r");
    on("tank-wing", right, "tip");
    const left = on("wing-small", "root", "wing-l");
    on("tank-wing", left, "tip");
    const top = on("fuselage", "root", "top");
    on("cargo-box", top, "top");
    const bottom = on("fuselage", "root", "bottom");
    on("wheels-small", bottom, "bottom");
    for (const s of ["nose", "tail", "wing-r", "wing-l", "top", "bottom"])
      expect(d.parts.some((p) => p.parent === "root" && p.socket === s)).toBe(
        true
      );
    expect(
      d.parts.filter((p) => p.parent !== null && p.parent !== "root")
    ).toHaveLength(6);
    for (const to of ["cockpit-big", "cockpit"] as const) {
      const r = swapCockpit(d, to, 9);
      if (!r.ok) {
        expect(r.reason).toBe("overlap");
        continue;
      }
      expect(r.design.parts.map((p) => p.uid)).toEqual(
        d.parts.map((p) => p.uid)
      );
      for (const p of d.parts) {
        const q = r.design.parts.find((x) => x.uid === p.uid)!;
        expect([q.parent, q.socket]).toEqual([p.parent, p.socket]);
      }
      // Every part lays out: nothing lost or left floating.
      expect(layout(r.design.parts)).toHaveLength(d.parts.length);
      d = r.design;
    }
  });

  it("tip tanks on the wing tips and floats under the wings mirror", () => {
    for (const wingId of [
      "wing-small",
      "wing-big",
      "wing-delta",
      "wing-biplane",
    ] as const) {
      for (const [part, socket] of [
        ["tank-wing", "tip"],
        ["floats", "under"],
      ] as const) {
        let d = newDesign("a", "z", 1);
        d = must(placePart(d, wingId, "root", "wing-r", opts(true)));
        const wing = d.parts[1].uid;
        const r = placePart(d, part, wing, socket, opts(true));
        if (!r.ok) throw new Error(`${part} on ${wingId}: ${r.reason}`);
        const [a, b] = layout(r.design.parts).filter(
          (p) => p.placed.part === part
        );
        expect(a.pos.x).toBeCloseTo(b.pos.x, 9);
        expect(a.pos.y).toBeCloseTo(b.pos.y, 9);
        expect(a.pos.z).toBeCloseTo(-b.pos.z, 9);
        expect(Math.abs(a.pos.z)).toBeGreaterThan(1);
      }
    }
  });

  it("a tip tank on the biplane sits on its lower panel's tip", () => {
    let d = newDesign("a", "z", 1);
    d = must(placePart(d, "wing-biplane", "root", "wing-r", opts(false)));
    const wingUid = d.parts[1].uid;
    d = must(placePart(d, "tank-wing", wingUid, "tip", opts(false)));
    const parts = layout(d.parts);
    const wing = parts.find((p) => p.placed.uid === wingUid)!;
    const tank = parts.find((p) => p.placed.part === "tank-wing")!;
    // The lower panel (the model's): 0.72 m under the middle, its tip
    // 1.62 m out from the middle of the span.
    const LOWER_Y = -0.72;
    const LOWER_TIP = 1.62;
    const half = PARTS["tank-wing"].size.z / 2;
    expect(tank.pos.y).toBeCloseTo(wing.pos.y + LOWER_Y, 6);
    expect(tank.pos.z - half).toBeCloseTo(wing.pos.z + LOWER_TIP, 6);
    expect(tank.pos.x).toBeCloseTo(wing.pos.x, 6);
    // Well clear of the upper panel.
    expect(tank.pos.y + PARTS["tank-wing"].size.y / 2).toBeLessThan(wing.pos.y);
  });

  it("a jet under a wing and on the nose both push forward", () => {
    let d = newDesign("a", "z", 1);
    d = must(placePart(d, "wing-big", "root", "wing-r", opts(false)));
    const wing = d.parts[1].uid;
    const under = must(placePart(d, "jet", wing, "under", opts(false)));
    const nose = must(placePart(d, "jet", "root", "nose", opts(false)));
    for (const x of [under, nose]) {
      const jet = layout(x.parts).find((p) => p.placed.part === "jet")!;
      expect(engineDirOf(jet)!.x).toBeGreaterThan(0.99);
    }
  });

  it("twin propellers under both wings with mirror give two engines", () => {
    let d = newDesign("a", "z", 1);
    d = must(placePart(d, "wing-big", "root", "wing-r", opts(true)));
    const wing = d.parts[1].uid;
    d = must(placePart(d, "twin-prop", wing, "under", opts(true)));
    const engines = layout(d.parts).filter(
      (p) => p.placed.part === "twin-prop"
    );
    expect(engines).toHaveLength(2);
    for (const e of engines) expect(engineDirOf(e)!.x).toBeGreaterThan(0.99);
    expect(engines[0].pos.z).toBeCloseTo(-engines[1].pos.z, 9);
  });
});
