import * as THREE from "three";
import { LIGHTS, SHEET } from "./shaders";

/**
 * The lamps. Walls and furniture have their light ready made; whatever can move
 * gets it from these, and throws shadows from them into the ready-made light.
 * Numbers follow scripts/tattletale-rooms/real/room.py (watts over 4 pi is what
 * falls on a surface a metre away).
 */
export interface Lamp {
  at: [number, number, number];
  to: [number, number, number];
  fov: number;
  color: [number, number, number];
  watts: number;
  /** A shade keeps the light to a cone: the least height of its direction. */
  cone?: number;
  sun?: boolean;
  fire?: boolean;
}

const WARM: [number, number, number] = [1, 0.56, 0.25];

export const MOON = new THREE.Vector3(1, 0.62, -0.2).normalize();

/** Once round, a third at a time: a lamp on a table shines every way. */
const round = (
  at: [number, number, number],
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

export const LAMPS: Lamp[] = [
  {
    at: [5.5, 1.43, 4.6],
    to: [5.49, 0, 4.59],
    fov: 128,
    color: WARM,
    watts: 62,
    cone: 0.44,
  },
  ...round([4.9, 0.93, 1.0], [1, 0.55, 0.24], 9),
  {
    at: [3.1, 0.3, 0.3],
    to: [3.1, 0.25, 2],
    fov: 130,
    color: [1, 0.36, 0.09],
    watts: 34,
    fire: true,
  },
  {
    at: [0, 0, 0],
    to: [3.2, 0.4, 2.6],
    fov: 0,
    color: [0.36, 0.55, 1],
    watts: 7,
    sun: true,
  },
  {
    at: [2.45, 1.965, 0.5],
    to: [2.46, 0, 0.56],
    fov: 118,
    color: WARM,
    watts: 11,
    cone: 0.52,
  },
  {
    at: [3.75, 1.965, 0.5],
    to: [3.74, 0, 0.56],
    fov: 118,
    color: WARM,
    watts: 11,
    cone: 0.52,
  },
  {
    at: [-1.35, 2.15, 2.45],
    to: [-1.34, 0, 2.45],
    fov: 142,
    color: [1, 0.6, 0.3],
    watts: 38,
  },
  // The same lamp, on through the doorway: this view begins where that one
  // ends, or nobody's face would have any light from the hall.
  {
    at: [-1.35, 2.15, 2.45],
    to: [-0.3524, 2.2198, 2.45],
    fov: 46,
    color: [1, 0.6, 0.3],
    watts: 38,
  },
];
if (LAMPS.length !== LIGHTS) throw new Error("The shader has other lamps");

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

  constructor() {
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
    this.cams = LAMPS.map((l) => {
      let c: THREE.Camera;
      if (l.sun) {
        c = new THREE.OrthographicCamera(-3, 3, 2, -2, 0.1, 14);
        c.position.set(...l.to).addScaledVector(MOON, 7);
      } else {
        c = new THREE.PerspectiveCamera(l.fov, 1, 0.08, 8);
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
    this.at = LAMPS.map((l) =>
      l.sun
        ? new THREE.Vector4(MOON.x, MOON.y, MOON.z, 0)
        : new THREE.Vector4(...l.at, l.cone ?? 0)
    );
    this.power = LAMPS.map((l) => {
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
    this.put(room);
    this.sheet(r, this.still, () => true);
  }

  /** The things: only for the lamps that what has moved stood or stands in. */
  update(r: THREE.WebGLRenderer, things: readonly THREE.Mesh[]): void {
    const moved: Ball[] = [];
    const gone = new Set(this.stands.keys());
    for (const m of things) {
      gone.delete(m);
      const was = this.stands.get(m);
      const bent = (
        m.geometry.getAttribute("position") as THREE.BufferAttribute
      ).version;
      if (
        was?.shape === m.geometry &&
        was.bent === bent &&
        was.at.equals(m.matrixWorld)
      )
        continue;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const b = m.geometry.boundingSphere!.clone().applyMatrix4(m.matrixWorld);
      if (was) moved.push(was.ball);
      moved.push(b);
      this.stands.set(m, {
        shape: m.geometry,
        bent,
        at: m.matrixWorld.clone(),
        ball: b,
      });
    }
    for (const m of gone) {
      moved.push(this.stands.get(m)!.ball);
      this.stands.delete(m);
    }
    if (!moved.length) return;
    this.put(things);
    this.sheet(r, this.target, (i) =>
      moved.some((b) => isNear(i, b) && this.sees[i].intersectsSphere(b))
    );
  }

  private put(list: readonly THREE.Mesh[]): void {
    const { cast } = this;
    list.forEach((m, i) => {
      let p = cast.children[i] as THREE.Mesh | undefined;
      if (!p) {
        p = new THREE.Mesh();
        p.matrixAutoUpdate = false;
        cast.add(p);
      }
      p.geometry = m.geometry;
      p.matrixWorld.copy(m.matrixWorld);
      p.visible = true;
    });
    for (let i = list.length; i < cast.children.length; i += 1)
      cast.children[i].visible = false;
  }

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
    for (const t of [this.target, this.still]) {
      t.depthTexture?.dispose();
      t.dispose();
    }
    this.material.dispose();
  }
}

type Ball = THREE.Sphere;
/** How something stood when its shadow was drawn. */
interface Stand {
  shape: THREE.BufferGeometry;
  /** How often its shape has changed. */
  bent: number;
  at: THREE.Matrix4;
  ball: Ball;
}

/** The hall's lamp is nothing to most of the room, and the other way about. */
const isNear = (lamp: number, { center, radius }: Ball): boolean =>
  LAMPS[lamp].at[0] < 0 && !LAMPS[lamp].sun
    ? center.x - radius < 2.5
    : center.x + radius > -1.5;
