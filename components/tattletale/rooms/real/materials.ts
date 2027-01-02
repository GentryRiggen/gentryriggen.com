import * as THREE from "three";
import { detailTexture } from "../../craft/detail";
import {
  cutFragment,
  emberFragment,
  fragment,
  glowFragment,
  vertex,
} from "./shaders";
import type { Recipe } from "./recipe";

/** What everything here is made of, and how that is drawn. */

export type Uniforms = Record<string, THREE.IUniform>;
/** Where its light is from: a picture, each corner of it, or the air about it. */
export type Lit = "MAP" | "VERTEX" | "AIR";

const NONE: THREE.IUniform = { value: null };

/**
 * Makes materials. They can be made before the pictures have come: all of them
 * hold on to the same few uniforms, and `fill` puts the pictures in those.
 */
export class Materials {
  private readonly pictures = new Map<string, THREE.IUniform>();

  private readonly counts: Record<string, string | number>;

  constructor(
    private readonly shared: Uniforms,
    private readonly recipe: Recipe
  ) {
    this.counts = {
      LIGHTS: recipe.lamps.length,
      STRINGS: recipe.strings ?? 0,
      ...(recipe.hasHall && { HALL: "" }),
    };
  }

  private picture(name: string): THREE.IUniform {
    let u = this.pictures.get(name);
    if (!u) {
      u = { value: null };
      this.pictures.set(name, u);
    }
    return u;
  }

  fill(tex: Record<string, THREE.Texture>): void {
    for (const [name, t] of Object.entries(tex)) this.picture(name).value = t;
  }

  /** For what is made on the workbench: its colours are in its corners. */
  craft(): THREE.ShaderMaterial {
    const uDetail = this.picture("detail");
    uDetail.value ??= detailTexture();
    return new THREE.ShaderMaterial({
      name: "craft",
      toneMapped: false,
      defines: { ...this.counts, LIT_AIR: "", CRAFT: "" },
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        ...this.shared,
        uDetail,
        uColor: { value: new THREE.Color(1, 1, 1) },
        uRough: { value: 0.8 },
        uRoughMul: { value: 1 },
        uMetal: { value: 0 },
        uBump: { value: 1 },
        uBumpRepeat: { value: new THREE.Vector2(1, 1) },
      },
    });
  }

  make(name: string, lit: Lit): THREE.ShaderMaterial {
    const s = this.shared;
    const picture = (n: string) => this.picture(n);
    const glow = this.recipe.glows[name];
    if (glow) {
      const bulbs = glow.isShade ? (this.recipe.bulbs ?? []) : [];
      const defines: Record<string, string | number> = {};
      if (glow.map) defines.HAS_MAP = "";
      if (bulbs.length) {
        defines.SHADE = "";
        defines.BULBS = bulbs.length;
      }
      return new THREE.ShaderMaterial({
        toneMapped: false,
        name,
        defines,
        vertexShader: vertex,
        fragmentShader: glowFragment,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: glow.map ? picture(glow.map) : NONE,
          uColor: { value: new THREE.Color().setRGB(...glow.color) },
          uPower: { value: glow.power },
          uBulbs: { value: bulbs.map((b) => new THREE.Vector4(...b)) },
        },
      });
    }
    if (name === "cut")
      return new THREE.ShaderMaterial({
        toneMapped: false,
        name,
        vertexShader: vertex,
        fragmentShader: cutFragment,
      });
    if (name === "ember")
      return new THREE.ShaderMaterial({
        toneMapped: false,
        name,
        vertexShader: vertex,
        fragmentShader: emberFragment,
        uniforms: { uTime: s.uTime, uFlicker: s.uFlicker },
      });
    const k = this.recipe.stuff[name] ?? {};
    const defines: Record<string, string | number> = {
      ...this.counts,
      [`LIT_${lit}`]: "",
    };
    if (k.map) defines.HAS_MAP = "";
    if (k.normal) defines.HAS_NORMAL = "";
    if (k.orm) defines.HAS_ORM = "";
    if (k.sheen) defines.SHEEN = "";
    if (k.matte) defines.MATTE = "";
    if (k.cutout) defines.CUTOUT = "";
    if (k.oneSided) defines.ONE_SIDED = "";
    return new THREE.ShaderMaterial({
      toneMapped: false,
      name,
      defines,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: k.double ? THREE.DoubleSide : THREE.FrontSide,
      uniforms: {
        ...s,
        uColor: { value: new THREE.Color().setRGB(...(k.color ?? [1, 1, 1])) },
        uMap: k.map ? picture(k.map) : NONE,
        uNormal: k.normal ? picture(k.normal) : NONE,
        uOrm: k.orm ? picture(k.orm) : NONE,
        uRough: { value: k.rough ?? 0.6 },
        uRoughMul: { value: k.roughMul ?? 1 },
        uMetal: { value: k.metal ?? 0 },
        uBump: { value: k.bump ?? 1 },
        uBumpRepeat: { value: new THREE.Vector2(...(k.repeat ?? [1, 1])) },
      },
    });
  }

  dispose(): void {
    (
      this.pictures.get("detail")?.value as THREE.Texture | undefined
    )?.dispose();
  }
}
