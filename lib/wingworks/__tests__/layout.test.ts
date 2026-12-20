import { add, len, qRotate, sub, v3 } from "../math";
import {
  attachTransform,
  engineDirOf,
  freeSockets,
  layout,
  partBox,
  surfaceOf,
  type PlacedPart,
} from "../build/layout";
import { PARTS } from "../parts/catalog";

/** A wing's own (unmirrored) lift frame: level but for its incidence. */
const WING = PARTS["wing-small"].surface!;

const cockpit: PlacedPart = {
  uid: "c",
  part: "cockpit",
  parent: null,
  socket: null,
  pose: 0,
};
const place = (
  uid: string,
  part: PlacedPart["part"],
  parent: string,
  socket: string,
  extra: Partial<PlacedPart> = {}
): PlacedPart => ({ uid, part, parent, socket, pose: 0, ...extra });

function near(a: { x: number; y: number; z: number }, b: typeof a, d = 5) {
  expect(a.x).toBeCloseTo(b.x, d);
  expect(a.y).toBeCloseTo(b.y, d);
  expect(a.z).toBeCloseTo(b.z, d);
}

const get = (r: ReturnType<typeof layout>, uid: string) =>
  r.find((p) => p.placed.uid === uid)!;

describe("layout", () => {
  it("puts the root at the origin", () => {
    const r = layout([cockpit]);
    near(r[0].pos, v3(0, 0, 0));
  });

  it("wing on the right socket: out to +z, level, leading edge forward", () => {
    const r = layout([cockpit, place("w", "wing-small", "c", "wing-r")]);
    const w = get(r, "w");
    expect(w.pos.z).toBeGreaterThan(0.5);
    const s = surfaceOf(w)!;
    near(s.normal, WING.normal);
    near(s.chord, WING.chord);
  });

  it("twin on the left socket mirrors position and keeps the wing level", () => {
    const r = layout([
      cockpit,
      place("w", "wing-small", "c", "wing-r"),
      place("t", "wing-small", "c", "wing-l", { twin: "w" }),
    ]);
    const w = get(r, "w");
    const t = get(r, "t");
    expect(t.pos.x).toBeCloseTo(w.pos.x, 9);
    expect(t.pos.y).toBeCloseTo(w.pos.y, 9);
    expect(t.pos.z).toBeCloseTo(-w.pos.z, 9);
    const s = surfaceOf(t)!;
    near(s.normal, WING.normal);
    near(s.chord, WING.chord);
  });

  it("a twin's tip socket points outward on the left", () => {
    const r = layout([
      cockpit,
      place("w", "wing-small", "c", "wing-r"),
      place("t", "wing-small", "c", "wing-l", { twin: "w" }),
    ]);
    const free = freeSockets(r);
    const rt = free.find((f) => f.owner === "w" && f.socket.id === "tip")!;
    const lt = free.find((f) => f.owner === "t" && f.socket.id === "tip")!;
    expect(rt.normal.z).toBeCloseTo(1, 9);
    expect(lt.normal.z).toBeCloseTo(-1, 9);
    expect(lt.pos.z).toBeCloseTo(-rt.pos.z, 9);
  });

  it("a lone part on a left socket (no twin) still faces forward", () => {
    const tail = place("tc", "tail-cone", "c", "tail");
    const cases: [PlacedPart[], string][] = [
      [[cockpit, place("w", "wing-small", "c", "wing-l")], "w"],
      [[cockpit, place("w", "wing-big", "c", "wing-l")], "w"],
      [[cockpit, tail, place("p", "tailplane", "tc", "plane-l")], "p"],
      [
        [
          cockpit,
          place("f", "fuselage", "c", "tail"),
          place("w", "wing-small", "f", "left"),
        ],
        "w",
      ],
    ];
    for (const [parts, uid] of cases) {
      const t = get(layout(parts), uid);
      expect(t.pos.z).toBeLessThan(-0.5);
      const s = surfaceOf(t)!;
      const own = t.def.surface!;
      near(s.normal, own.normal);
      near(s.chord, own.chord);
    }
    // and it matches a twin of the right-hand one exactly
    const lone = get(
      layout([cockpit, place("w", "wing-small", "c", "wing-l")]),
      "w"
    );
    const twin = get(
      layout([
        cockpit,
        place("a", "wing-small", "c", "wing-r"),
        place("b", "wing-small", "c", "wing-l", { twin: "a" }),
      ]),
      "b"
    );
    near(lone.pos, twin.pos);
    near(qRotate(lone.rot, v3(1, 0, 0)), qRotate(twin.rot, v3(1, 0, 0)));
    expect(lone.mirrored).toBe(twin.mirrored);
  });

  it("a left-socket part's own sockets point outward", () => {
    const r = layout([cockpit, place("w", "wing-small", "c", "wing-l")]);
    const tip = freeSockets(r).find(
      (f) => f.owner === "w" && f.socket.id === "tip"
    )!;
    expect(tip.normal.z).toBeCloseTo(-1, 9);
    expect(tip.pos.z).toBeLessThan(-2);
  });

  it("tail fin stands up with a sideways surface", () => {
    const r = layout([
      cockpit,
      place("tc", "tail-cone", "c", "tail"),
      place("f", "tail-fin", "tc", "fin"),
    ]);
    const tc = get(r, "tc");
    const f = get(r, "f");
    expect(tc.pos.x).toBeLessThan(-1);
    expect(f.pos.y).toBeGreaterThan(tc.pos.y);
    const s = surfaceOf(f)!;
    near(s.normal, v3(0, 0, 1));
    near(s.chord, v3(1, 0, 0));
  });

  it("tailplanes are level on both sides", () => {
    const r = layout([
      cockpit,
      place("tc", "tail-cone", "c", "tail"),
      place("a", "tailplane", "tc", "plane-r"),
      place("b", "tailplane", "tc", "plane-l", { twin: "a" }),
    ]);
    const a = get(r, "a");
    const b = get(r, "b");
    expect(a.pos.z).toBeGreaterThan(0);
    expect(b.pos.z).toBeCloseTo(-a.pos.z, 9);
    for (const t of [a, b]) {
      near(surfaceOf(t)!.normal, v3(0, 1, 0));
      near(surfaceOf(t)!.chord, v3(1, 0, 0));
    }
  });

  it("propeller on the nose thrusts forward, nose cone chains", () => {
    const r = layout([cockpit, place("p", "propeller", "c", "nose")]);
    const p = get(r, "p");
    expect(p.pos.x).toBeGreaterThan(1);
    near(qRotate(p.rot, PARTS.propeller.engine!.dir), v3(1, 0, 0));
    const r2 = layout([
      cockpit,
      place("n", "nose-cone", "c", "nose"),
      place("p", "propeller", "n", "tip"),
    ]);
    near(qRotate(get(r2, "p").rot, PARTS.propeller.engine!.dir), v3(1, 0, 0));
    expect(get(r2, "p").pos.x).toBeGreaterThan(get(r2, "n").pos.x);
  });

  it("wheels hang below the cockpit, upright", () => {
    const r = layout([cockpit, place("g", "wheels-small", "c", "bottom")]);
    const g = get(r, "g");
    expect(g.pos.y).toBeLessThan(-0.5);
    near(qRotate(g.rot, v3(0, 1, 0)), v3(0, 1, 0));
  });

  it("fuselage segments chain both ways and sit flush", () => {
    const r = layout([
      cockpit,
      place("f1", "fuselage", "c", "tail"),
      place("f2", "fuselage", "f1", "back"),
      place("f0", "fuselage", "c", "nose"),
    ]);
    const f1 = get(r, "f1");
    const f2 = get(r, "f2");
    const f0 = get(r, "f0");
    expect(f1.pos.x).toBeCloseTo(
      -(PARTS.cockpit.size.x + PARTS.fuselage.size.x) / 2,
      6
    );
    expect(f2.pos.x).toBeCloseTo(f1.pos.x - PARTS.fuselage.size.x, 6);
    expect(f0.pos.x).toBeCloseTo(
      (PARTS.cockpit.size.x + PARTS.fuselage.size.x) / 2,
      6
    );
    near(f0.pos, v3(f0.pos.x, 0, 0));
  });

  it("parts attached at pose 0 sit flush against the socket", () => {
    const r = layout([cockpit, place("w", "wing-big", "c", "wing-r")]);
    const w = get(r, "w");
    const mountWorld = add(w.pos, qRotate(w.rot, PARTS["wing-big"].mount!.pos));
    near(
      mountWorld,
      add(
        v3(0, 0, 0),
        PARTS.cockpit.sockets.find((s) => s.id === "wing-r")!.pos
      )
    );
  });

  it("pose turns a part about the socket axis", () => {
    const parent = layout([cockpit])[0];
    const a = attachTransform(parent, "bottom", PARTS["tank-small"], 0);
    const b = attachTransform(parent, "bottom", PARTS["tank-small"], 1);
    near(a.pos, b.pos);
    expect(
      len(sub(qRotate(a.rot, v3(1, 0, 0)), qRotate(b.rot, v3(1, 0, 0))))
    ).toBeGreaterThan(0.5);
  });

  it("drops a part whose parent is missing, and its children", () => {
    const r = layout([
      cockpit,
      place("w", "wing-small", "nope", "wing-r"),
      place("t", "tank-small", "w", "tip"),
      place("x", "tank-small", "c", "no-such-socket"),
    ]);
    expect(r.map((p) => p.placed.uid)).toEqual(["c"]);
  });

  it("lists parents before children even when given out of order", () => {
    const r = layout([
      place("t", "tank-small", "w", "under"),
      place("w", "wing-small", "c", "wing-r"),
      cockpit,
    ]);
    expect(r.map((p) => p.placed.uid)).toEqual(["c", "w", "t"]);
  });

  it("freeSockets excludes occupied sockets and a part's own mount", () => {
    const r = layout([
      cockpit,
      place("w", "wing-small", "c", "wing-r"),
      place("f", "fuselage", "c", "tail"),
    ]);
    const free = freeSockets(r);
    const ids = free.filter((f) => f.owner === "c").map((f) => f.socket.id);
    expect(ids).not.toContain("wing-r");
    expect(ids).not.toContain("tail");
    expect(ids).toContain("wing-l");
    expect(free.some((f) => f.owner === "f" && f.socket.id === "front")).toBe(
      false
    );
    expect(free.some((f) => f.owner === "f" && f.socket.id === "back")).toBe(
      true
    );
  });

  it("partBox gives centre, rotation and half size", () => {
    const r = layout([cockpit, place("w", "wing-small", "c", "wing-r")]);
    const w = get(r, "w");
    const b = partBox(w);
    near(b.centre, w.pos);
    expect(b.half.z).toBeCloseTo(PARTS["wing-small"].size.z / 2, 9);
  });
});

describe("engineDirOf", () => {
  it("is null for a part with no engine", () => {
    expect(engineDirOf(layout([cockpit])[0])).toBeNull();
  });

  it("follows the part's rotation and the mirror like surfaceOf", () => {
    const r = layout([
      cockpit,
      place("p", "propeller", "c", "nose"),
      place("r", "propeller", "c", "wing-r"),
      place("l", "propeller", "c", "wing-l"),
    ]);
    near(engineDirOf(get(r, "p"))!, v3(1, 0, 0));
    const right = engineDirOf(get(r, "r"))!;
    const left = engineDirOf(get(r, "l"))!;
    expect(len(right)).toBeCloseTo(1, 5);
    near(left, v3(right.x, right.y, -right.z));
  });
});
