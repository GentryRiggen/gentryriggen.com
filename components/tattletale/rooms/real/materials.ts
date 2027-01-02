import * as THREE from "three";
import { detailTexture } from "../../craft/detail";
import {
  cutFragment,
  emberFragment,
  fragment,
  glowFragment,
  vertex,
} from "./shaders";

/** What everything here is made of, and how that is drawn. */

export type Uniforms = Record<string, THREE.IUniform>;
/** Where its light is from: a picture, each corner of it, or the air about it. */
export type Lit = "MAP" | "VERTEX" | "AIR";

interface Stuff {
  color?: [number, number, number];
  map?: string;
  normal?: string;
  orm?: string;
  rough?: number;
  roughMul?: number;
  metal?: number;
  bump?: number;
  repeat?: [number, number];
  sheen?: boolean;
  cutout?: boolean;
  double?: boolean;
  /** Its faces turn only one way: both of a leaf's are there. */
  oneSided?: boolean;
  /** Too rough to mirror anything: cheaper to draw. */
  matte?: boolean;
  /** Gran: some of her is skin, and one bit of her is a light. */
  person?: boolean;
  /** Only what it mirrors. */
  glass?: boolean;
}

/** What each surface is made of. Names come from room.py. */
const STUFF: Record<string, Stuff> = {
  atlas: {
    map: "atlas_color",
    normal: "atlas_normal",
    orm: "atlas_orm",
    roughMul: 0.9,
    double: true,
  },
  kinds: {
    map: "kinds_color",
    normal: "kinds_normal",
    orm: "kinds_orm",
    oneSided: true,
  },
  gran: {
    map: "gran_color",
    normal: "gran_normal",
    orm: "gran_orm",
    double: true,
    person: true,
  },
  lens: { color: [0, 0, 0], rough: 0.03, glass: true },
  cutout: { map: "cutout_color", rough: 0.5, cutout: true, double: true },
  floor: {
    map: "floor_color",
    normal: "floor_normal",
    orm: "floor_orm",
    roughMul: 0.82,
    bump: 0.9,
  },
  walnut: {
    map: "walnut_color",
    orm: "walnut_orm",
    roughMul: 0.72,
  },
  paper: {
    map: "wallpaper_color",
    normal: "plaster_normal",
    rough: 0.66,
    repeat: [0.37, 0.37],
    bump: 1.1,
    matte: true,
  },
  paint: {
    color: [0.205, 0.225, 0.155],
    rough: 0.36,
    normal: "plaster_normal",
    repeat: [1.3, 1.3],
    bump: 0.7,
  },
  plaster: {
    color: [0.62, 0.56, 0.45],
    rough: 0.85,
    normal: "plaster_normal",
    bump: 1.2,
    matte: true,
  },
  brick: {
    map: "brick_color",
    normal: "brick_normal",
    rough: 0.9,
    bump: 1.3,
    matte: true,
  },
  rug: {
    map: "rug_color",
    normal: "carpet_normal",
    rough: 0.95,
    repeat: [4, 6],
    bump: 0.9,
    matte: true,
    sheen: true,
  },
  velvet: {
    color: [0.25, 0.035, 0.028],
    normal: "velvet_normal",
    rough: 0.86,
    bump: 0.7,
    matte: true,
    sheen: true,
    double: true,
  },
  linen: {
    color: [0.72, 0.62, 0.46],
    normal: "linen_normal",
    rough: 0.9,
    double: true,
  },
  books: {
    map: "books_color",
    normal: "linen_normal",
    rough: 0.55,
    repeat: [9, 3],
    bump: 0.5,
    double: true,
  },
  granny: {
    map: "granny_color",
    normal: "granny_normal",
    rough: 0.95,
    matte: true,
    bump: 1.2,
    sheen: true,
    double: true,
  },
  brass: { color: [0.78, 0.53, 0.23], metal: 1, rough: 0.27 },
  iron: { color: [0.03, 0.028, 0.026], metal: 0.5, rough: 0.42 },
  tile: { color: [0.016, 0.085, 0.062], rough: 0.07 },
  slate: { color: [0.045, 0.045, 0.048], rough: 0.24 },
  log: {
    color: [0.045, 0.027, 0.018],
    rough: 0.95,
    normal: "brick_normal",
    repeat: [3, 3],
    bump: 1.5,
  },
};

const NONE: THREE.IUniform = { value: null };

/**
 * Makes materials. They can be made before the pictures have come: all of them
 * hold on to the same few uniforms, and `fill` puts the pictures in those.
 */
export class Materials {
  private readonly pictures = new Map<string, THREE.IUniform>();

  constructor(private readonly shared: Uniforms) {}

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
      defines: { LIT_AIR: "", CRAFT: "" },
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
    if (
      name === "shade" ||
      name === "globe" ||
      name === "night" ||
      name === "fairy"
    ) {
      const defines: Record<string, string> = {};
      const tint: Record<string, [number, number, number]> = {
        shade: [1, 0.5, 0.2],
        globe: [1, 0.78, 0.56],
        night: [0.5, 0.72, 1],
        fairy: [1, 0.55, 0.2],
      };
      const map =
        name === "globe"
          ? picture("atlas_color")
          : name === "night"
            ? picture("garden_color")
            : null;
      if (map) defines.HAS_MAP = "";
      if (name === "shade") defines.SHADE = "";
      return new THREE.ShaderMaterial({
        toneMapped: false,
        name,
        defines,
        vertexShader: vertex,
        fragmentShader: glowFragment,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: map ?? NONE,
          uColor: {
            value: new THREE.Color().setRGB(...tint[name]),
          },
          uPower: {
            value: { shade: 1.25, globe: 2.4, night: 0.52, fairy: 9 }[name],
          },
          uBulbs: {
            value: [
              new THREE.Vector4(5.5, 1.41, 4.6, 0.2),
              new THREE.Vector4(2.45, 1.965, 0.5, 0.07),
              new THREE.Vector4(3.75, 1.965, 0.5, 0.07),
            ],
          },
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
    if (name === "pane")
      return new THREE.ShaderMaterial({
        toneMapped: false,
        name,
        vertexShader: vertex,
        fragmentShader: glowFragment,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color().setRGB(0.09, 0.17, 0.36) },
          uPower: { value: 0.5 },
        },
      });
    if (name === "ember")
      return new THREE.ShaderMaterial({
        toneMapped: false,
        name,
        vertexShader: vertex,
        fragmentShader: emberFragment,
        uniforms: { uTime: s.uTime, uFlicker: s.uFlicker },
      });
    const k = STUFF[name] ?? {};
    const defines: Record<string, string> = { [`LIT_${lit}`]: "" };
    if (k.map) defines.HAS_MAP = "";
    if (k.normal) defines.HAS_NORMAL = "";
    if (k.orm) defines.HAS_ORM = "";
    if (k.sheen) defines.SHEEN = "";
    if (k.matte) defines.MATTE = "";
    if (k.cutout) defines.CUTOUT = "";
    if (k.oneSided) defines.ONE_SIDED = "";
    if (k.person) defines.PERSON = "";
    if (k.glass) defines.GLASS = "";
    return new THREE.ShaderMaterial({
      ...(k.glass && {
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
      }),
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
