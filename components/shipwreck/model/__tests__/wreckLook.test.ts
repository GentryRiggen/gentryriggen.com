import { ShaderLib, Texture, type MeshStandardMaterial } from "three";
import {
  WRECK_GLSL,
  createLightUniforms,
  createShipMaterials,
} from "../materials";
import type { ShipTextures } from "../textures";

/**
 * The aged wreck in the model's materials (spec R18): one `uWreck`
 * uniform shared by every lit material, 0 by default, and the look
 * entirely inside `if (uWreck > 0.0)`, so outside the dive every shader
 * gives exactly what it gave before and the dive compiles nothing new.
 */

const textures = (): ShipTextures => ({
  plateNormal: new Texture(),
  weathering: new Texture(),
  planks: new Texture(),
  names: new Texture(),
  dispose() {},
});

/** Runs a material's onBeforeCompile on the real standard shaders. */
function compiled(m: MeshStandardMaterial) {
  const shader = {
    uniforms: {} as Record<string, { value: unknown }>,
    vertexShader: ShaderLib.standard.vertexShader,
    fragmentShader: ShaderLib.standard.fragmentShader,
  };
  m.onBeforeCompile(shader as never, undefined as never);
  return shader;
}

/** The text of the block a `{` at `open` starts (balanced braces). */
function block(src: string, open: number): string {
  let depth = 0;
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === "{") depth += 1;
    else if (src[i] === "}") {
      depth -= 1;
      if (depth === 0) return src.slice(open, i + 1);
    }
  }
  return "";
}

describe("the aged wreck's uniform", () => {
  it("is 0 by default (nothing outside the dive changes)", () => {
    const light = createLightUniforms();
    expect(light.uWreck.value).toBe(0);
    expect(light.uWreckGrowthAmount.value).toBe(0);
    const mats = createShipMaterials(textures(), { rivets: true });
    expect(mats.light.uWreck.value).toBe(0);
    mats.dispose();
  });
});

describe("the aged wreck's chunk", () => {
  const mats = createShipMaterials(textures(), { rivets: true });
  afterAll(() => mats.dispose());
  const lit = {
    hull: mats.hull,
    paint: mats.paint,
    deck: mats.deck,
    pane: mats.pane,
  };

  it("does all its work inside if (uWreck > 0.0)", () => {
    const look = WRECK_GLSL.look.trim();
    expect(look.startsWith("if (uWreck > 0.0) {")).toBe(true);
    // The block the `if` opens is the whole look: nothing runs after it.
    const body = block(look, look.indexOf("{"));
    expect(look.endsWith(body)).toBe(true);
    // The declarations only declare: uniforms and pure functions.
    const pars = WRECK_GLSL.pars.replace(/\{[\s\S]*?\n\}/g, "{}");
    for (const line of pars.split("\n").filter((l) => l.trim()))
      expect(line).toMatch(/^(uniform |float wreck)/);
  });

  for (const [name, m] of Object.entries(lit))
    it(`${name}: adds the chunk once, on the shared uniforms`, () => {
      const s = compiled(m);
      const f = s.fragmentShader;
      expect(f.split(WRECK_GLSL.look).length).toBe(2);
      expect(f.split(WRECK_GLSL.pars).length).toBe(2);
      // After the shaded normal, before the lights.
      expect(f.indexOf(WRECK_GLSL.look)).toBeGreaterThan(
        f.indexOf("#include <normal_fragment_maps>")
      );
      expect(f.indexOf(WRECK_GLSL.look)).toBeLessThan(
        f.indexOf("#include <lights_fragment_begin>")
      );
      expect(s.uniforms.uWreck).toBe(mats.light.uWreck);
      expect(s.uniforms.uWreckSilt).toBe(mats.light.uWreckSilt);
      expect(s.uniforms.uWreckOrigin).toBe(mats.light.uWreckOrigin);
      expect(s.uniforms.uWreckGrowth).toBe(mats.light.uWreckGrowth);
      expect(s.uniforms.uWreckGrowthAmount).toBe(mats.light.uWreckGrowthAmount);
      // Without the chunk the shader is exactly the material's own: the
      // plain ones are three's standard shader untouched.
      const without = f
        .replace(WRECK_GLSL.look, "")
        .replace(WRECK_GLSL.pars, "");
      if (name === "paint" || name === "deck")
        expect(without).toBe(ShaderLib.standard.fragmentShader);
      expect(m.customProgramCacheKey()).toMatch(/-wreck$/);
    });

  it("keeps each material's own program key", () => {
    const keys = Object.values(lit).map((m) => m.customProgramCacheKey());
    expect(new Set(keys).size).toBe(keys.length);
    expect(mats.hull.customProgramCacheKey()).toBe("shipwreck-hull-1-wreck");
    expect(mats.pane.customProgramCacheKey()).toBe("shipwreck-pane-wreck");
  });

  it("turns her lit panes off in a wreck", () => {
    const v = compiled(mats.pane).vertexShader;
    expect(v).toContain("if (uWreck > 0.0) vLight = 0.0;");
  });

  it("leaves bronze, the name boards and the lines alone", () => {
    for (const m of [mats.bronze, mats.decal]) {
      const f = compiled(m).fragmentShader;
      expect(f).not.toContain("uWreck");
    }
  });
});
