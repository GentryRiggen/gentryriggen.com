import {
  DepthTexture,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedMesh,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  Mesh,
  OrthographicCamera,
  Quaternion,
  Scene,
  ShaderMaterial,
  UnsignedIntType,
  Vector3,
  WebGLRenderTarget,
  type BufferGeometry,
  type WebGLRenderer,
} from "three";
import { HALF, FLOOR } from "@/lib/floodgate/grid";
import { heightAt, levelAt, waterAt } from "@/lib/floodgate/sim";
import { pivotOf } from "@/lib/floodgate/things";
import type {
  Find,
  Gate,
  Session,
  Thing,
  ThingId,
} from "@/lib/floodgate/types";
import { DEPTHS, FIELD, LIGHT, TAIL, type Shared } from "./glsl";
import * as models from "./models";

/** All that stands on the ground, floats on the water or lies buried. */

const VERT = /* glsl */ `
attribute vec3 color;
/** 1 on glass that a light may show through. */
attribute float lit;
uniform float uDawn;
uniform float uOwn;
varying float vLit;
varying vec3 vP;
varying vec3 vN;
varying vec3 vC;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = m * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.0);
  vP = w.xyz;
  vN = normalize(mat3(m) * normal);
  vC = color;
  vLit = lit * max(0.0, uOwn);
  #ifdef USE_INSTANCING
    // One house after another lights its lamps as the valley wakes.
    float at = fract(float(gl_InstanceID) * 0.618 + 0.13) * 0.8;
    vLit = lit * smoothstep(at, at + 0.15, uDawn - 0.02);
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/**
 * How everything that stands on the land is lit. `uOwn`: how awake a place is,
 * under 0 for what is no such place. `uFound`: a find that has just come up.
 */
export const PAINT_FRAG = /* glsl */ `${FIELD}${LIGHT}${DEPTHS}
uniform float uGlowing;
uniform float uOwn;
uniform float uFound;
varying float vLit;
varying vec3 vP;
varying vec3 vN;
varying vec3 vC;
void main() {
  vec3 n = normalize(vN);
  vec3 eye = normalize(cameraPosition - vP);
  // Thin leaves are seen from both sides.
  if (dot(n, eye) < -0.25) n = -n;
  vec4 h = groundAt(vP.xz);
  vec4 relief = texture2D(tRelief, onMap(vP.xz));
  float over = vP.y - h.x - h.z;
  // A hill's shadow lies on its foot, not on its top.
  float sun = mix(relief.r, 1.0, smoothstep(1.0, 9.0, over)) * shade(vP + n * 0.14);
  float ao = mix(0.55, 1.0, smoothstep(-0.2, 1.6, over)) * mix(relief.g, 1.0, smoothstep(0.0, 4.0, over));
  vec3 c = vC;
  // A place that sleeps is grey with dust, most of it on what faces up.
  float dust = uOwn < 0.0 ? 0.0 : (1.0 - uOwn) * (0.42 + 0.3 * smoothstep(0.1, 0.9, n.y));
  c = mix(c, mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), uSand, 0.35) * vec3(0.86, 0.8, 0.72), dust);
  // Wet as high as the water stands about it.
  float level = h.x + h.y + h.z;
  float wet = h.y > 0.03 ? smoothstep(level + 0.25, level - 0.05, vP.y) : 0.0;
  c *= 1.0 - 0.35 * wet;
  float wrap = max(0.0, (dot(n, uSun) + 0.12) / 1.12);
  vec3 light = uSunC * wrap * sun + skyLight(n) * ao;
  light += vec3(1.9, 0.42, 0.06) * relief.b * relief.b * 1.6 * smoothstep(4.0, 0.0, over);
  c *= light;
  float gloss = pow(max(0.0, dot(n, normalize(eye + uSun))), 40.0);
  c += uSunC * gloss * 0.09 * (1.0 + 2.0 * wet) * sun;
  // A little of the sky round its rim, so it stands off the ground.
  c += uSkyA * pow(1.0 - max(0.0, dot(n, eye)), 3.0) * 0.16 * ao * (0.3 + vC);
  c += vC * uGlowing;
  c += vec3(2.1, 1.05, 0.32) * vLit * (0.75 + 0.35 * vC.g);
  // Just out of the ground, it stands in a light of its own.
  c += (vC * 0.55 + vec3(1.0, 0.72, 0.32) * pow(1.0 - max(0.0, dot(n, eye)), 2.0) * 0.8) * uFound;
  // Among the depths all of it is white card, the thirsty places a little less.
  float card = depthsAt(vP.xz) * (uOwn < 0.0 ? 0.9 : 0.5);
  if (card > 0.0) c = mix(c, vec3(0.62, 0.6, 0.55) * (0.75 + 0.3 * dot(vC, vec3(0.33))) * light, card);
  if (h.y > 0.03 && vP.y < level) {
    float murk = texture2D(tM, onMap(vP.xz)).a;
    c *= through((level - vP.y) * 1.9, murk);
  }
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
}`;

/** How lit the `i`th house is: the shader's own sum. */
export function homeLight(i: number, dawn: number): number {
  const at = ((i * 0.618 + 0.13) % 1) * 0.8;
  const k = Math.min(1, Math.max(0, (dawn - 0.02 - at) / 0.15));
  return k * k * (3 - 2 * k);
}

const M = new Matrix4();
const A = new Matrix4();
const Q = new Quaternion();
const E = new Euler();
const P = new Vector3();
const S = new Vector3();
const UP = new Vector3(0, 1, 0);
const SHADE = 2048;

/** How a thing lies: it leans about its middle, not its foot. */
export function lay(t: Thing, m: Matrix4): Matrix4 {
  const pivot = pivotOf(t.kind) * t.size;
  E.set(t.pitch, t.yaw, t.roll, "YXZ");
  Q.setFromEuler(E);
  P.set(t.x, t.y + pivot, t.z);
  S.setScalar(t.size);
  m.compose(P, Q, S);
  return m.multiply(A.makeTranslation(0, -pivot / t.size, 0));
}

interface GoalView {
  still: Mesh;
  moving: Mesh | null;
  axis: "x" | "y" | "z";
  turn: number;
  /** How awake it is, eased. */
  on: number;
  y: number;
  drawn: string;
  /** What comes once it is awake, and how far it has grown. */
  alive: Mesh;
  floats: boolean;
  paint: ShaderMaterial;
}
interface FindView {
  mesh: Mesh;
  paint: ShaderMaterial;
  wasFound: boolean;
  /** Seconds since it came out of the ground; big: long ago. */
  since: number;
  y: number;
}
/** How long a find shakes the earth off, and stays lit, in seconds. */
const SHAKES = 1.5;
const LIT = 9;

/** How far its middle rides over the water, in its own half length. */
const SUB_RIDES = 0.12;

export class Things {
  readonly group = new Group();
  /** What throws a shadow is drawn once more from the sun. */
  private readonly shade: WebGLRenderTarget;
  private readonly sunEye = new OrthographicCamera(-1, 1, 1, -1, 1, 400);
  private readonly dark: ShaderMaterial;
  private readonly paint: ShaderMaterial;
  private readonly lamp: ShaderMaterial;
  /** One more of them, for what has a state of its own. */
  private readonly ownPaint: (awake: number) => ShaderMaterial;
  private readonly room = new Scene();
  private kinds = new Map<ThingId, InstancedMesh>();
  private goals: GoalView[] = [];
  private finds: FindView[] = [];
  private sails: InstancedMesh | null = null;
  private wind = 0;
  private door: Mesh | null = null;
  private doorAt = 0;
  private lift = 0;
  private lifted = 0;
  private time = 0;

  constructor(private readonly u: Shared) {
    const depth = new DepthTexture(SHADE, SHADE, UnsignedIntType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = LinearFilter;
    depth.magFilter = LinearFilter;
    this.shade = new WebGLRenderTarget(SHADE, SHADE, { depthTexture: depth });
    u.tShade.value = depth;
    const own = (awake: number) => ({
      ...u,
      uGlowing: { value: 0 },
      uOwn: { value: awake },
      uFound: { value: 0 },
    });
    this.ownPaint = (awake) =>
      new ShaderMaterial({
        uniforms: own(awake),
        vertexShader: VERT,
        fragmentShader: PAINT_FRAG,
        side: DoubleSide,
      });
    this.paint = new ShaderMaterial({
      uniforms: own(-1),
      vertexShader: VERT,
      fragmentShader: PAINT_FRAG,
      side: DoubleSide,
    });
    this.lamp = new ShaderMaterial({
      uniforms: own(0),
      vertexShader: VERT,
      fragmentShader: PAINT_FRAG,
      side: DoubleSide,
    });
    this.dark = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: "void main() { gl_FragColor = vec4(1.0); }",
      uniforms: { uDawn: { value: 0 }, uOwn: { value: 0 } },
      side: DoubleSide,
      colorWrite: false,
    });
  }

  private add(g: BufferGeometry, m: ShaderMaterial = this.paint): Mesh {
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  open(s: Session): void {
    this.clear();
    const { valley, field } = s;
    for (const g of s.goals) {
      const { drawn, x, z, r } = g.goal;
      const m = models.goal(drawn);
      const y = heightAt(field, x, z);
      const isLamp = drawn === "lamp";
      const paint = this.ownPaint(g.isDone ? 1 : 0);
      const still = this.add(m.still, paint);
      const moving = m.moving
        ? this.add(m.moving, isLamp ? this.lamp : paint)
        : null;
      if (moving) moving.position.set(...m.at);
      if (moving) still.add(moving);
      const extra = models.alive(drawn);
      const alive = this.add(extra.g, paint);
      alive.visible = false;
      still.add(alive);
      this.goals.push({
        still,
        moving,
        axis: m.axis,
        turn: 0,
        on: g.isDone ? 1 : 0,
        y,
        drawn,
        alive,
        floats: extra.floats,
        paint,
      });
      still.position.set(x, y, z);
      // Built to one size; each valley says how wide its own is.
      still.scale.setScalar(r / m.r);
    }
    for (const f of s.finds) {
      const { id, x, y, z, r, yaw } = f.find;
      const paint = this.ownPaint(-1);
      const mesh = this.add(models.find(id), paint);
      mesh.position.set(x, y, z);
      mesh.rotation.y = yaw;
      mesh.scale.setScalar(r);
      mesh.geometry.computeBoundingBox();
      this.finds.push({ mesh, paint, wasFound: f.isFound, since: 99, y });
    }
    const g = models.gate();
    const y = heightAt(field, valley.gate.x, valley.gate.z);
    const still = this.add(g.still);
    const door = this.add(g.door);
    still.position.set(valley.gate.x, y, valley.gate.z);
    still.rotation.y = valley.gate.yaw;
    door.position.copy(still.position);
    door.rotation.copy(still.rotation);
    this.door = door;
    this.doorAt = y;
    this.lift = g.lift;
    this.lifted = 0;
    this.aim();
  }

  /** The sun's own view of the block, for the shadows. */
  private aim(): void {
    const { sunEye: c } = this;
    const { uSun, uShadeM } = this.u;
    c.position.copy(uSun.value).multiplyScalar(200);
    c.up.copy(Math.abs(uSun.value.y) > 0.98 ? P.set(0, 0, 1) : UP);
    c.lookAt(0, 0, 0);
    c.updateMatrixWorld();
    // As close round the ground as it goes.
    let [l, r, b, t, n, f] = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < 8; i += 1) {
      P.set(i & 1 ? HALF : -HALF, i & 2 ? 36 : -4, i & 4 ? HALF : -HALF);
      P.applyMatrix4(c.matrixWorldInverse);
      l = Math.min(l, P.x);
      r = Math.max(r, P.x);
      b = Math.min(b, P.y);
      t = Math.max(t, P.y);
      n = Math.min(n, -P.z);
      f = Math.max(f, -P.z);
    }
    Object.assign(c, { left: l, right: r, bottom: b, top: t, near: n, far: f });
    c.updateProjectionMatrix();
    uShadeM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }

  private room4(kind: ThingId, n: number): InstancedMesh {
    const had = this.kinds.get(kind);
    if (had && had.instanceMatrix.count >= n) return had;
    if (had) {
      this.group.remove(had);
      had.dispose();
    }
    const m = new InstancedMesh(models.thing(kind), this.paint, n + 4);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.frustumCulled = false;
    this.kinds.set(kind, m);
    this.group.add(m);
    return m;
  }

  private readonly counts = new Map<ThingId, number>();

  update(s: Session, dt: number, isCalm: boolean): void {
    const { counts } = this;
    counts.clear();
    for (const t of s.things)
      if (t.state !== "gone") counts.set(t.kind, (counts.get(t.kind) ?? 0) + 1);
    for (const [kind, n] of Array.from(counts)) this.room4(kind, n);
    this.kinds.forEach((m) => (m.count = 0));
    for (const t of s.things) {
      if (t.state === "gone") continue;
      const m = this.kinds.get(t.kind)!;
      m.setMatrixAt(m.count, lay(t, M));
      m.count += 1;
    }
    this.kinds.forEach((m) => {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
    });
    this.turnSails(s, dt, isCalm);

    const k = 1 - Math.exp(-dt * 2.2);
    s.goals.forEach((g, i) => {
      const v = this.goals[i];
      const { x, z } = g.goal;
      const want = g.isDone ? 1 : 0;
      v.on += (want - v.on) * k;
      const y = heightAt(s.field, x, z);
      // It stands on its ground: dig that away and down it comes.
      v.y += (Math.min(y, v.y + 9) - v.y) * (1 - Math.exp(-dt * 6));
      v.still.position.y = v.y;
      v.paint.uniforms.uOwn.value = v.on;
      // It comes up a little too far, and settles.
      const up = Math.min(1, Math.max(0, (v.on - 0.12) / 0.8));
      const grown = up <= 0 ? 0 : 1 + 2.4 * (up - 1) ** 3 + 1.4 * (up - 1) ** 2;
      v.alive.visible = grown > 0.02;
      if (v.alive.visible) {
        if (v.floats) v.alive.scale.setScalar(grown);
        else v.alive.scale.set(0.6 + 0.4 * grown, grown, 0.6 + 0.4 * grown);
        const deep = v.floats ? Math.max(0, levelAt(s.field, x, z) - v.y) : 0;
        v.alive.position.y = deep / v.still.scale.y;
        if (v.floats && !isCalm)
          v.alive.rotation.y = Math.sin(this.time * 0.21 + i) * 0.16;
      }
      if (v.moving && v.drawn !== "lamp") {
        v.turn += dt * v.on * (isCalm ? 0.6 : 1.7);
        v.moving.rotation[v.axis] = v.turn;
      } else if (v.moving) {
        v.turn += dt * v.on * 0.7;
        v.moving.rotation[v.axis] = v.turn;
        this.lamp.uniforms.uGlowing.value = v.on * 3.2;
      }
    });

    this.settle(s, dt, isCalm);

    if (this.door) {
      this.lifted += (LIFTS[s.gate] - this.lifted) * (1 - Math.exp(-dt * 4));
      this.door.position.y = this.doorAt + this.lifted * this.lift;
    }
  }

  /** Dug right under, a find comes down with the ground. A found submarine
   * comes up, or nobody would see it under the sea. */
  private settle(s: Session, dt: number, isCalm: boolean): void {
    this.time += dt;
    s.finds.forEach(({ find, isFound, shown }, i) => {
      const { x, z, r, yaw } = find;
      const v = this.finds[i];
      const { mesh } = v;
      if (isFound && !v.wasFound) v.since = 0;
      v.wasFound = isFound;
      v.since += dt;
      const isAfloat =
        find.id === "submarine" && isFound && waterAt(s.field, x, z) > 1;
      const foot = (mesh.geometry.boundingBox?.min.y ?? 0) * r;
      const y = isAfloat
        ? levelAt(s.field, x, z) + SUB_RIDES * r
        : isFound
          ? this.risen(s, find, mesh.geometry.boundingBox?.max.y ?? 1, foot)
          : Math.min(find.y, heightAt(s.field, x, z) - foot);
      const k = 1 - Math.exp(-dt * (isAfloat ? 1.3 : 7));
      v.y += (y - v.y) * k;
      // Out at last: it shakes the earth off, a hop and a shiver, and is lit
      // so that nobody has to look for it.
      const left = Math.max(0, 1 - v.since / SHAKES);
      const much = left * left * (isCalm ? 0.25 : 1);
      const hop = Math.abs(Math.sin(v.since * 9)) * 0.5 * much;
      mesh.position.y = v.y + hop * r * 0.5;
      mesh.rotation.y = yaw + Math.sin(v.since * 41) * 0.16 * much;
      mesh.rotation.z = Math.sin(v.since * 33 + 1) * 0.13 * much;
      mesh.scale.setScalar(r * (isFound ? 1.06 + 0.12 * much : 1));
      const glow = isFound
        ? 0.14 + 0.75 * Math.max(0, 1 - v.since / LIT) ** 1.5
        : Math.min(0.3, shown * 0.45);
      v.paint.uniforms.uFound.value = glow;
      // Deep in the ground nobody sees it.
      mesh.visible =
        isFound || shown > 0 || heightAt(s.field, x, z) < find.y + r + 0.4;
      if (find.id !== "submarine" || left > 0) return;
      const rock = isAfloat && !isCalm ? 0.05 : 0;
      mesh.rotation.x = Math.sin(this.time * 1.1) * rock;
      mesh.rotation.z = Math.sin(this.time * 0.8 + 1) * rock;
    });
  }

  /** Out of the ground, it heaves itself up and stands on it, its feet still in
   * the earth: left in its hole it would look like one more stone. */
  private risen(s: Session, find: Find, top: number, foot: number): number {
    const { x, z, r } = find;
    const near = r * 0.6;
    let h = heightAt(s.field, x, z) * 2;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      h += heightAt(s.field, x + a * near, z + b * near);
    return h / 6 - foot - 0.16 * (top * r - foot);
  }

  /** The windmills: hardly at all while it is dry, well once it is green. */
  private turnSails(s: Session, dt: number, isCalm: boolean): void {
    this.wind += dt * (0.12 + 1.15 * this.u.uDawn.value) * (isCalm ? 0.4 : 1);
    const mills = this.kinds.get("windmill");
    if (!mills?.count) {
      if (this.sails) this.sails.visible = false;
      return;
    }
    const { g, at } = models.sails();
    if (!this.sails || this.sails.instanceMatrix.count < mills.count) {
      if (this.sails) this.group.remove(this.sails);
      this.sails?.dispose();
      this.sails = new InstancedMesh(g, this.paint, mills.count + 3);
      this.sails.frustumCulled = false;
      this.group.add(this.sails);
    }
    let n = 0;
    for (const t of s.things) {
      if (t.kind !== "windmill" || t.state === "gone") continue;
      lay(t, M).multiply(A.makeTranslation(at[0], at[1], at[2]));
      M.multiply(A.makeRotationZ(-this.wind - n * 1.3));
      this.sails.setMatrixAt(n, M);
      n += 1;
    }
    this.sails.count = n;
    this.sails.visible = n > 0;
    this.sails.instanceMatrix.needsUpdate = true;
  }

  drawShade(r: WebGLRenderer): void {
    // Not each time: nothing that throws a shadow is quick.
    const every = this.shades || 1e9;
    this.shadeBeat = (this.shadeBeat + 1) % every;
    if (this.shadeBeat !== 0) return;
    const { group } = this;
    const from = group.parent;
    this.room.add(group);
    // Bunting and lilies are too small to be missed down there.
    const seen = this.goals.map((v) => v.alive.visible);
    for (const v of this.goals) v.alive.visible = false;
    this.room.overrideMaterial = this.dark;
    r.setRenderTarget(this.shade);
    r.clear();
    if (this.shades) r.render(this.room, this.sunEye);
    r.setRenderTarget(null);
    from?.add(group);
    this.goals.forEach((v, i) => (v.alive.visible = seen[i]));
  }
  private shades = 2;
  private shadeBeat = 1;
  /** Drawn again every so many pictures; 0: no shadows. */
  shadeEvery(n: number): void {
    this.shades = n;
    this.shadeBeat = -1;
  }

  /** So far up a goal, whatever size it is drawn: where a fountain springs. */
  goalY(i: number, up: number): number {
    const g = this.goals[i];
    return g ? g.y + up * g.still.scale.y : FLOOR;
  }

  private clear(): void {
    this.kinds.forEach((m) => m.dispose());
    this.kinds.clear();
    this.sails?.dispose();
    this.sails = null;
    for (const v of [...this.goals, ...this.finds]) v.paint.dispose();
    this.goals = [];
    this.finds = [];
    this.group.clear();
  }

  dispose(): void {
    this.clear();
    this.shade.dispose();
    for (const m of [this.dark, this.paint, this.lamp]) m.dispose();
  }
}

/** How far up the door goes at each notch of the lever. */
const LIFTS: Record<Gate, number> = { 0: 0, 1: 0.45, 2: 1 };
