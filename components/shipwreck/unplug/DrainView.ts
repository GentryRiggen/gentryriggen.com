import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import {
  near,
  PIPE_R,
  STEP,
  STRETCHES,
  type Course,
  type Ride,
  type RideThingKind,
  type V3,
} from "@/lib/shipwreck/unplug/ride";
import { Painter } from "../bath/paint";

/**
 * The inside of the drain (1.97): one long pipe in four stretches (bathroom
 * tiles, gunk with things looking out of it, glass through the middle of the
 * Earth, and the tap's own chrome) and what is in it.
 */

const f1 = (n: number) => n.toFixed(1);

export const DRAIN_GLSL = {
  vertex: /* glsl */ `
attribute vec2 aWall;
varying vec2 vWall;
varying vec3 vP;
void main() {
  vWall = aWall;
  vP = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`,
  fragment: /* glsl */ `
uniform float uTime;
uniform float uFast;
varying vec2 vWall;
varying vec3 vP;
float dHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1130, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float dNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(dHash(i), dHash(i + vec3(1.0, 0.0, 0.0)), u.x),
        mix(dHash(i + vec3(0.0, 1.0, 0.0)), dHash(i + vec3(1.0, 1.0, 0.0)), u.x), u.y),
    mix(mix(dHash(i + vec3(0.0, 0.0, 1.0)), dHash(i + vec3(1.0, 0.0, 1.0)), u.x),
        mix(dHash(i + vec3(0.0, 1.0, 1.0)), dHash(i + vec3(1.0, 1.0, 1.0)), u.x), u.y),
    u.z);
}
float dFbm(vec3 p) {
  return 0.55 * dNoise(p) + 0.29 * dNoise(p * 2.1 + 3.0) + 0.16 * dNoise(p * 4.3 + 9.0);
}
void main() {
  float s = vWall.x;
  float a = vWall.y;
  vec3 w = vec3(sin(a) * ${f1(PIPE_R)}, -cos(a) * ${f1(PIPE_R)}, s);
  vec3 eye = vP - cameraPosition;
  float dist = max(length(eye), 0.01);
  vec3 d = eye / max(dist, 0.01);
  float grain = dFbm(w * 0.16);

  // Bathroom tiles, blue rows among the white.
  vec2 tile = vec2(s / 8.0, a * 12.0 / 6.2831853);
  vec2 cell = floor(tile);
  vec2 in01 = fract(tile);
  vec2 edge = min(in01, 1.0 - in01);
  float grout = 1.0 - smoothstep(0.03, 0.07, min(edge.x, edge.y));
  float shine = 0.75 + 0.25 * dHash(vec3(cell, 4.0));
  vec3 tiles = mix(vec3(0.80, 0.88, 0.90), vec3(0.05, 0.36, 0.55), step(0.5, fract(cell.x / 6.0 + 0.02)) * step(fract(cell.x / 3.0 + 0.02), 0.34));
  tiles = mix(tiles * shine, vec3(0.20, 0.25, 0.26), grout);
  tiles += 0.22 * smoothstep(0.62, 0.95, in01.x * (1.0 - 0.5 * in01.y));

  // Gunk: slime over old iron, and eyes that blink.
  float slime = smoothstep(0.40, 0.62, dFbm(w * vec3(0.11, 0.11, 0.05) + vec3(0.0, uTime * 0.12, 0.0)));
  vec3 gunk = mix(vec3(0.13, 0.085, 0.045) * (0.6 + 0.9 * grain), vec3(0.17, 0.42, 0.03) * (0.55 + 0.9 * grain), slime);
  gunk += vec3(0.55, 0.85, 0.15) * slime * smoothstep(0.62, 0.78, dNoise(w * 0.42)) * 0.5;
  vec2 ec = vec2(s / 34.0, (a + 3.14159) * 5.0 / 6.2831853);
  vec2 ei = floor(ec);
  float who = dHash(vec3(ei, 7.0));
  vec2 ep = (fract(ec) - 0.5) * vec2(34.0, 20.0);
  float open = step(0.72, who) * step(0.08, fract(uTime * (0.22 + 0.2 * who) + who * 9.0));
  vec2 e2 = vec2(ep.x, abs(ep.y) - 2.3);
  float ball = 1.0 - smoothstep(1.65, 1.95, length(e2));
  float pupil = 1.0 - smoothstep(0.65, 0.85, length(e2 - vec2(-0.6, 0.5 * sin(uTime * 1.3 + who * 20.0))));
  vec3 look = mix(vec3(1.0, 0.92, 0.25), vec3(0.02), pupil);

  // Glass: what is outside is by direction, so it slides past far away.
  vec3 q = d * 3.2 + vec3(s * 0.0035, uTime * 0.05, 0.0);
  float hot = dFbm(q * 1.5 + 2.0 * dFbm(q * 1.2 + uTime * 0.06));
  float veins = 1.0 - smoothstep(0.0, 0.11, abs(hot - 0.5));
  vec3 lava = mix(vec3(0.10, 0.012, 0.02), vec3(0.95, 0.22, 0.02), smoothstep(0.36, 0.66, hot));
  lava += vec3(1.0, 0.75, 0.25) * veins * veins * 1.1;
  float rib = 1.0 - smoothstep(1.0, 1.5, abs(mod(s, 42.0) - 21.0));
  float rail = 1.0 - smoothstep(0.02, 0.035, abs(abs(fract((a + 0.785) / 1.5707963) - 0.5) - 0.5));
  float frame = max(rib, rail);
  vec3 glass = lava + vec3(0.20, 0.32, 0.38) * smoothstep(0.55, 0.9, dNoise(vec3(a * 3.0, s * 0.012, 2.0))) * 0.6;
  glass = mix(glass, vec3(0.62, 0.40, 0.17) * (0.5 + 0.7 * grain), frame);

  // The tap's own pipe: chrome, all streaks.
  float streak = dNoise(vec3(sin(a) * 5.0, cos(a) * 5.0, s * 0.012));
  vec3 chrome = mix(vec3(0.13, 0.19, 0.25), vec3(0.88, 0.95, 1.0), smoothstep(0.25, 0.8, streak));
  // A screw thread winding up it, and a red and a blue stripe: hot and cold.
  float thread = abs(fract(s / 15.0 + a / 6.2831853) - 0.5) * 2.0;
  chrome *= 0.55 + 0.6 * smoothstep(0.06, 0.4, thread);
  chrome += 0.35 * (1.0 - smoothstep(0.0, 0.09, abs(thread - 0.86)));
  float hotSide = 1.0 - smoothstep(0.16, 0.19, abs(abs(a) - 1.75));
  chrome = mix(chrome, (a > 0.0 ? vec3(0.03, 0.26, 0.85) : vec3(0.85, 0.07, 0.04)) * (0.6 + 0.6 * streak), hotSide * 0.9);

  float inGunk = smoothstep(${f1(STRETCHES[0] - 18)}, ${f1(STRETCHES[0] + 18)}, s + 26.0 * (grain - 0.5));
  float inGlass = smoothstep(${f1(STRETCHES[1] - 2)}, ${f1(STRETCHES[1] + 2)}, s);
  float inTap = smoothstep(${f1(STRETCHES[2] - 2)}, ${f1(STRETCHES[2] + 2)}, s);
  vec3 c = mix(tiles, gunk, inGunk);
  c = mix(c, glass, inGlass);
  c = mix(c, chrome, inTap);
  // A lamp on her bow; the glass has its own light.
  float lamp = 0.24 + 1.05 * exp(-dist / 95.0);
  c *= mix(lamp, 1.0, inGlass * (1.0 - inTap));
  float eyes = ball * open * inGunk * (1.0 - inGlass);
  c = mix(c, look * (0.55 + 0.45 * lamp), eyes);

  // The water running down the bottom of it, quicker than she goes.
  float side = abs(a) + 0.16 * (dNoise(vec3(a * 2.0, s * 0.09 - uTime * 6.0, 1.0)) - 0.5);
  float wet = 1.0 - smoothstep(0.55, 0.68, side);
  float run = dNoise(vec3(a * 7.0, s * 0.055 - uTime * 8.0, 5.0));
  float lace = smoothstep(0.60, 0.80, run) + (1.0 - smoothstep(0.0, 0.10, abs(side - 0.58))) * 0.7;
  vec3 water = mix(vec3(0.02, 0.34, 0.42), vec3(0.88, 0.98, 1.0), clamp(lace, 0.0, 1.0));
  water = mix(water, water * vec3(0.75, 1.05, 0.45), inGunk * (1.0 - inGlass));
  c = mix(c, water * (0.45 + 0.75 * lamp), wet * 0.88);

  // Going really fast.
  float dash = smoothstep(0.80, 0.95, dNoise(vec3(sin(a) * 14.0, cos(a) * 14.0, s * 0.02 - uTime * 3.0)));
  c += vec3(0.75, 0.95, 1.0) * dash * uFast * 0.55;

  vec3 deep = mix(vec3(0.015, 0.075, 0.10), vec3(0.018, 0.035, 0.01), inGunk);
  deep = mix(deep, vec3(0.20, 0.035, 0.01), inGlass);
  deep = mix(deep, vec3(0.10, 0.22, 0.32), inTap);
  c = mix(c, deep, 1.0 - exp(-dist * 0.0042));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
};

const AROUND = 44;
/** The pipe is this wide at `s`: it closes in on the tap. */
const wideAt = (s: number, length: number) => {
  const u = Math.min(1, Math.max(0, (s - (length - 45)) / 60));
  return PIPE_R * (1 - 0.62 * u * u);
};

function pipeGeometry(course: Course): BufferGeometry {
  const n = course.at.length;
  const row = AROUND + 1;
  const p = new Float32Array(n * row * 3);
  const wall = new Float32Array(n * row * 2);
  const index: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const c = course.at[i];
    const f = course.ahead[i];
    const u = course.up[i];
    const r = across(f, u);
    const wide = wideAt(i * STEP, course.length);
    for (let k = 0; k < row; k += 1) {
      const a = -Math.PI + (k / AROUND) * Math.PI * 2;
      const sin = Math.sin(a) * wide;
      const cos = -Math.cos(a) * wide;
      const at = (i * row + k) * 3;
      for (let j = 0; j < 3; j += 1) p[at + j] = c[j] + r[j] * sin + u[j] * cos;
      wall[(i * row + k) * 2] = i * STEP;
      wall[(i * row + k) * 2 + 1] = a;
      if (i + 1 < n && k < AROUND) {
        const q = i * row + k;
        index.push(q, q + row, q + 1, q + 1, q + row, q + row + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(p, 3));
  g.setAttribute("aWall", new BufferAttribute(wall, 2));
  g.setIndex(index);
  return g;
}
const across = (f: V3, u: V3): V3 => [
  f[1] * u[2] - f[2] * u[1],
  f[2] * u[0] - f[0] * u[2],
  f[0] * u[1] - f[1] * u[0],
];

/** A ball of somebody's hair, cross about it. */
function hairball(): BufferGeometry {
  const p = new Painter();
  p.add(new SphereGeometry(2.5, 16, 12), 0x3a2114);
  for (let i = 0; i < 34; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / 34;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    p.add(
      new TorusGeometry(1.5, 0.16, 5, 12, 3.6),
      [0x4a2a17, 0x6b3d1e, 0x2b170d][i % 3],
      [Math.cos(a) * r * 1.9, y * 1.9, Math.sin(a) * r * 1.9],
      [1, 1, 1],
      [a, i, y * 2]
    );
  }
  // It looks back up the pipe, at us.
  for (const side of [-1, 1]) {
    p.add(new SphereGeometry(0.95, 14, 10), 0xffffff, [-2.6, 1.1, side * 1]);
    p.add(new SphereGeometry(0.45, 10, 8), 0x0a0a0a, [-3.4, 1.1, side * 0.85]);
    p.add(
      new ConeGeometry(0.25, 2.1, 5),
      0x1d0f08,
      [-3.2, 2.3, side * 1.05],
      [1, 1, 1],
      [side * 1.2, 0, 0]
    );
  }
  return p.geometry();
}

/** A lick of soap: arrows that say go. */
function soapGeometry(): BufferGeometry {
  const p: number[] = [];
  for (let i = 0; i < 3; i += 1) {
    const x = -4.5 + i * 4.2;
    for (const z of [-1, 1])
      p.push(
        x + 3.4,
        0,
        0,
        x,
        0,
        z * 4.4,
        x + 1.7,
        0,
        0,
        x,
        0,
        z * 4.4,
        x - 1.7,
        0,
        z * 4.4,
        x + 1.7,
        0,
        0
      );
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  return g;
}

export interface Pose {
  at: Vector3;
  ahead: Vector3;
  up: Vector3;
}

const MOST: Readonly<Record<RideThingKind, number>> = {
  duck: 40,
  gold: 3,
  hair: 12,
  soap: 4,
};
const DUCK_SIZE = 0.62;

export class DrainView {
  readonly group = new Group();
  private readonly bin: { dispose(): void }[] = [];
  private readonly uTime = { value: 0 };
  private readonly uFast = { value: 0 };
  private readonly meshes: Record<"duck" | "hair" | "soap", InstancedMesh>;
  private readonly soapM: MeshBasicMaterial;

  constructor(
    readonly course: Course,
    duckG: BufferGeometry,
    duckM: MeshStandardMaterial
  ) {
    const keep = <T extends { dispose(): void }>(x: T): T => {
      this.bin.push(x);
      return x;
    };
    const pipe = new Mesh(
      keep(pipeGeometry(course)),
      keep(
        new ShaderMaterial({
          side: DoubleSide,
          uniforms: { uTime: this.uTime, uFast: this.uFast },
          vertexShader: DRAIN_GLSL.vertex,
          fragmentShader: DRAIN_GLSL.fragment,
        })
      )
    );
    pipe.frustumCulled = false;
    this.group.add(pipe);

    const steel = keep(
      new MeshStandardMaterial({
        color: 0xb9c4cb,
        metalness: 0.9,
        roughness: 0.3,
      })
    );
    const pose = newPose();
    const rings = keep(
      new InstancedMesh(
        keep(new TorusGeometry(PIPE_R - 0.1, 0.55, 8, 44)),
        steel,
        Math.floor(course.length / 70)
      )
    );
    for (let i = 0; i < rings.count; i += 1) {
      this.poseAt(20 + i * 70, pose);
      Q.setFromUnitVectors(Z, pose.ahead);
      M.compose(pose.at, Q, ONE.setScalar(1));
      rings.setMatrixAt(i, M);
    }
    rings.frustumCulled = false;
    this.group.add(rings);

    // Daylight, down the end of the tap.
    this.poseAt(course.length + 44, pose);
    const light = new Mesh(
      keep(new CircleGeometry(9, 36)),
      keep(
        new MeshBasicMaterial({ color: 0xf4fdff, side: DoubleSide, fog: false })
      )
    );
    light.position.copy(pose.at);
    light.quaternion.setFromUnitVectors(Z, pose.ahead);
    this.group.add(light);

    this.soapM = keep(
      new MeshBasicMaterial({ color: 0x5dffb0, side: DoubleSide })
    );
    const many = (
      g: BufferGeometry,
      m: MeshStandardMaterial | MeshBasicMaterial,
      n: number
    ) => {
      const mesh = keep(new InstancedMesh(g, m, n));
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    this.meshes = {
      duck: many(duckG, duckM, MOST.duck + MOST.gold),
      hair: many(
        keep(hairball()),
        keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })),
        MOST.hair
      ),
      soap: many(keep(soapGeometry()), this.soapM, MOST.soap),
    };
    // Its own colours, so the shared ducks keep theirs.
    this.meshes.duck.setColorAt(0, WHITE);
  }

  /** The pipe's middle at `s`, and which way is ahead and up. */
  poseAt(s: number, into: Pose): Pose {
    const { at, ahead, up } = this.course;
    const u = Math.min(at.length - 1.001, Math.max(0, s / STEP));
    const i = Math.floor(u);
    const k = u - i;
    into.at.set(...at[i]).lerp(V.set(...at[i + 1]), k);
    into.ahead
      .set(...ahead[i])
      .lerp(V.set(...ahead[i + 1]), k)
      .normalize();
    into.up
      .set(...up[i])
      .lerp(V.set(...up[i + 1]), k)
      .normalize();
    return into;
  }

  /** On the wall at `s`, `a` round it, `off` in from it: x is ahead and y is
   *  in towards the middle. */
  wallAt(s: number, a: number, off: number, at: Vector3, q: Quaternion): void {
    this.poseAt(s, HERE);
    RIGHT.crossVectors(HERE.ahead, HERE.up);
    IN.copy(HERE.up)
      .multiplyScalar(Math.cos(a))
      .addScaledVector(RIGHT, -Math.sin(a));
    const wide = wideAt(s, this.course.length) - off;
    at.copy(HERE.at).addScaledVector(IN, -wide);
    OUT.crossVectors(HERE.ahead, IN);
    M.makeBasis(HERE.ahead, IN, OUT);
    q.setFromRotationMatrix(M);
  }

  update(ride: Ride, t: number, dt: number): void {
    this.uTime.value = t;
    this.uFast.value +=
      ((ride.zoom > 0 ? 1 : 0) - this.uFast.value) * (1 - Math.exp(-dt * 5));
    this.soapM.color
      .setHex(0x38f59b)
      .multiplyScalar(0.8 + 0.5 * Math.abs(Math.sin(t * 7)));
    const n = { duck: 0, hair: 0, soap: 0 };
    const things = ride.course.things;
    for (let i = 0; i < things.length; i += 1) {
      const it = things[i];
      if (it.s < ride.s - 26) continue;
      if (it.s > ride.s + 460) break;
      const had = ride.had.get(i);
      const isGold = it.kind === "gold";
      const mesh = it.kind === "gold" ? "duck" : it.kind;
      if (n[mesh] >= this.meshes[mesh].instanceMatrix.count) continue;
      let size = isGold ? DUCK_SIZE * 2.1 : it.kind === "duck" ? DUCK_SIZE : 1;
      let off =
        it.kind === "soap"
          ? 0.5
          : it.kind === "hair"
            ? 2.2
            : isGold
              ? 3.2
              : 1.9;
      let s = it.s;
      let a = it.a;
      if (had !== undefined && it.kind !== "soap") {
        const u = (ride.t - had) / 0.45;
        if (it.kind === "hair") {
          // Off it bounces, up the pipe.
          if (u > 3) continue;
          s = Math.max(it.s, ride.s) + 34 * Math.min(1, u * 2);
          a += u * 1.4;
          off += 5 * Math.abs(Math.sin(u * 4));
        } else {
          // On to her deck, and gone.
          if (u >= 1) continue;
          s = it.s + (ride.s - it.s) * u;
          a = ride.a + near(it.a - ride.a) * (1 - u);
          off += 9 * Math.sin(u * Math.PI);
          size *= 1 - u;
        }
      }
      this.wallAt(s, a, off, P, Q2);
      if (it.kind === "duck" || isGold) {
        Q.setFromAxisAngle(Y, t * (isGold ? 3 : 1.6) + i);
        Q2.multiply(Q);
      } else if (it.kind === "hair") {
        Q.setFromAxisAngle(X, 0.25 * Math.sin(t * 5 + i));
        Q2.multiply(Q);
        size *= 1.25 + 0.06 * Math.sin(t * 6 + i);
      }
      M.compose(P, Q2, ONE.setScalar(size));
      const at = n[mesh];
      this.meshes[mesh].setMatrixAt(at, M);
      if (mesh === "duck")
        this.meshes.duck.setColorAt(at, isGold ? GOLD : WHITE);
      n[mesh] += 1;
    }
    for (const k of ["duck", "hair", "soap"] as const) {
      this.meshes[k].count = n[k];
      this.meshes[k].instanceMatrix.needsUpdate = true;
    }
    const tint = this.meshes.duck.instanceColor;
    if (tint) tint.needsUpdate = true;
  }

  dispose(): void {
    for (const x of this.bin) x.dispose();
  }
}

export const newPose = (): Pose => ({
  at: new Vector3(),
  ahead: new Vector3(),
  up: new Vector3(),
});
const HERE = newPose();
const RIGHT = new Vector3();
const IN = new Vector3();
const OUT = new Vector3();
const V = new Vector3();
const P = new Vector3();
const ONE = new Vector3(1, 1, 1);
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const M = new Matrix4();
const Q = new Quaternion();
const Q2 = new Quaternion();
const WHITE = new Color(1, 1, 1);
const GOLD = new Color(2.4, 1.5, 0.35);
