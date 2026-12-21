import { layout } from "../build/layout";
import {
  newDesign,
  overlaps,
  placePart,
  removePart,
  rotatePart,
  snapTargets,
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
