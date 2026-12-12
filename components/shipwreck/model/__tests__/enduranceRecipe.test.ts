import { type BufferAttribute, type Mesh, type Object3D, Texture } from "three";
import {
  ENDURANCE_BOATS,
  ENDURANCE_COLOURS,
  ENDURANCE_MASTS_X,
  endurance,
} from "@/lib/shipwreck/ships/endurance";
import { polarFun } from "@/lib/shipwreck/ships/funPaints";
import { funLiveries, realLiveries } from "@/lib/shipwreck/ships/types";
import { storstad } from "@/lib/shipwreck/ships/storstad";
import {
  ENDURANCE_BOAT_SIZES,
  ENDURANCE_PAINTS,
  ENDURANCE_RIG,
  ENDURANCE_SPARS,
  ENDURANCE_WHEEL,
  ENDURANCE_YARDS,
  enduranceRecipe,
} from "../enduranceRecipe";
import { GeoBuffer } from "../geoBuffer";
import { createTitanicModel, recipeFor } from "../shipModel";

// The textures draw into canvases: stand-ins here, as liveries.test.ts.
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

const r = enduranceRecipe(endurance);
const { hull } = r;
const Sh = (x: number) => endurance.sheerZ(x);
const rigPart = (id: string) => r.rig!.find((p) => p.id === id)!;

describe("the Endurance's recipe", () => {
  it("is what the model builds for her, in her 1915 colours by default", () => {
    expect(recipeFor(endurance).spec).toBe(endurance);
    expect(recipeFor(endurance, "endurance-1915")).toBe(recipeFor(endurance));
    expect(realLiveries(endurance).map((l) => l.id)).toEqual([
      "endurance-1915",
      "polaris-1912",
    ]);
    expect(r.paint!.hull!.topsides).toBe(ENDURANCE_COLOURS.black);
    expect(r.paint!.sheerLine).toBe(ENDURANCE_COLOURS.white);
    expect(r.paint!.funnel).toBe(ENDURANCE_COLOURS.paleBuff);
    expect(r.paint!.funnelTop).toBe(ENDURANCE_COLOURS.black);
    expect(r.paint!.name).toBe("ENDURANCE");
  });

  it("is her data's hull: 43.9 m over it, her beam, her deck's sheer", () => {
    expect(hull.xMax - hull.xMin).toBeCloseTo(endurance.loa, 1);
    // Her beam at the bilge, a little tumblehome to her rail.
    const deck = 2 * hull.topHalfBreadth(0);
    expect(deck).toBeLessThanOrEqual(endurance.beam);
    expect(deck).toBeGreaterThan(0.97 * endurance.beam);
    expect(hull.zTop(0)).toBeCloseTo(Sh(0), 6);
    // Her counter drawn round: still broad a metre from her taffrail.
    expect(hull.topHalfBreadth(hull.xMin + 1)).toBeGreaterThan(1.3);
    // Her screw's aperture: open water over her keel abaft the deadwood.
    expect(hull.zBottom(-spec().lbp / 2 + 1)).toBeGreaterThanOrEqual(2.9);
  });

  it("stands her three masts at her data's places, the main truck 33.5 m over her waterline", () => {
    expect(r.masts.map((m) => [m.id, m.x])).toEqual([
      ["fore", ENDURANCE_MASTS_X[0]],
      ["main", ENDURANCE_MASTS_X[1]],
      ["mizzen", ENDURANCE_MASTS_X[2]],
    ]);
    for (const m of r.masts) {
      expect(m.rigged).toBe(true);
      expect(m.baseZ).toBeCloseTo(Sh(m.x), 6);
    }
    expect(ENDURANCE_SPARS.main.truck - endurance.draught).toBeCloseTo(33.5, 1);
    // Main and mizzen trucks near level, the fore's a little lower.
    const [fore, main, mizzen] = r.masts;
    expect(fore.topZ).toBeLessThan(main.topZ);
    expect(Math.abs(main.topZ - mizzen.topZ)).toBeLessThan(1.5);
    // Taller than she is wide by far; about three quarters of her length.
    expect(main.topZ - main.baseZ).toBeGreaterThan(0.7 * endurance.loa);
  });

  it("square-rigs the foremast with four yards, longest at the foot, and furls every sail", () => {
    const ys = [
      ENDURANCE_YARDS.fore,
      ENDURANCE_YARDS.lowerTopsail,
      ENDURANCE_YARDS.upperTopsail,
      ENDURANCE_YARDS.topgallant,
    ];
    for (let i = 1; i < ys.length; i += 1) {
      expect(ys[i].z).toBeGreaterThan(ys[i - 1].z);
      expect(ys[i].length).toBeLessThan(ys[i - 1].length);
    }
    // The fore yard is its own part, the lower topsail yard on the lower
    // mast, the two upper yards on the topmast.
    const across = (id: string) =>
      rigPart(id).spars.filter((s) => s.a[2] === s.b[2] && s.a[1] !== s.b[1]);
    expect(across(ENDURANCE_RIG.foreYard).length).toBeGreaterThanOrEqual(2);
    expect(across(ENDURANCE_RIG.foreLower).length).toBeGreaterThanOrEqual(2);
    expect(across(ENDURANCE_RIG.foreTop).length).toBeGreaterThanOrEqual(4);
    // Canvas lies furled on every yard, the gaffs and the mizzen boom.
    const canvas = r.rig!.flatMap((p) =>
      p.spars.filter((s) => typeof s.paint === "number" && s.paint === 0xd8cfb9)
    );
    expect(canvas.length).toBeGreaterThanOrEqual(4 + 2 + 1 + 1);
    // No yards on the main or mizzen: fore-and-aft rigged.
    for (const id of [ENDURANCE_RIG.mainUpper, ENDURANCE_RIG.mizzen])
      expect(across(id).length).toBe(0);
  });

  it("builds the masts, yards, bowsprit, wheel and rudder as parts the scene can move", () => {
    const moving = r.rig!.filter((p) => !p.fixed).map((p) => p.id);
    expect(moving).toEqual(
      expect.arrayContaining([
        ENDURANCE_RIG.foreLower,
        ENDURANCE_RIG.foreYard,
        ENDURANCE_RIG.foreTop,
        ENDURANCE_RIG.mainUpper,
        ENDURANCE_RIG.mizzen,
        ENDURANCE_RIG.bowsprit,
        ENDURANCE_RIG.wheel,
        ENDURANCE_RIG.rudder,
      ])
    );
    // The mainmast snaps about 10 ft over her deck [S]: its upper part
    // pivots there, its stump stays (fixed).
    const upper = rigPart(ENDURANCE_RIG.mainUpper);
    expect(upper.pivot[2] - Sh(0)).toBeCloseTo(3.05, 2);
    expect(rigPart(ENDURANCE_RIG.mainStump).fixed).toBe(true);
    // The crow's-nest barrel on the main, over its break.
    expect(upper.spars.some((s) => s.r0 >= ENDURANCE_SPARS.crowsNest.r)).toBe(
      true
    );
    // The foretop comes down from the lower masthead.
    expect(rigPart(ENDURANCE_RIG.foreTop).pivot[2]).toBe(
      ENDURANCE_SPARS.fore.cap
    );
    // The wheel stands right aft, upright, on her deck.
    const wheel = rigPart(ENDURANCE_RIG.wheel);
    expect(wheel.pivot[0]).toBe(ENDURANCE_WHEEL.x);
    expect(wheel.pivot[2] - Sh(ENDURANCE_WHEEL.x)).toBeCloseTo(
      ENDURANCE_WHEEL.aboveDeck,
      6
    );
    // The rudder: its own part, none in her hull's list.
    expect(r.rudder.outline).toEqual([]);
    expect(rigPart(ENDURANCE_RIG.rudder).pivot[0]).toBeLessThan(
      -endurance.lbp / 2
    );
    // The bowsprit and jib-boom reach well out past her stem.
    const bs = rigPart(ENDURANCE_RIG.bowsprit);
    const reach = Math.max(...bs.spars.map((s) => Math.max(s.a[0], s.b[0])));
    expect(reach - hull.xMax).toBeGreaterThan(10);
  });

  it("hangs her data's three boats on davits, in the sim's order", () => {
    expect(r.boats.map((b) => b.label)).toEqual([...ENDURANCE_BOATS]);
    expect(r.boats.map((b) => b.index)).toEqual([0, 1, 2]);
    r.boats.forEach((b, i) => {
      expect(b.length).toBeCloseTo(ENDURANCE_BOAT_SIZES[i].length, 6);
      expect(b.hasDavits).toBe(true);
      // Outboard of her rail.
      expect(Math.abs(b.y)).toBeGreaterThan(hull.topHalfBreadth(b.x));
      expect(r.davits.filter((d) => d.boat === i)).toHaveLength(2);
    });
    expect(endurance.crossoverBoats!.map((e) => e.index)).toEqual([0, 1, 2]);
  });

  it("lights her stern on her emergency power", () => {
    const stern = r.lights.filter((l) => l.emergency);
    expect(stern.length).toBeGreaterThan(0);
    for (const l of stern) expect(l.p[0]).toBeLessThan(hull.xMin + 1.5);
    expect(r.lights.filter((l) => !l.emergency).length).toBeGreaterThan(10);
  });

  it("names her in gold across her counter with the polestar under it", () => {
    const stern = r.names.find((n) => n.where === "stern")!;
    expect(stern.side).toBe("aft");
    expect(r.paint!.letters!.stern).toBe(ENDURANCE_COLOURS.gilt);
    const [star] = r.counterStars!;
    expect(star.color).toBe(ENDURANCE_COLOURS.gilt);
    expect(star.z).toBeLessThan(stern.z - stern.height / 2);
    expect(r.names.filter((n) => n.where === "bow")).toHaveLength(2);
  });
});

describe("her paint box", () => {
  it("is her 1915 paint, the Polaris's, then the polar fun paints", () => {
    expect(endurance.liveries!.map((l) => l.id)).toEqual([
      "endurance-1915",
      "polaris-1912",
      ...polarFun().map((l) => l.id),
    ]);
    expect(funLiveries(endurance).length).toBeGreaterThanOrEqual(5);
  });

  it("paints the Polaris white and gilt on the same shape", () => {
    const p = recipeFor(endurance, "polaris-1912");
    expect(p).not.toBe(r);
    expect(p.paint!.hull!.topsides).toBe(
      ENDURANCE_PAINTS["polaris-1912"].topsides
    );
    expect(p.paint!.sheerLine).toBe(ENDURANCE_COLOURS.gilt);
    expect(p.paint!.name).toBe(r.paint!.name);
    expect(p.paint!.letters).toEqual(r.paint!.letters);
    expect(p.boats).toEqual(r.boats);
    expect(p.rig!.map((x) => x.wires)).toEqual(r.rig!.map((x) => x.wires));
  });

  it("paints each fun paint over her shape, her spars in its mast colour", () => {
    for (const fun of funLiveries(endurance)) {
      const fr = recipeFor(endurance, fun.id);
      expect(fr.paint!.hull!.topsides).toBe(fun.fun!.paint.topsides);
      expect(fr.paint!.mast).toBe(fun.fun!.paint.mast ?? r.paint!.mast);
      expect(fr.boats).toEqual(r.boats);
      expect(fr.rig).toEqual(r.rig);
    }
  });

  it("repaints live with no new geometry", () => {
    const m = createTitanicModel(endurance, {
      quality: "medium",
      breakX: null,
    });
    const h = m.handles;
    expect(h.livery).toBe("endurance-1915");
    const colours = (root: Object3D) => {
      const out: number[][] = [];
      root.traverseVisible((o) => {
        const c = (o as Mesh).geometry?.getAttribute("color") as
          BufferAttribute | undefined;
        if (c) out.push(Array.from(c.array));
      });
      return out;
    };
    const before = colours(h.root);
    const ids = endurance.liveries!.map((l) => l.id);
    for (const id of ids) h.setLivery(id);
    const made = jest.spyOn(GeoBuffer.prototype, "toGeometry");
    for (const id of ids) h.setLivery(id);
    h.setLivery("endurance-1915");
    expect(made).not.toHaveBeenCalled();
    made.mockRestore();
    expect(colours(h.root)).toEqual(before);
    // A fun paint recolours her spars (the rig parts, in her paint mesh).
    const paint = h.whole.children.find((c) => c.name === "paint") as Mesh;
    const own = Array.from(paint.geometry.getAttribute("color").array);
    h.setLivery("fun-whaler-grey");
    expect(Array.from(paint.geometry.getAttribute("color").array)).not.toEqual(
      own
    );
    m.dispose();
  });
});

describe("her model", () => {
  const build = (quality: "high" | "medium" | "low", breakX: number | null) =>
    createTitanicModel(endurance, { quality, breakX });

  it("gives the scene a group for each rig part, at its pivot", () => {
    const m = build("high", null);
    const h = m.handles;
    for (const part of r.rig!.filter((p) => !p.fixed)) {
      const g = h.rig[part.id];
      expect(g).toBeDefined();
      expect(g.parent).toBe(h.whole);
      expect([g.position.x, g.position.y, g.position.z]).toEqual([
        part.pivot[0],
        part.pivot[2],
        -part.pivot[1],
      ]);
    }
    expect(h.rig[ENDURANCE_RIG.mainStump]).toBeUndefined();
    expect(h.boats.count).toBe(3);
    m.dispose();
  });

  it("moves a rig part's spars and wires in her paint and line meshes (no draws of its own)", () => {
    const m = build("high", null);
    const h = m.handles;
    const paint = h.whole.children.find((c) => c.name === "paint") as Mesh;
    const lines = h.whole.children.find(
      (c) => c.name === "rails-and-rigging"
    ) as Mesh;
    const pos = () => Array.from(paint.geometry.getAttribute("position").array);
    const wires = () =>
      Array.from(lines.geometry.getAttribute("position").array);
    const top = () => {
      const a = paint.geometry.getAttribute("position");
      let y = -Infinity;
      for (let i = 0; i < a.count; i += 1) y = Math.max(y, a.getY(i));
      return y;
    };
    const p0 = pos();
    const w0 = wires();
    const tall = top();
    // Nothing moves until a group does.
    h.syncRig();
    expect(pos()).toEqual(p0);
    // The fore topmast falls: its vertices and its wires move, the hull's
    // stay where they were.
    const fore = h.rig[ENDURANCE_RIG.foreTop];
    fore.rotation.z = Math.PI * 0.9;
    h.syncRig();
    const p1 = pos();
    expect(p1).not.toEqual(p0);
    expect(wires()).not.toEqual(w0);
    expect(p1.slice(0, 300)).toEqual(p0.slice(0, 300));
    // The mainmast and mizzen too: nothing is left as tall as her trucks.
    h.rig[ENDURANCE_RIG.mainUpper].rotation.x = Math.PI / 2;
    h.rig[ENDURANCE_RIG.mizzen].visible = false;
    h.syncRig();
    expect(top()).toBeLessThan(tall - 5);
    // Back up again: exactly as built.
    fore.rotation.z = 0;
    h.rig[ENDURANCE_RIG.mainUpper].rotation.x = 0;
    h.rig[ENDURANCE_RIG.mizzen].visible = true;
    h.syncRig();
    const back = pos();
    for (let i = 0; i < back.length; i += 1)
      expect(Math.abs(back[i] - p0[i])).toBeLessThan(1e-4);
    m.dispose();
  });

  it("is cheap: a small ship's draws and triangles, at every tier and broken", () => {
    const stats = (spec: typeof endurance) => {
      const m = createTitanicModel(spec, { quality: "high", breakX: null });
      const t = m.handles.stats.triangles;
      let meshes = 0;
      m.handles.root.traverseVisible((o) => {
        if ((o as Mesh).isMesh || (o as Object3D).type === "LineSegments")
          meshes += 1;
      });
      m.dispose();
      return { t, meshes };
    };
    const hers = stats(endurance);
    expect(hers.t).toBeLessThan(120_000);
    expect(hers.t).toBeLessThan(stats(storstad).t * 1.5);
    // Her rig parts are drawn in her paint and line meshes.
    expect(hers.meshes).toBeLessThanOrEqual(15);
    for (const quality of ["high", "medium", "low"] as const) {
      const m = build(quality, 0);
      expect(m.handles.stats.triangles).toBeGreaterThan(0);
      m.dispose();
    }
  });
});

function spec() {
  return endurance;
}
