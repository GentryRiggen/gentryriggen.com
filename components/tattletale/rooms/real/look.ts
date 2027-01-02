import * as THREE from "three";
import type { Room } from "@/lib/tattletale/inside/types";
import type { KindId } from "@/lib/tattletale/inside/types";
import {
  SEE_THROUGH,
  type Look,
  type LookMaker,
  type Shown,
} from "../../inside/engine/look";
import { Air } from "./air";
import { loadRoom, type RoomAssets } from "./assets";
import { fileOf } from "./file";
import { GRAN } from "./gran";
import { Shadows } from "./lamps";
import { Materials, type Uniforms } from "./materials";
import { Post, type Lens } from "./post";
import type { Recipe } from "./recipe";

/**
 * A real room, for the game to drive: Gran's, or any other baked the same way
 * (`makeLook` with its recipe).
 *
 *   const look = REAL_LOOK.make(REAL, gl);   // a WebGLRenderer with REAL_LOOK.gl
 *   scene.add(look.group);                   // the room; nothing in it moves
 *   await look.ready;                        // about 15 MB, decoded on workers
 *
 * A thing:   const m = look.thing("teapot"); scene.add(m); m.position.set(…);
 *            Its shape is shared by all teapots, its material is its own. Move
 *            or turn it, or hide it, any time: its light and its shadow are
 *            worked out from where it is in the next picture. It can be made
 *            before `ready`; it has no shape until then.
 * Craft:     anything from craft/mesh with look.stuff() is in the same light,
 *            and throws a shadow (Gran does).
 * Walls:     look.open(new Set(["near", "ceiling"])): "far", "near", "west",
 *            "east", "ceiling", and "wall-back"/"wall-front"/"wall-over" for
 *            the one between the rooms. What hangs on a wall goes with it.
 * A picture: look.draw(gl, scene, camera, target or null, { as, focus }).
 *            "photo" is as on the screen, with no grain, and the fire and the
 *            steam where they always are in one: two alike are alike dot for
 *            dot. "count" and "window" have no lens at all. In a target the
 *            colours are ready for a screen (sRGB).
 * Dark:      after a picture on the screen `look.depth` is how far off it all
 *            was; `engine/over.ts` darkens what nobody sees from that.
 * Time:      look.update(dt, isCalm) is true when the fire wants drawing.
 *            look.resize(w, h) in dots. look.dispose() gives everything back.
 *
 * What may not change: nothing that somebody can be has any light of its own
 * made ahead. Theirs and the room's go through the same material, the same
 * air, and the same sheet of shadows, or Gran's photo would tell them apart
 * (scripts/tattletale-rooms/real/proof.mjs holds it to that).
 */

const OUTER = ["far", "near", "west", "east", "ceiling"];

/** With a wall gone, a little of the night's own light comes in there. */
const OPEN = {
  fill: [0.17, 0.155, 0.165],
  night: [0.0021, 0.0028, 0.0052],
} as const;
/** A fire and some steam need no more than this many pictures a second. */
const ALIVE = 1 / 30;
/** Dots in the room's own picture, whatever the screen has. */
const MOST = { held: 1.3e6, desk: 1.9e6 };

const GRAIN = 0.03;

const lensFor = ({ as, focus }: Shown): Lens | null => {
  switch (as) {
    case "place":
      return { focus, blur: 0.3, near: 0.6, grain: GRAIN, corners: 0.7 };
    case "house":
      return { focus, blur: 0.4, near: 0.5, grain: GRAIN, corners: 0.7 };
    case "eyes":
      return { focus, blur: 0.18, near: 0.3, grain: GRAIN, corners: 0.8 };
    case "photo":
      return { focus, blur: 0, grain: 0, corners: 0.25 };
    default:
      return null;
  }
};

class RealLook implements Look {
  readonly group = new THREE.Group();
  readonly ready: Promise<void>;
  depth: THREE.DepthTexture | null = null;
  private readonly parts = new Map<string, THREE.Object3D[]>();
  /** What is outside the window: a flat picture, so only from inside. */
  private readonly views: THREE.Object3D[] = [];
  private readonly shapes = new Map<string, THREE.BufferGeometry>();
  private readonly shadows: Shadows;
  private readonly shared: Uniforms;
  private readonly materials: Materials;
  private readonly made: THREE.Material[] = [];
  private readonly air: Air;
  private readonly post: Post;
  private assets: RoomAssets | null = null;
  private isGone = false;
  private time = 0;
  private late = 0;
  private isCalm = false;
  /** How far a wall is open, 0 to 1: the light from there comes up slowly. */
  private isOpen = false;
  private opened = 0;
  private casts: THREE.Mesh[] = [];

  constructor(
    private readonly recipe: Recipe,
    private readonly gl: THREE.WebGLRenderer,
    onProgress: (share: number) => void
  ) {
    const v3 = () => ({ value: new THREE.Vector3() });
    const none = () => ({ value: null });
    const shadows = new Shadows(recipe);
    this.shadows = shadows;
    const strings = recipe.strings ?? 0;
    this.shared = {
      uCubeUv: v3(),
      uEnv: none(),
      uEnvAt: v3(),
      uBoxLo: v3(),
      uBoxHi: v3(),
      uRange: { value: new THREE.Vector2() },
      uLight: none(),
      uAirR: none(),
      uAirG: none(),
      uAirB: none(),
      uAirF: none(),
      uAirL: none(),
      uAirLo: v3(),
      uAirHi: v3(),
      uAirN: v3(),
      uOpen: { value: 1 },
      uStrings: {
        value: Array.from({ length: strings }, () => new THREE.Vector4()),
      },
      uStringN: { value: new Float32Array(strings) },
      uStringPower: { value: new THREE.Vector2() },
      uFlicker: { value: 1 },
      uFireTint: { value: new THREE.Color().setRGB(...recipe.fire) },
      uShadowM: { value: shadows.matrices },
      uShadowAt: { value: shadows.at },
      uShadowPower: { value: shadows.power },
      uShadow: { value: shadows.target.depthTexture },
      uStill: { value: shadows.still.depthTexture },
      uGain: { value: 1 },
      uFill: { value: new THREE.Color(0, 0, 0) },
      uPx: { value: 1000 },
      uTime: { value: 0 },
    };
    this.materials = new Materials(this.shared, recipe);
    this.air = new Air(this.shared, recipe);
    this.post = new Post(
      gl,
      recipe.haze.map(([i, much]) => ({
        at: new THREE.Vector3(...recipe.lamps[i].at),
        color: new THREE.Color()
          .setRGB(...recipe.lamps[i].color)
          .multiplyScalar(much),
      })),
      new THREE.Vector3(...recipe.moon).normalize(),
      recipe.beam
    );
    this.post.exposure = recipe.exposure;
    this.ready = this.load(onProgress);
  }

  private async load(onProgress: (share: number) => void): Promise<void> {
    const a = await loadRoom(
      this.recipe,
      this.gl,
      onProgress,
      () => this.isGone
    );
    if (!a) return;
    this.assets = a;
    const u = this.shared;
    const h = a.env.height;
    const mip = Math.log2(h) - 2;
    u.uCubeUv.value.set(1 / (3 * Math.max(2 ** mip, 112)), 1 / h, mip);
    u.uEnv.value = a.env.texture;
    u.uEnvAt.value.set(...a.info.env.at);
    u.uBoxLo.value.set(...a.info.env.lo);
    u.uBoxHi.value.set(...a.info.env.hi);
    u.uRange.value.set(a.info.range, a.info.fire);
    u.uLight.value = a.light;
    [u.uAirR, u.uAirG, u.uAirB, u.uAirF, u.uAirL].forEach((one, i) => {
      one.value = a.air[i];
    });
    u.uAirLo.value.set(...a.info.grid.lo);
    u.uAirHi.value.set(...a.info.grid.hi);
    u.uAirN.value.set(...a.info.grid.n);
    u.uOpen.value = a.open;
    const { strings = 0 } = this.recipe;
    if (strings) {
      const one = a.info.fairy / (4 * Math.PI);
      const [s0] = a.info.strings;
      u.uStringPower.value.set((one * (s0[4] - 1)) / (s0[3] - s0[0]), one);
      a.info.strings.slice(0, strings).forEach(([x0, y, z, x1, n], i) => {
        u.uStrings.value[i].set(x0, x1, y, z);
        u.uStringN.value[i] = n;
      });
    }
    this.materials.fill(a.tex);
    this.furnish(a.room);
    for (const o of a.kinds.children) this.fit(o as THREE.Mesh);
    this.shadows.keep(this.gl, this.solid());
  }

  /** The room's own parts, each in its own stuff. */
  private furnish(room: THREE.Group): void {
    const { recipe } = this;
    const made = new Map<string, THREE.Material>();
    for (const o of [...room.children]) {
      const [kind, part] = o.name.split("__") as [string, string];
      const lit = kind === "map" ? "MAP" : "VERTEX";
      o.traverse((c) => {
        if (!(c instanceof THREE.Mesh)) return;
        const name = (c.material as THREE.Material).name
          .replace(/^[xv][ _]/, "")
          .replace(/\.\d+$/, "");
        const key = `${name}:${lit}`;
        let m = made.get(key);
        if (!m) {
          m = this.materials.make(name, lit);
          made.set(key, m);
          this.made.push(m);
        }
        (c.material as THREE.Material).dispose();
        c.material = m;
        if (recipe.views?.includes(name)) this.views.push(c);
      });
      this.parts.set(part, [...(this.parts.get(part) ?? []), o]);
      this.group.add(o);
    }
    this.group.updateMatrixWorld(true);
    this.group.traverse((o) => {
      o.matrixAutoUpdate = false;
    });
    this.open(new Set());
  }

  /** One thing's shape, in metres, into the one that may be in use already. */
  private fit(from: THREE.Mesh): void {
    from.updateMatrix();
    const g = from.geometry;
    const to = this.shape(from.name);
    const plain = (name: string, n: number) => {
      const a = g.getAttribute(name);
      const out = new Float32Array(a.count * n);
      for (let i = 0; i < a.count; i++)
        for (let c = 0; c < n; c++) out[i * n + c] = a.getComponent(i, c);
      return new THREE.BufferAttribute(out, n);
    };
    to.setIndex(g.index);
    to.setAttribute("position", plain("position", 3));
    to.setAttribute("normal", plain("normal", 3));
    to.setAttribute("uv", plain("uv", 2));
    to.applyMatrix4(from.matrix);
    to.computeBoundingSphere();
    to.computeBoundingBox();
    g.dispose();
    (from.material as THREE.Material).dispose();
  }

  private shape(kind: string): THREE.BufferGeometry {
    let g = this.shapes.get(kind);
    if (!g) {
      g = new THREE.BufferGeometry();
      // Nothing yet, and drawing nothing is no trouble.
      const none = new THREE.BufferAttribute(new Float32Array(9), 3);
      g.setAttribute("position", none);
      this.shapes.set(kind, g);
    }
    return g;
  }

  /** What of the room stands in a lamp's way, whatever is open. */
  private solid(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const list of this.parts.values())
      for (const o of list)
        if (!o.name.startsWith("glow"))
          o.traverse((c) => {
            if (c instanceof THREE.Mesh) out.push(c);
          });
    return out;
  }

  /** One of the recipe's `extras`, once `ready`; it is the look's own. */
  extra(name: string): THREE.Group | null {
    return this.assets?.extras[name] ?? null;
  }

  /** Any of the recipe's materials for something that moves: give it back. */
  material(name: string): THREE.ShaderMaterial {
    return this.materials.make(name, "AIR");
  }

  stuff(): THREE.Material {
    return this.materials.craft();
  }

  thing(kind: KindId): THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
    return new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(
      this.shape(kind),
      this.materials.make("kinds", "AIR")
    );
  }

  picture(kind: KindId): string {
    return fileOf(this.recipe, `icons/${kind}.webp`);
  }

  open(gone: ReadonlySet<string>): void {
    const away = new Set(
      [...gone].flatMap((name) => this.recipe.walls[name] ?? [])
    );
    this.isOpen = OUTER.some((name) => gone.has(name));
    for (const [part, list] of this.parts)
      for (const o of list)
        o.visible =
          !away.has(part) && (this.isOpen || !part.startsWith("outside"));
    for (const o of this.views) o.visible = !this.isOpen;
    this.air.open(gone);
  }

  /** What throws a shadow now: every thing, and whoever is made of craft. */
  private casters(scene: THREE.Object3D): THREE.Mesh[] {
    const { casts, group } = this;
    casts.length = 0;
    const walk = (o: THREE.Object3D) => {
      if (o === group || !o.visible || o.userData[SEE_THROUGH]) return;
      if (o instanceof THREE.Mesh) {
        const m = o.material as THREE.ShaderMaterial;
        if (m.defines?.LIT_AIR !== undefined) casts.push(o);
      }
      for (const c of o.children) walk(c);
    };
    walk(scene);
    return casts;
  }

  private flicker(t: number): number {
    return (
      1 +
      (this.isCalm ? 0.25 : 1) *
        (this.recipe.flicker ?? 1) *
        (0.1 * Math.sin(t * 7.3 + 2 * Math.sin(t * 2.1)) +
          0.07 * Math.sin(t * 13.7 + Math.sin(t * 5)) +
          0.08 * Math.sin(t * 1.9))
    );
  }

  draw(
    gl: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    to: THREE.WebGLRenderTarget | null,
    how: Shown
  ): void {
    if (!this.assets || this.isGone) return;
    const { shared: u, post, air } = this;
    const { fill, night } = this.recipe.open ?? OPEN;
    const isStill = how.as === "photo" || how.as === "count";
    const own = this.recipe.lens?.[how.as];
    const lens = own ? { ...own, focus: how.focus } : lensFor(how);
    const name = to ? how.as : "screen";
    const size = to ?? this.dots;
    const w = to ? size.width : this.inner.width;
    const h = to ? size.height : this.inner.height;
    const { main } = post.size(name, w, h, lens !== null);

    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const clear = gl.getClearColor(was);
    const alpha = gl.getClearAlpha();
    this.shadows.update(gl, this.casters(scene));
    // Three turns a clear colour into what the target of the moment wants.
    gl.setRenderTarget(main);
    gl.setClearColor(
      this.isOpen ? dark.setRGB(night[0], night[1], night[2]) : BLACK,
      1
    );

    u.uTime.value = isStill ? 0 : this.time;
    u.uFlicker.value = isStill ? 1 : this.flicker(this.time);
    u.uPx.value = h;
    const open = to ? (this.isOpen ? 1 : 0) : this.opened;
    u.uFill.value.setRGB(fill[0] * open, fill[1] * open, fill[2] * open);
    air.hasDust = lens !== null;
    post.render(
      name,
      scene,
      how.as === "count" ? null : air.scene,
      camera,
      to,
      u.uTime.value,
      lens
    );
    gl.setRenderTarget(to);
    gl.setClearColor(clear, alpha);
    if (!to) this.depth = main.depthTexture;
    // A big one is made once in a while: it is not worth keeping its trays.
    if (how.as === "photo") post.drop(name);
  }

  private dots = { width: 1, height: 1 };
  private inner = { width: 1, height: 1 };

  resize(w: number, h: number): void {
    this.dots = { width: w, height: h };
    const isHeld =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches;
    const most = isHeld ? MOST.held : MOST.desk;
    const k = Math.min(1, Math.sqrt(most / Math.max(1, w * h)));
    this.inner = {
      width: Math.max(1, Math.round(w * k)),
      height: Math.max(1, Math.round(h * k)),
    };
  }

  update(dt: number, isCalm: boolean): boolean {
    this.isCalm = isCalm;
    const to = this.isOpen ? 1 : 0;
    const isOpening = Math.abs(to - this.opened) > 0.002;
    this.opened = isOpening
      ? this.opened + (to - this.opened) * (1 - Math.exp(-dt * 9))
      : to;
    if (isCalm) return isOpening;
    this.time += dt;
    this.late += dt;
    if (this.late < ALIVE) return isOpening;
    this.late %= ALIVE;
    return true;
  }

  /** What it all takes on the graphics card, in bytes. */
  get weight(): { pictures: number; trays: number } {
    return { pictures: this.assets?.bytes ?? 0, trays: this.post.bytes };
  }

  private free(): void {
    const { assets: a } = this;
    if (!a) return;
    for (const t of [...Object.values(a.tex), ...a.air]) t.dispose();
    a.env.dispose();
    for (const g of [a.room, a.kinds, ...Object.values(a.extras), this.group])
      g.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
    this.assets = null;
  }

  dispose(): void {
    this.isGone = true;
    this.free();
    for (const g of this.shapes.values()) g.dispose();
    for (const m of this.made) m.dispose();
    this.materials.dispose();
    this.air.dispose();
    this.post.dispose();
    this.shadows.dispose();
  }
}

const was = new THREE.Color();
const dark = new THREE.Color();
const BLACK = new THREE.Color(0, 0, 0);

export type { RealLook };

/** With a word on how much of it has come, for whoever wants to show that. */
export const makeRoom = (
  recipe: Recipe,
  gl: THREE.WebGLRenderer,
  onProgress: (share: number) => void = () => undefined
): RealLook => new RealLook(recipe, gl, onProgress);

export const makeLook = (recipe: Recipe): LookMaker => ({
  gl: { antialias: false, depth: true, stencil: true },
  make: (_room: Room, gl) => makeRoom(recipe, gl),
});

export const REAL_LOOK = makeLook(GRAN);
