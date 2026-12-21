// Parts that keep the plane's forward and up wherever they go (propellers,
// tanks, wheels, cargo boxes), and surfaces that may not face along the
// plane. 0.1.1: a propeller on a wing tip used to point outward.
import { add, qRotate, v3, type Vec3 } from "../math";
import {
  engineDirOf,
  layout,
  partBox,
  type PlacedPart,
  type ResolvedPart,
} from "../build/layout";
import {
  ROOT_UID,
  newDesign,
  overlaps,
  placePart,
  snapTargets,
  type PlaneDesign,
} from "../build/design";
import { PARTS } from "../parts/catalog";
import type { PartId } from "../parts/types";
import { buildPlane, NOSE_PROP, WINGS, GEAR, TANK } from "../starter";
import { analyse } from "../sim/verdict";
import { testPlane } from "./fixtures";
import snapshot from "./starterLayout.snapshot.json";

const FACING: PartId[] = [
  "propeller",
  "tank-small",
  "wheels-small",
  "cargo-box",
];
const SURFACES: PartId[] = ["wing-small", "wing-big", "tailplane", "tail-fin"];

const X = v3(1, 0, 0);
const Y = v3(0, 1, 0);
const Z = v3(0, 0, 1);
const flipZ = (v: Vec3): Vec3 => v3(v.x, v.y, -v.z);

/** A part-local point in plane space (mirror-aware). */
function world(r: ResolvedPart, v: Vec3): Vec3 {
  return add(r.pos, qRotate(r.rot, r.mirrored ? flipZ(v) : v));
}
function dirOf(r: ResolvedPart, v: Vec3): Vec3 {
  return qRotate(r.rot, r.mirrored ? flipZ(v) : v);
}
function near(a: Vec3, b: Vec3, d = 9) {
  expect(a.x).toBeCloseTo(b.x, d);
  expect(a.y).toBeCloseTo(b.y, d);
  expect(a.z).toBeCloseTo(b.z, d);
}
/** Box corners in plane space. */
function corners(r: ResolvedPart): Vec3[] {
  const b = partBox(r);
  const out: Vec3[] = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1])
        out.push(
          add(
            b.centre,
            qRotate(b.rot, v3(sx * b.half.x, sy * b.half.y, sz * b.half.z))
          )
        );
  return out;
}
const maxX = (r: ResolvedPart) => Math.max(...corners(r).map((c) => c.x));
const minX = (r: ResolvedPart) => Math.min(...corners(r).map((c) => c.x));

const P = (
  uid: string,
  part: PartId,
  parent: string | null,
  socket: string | null,
  extra: Partial<PlacedPart> = {}
): PlacedPart => ({ uid, part, parent, socket, pose: 0, ...extra });

const COCKPIT = P("c", "cockpit", null, null);

/** Each parent under test, with the parts that hold it up. */
const PARENTS: { name: string; base: PlacedPart[]; parent: string }[] = [
  { name: "cockpit", base: [COCKPIT], parent: "c" },
  {
    name: "right small wing",
    base: [COCKPIT, P("w", "wing-small", "c", "wing-r")],
    parent: "w",
  },
  {
    name: "left small wing (twin)",
    base: [
      COCKPIT,
      P("w", "wing-small", "c", "wing-r", { twin: "lw" }),
      P("lw", "wing-small", "c", "wing-l", { twin: "w" }),
    ],
    parent: "lw",
  },
  {
    name: "fuselage",
    base: [COCKPIT, P("f", "fuselage", "c", "tail")],
    parent: "f",
  },
  {
    name: "tail cone",
    base: [COCKPIT, P("t", "tail-cone", "c", "tail")],
    parent: "t",
  },
];

function freeOf(base: PlacedPart[], parent: string): string[] {
  const owner = base.find((p) => p.uid === parent)!;
  const def = PARTS[owner.part];
  return def.sockets
    .filter((s) => !(owner.parent !== null && def.mount?.id === s.id))
    .filter((s) => !base.some((p) => p.parent === parent && p.socket === s.id))
    .map((s) => s.id);
}

function lay(base: PlacedPart[], add: PlacedPart): ResolvedPart {
  const r = layout([...base, add]);
  expect(r).toHaveLength(base.length + 1);
  return r.find((p) => p.placed.uid === add.uid)!;
}

describe("facing parts keep the plane's forward and up", () => {
  for (const { name, base, parent } of PARENTS) {
    for (const socket of freeOf(base, parent)) {
      for (const part of FACING) {
        it(`${part} on the ${name}'s ${socket}`, () => {
          for (let pose = 0; pose < PARTS[part].poses; pose++) {
            const r = lay(base, P("x", part, parent, socket, { pose }));
            near(dirOf(r, Y), Y);
            const turn = (pose * 2 * Math.PI) / PARTS[part].poses;
            // Left-side parts are mirror images, so only the turn's size
            // is the same on both sides.
            const f = dirOf(r, X);
            expect(f.x).toBeCloseTo(Math.cos(turn), 9);
            expect(f.y).toBeCloseTo(0, 9);
            expect(Math.abs(f.z)).toBeCloseTo(Math.abs(Math.sin(turn)), 9);
          }
        });
      }
      it(`a propeller on the ${name}'s ${socket} pulls forward, and back when turned`, () => {
        near(engineDirOf(lay(base, P("x", "propeller", parent, socket)))!, X);
        near(
          engineDirOf(
            lay(base, P("x", "propeller", parent, socket, { pose: 1 }))
          )!,
          v3(-1, 0, 0)
        );
      });
    }
  }

  it("a propeller has two poses", () => {
    expect(PARTS.propeller.poses).toBe(2);
    for (const id of FACING) expect(PARTS[id].facing).toBe("plane");
  });
});

describe("a facing part touches its socket", () => {
  it("a tank on the cockpit's side sits outside the cockpit", () => {
    const r = lay([COCKPIT], P("x", "tank-small", "c", "wing-r"));
    // Cockpit side at z 0.55, tank half-width 0.2.
    near(r.pos, v3(0, 0, 0.75));
  });

  it("wheels on the fuselage's side stand beside it, wheels down", () => {
    const base = [COCKPIT, P("f", "fuselage", "c", "tail")];
    const f = layout(base)[1];
    const r = lay(base, P("x", "wheels-small", "f", "right"));
    near(r.pos, v3(f.pos.x, 0, 0.45 + 0.5));
  });
});

describe("propellers off the nose sit ahead of their parent", () => {
  const wing = [COCKPIT, P("w", "wing-small", "c", "wing-r")];
  const w = layout(wing)[1];
  const tipZ = world(w, PARTS["wing-small"].sockets[0].pos).z;
  const half = PARTS.propeller.size.x / 2;

  // The drawn leading edge at a socket (0.3.0), not the box's front.
  const edgeAt = (id: string) =>
    w.pos.x + PARTS["wing-small"].sockets.find((s) => s.id === id)!.front!;

  it("on a wing tip: centred on the tip, just ahead of the leading edge", () => {
    const p = lay(wing, P("x", "propeller", "w", "tip"));
    expect(p.pos.z).toBeCloseTo(tipZ, 9);
    expect(p.pos.x - half).toBeGreaterThanOrEqual(edgeAt("tip") - 1e-9);
    expect(p.pos.x - half).toBeCloseTo(edgeAt("tip"), 9);
  });

  it("under a wing: ahead of the leading edge, overlapping nothing", () => {
    const d = placeOk(
      testPlane(),
      "propeller",
      wingOf(testPlane()),
      "under",
      true
    );
    const r = layout(d.parts);
    const props = r.filter(
      (p) => p.placed.part === "propeller" && p.placed.parent !== ROOT_UID
    );
    expect(props).toHaveLength(2);
    for (const p of props) {
      const wingR = r.find((q) => q.placed.uid === p.placed.parent)!;
      expect(minX(p)).toBeGreaterThanOrEqual(
        wingR.pos.x +
          wingR.def.sockets.find((s) => s.id === "under")!.front! -
          1e-9
      );
      expect(p.pos.y).toBeLessThan(0);
    }
    const uids = new Set(props.map((p) => p.placed.uid));
    expect(overlaps(r).filter(([a, b]) => uids.has(a) || uids.has(b))).toEqual(
      []
    );
  });

  it("on the cockpit's tail: a pusher that pushes the plane forward", () => {
    // A tail cone's back is too close to its tailplanes for a propeller.
    const d = buildPlane("t", "T", 1, [
      WINGS,
      { part: "propeller", on: "cockpit", socket: "tail" },
      GEAR,
      TANK,
    ]);
    const r = layout(d.parts);
    const p = r.find((q) => q.placed.part === "propeller")!;
    near(engineDirOf(p)!, X);
    expect(maxX(p)).toBeCloseTo(-1.1, 9);
    expect(analyse(d).verdict.kind).not.toBe("engine-backwards");
  });
});

function wingOf(d: PlaneDesign): string {
  return d.parts.find((p) => p.part === "wing-small" && p.socket === "wing-r")!
    .uid;
}

let n = 0;
function place(
  d: PlaneDesign,
  part: PartId,
  owner: string,
  socket: string,
  mirror = false
) {
  return placePart(d, part, owner, socket, {
    mirror,
    uid: () => `q${++n}`,
    now: 1,
  });
}
function placeOk(
  d: PlaneDesign,
  part: PartId,
  owner: string,
  socket: string,
  mirror = false
): PlaneDesign {
  const r = place(d, part, owner, socket, mirror);
  if (!r.ok) throw new Error(`${part} on ${socket}: ${r.reason}`);
  return r.design;
}

describe("the left side is the right side's mirror image", () => {
  function expectMirror(left: ResolvedPart, right: ResolvedPart) {
    expect(!!left.mirrored).toBe(!right.mirrored);
    const def = right.def;
    const h = def.size;
    for (const v of [
      v3(0, 0, 0),
      X,
      Y,
      Z,
      v3(h.x / 2, h.y / 2, h.z / 2),
      v3(-h.x / 2, h.y / 3, -h.z / 2),
    ]) {
      near(world(left, v), flipZ(world(right, v)));
    }
  }

  const PAIRS: {
    name: string;
    base: PlacedPart[];
    right: [string, string];
    left: [string, string];
  }[] = [
    {
      name: "cockpit sides",
      base: [COCKPIT],
      right: ["c", "wing-r"],
      left: ["c", "wing-l"],
    },
    {
      name: "fuselage sides",
      base: [COCKPIT, P("f", "fuselage", "c", "tail")],
      right: ["f", "right"],
      left: ["f", "left"],
    },
    {
      name: "tail cone sides",
      base: [COCKPIT, P("t", "tail-cone", "c", "tail")],
      right: ["t", "plane-r"],
      left: ["t", "plane-l"],
    },
    ...["tip", "under"].map((s) => ({
      name: `wing ${s}`,
      base: [
        COCKPIT,
        P("w", "wing-small", "c", "wing-r", { twin: "lw" }),
        P("lw", "wing-small", "c", "wing-l", { twin: "w" }),
      ],
      right: ["w", s] as [string, string],
      left: ["lw", s] as [string, string],
    })),
  ];

  for (const { name, base, right, left } of PAIRS) {
    for (const part of FACING) {
      for (let pose = 0; pose < PARTS[part].poses; pose++) {
        it(`${part} pose ${pose} on the ${name}`, () => {
          const r = lay(base, P("r", part, right[0], right[1], { pose }));
          // On its own...
          const l = lay(base, P("l", part, left[0], left[1], { pose }));
          expectMirror(l, r);
          // ...and as a twin.
          const both = layout([
            ...base,
            P("r", part, right[0], right[1], { pose, twin: "l" }),
            P("l", part, left[0], left[1], { pose, twin: "r" }),
          ]);
          expectMirror(
            both.find((p) => p.placed.uid === "l")!,
            both.find((p) => p.placed.uid === "r")!
          );
        });
      }
    }
  }
});

describe("wings and tail surfaces can't face along the plane", () => {
  const fuselage = placeOk(
    newDesign("d", "D", 1),
    "fuselage",
    ROOT_UID,
    "tail"
  );
  const fuseUid = fuselage.parts[1].uid;
  const cone = placeOk(newDesign("d", "D", 1), "tail-cone", ROOT_UID, "tail");
  const coneUid = cone.parts[1].uid;
  const noseFuse = placeOk(
    newDesign("d", "D", 1),
    "fuselage",
    ROOT_UID,
    "nose"
  );
  const noseFuseUid = noseFuse.parts[1].uid;

  const WRONG: [string, PlaneDesign, string, string][] = [
    ["cockpit nose", newDesign("d", "D", 1), ROOT_UID, "nose"],
    ["cockpit tail", newDesign("d", "D", 1), ROOT_UID, "tail"],
    ["fuselage back", fuselage, fuseUid, "back"],
    ["nose fuselage back", noseFuse, noseFuseUid, "back"],
    ["tail cone back", cone, coneUid, "back"],
  ];
  const RIGHT: [string, PlaneDesign, string, string][] = [
    ["cockpit side", newDesign("d", "D", 1), ROOT_UID, "wing-r"],
    ["cockpit top", newDesign("d", "D", 1), ROOT_UID, "top"],
    ["cockpit bottom", newDesign("d", "D", 1), ROOT_UID, "bottom"],
    ["fuselage side", fuselage, fuseUid, "left"],
    ["tail cone side", cone, coneUid, "plane-r"],
    ["tail cone fin", cone, coneUid, "fin"],
  ];

  for (const part of SURFACES) {
    for (const [name, d, owner, socket] of WRONG) {
      it(`${part} on the ${name} is refused`, () => {
        const r = place(d, part, owner, socket);
        expect(r).toEqual({ ok: false, reason: "faces-wrong" });
        expect(
          snapTargets(d, part).some(
            (t) => t.owner === owner && t.socket === socket
          )
        ).toBe(false);
      });
    }
    for (const [name, d, owner, socket] of RIGHT) {
      it(`${part} on the ${name} is fine`, () => {
        expect(place(d, part, owner, socket).ok).toBe(true);
        expect(
          snapTargets(d, part).some(
            (t) => t.owner === owner && t.socket === socket
          )
        ).toBe(true);
      });
    }
  }

  it("a wedge goes on a fuselage's back and a cockpit's nose", () => {
    // A body piece with a lifting top: only wings and tails face wrong.
    for (const [d, owner, socket] of [
      [fuselage, fuseUid, "back"],
      [newDesign("d", "D", 1), ROOT_UID, "nose"],
      [newDesign("d", "D", 1), ROOT_UID, "tail"],
    ] as [PlaneDesign, string, string][]) {
      expect(place(d, "wedge", owner, socket).ok).toBe(true);
      expect(
        snapTargets(d, "wedge").some(
          (t) => t.owner === owner && t.socket === socket
        )
      ).toBe(true);
    }
    // The new wings and fin still don't.
    for (const part of ["wing-delta", "wing-biplane", "fin-big"] as const)
      expect(place(fuselage, part, fuseUid, "back")).toEqual({
        ok: false,
        reason: "faces-wrong",
      });
  });

  it("a wing still goes on a wing's tip and under it", () => {
    const d = placeOk(newDesign("d", "D", 1), "wing-small", ROOT_UID, "wing-r");
    const w = d.parts[1].uid;
    expect(place(d, "wing-small", w, "tip").ok).toBe(true);
    expect(place(d, "tail-fin", w, "under").ok).toBe(true);
  });

  it("a saved plane with a wing on the nose still lays out every part", () => {
    const parts: PlacedPart[] = [
      P(ROOT_UID, "cockpit", null, null),
      P("n", "wing-small", ROOT_UID, "nose"),
      P("t", "tail-fin", ROOT_UID, "tail"),
      P("p", "propeller", "n", "tip"),
    ];
    const r = layout(parts);
    expect(r.map((p) => p.placed.uid)).toEqual(["root", "n", "t", "p"]);
    const d: PlaneDesign = { id: "s", name: "S", parts, updatedAt: 1 };
    expect(() => analyse(d)).not.toThrow();
  });
});

describe("planes that were right stay exactly where they were", () => {
  it("the starter plane lays out as it did in 0.1.0", () => {
    const r = layout(testPlane().parts);
    expect(r.map((p) => p.placed.uid)).toEqual(snapshot.map((s) => s.uid));
    r.forEach((p, i) => {
      const s = snapshot[i];
      expect(!!p.mirrored).toBe(s.mirrored);
      for (const k of ["x", "y", "z"] as const) {
        expect(Math.abs(p.pos[k] - s.pos[k])).toBeLessThan(1e-9);
      }
      if (p.placed.part === "tank-small") {
        // 0.1.0 stood the tank on its head (half a turn about x); now it
        // keeps the plane's up. Its box is the very same box.
        const old: ResolvedPart = { ...p, rot: s.rot };
        const key = (c: Vec3) => [c.x, c.y, c.z].map((n) => n.toFixed(9));
        expect(corners(p).map(key).sort()).toEqual(
          corners(old).map(key).sort()
        );
        near(dirOf(p, Y), Y);
        return;
      }
      for (const k of ["x", "y", "z", "w"] as const) {
        expect(Math.abs(p.rot[k] - s.rot[k])).toBeLessThan(1e-9);
      }
    });
  });

  it("the propeller on the nose is where it was", () => {
    const d = buildPlane("n", "N", 1, [NOSE_PROP]);
    const p = layout(d.parts)[1];
    near(p.pos, v3(1.3, 0, 0));
  });
});
