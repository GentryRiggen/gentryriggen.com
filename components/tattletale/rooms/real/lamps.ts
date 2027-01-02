import * as THREE from "three";
import type { Recipe } from "./recipe";
import { SHEET } from "./shaders";
import { casterOf } from "./thin";

/**
 * The lamps. Walls and furniture have their light ready made; whatever can move
 * gets it from these, and throws shadows from them into the ready-made light.
 * Numbers follow the room.py it was baked with (watts over 4 pi is what
 * falls on a surface a metre away).
 */
type Vec = readonly [number, number, number];
export interface Lamp {
  at: Vec;
  to: Vec;
  fov: number;
  color: Vec;
  watts: number;
  /** A shade keeps the light to a cone: the least height of its direction. */
  cone?: number;
  /** How far its shadows reach, in metres: 8 if it doesn't say. */
  far?: number;
  sun?: boolean;
  fire?: boolean;
}

/** Once round, a third at a time: a lamp on a table shines every way. */
export const round = (
  at: Lamp["at"],
  color: Lamp["color"],
  watts: number
): Lamp[] =>
  [0, 1, 2].map((i) => {
    const a = (i * Math.PI * 2) / 3;
    return {
      at,
      to: [at[0] - Math.cos(a), at[1], at[2] + Math.sin(a)],
      fov: 120,
      color,
      watts,
    };
  });

const CELL = 512;

/** A small shadow picture for each lamp, all on one sheet. */
export class Shadows {
  /** What the things keep in the dark: drawn again when one has moved. */
  readonly target: THREE.WebGLRenderTarget;
  /** What the room itself keeps in the dark from each lamp: drawn once. */
  readonly still: THREE.WebGLRenderTarget;
  readonly matrices: THREE.Matrix4[];
  readonly at: THREE.Vector4[];
  readonly power: THREE.Vector4[];
  private readonly cams: THREE.Camera[];
  private readonly sees: THREE.Frustum[];
  private readonly material = new THREE.MeshBasicMaterial({
    colorWrite: false,
    side: THREE.DoubleSide,
  });
  private readonly cast = new THREE.Scene();
  private readonly stands = new Map<THREE.Mesh, Stand>();
  /** Lamps whose turn is still to come, longest waiting first. */
  private waiting: number[] = [];
  private readonly rough = new Map<
    THREE.BufferGeometry,
    THREE.BufferGeometry
  >();

  constructor(private readonly recipe: Recipe) {
    const { lamps } = recipe;
    const box = recipe.moonBox ?? { wide: 3, tall: 2, deep: 14 };
    if (!lamps.length || lamps.length > SHEET[0] * SHEET[1])
      throw new Error("Too many lamps, or none");
    const moon = new THREE.Vector3(...recipe.moon).normalize();
    const sheet = () => {
      const [w, h] = [CELL * SHEET[0], CELL * SHEET[1]];
      const t = new THREE.WebGLRenderTarget(w, h, {
        format: THREE.RedFormat,
        type: THREE.UnsignedByteType,
      });
      const d = new THREE.DepthTexture(w, h, THREE.UnsignedShortType);
      d.compareFunction = THREE.LessEqualCompare;
      d.minFilter = d.magFilter = THREE.LinearFilter;
      t.depthTexture = d;
      return t;
    };
    this.target = sheet();
    this.still = sheet();
    this.cast.matrixWorldAutoUpdate = false;
    this.cast.overrideMaterial = this.material;
    this.cams = lamps.map((l) => {
      let c: THREE.Camera;
      if (l.sun) {
        c = new THREE.OrthographicCamera(
          -box.wide,
          box.wide,
          box.tall,
          -box.tall,
          0.1,
          box.deep
        );
        c.position.set(...l.to).addScaledVector(moon, box.deep / 2);
      } else {
        c = new THREE.PerspectiveCamera(l.fov, 1, 0.08, l.far ?? 8);
        c.position.set(...l.at);
      }
      c.lookAt(...l.to);
      c.updateMatrixWorld();
      return c;
    });
    this.matrices = this.cams.map((c) =>
      new THREE.Matrix4().multiplyMatrices(
        c.projectionMatrix,
        c.matrixWorldInverse
      )
    );
    this.sees = this.matrices.map((m) =>
      new THREE.Frustum().setFromProjectionMatrix(m)
    );
    this.at = lamps.map((l) =>
      l.sun
        ? new THREE.Vector4(moon.x, moon.y, moon.z, 0)
        : new THREE.Vector4(...l.at, l.cone ?? 0)
    );
    this.power = lamps.map((l) => {
      const k = l.sun ? l.watts : l.watts / (4 * Math.PI);
      const kind = l.sun ? 1 : l.fire ? 2 : 0;
      return new THREE.Vector4(
        l.color[0] * k,
        l.color[1] * k,
        l.color[2] * k,
        kind
      );
    });
  }

  /** The room itself, all of it, once. */
  keep(r: THREE.WebGLRenderer, room: readonly THREE.Mesh[]): void {
    this.put(room, (m) => m.geometry);
    this.sheet(r, this.still, () => true);
  }

  /** The things: only for the lamps that what has moved stood or stands in. */
  update(r: THREE.WebGLRenderer, things: readonly THREE.Mesh[]): void {
    const moved: Ball[] = [];
    const gone = new Set(this.stands.keys());
    for (const m of things) {
      gone.delete(m);
      const was = this.stands.get(m);
      const pose: unknown = m.userData.pose;
      if (
        was?.shape === m.geometry &&
        was.pose === pose &&
        was.at.equals(m.matrixWorld)
      )
        continue;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const b = m.geometry.boundingSphere!.clone().applyMatrix4(m.matrixWorld);
      if (was) moved.push(was.ball);
      moved.push(b);
      this.stands.set(m, {
        shape: m.geometry,
        pose,
        at: m.matrixWorld.clone(),
        ball: b,
      });
    }
    for (const m of gone) {
      moved.push(this.stands.get(m)!.ball);
      this.stands.delete(m);
    }
    const isNew = (i: number) =>
      moved.some(
        (b) =>
          (this.recipe.isNear?.(i, b.center.x, b.radius) ?? true) &&
          this.sees[i].intersectsSphere(b)
      );
    if (moved.length)
      this.cams.forEach((_, i) => {
        if (!this.waiting.includes(i) && isNew(i)) this.waiting.push(i);
      });
    if (!this.waiting.length) return;
    // The first time there is nothing yet to go on with.
    const most = this.isBegun ? this.recipe.lampsAtOnce : undefined;
    this.isBegun = true;
    const now = this.waiting.splice(0, most ?? this.cams.length);
    this.put(things);
    this.sheet(r, this.target, (i) => now.includes(i));
  }
  private isBegun = false;

  /** What of it the lamps are shown. */
  private shapeOf(m: THREE.Mesh): THREE.BufferGeometry {
    if (!this.recipe.lampsAtOnce) return m.geometry;
    const own = m.userData.caster as THREE.BufferGeometry | undefined;
    if (own) return own;
    let g = this.rough.get(m.geometry);
    if (!g) {
      g = casterOf(m.geometry);
      this.rough.set(m.geometry, g);
    }
    return g;
  }

  /** Seven helmets are one thing to draw, for each of the lamps. */
  private put(
    list: readonly THREE.Mesh[],
    shapeOf = (m: THREE.Mesh) => this.shapeOf(m)
  ): void {
    const { cast, packs } = this;
    const same = new Map<THREE.BufferGeometry, THREE.Mesh[]>();
    for (const m of list) {
      const shape = shapeOf(m);
      const all = same.get(shape);
      if (all) all.push(m);
      else same.set(shape, [m]);
    }
    for (const [shape, pack] of packs)
      if (!same.has(shape)) {
        cast.remove(pack);
        pack.dispose();
        packs.delete(shape);
      }
    for (const [shape, all] of same) {
      let pack = packs.get(shape);
      if (!pack || pack.instanceMatrix.count < all.length) {
        if (pack) {
          cast.remove(pack);
          pack.dispose();
        }
        pack = new THREE.InstancedMesh(shape, this.material, all.length + 2);
        pack.frustumCulled = false;
        packs.set(shape, pack);
        cast.add(pack);
      }
      pack.count = all.length;
      all.forEach((m, i) => pack.setMatrixAt(i, m.matrixWorld));
      pack.instanceMatrix.needsUpdate = true;
    }
  }
  private readonly packs = new Map<THREE.BufferGeometry, THREE.InstancedMesh>();

  private sheet(
    r: THREE.WebGLRenderer,
    target: THREE.WebGLRenderTarget,
    isWanted: (lamp: number) => boolean
  ): void {
    const was = r.autoClear;
    r.autoClear = false;
    target.scissorTest = true;
    this.cams.forEach((c, i) => {
      if (!isWanted(i)) return;
      const x = (i % SHEET[0]) * CELL,
        y = Math.floor(i / SHEET[0]) * CELL;
      target.viewport.set(x, y, CELL, CELL);
      target.scissor.set(x, y, CELL, CELL);
      r.setRenderTarget(target);
      r.clear();
      r.render(this.cast, c);
    });
    target.scissorTest = false;
    r.autoClear = was;
    r.setRenderTarget(null);
  }

  dispose(): void {
    for (const pack of this.packs.values()) pack.dispose();
    for (const t of [this.target, this.still]) {
      t.depthTexture?.dispose();
      t.dispose();
    }
    for (const [from, g] of this.rough) if (g !== from) g.dispose();
    this.material.dispose();
  }
}

type Ball = THREE.Sphere;
/** How something stood when its shadow was drawn. */
interface Stand {
  shape: THREE.BufferGeometry;
  /** `mesh.userData.pose`: another number when its own points have moved. */
  pose: unknown;
  at: THREE.Matrix4;
  ball: Ball;
}
