import {
  Texture,
  type InstancedBufferAttribute,
  type InstancedMesh,
  type Material,
  type Mesh,
} from "three";
import { icon } from "@/lib/shipwreck/ships/icon";
import { SHIP_IDS, SHIPS } from "@/lib/shipwreck/ships";
import { legend } from "@/lib/shipwreck/ships/legend";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { funLiveries } from "@/lib/shipwreck/ships/types";
import { DAY_LIGHTS } from "../../scene/ShipRig";
import { domePlan } from "../cruiseKit";
import { ICON_CLASS_LOOKS, iconRecipe } from "../iconRecipe";
import { PANE_TINT_POWER } from "../materials";
import { createTitanicModel, recipeFor } from "../shipModel";
import type { ShipRecipe } from "../titanicRecipe";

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

const tinted = (r: ShipRecipe) => r.lights.filter((l) => l.tint !== undefined);

/** Her AquaDome's panes: the drum's ring and every row of the dome. */
const domePaneCount = (r: ShipRecipe) => {
  const b = r.ballrooms![0];
  return b.cols * b.rows;
};

describe("the AquaDome at night (spec R1)", () => {
  for (const [spec, id] of [
    [icon, "icon"],
    [legend, "legend"],
  ] as const) {
    it(`lights the ${id}'s dome panes from her own palette, pane by pane`, () => {
      const r = iconRecipe(spec);
      const palette = ICON_CLASS_LOOKS[id].domeNight;
      const panes = tinted(r);
      expect(panes).toHaveLength(domePaneCount(r));
      for (const l of panes) {
        expect(palette).toContain(l.tint);
        expect(l.tint).not.toBe(0xffffff);
      }
      // A pattern, not one colour: every colour of hers is used.
      expect(new Set(panes.map((l) => l.tint)).size).toBe(
        new Set(palette).size
      );
      // Only the dome's: on or over its floor, inside its plan.
      const b = r.ballrooms![0];
      for (const l of panes) {
        expect(l.p[2]).toBeGreaterThanOrEqual(b.z);
        const t = Math.atan2(l.p[1], l.p[0] - b.x);
        const [ex, ey] = domePlan(b, t, 1, 0.5);
        expect(Math.hypot(l.p[0] - b.x, l.p[1])).toBeLessThanOrEqual(
          Math.hypot(ex - b.x, ey)
        );
      }
    });

    it(`keeps the ${id}'s tints in every fun paint`, () => {
      const r = recipeFor(spec);
      for (const fun of funLiveries(spec))
        expect(tinted(recipeFor(spec, fun.id)).map((l) => l.tint)).toEqual(
          tinted(r).map((l) => l.tint)
        );
    });
  }

  it("gives the Icon mostly violet and magenta, the Legend her own colours", () => {
    const iconNight = ICON_CLASS_LOOKS.icon.domeNight;
    const legendNight = ICON_CLASS_LOOKS.legend.domeNight;
    expect(new Set(iconNight)).not.toEqual(new Set(legendNight));
    expect(legendNight.some((c) => !iconNight.includes(c))).toBe(true);
    // The Icon's pinks are a few: the pink (reddest) is under a third.
    const panes = tinted(iconRecipe(icon));
    const pinks = panes.filter((l) => (l.tint! & 0xff) < l.tint! >> 16);
    expect(pinks.length).toBeGreaterThan(0);
    expect(pinks.length).toBeLessThan(panes.length / 3);
  });

  it("tints no other ship's panes, in any paint", () => {
    for (const id of SHIP_IDS) {
      if (id === "icon" || id === "legend") continue;
      const spec = SHIPS[id];
      expect(tinted(recipeFor(spec))).toHaveLength(0);
      for (const fun of funLiveries(spec))
        expect(tinted(recipeFor(spec, fun.id))).toHaveLength(0);
    }
  });

  it("keeps every pane's warm bulb by day (the scene's day trickle)", () => {
    expect(DAY_LIGHTS).toBeLessThan(PANE_TINT_POWER[0]);
    expect(PANE_TINT_POWER[0]).toBeLessThan(PANE_TINT_POWER[1]);
    expect(PANE_TINT_POWER[1]).toBeLessThanOrEqual(0.2);
  });
});

describe("the model's tinted panes", () => {
  const windowsOf = (spec: typeof icon) => {
    const m = createTitanicModel(spec, { quality: "high", breakX: null });
    let windows: InstancedMesh | null = null;
    let meshes = 0;
    m.handles.root.traverseVisible((o) => {
      if ((o as Mesh).isMesh) meshes += 1;
      if (o.name === "windows") windows = o as InstancedMesh;
    });
    return { m, windows: windows as InstancedMesh | null, meshes };
  };

  it("carries each pane's tint per instance, white and off for the rest", () => {
    for (const spec of [icon, legend]) {
      const { m, windows } = windowsOf(spec);
      const a = windows!.geometry.getAttribute(
        "aTint"
      ) as InstancedBufferAttribute;
      expect(a.itemSize).toBe(4);
      let on = 0;
      for (let i = 0; i < a.count; i += 1) {
        if (a.getW(i) === 0) {
          expect([a.getX(i), a.getY(i), a.getZ(i)]).toEqual([1, 1, 1]);
          continue;
        }
        on += 1;
        expect(a.getW(i)).toBe(1);
      }
      expect(on).toBe(domePaneCount(recipeFor(spec)));
      m.dispose();
    }
  });

  it("is all white and off on the Titanic", () => {
    const { m, windows } = windowsOf(titanic);
    const a = windows!.geometry.getAttribute(
      "aTint"
    ) as InstancedBufferAttribute;
    for (let i = 0; i < a.count; i += 1)
      expect([a.getX(i), a.getY(i), a.getZ(i), a.getW(i)]).toEqual([
        1, 1, 1, 0,
      ]);
    m.dispose();
  });

  it("costs no draw call or mesh: the Icon's and Legend's counts at every tier", () => {
    const pinned = { high: 10, medium: 9, low: 9 } as const;
    for (const spec of [icon, legend])
      for (const quality of ["high", "medium", "low"] as const) {
        const m = createTitanicModel(spec, { quality, breakX: null });
        let meshes = 0;
        m.handles.root.traverseVisible((o) => {
          if ((o as Mesh).isMesh) meshes += 1;
        });
        expect(meshes).toBe(pinned[quality]);
        m.dispose();
      }
  });

  it("mixes the tint into the night glow only, with no pow or sqrt", () => {
    const { m, windows } = windowsOf(icon);
    const mat = windows!.material as Material;
    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: "#include <common>\n#include <begin_vertex>",
      fragmentShader: "#include <common>\n#include <emissivemap_fragment>",
    };
    mat.onBeforeCompile(shader as never, undefined as never);
    expect(shader.vertexShader).toMatch(/attribute vec4 aTint;/);
    expect(shader.vertexShader).toMatch(/mix\(warm, aTint\.rgb/);
    for (const src of [shader.vertexShader, shader.fragmentShader])
      expect(src).not.toMatch(/\b(pow|sqrt)\s*\(/);
    m.dispose();
  });
});
