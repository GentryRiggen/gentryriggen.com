import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DynamicDrawUsage,
  Group,
  Mesh,
  OneFactor,
  ShaderMaterial,
  Vector3,
  ZeroFactor,
  type Material,
} from "three";
import {
  CUSHION,
  GLASS,
  HALL,
  STAND,
} from "@/lib/tattletale/inside/places/museum/hall";
import type { Told } from "@/lib/tattletale/inside/places/museum/sneak";
import { HALF_WIDE } from "@/lib/tattletale/inside/sight";
import { tallOf } from "@/lib/tattletale/inside/solid";
import type { Box, Gaze, Seen } from "@/lib/tattletale/inside/types";
import type { RealLook } from "../../../rooms/real/look";
import { SEE_THROUGH } from "../../engine/look";
import type { Extras } from "../types";
import { bonesOf, type Bones } from "./bones";

/**
 * What the museum has of its own in the hall: the bone that everybody is
 * after, where he looks (so that nobody needs to guess), and the glass.
 */

// ---- Where he looks

const RAYS = 72;
const RINGS = 44;
const FAR = 15;
/** So high up it asks whether he sees something: half of most things. */
const LOW = 0.25;
const HIGH = 1.75;

/** Anything that somebody could be behind. */
const COVER: readonly Box[] = HALL.solids.filter(
  (s) => s.y1 > LOW + 0.1 && !s.id.startsWith("case")
);

/** From and to on that ray where whatever is low is out of his sight. */
function hides(
  b: Box,
  x: number,
  z: number,
  dx: number,
  dz: number
): [number, number] | null {
  let near = 0;
  let far = 1e3;
  for (const [o, d, lo, hi] of [
    [x, dx, b.x0, b.x1],
    [z, dz, b.z0, b.z1],
  ]) {
    if (Math.abs(d) < 1e-6) {
      if (o < lo || o > hi) return null;
      continue;
    }
    const [p, q] = [(lo - o) / d, (hi - o) / d];
    near = Math.max(near, Math.min(p, q));
    far = Math.min(far, Math.max(p, q));
  }
  if (far <= near) return null;
  return [
    near,
    b.y1 >= HIGH ? 1e3 : (far * (HIGH - LOW)) / (HIGH - b.y1) + 0.02,
  ];
}

/** The light of his eyes on the floor: as wide as he sees, and stopped. */
class Fan {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly at = new Float32Array((RAYS + 1) * (RINGS + 1) * 3);
  private readonly lit = new Float32Array((RAYS + 1) * (RINGS + 1));
  private much = 0;
  private wide = HALF_WIDE;
  private far = FAR;
  private hot = 0;

  constructor() {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(this.at, 3).setUsage(DynamicDrawUsage)
    );
    g.setAttribute(
      "lit",
      new BufferAttribute(this.lit, 1).setUsage(DynamicDrawUsage)
    );
    const index: number[] = [];
    for (let i = 0; i < RAYS; i += 1)
      for (let j = 0; j < RINGS; j += 1) {
        const a = i * (RINGS + 1) + j;
        const b = a + RINGS + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    g.setIndex(index);
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        uniforms: { uMuch: { value: 0 }, uHot: { value: 0 } },
        vertexShader: /* glsl */ `
          attribute float lit;
          varying float vLit;
          void main() {
            vLit = lit;
            gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uMuch, uHot;
          varying float vLit;
          void main() {
            vec3 c = mix(vec3(0.16, 0.115, 0.05), vec3(0.3, 0.085, 0.025), uHot);
            gl_FragColor = vec4(c * vLit * uMuch, 0.0);
          }`,
        transparent: true,
        depthWrite: false,
        side: 2,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        toneMapped: false,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneFactor,
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: OneFactor,
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.userData[SEE_THROUGH] = true;
    this.mesh.renderOrder = 2;
  }

  /** How sure he is, how wide and far he sees now, and how cross... curious. */
  update(
    dt: number,
    eye: Gaze,
    to: { much: number; wide: number; far: number; hot: number }
  ): void {
    const k = 1 - Math.exp(-dt * 11);
    this.much += (to.much - this.much) * k;
    this.wide += (to.wide - this.wide) * k;
    this.far += (to.far - this.far) * k;
    this.hot += (to.hot - this.hot) * k;
    const { mesh, at, lit, wide, far } = this;
    mesh.visible = this.much > 0.01;
    if (!mesh.visible) return;
    mesh.material.uniforms.uMuch.value = this.much;
    mesh.material.uniforms.uHot.value = this.hot;
    const { bounds: b } = HALL;
    for (let i = 0; i <= RAYS; i += 1) {
      const across = (i / RAYS) * 2 - 1;
      const a = eye.turn + across * wide;
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      const wall = Math.min(
        dx > 0 ? (b.x1 - eye.x) / dx : dx < 0 ? (b.x0 - eye.x) / dx : 1e3,
        dz > 0 ? (b.z1 - eye.z) / dz : dz < 0 ? (b.z0 - eye.z) / dz : 1e3
      );
      const dark = COVER.flatMap((s) => {
        const h = hides(s, eye.x, eye.z, dx, dz);
        return h ? [h] : [];
      });
      const side = Math.min(1, (1 - Math.abs(across)) / 0.12);
      for (let j = 0; j <= RINGS; j += 1) {
        const t = j / RINGS;
        const r = Math.min(wall, 0.5 + t * t * 0.35 * far + t * 0.65 * far);
        const n = i * (RINGS + 1) + j;
        at[n * 3] = eye.x + dx * r;
        at[n * 3 + 1] = 0.014;
        at[n * 3 + 2] = eye.z + dz * r;
        const isDark = dark.some(([p, q]) => r > p && r < q);
        lit[n] = isDark
          ? 0
          : side * Math.min(1, t * 9) * (1 - 0.7 * t) * (t === 1 ? 0 : 1);
      }
    }
    const g = mesh.geometry;
    g.getAttribute("position").needsUpdate = true;
    g.getAttribute("lit").needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

const SEES: Record<
  string,
  { much: number; wide: number; far: number; hot: number }
> = {
  wake: { much: 0, wide: 0.3, far: 2, hot: 0 },
  amble: { much: 0.55, wide: 0.42, far: 3.2, hot: 0 },
  nose: { much: 0, wide: 0.3, far: 1.4, hot: 0 },
  perk: { much: 0.3, wide: 0.3, far: FAR, hot: 0 },
  look: { much: 1, wide: HALF_WIDE, far: FAR, hot: 0 },
  hm: { much: 1, wide: HALF_WIDE * 0.8, far: FAR, hot: 0.6 },
  trot: { much: 1, wide: HALF_WIDE, far: FAR, hot: 1 },
  sniff: { much: 1, wide: HALF_WIDE, far: 3, hot: 1 },
  shrug: { much: 0, wide: 0.3, far: 2, hot: 0 },
  grab: { much: 0, wide: 0.3, far: 1.4, hot: 1 },
};

// ---- The bone

/** One of his own shins: a fat one, with a knob at either end. */
function boneOf(look: RealLook, material: Material): Mesh | null {
  let out: Mesh | null = null;
  look.extra("bones")?.traverse((o) => {
    if (!(o instanceof Mesh) || o.name !== "thigh") return;
    const from = o.geometry as BufferGeometry;
    const g = new BufferGeometry();
    for (const [name, n] of [
      ["position", 3],
      ["normal", 3],
      ["uv", 2],
    ] as const) {
      const a = from.getAttribute(name);
      const to = new Float32Array(a.count * n);
      for (let i = 0; i < a.count; i += 1)
        for (let c = 0; c < n; c += 1) to[i * n + c] = a.getComponent(i, c);
      g.setAttribute(name, new BufferAttribute(to, n));
    }
    g.setIndex(from.index);
    g.applyMatrix4(o.matrixWorld);
    g.center();
    g.scale(1.05, 0.74, 1.05);
    g.rotateZ(Math.PI / 2);
    g.computeBoundingSphere();
    out = new Mesh(g, material);
  });
  return out;
}

// ---- The glass

/** Glass: nearly nothing, and a little of the light it is in. */
const glass = () =>
  new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vAt;
      varying vec3 vTo;
      varying vec3 vN;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vAt = w.xyz;
        vTo = cameraPosition - w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vAt;
      varying vec3 vTo;
      varying vec3 vN;
      void main() {
        vec3 to = normalize(vTo);
        vec3 r = reflect(-to, normalize(vN));
        float edge = pow(1.0 - abs(dot(to, normalize(vN))), 3.0);
        // The roof's moonlight, in bars, and a warm lamp over it.
        float up = smoothstep(0.1, 0.9, r.y);
        float bars = smoothstep(0.2, 0.5, abs(fract((vAt.x + r.x * 5.0) * 0.72 + vAt.y * 0.35) - 0.5));
        vec3 c = vec3(0.010, 0.018, 0.034) * (0.25 + up * bars * 1.6);
        c += vec3(0.05, 0.03, 0.012) * edge;
        gl_FragColor = vec4(c, 0.0);
      }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
  });

function panes(material: Material): Mesh {
  const at: number[] = [];
  const normal: number[] = [];
  const quad = (p: number[][], n: number[]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      at.push(...p[i]);
      normal.push(...n);
    }
  };
  const [y0, y1] = [GLASS.from, GLASS.to - 0.04];
  for (const c of HALL.solids) {
    if (!c.id.startsWith("case")) continue;
    const [x0, x1, z0, z1] = [c.x0 + 0.02, c.x1 - 0.02, c.z0 + 0.02, c.z1];
    const z = z1 - 0.018;
    quad(
      [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
      ],
      [0, 0, 1]
    );
    for (const [x, n] of [
      [x0, -1],
      [x1, 1],
    ])
      quad(
        [
          [x, y0, z0],
          [x, y0, z],
          [x, y1, z],
          [x, y1, z0],
        ],
        [n, 0, 0]
      );
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  const m = new Mesh(g, material);
  (material as ShaderMaterial).side = 2;
  m.userData[SEE_THROUGH] = true;
  m.renderOrder = 3;
  return m;
}

export class MuseumExtras implements Extras {
  readonly root = new Group();
  private readonly fan = new Fan();
  private readonly glass: ShaderMaterial;
  private readonly material: ShaderMaterial;
  private bone: Mesh | null = null;
  private readonly at = new Vector3(CUSHION.x, 0.2, CUSHION.z);
  private t = 0;
  private phase = "";

  constructor(private readonly look: RealLook) {
    this.glass = glass();
    this.material = look.material("bones");
    this.root.add(this.fan.mesh, panes(this.glass));
    void look.ready.then(() => {
      this.bone = boneOf(look, this.material);
      if (this.bone) this.root.add(this.bone);
    });
  }

  update(dt: number, seen: Seen): boolean {
    this.t += dt;
    const him = bonesOf(this.look);
    const told = seen.extra as Told | undefined;
    if (!him) return false;
    him.told = told ?? null;
    if (seen.phase !== this.phase) {
      this.phase = seen.phase;
      if (seen.phase === "hide") him.stand();
      if (seen.phase === "count") him.go("wake");
      if (seen.phase === "seek" && him.act !== "wake") him.go("play");
      if (seen.phase === "over" && told?.isHome) him.go("home");
      if (seen.phase === "hide") this.at.set(CUSHION.x, 0.2, CUSHION.z);
    }
    const isHiding = seen.player.role === "hide" && seen.phase === "seek";
    const sees = SEES[him.mood] ?? SEES.look;
    this.fan.update(dt, him.eye, isHiding ? sees : { ...sees, much: 0 });
    this.carry(dt, seen, told, him);
    return true;
  }

  /** On its cushion, on your head, or in his mouth at last. */
  private carry(
    dt: number,
    seen: Seen,
    told: Told | undefined,
    him: Bones
  ): void {
    const { bone, at } = this;
    if (!bone) return;
    bone.visible = Boolean(told?.bone) || told?.isHome === true;
    if (!told || !bone.visible) return;
    let [x, y, z, turn] = [at.x, 0.2, at.z, 0.5];
    let k = 1 - Math.exp(-dt * 12);
    if (told.isHome) {
      const m = him.mouth;
      // In his mouth; and once he lies down, under his chin.
      const isDown = him.act === "sleep";
      [x, y, z] = [m.x, isDown ? STAND.y + 0.09 : m.y, m.z];
      turn = him.eye.turn;
      k = 1 - Math.exp(-dt * Math.min(30, 4 + this.t * 8));
    } else if (told.bone) {
      const { bone: b } = told;
      const on = seen.things.find(
        (s) => Math.hypot(s.pose.x - b.x, s.pose.z - b.z) < 0.02
      );
      const isCushion =
        Math.hypot(b.x - CUSHION.x, b.z - CUSHION.z) < 0.05 && !told.isMine;
      [x, z] = [b.x, b.z];
      y =
        on && !isCushion
          ? on.pose.y +
            tallOf(HALL, on.kind) +
            0.09 +
            Math.sin(this.t * 4) * 0.012
          : isCushion
            ? 0.2
            : 0.07;
      this.t = on ? this.t : this.t % 100;
      if (on) turn = on.pose.turn + 0.5;
    }
    at.set(at.x + (x - at.x) * k, at.y + (y - at.y) * k, at.z + (z - at.z) * k);
    bone.position.copy(at);
    bone.rotation.y += (turn - bone.rotation.y) * k;
  }

  dispose(): void {
    this.fan.dispose();
    this.glass.dispose();
    this.bone?.geometry.dispose();
    this.material.dispose();
  }
}
