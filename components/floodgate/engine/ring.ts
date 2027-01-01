import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
  Vector2,
  Vector3,
  type IUniform,
} from "three";

import { REACH } from "@/lib/floodgate/session";
import { biteOf } from "@/lib/floodgate/stroke";
import { heightAt, isTooHard, levelAt, surfaceOf } from "@/lib/floodgate/sim";
import { KINDS } from "@/lib/floodgate/things";
import type { Field, Tool, ToyId } from "@/lib/floodgate/types";
import { FIELD, TAIL, type Shared } from "./glsl";
import { thing } from "./models";

/**
 * What the tool will do, drawn on the land before it does it: a fine line as
 * wide as the bite, shaded as deep as it will go, an arrow the way the water
 * will leave. As thin on the screen from afar as from close by.
 */

const LINE = {
  dig: new Color(1.5, 1.36, 1.06),
  pile: new Color(1.5, 1.2, 0.82),
  stone: new Color(1.3, 1.34, 1.42),
  boom: new Color(2.1, 0.92, 0.34),
  toy: new Color(1.5, 1.42, 1.25),
} as const satisfies Record<Tool, Color>;
const RED = new Color(1.9, 0.24, 0.13);
const PARTS = 96;
const DEEPEST = 6.5;

const HEAD = /* glsl */ `${FIELD}
uniform vec2 uAt;
uniform float uR;
uniform float uPixel;
uniform vec2 uPxHalf;
uniform float uWide;
/** The land there before the tool touched it: how high, and its slope. */
uniform vec3 uLie;
float skin(vec2 p) {
  vec4 h = groundAt(clamp(p, vec2(-HALF), vec2(HALF)));
  return h.x + h.y + h.z;
}
/** Over a hole the line stays level with the rim: it never falls in. */
float rimAt(vec2 p) { return max(skin(p), uLie.x + dot(uLie.yz, p - uAt)); }
/** Held a little nearer to the eye, so no blade of grass cuts it up. */
vec3 over(vec2 p, float y) {
  vec3 w = vec3(p.x, y + 0.06, p.y);
  vec3 eye = cameraPosition - w;
  return w + normalize(eye) * min(1.1, length(eye) * 0.02);
}
vec3 lineOver(vec2 p) { return over(p, rimAt(p)); }
/** World units to a pixel there. */
float grain(vec3 w) { return distance(w, cameraPosition) * uPixel; }
`;

const LINE_VERT = /* glsl */ `${HEAD}
/** Round the ring (radians), and which side of the line. */
attribute vec2 position2;
varying float vSide;
varying float vRound;
vec4 clipAt(float a) {
  return projectionMatrix * viewMatrix * vec4(lineOver(uAt + vec2(cos(a), sin(a)) * uR), 1.0);
}
void main() {
  float a = position2.x;
  vec4 c = clipAt(a);
  vec4 b = clipAt(a - 0.06);
  vec4 d = clipAt(a + 0.06);
  vec2 along = (d.xy / d.w - b.xy / b.w) * uPxHalf;
  along = along / max(1e-4, length(along));
  // Three pixels to each side: the line, and its soft dark edge.
  c.xy += vec2(-along.y, along.x) * position2.y * 3.2 * uWide / uPxHalf * c.w;
  gl_Position = c;
  vSide = position2.y * 3.2;
  vRound = a;
}`;

const LINE_FRAG = /* glsl */ `
uniform vec3 uInk;
uniform float uDash;
uniform float uTurn;
uniform float uShow;
varying float vSide;
varying float vRound;
void main() {
  float off = abs(vSide);
  float line = smoothstep(1.35, 0.55, off);
  float dark = smoothstep(3.2, 0.8, off) * 0.34;
  if (uDash > 0.0) {
    float d = abs(fract((vRound + uTurn) * uDash / 6.28318) - 0.5) * 2.0;
    float gap = smoothstep(0.5, 0.42, d);
    line *= gap;
    dark *= gap;
  }
  float a = line + dark * (1.0 - line);
  gl_FragColor = vec4(uInk * line / max(a, 1e-3), a * uShow);
  ${TAIL}
}`;

const FILL_VERT = /* glsl */ `${HEAD}
attribute vec2 position2;
varying vec2 vP;
varying float vD;
void main() {
  vP = uAt + position2 * uR;
  vD = length(position2);
  gl_Position = projectionMatrix * viewMatrix * vec4(over(vP, skin(vP)), 1.0);
}`;

/** The floor it will leave, or the top; the further off, the stronger. */
const FILL_FRAG = /* glsl */ `${FIELD}
uniform vec3 uInk;
uniform float uLevel;
uniform float uKind;
uniform float uShow;
varying vec2 vP;
varying float vD;
void main() {
  float h = groundAt(vP).x;
  vec3 c = uInk;
  float a = 0.05;
  if (uKind < 0.5) {
    // Dig: dark as the hole is deep, with a soft side to it.
    float deep = clamp((h - uLevel) / ${DEEPEST.toFixed(1)}, 0.0, 1.0);
    a = (0.14 + 0.5 * sqrt(deep)) * smoothstep(1.0, 0.45, vD);
    c = vec3(0.035, 0.022, 0.012);
  } else if (uKind < 1.5) {
    float up = clamp((uLevel - h) / 4.0, 0.0, 1.0);
    a = (0.08 + 0.3 * sqrt(up)) * smoothstep(1.0, 0.3, vD);
  } else if (uKind < 2.5) {
    a = 0.13 * smoothstep(0.55, 1.0, vD);
  } else {
    // Where a toy comes down: its own small shadow.
    a = 0.42 * smoothstep(1.0, 0.1, vD);
    c = vec3(0.03, 0.025, 0.03);
  }
  gl_FragColor = vec4(c, a * uShow);
  ${TAIL}
}`;

const ARROW_VERT = /* glsl */ `${HEAD}
uniform float uWay;
/** Along the arrow and across it, in pixels; the third says: its dark edge. */
attribute vec3 position3;
varying float vDark;
void main() {
  vec2 on = vec2(cos(uWay), sin(uWay));
  vec2 side = vec2(-on.y, on.x);
  vec2 foot = uAt + on * uR;
  float px = grain(vec3(foot.x, rimAt(foot), foot.y));
  vec2 p = foot + (on * (position3.x + 13.0) + side * position3.y) * px * uWide;
  vec3 w = lineOver(p);
  w.y = mix(w.y, lineOver(foot + on * 13.0 * px).y, 0.5);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  vDark = position3.z;
}`;

const ARROW_FRAG = /* glsl */ `
uniform vec3 uInk;
uniform float uFlow;
uniform float uShow;
varying float vDark;
void main() {
  gl_FragColor = vec4(uInk * (1.0 - vDark), mix(1.0, 0.36, vDark) * uFlow * uShow);
  ${TAIL}
}`;

const GHOST_VERT = /* glsl */ `
attribute vec3 color;
varying vec3 vC;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vC = color;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const GHOST_FRAG = /* glsl */ `
uniform vec3 uSun;
uniform float uShow;
varying vec3 vC;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 n = normalize(vN);
  vec3 eye = normalize(cameraPosition - vW);
  float rim = pow(1.0 - abs(dot(n, eye)), 2.0);
  vec3 c = vC * (0.55 + 0.75 * max(0.0, dot(n, uSun))) + rim * vec3(0.9, 0.86, 0.76);
  gl_FragColor = vec4(c, (0.74 + 0.26 * rim) * uShow);
  ${TAIL}
}`;

interface Aim {
  tool: Tool;
  toy: ToyId;
  /** How fine the hand is, 1 or less. */
  size: number;
  x: number;
  z: number;
  /** The land as the finger found it: a stroke never looks at its own hole. */
  top: Float32Array | null;
  isDown: boolean;
}

function flat(name: string, size: number, list: number[], index: number[]) {
  const g = new BufferGeometry();
  g.setAttribute(name, new Float32BufferAttribute(list, size));
  // three counts what to draw by this one.
  const n = list.length / size;
  g.setAttribute(
    "position",
    new Float32BufferAttribute(new Float32Array(n * 3), 3)
  );
  g.setIndex(index);
  return g;
}

function lineShape(): BufferGeometry {
  const list: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= PARTS; i += 1) {
    const a = (i / PARTS) * Math.PI * 2;
    list.push(a, -1, a, 1);
    if (i === PARTS) break;
    const k = i * 2;
    index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  return flat("position2", 2, list, index);
}

function fillShape(): BufferGeometry {
  const list: number[] = [0, 0];
  const index: number[] = [];
  const [ROUND, DEEP] = [40, 7];
  for (let j = 1; j <= DEEP; j += 1)
    for (let i = 0; i < ROUND; i += 1) {
      const a = (i / ROUND) * Math.PI * 2;
      list.push((Math.cos(a) * j) / DEEP, (Math.sin(a) * j) / DEEP);
      const next = (i + 1) % ROUND;
      const at = (row: number, n: number) => 1 + (row - 1) * ROUND + n;
      if (j === 1) index.push(0, at(1, next), at(1, i));
      else {
        const [a1, b1] = [at(j - 1, i), at(j - 1, next)];
        const [a2, b2] = [at(j, i), at(j, next)];
        index.push(a1, b1, a2, b1, b2, a2);
      }
    }
  return flat("position2", 2, list, index);
}

function arrowShape(): BufferGeometry {
  const list: number[] = [];
  const index: number[] = [];
  const head = (grow: number, dark: number) => {
    const k = list.length / 3;
    list.push(13 + grow * 1.7, 0, dark);
    list.push(-5 - grow, 10 + grow * 1.4, dark);
    list.push(-0.5 - grow, 0, dark);
    list.push(-5 - grow, -10 - grow * 1.4, dark);
    index.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  head(1.8, 1);
  head(0, 0);
  return flat("position3", 3, list, index);
}

export class Ring {
  readonly group = new Group();
  private readonly own: Record<string, IUniform>;
  private readonly at = new Vector2();
  private readonly ink = new Color();
  private readonly line: Mesh;
  private readonly behind: Mesh;
  private readonly fill: Mesh;
  private readonly arrow: Mesh;
  private readonly ghost: Mesh;
  private readonly gone: { dispose(): void }[] = [];
  private readonly half = new Vector2(1, 1);
  private readonly lie = new Vector3();
  private hard = 0;
  private r = 3;
  private time = 0;
  private tool: Tool | null = null;
  private unseen = 2;

  constructor(u: Shared) {
    const v = <T>(value: T) => ({ value });
    this.own = {
      uAt: v(this.at),
      uWide: v(1),
      uLie: v(this.lie),
      uR: v(3),
      uPixel: v(0.001),
      uPxHalf: v(this.half),
      uInk: v(this.ink),
      uDash: v(0),
      uTurn: v(0),
      uShow: v(1),
      uLevel: v(0),
      uKind: v(0),
      uWay: v(0),
      uFlow: v(0),
    };
    const add = (
      g: BufferGeometry,
      vertexShader: string,
      fragmentShader: string,
      isSolid = false,
      show = this.own.uShow
    ) => {
      const m = new ShaderMaterial({
        uniforms: { ...u, ...this.own, uShow: show },
        depthTest: show === this.own.uShow,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: isSolid,
        side: DoubleSide,
      });
      const mesh = new Mesh(g, m);
      mesh.frustumCulled = false;
      this.gone.push(m);
      this.group.add(mesh);
      return mesh;
    };
    const shapes = [fillShape(), lineShape(), arrowShape()];
    this.gone.push(...shapes);
    this.fill = add(shapes[0], FILL_VERT, FILL_FRAG);
    this.line = add(shapes[1], LINE_VERT, LINE_FRAG);
    // Behind a hill or a house it is still there, faintly.
    this.behind = add(shapes[1], LINE_VERT, LINE_FRAG, false, v(0.3));
    this.arrow = add(shapes[2], ARROW_VERT, ARROW_FRAG, false, v(0.95));
    // The toy itself is made when it is first held.
    this.ghost = add(new BufferGeometry(), GHOST_VERT, GHOST_FRAG, true);
    [this.fill, this.behind, this.line, this.arrow, this.ghost].forEach(
      (m, i) => (m.renderOrder = 30 + i)
    );
    this.group.visible = false;
  }

  /** `px`: world units to a CSS pixel, a unit from the eye; `w`, `h`: CSS. */
  update(
    aim: Aim | null,
    f: Field,
    dt: number,
    px: number,
    w: number,
    h: number,
    isCalm: boolean
  ): void {
    // Drawn once where nobody sees it, or the first touch waits for it.
    if (this.unseen > 0) {
      this.unseen -= 1;
      this.group.visible = true;
      this.at.set(9e4, 9e4);
      return;
    }
    this.group.visible = aim !== null;
    if (!aim) {
      this.tool = null;
      return;
    }
    const { own, at, ink } = this;
    const { tool, x, z, size } = aim;
    const isNew = this.tool !== tool;
    this.tool = tool;
    this.time += dt;
    at.set(x, z);
    own.uPixel.value = px;
    this.half.set(w / 2, h / 2);

    const isHard = tool === "dig" && hardShare(f, x, z, size) > 0.5;
    const quick = isNew ? 1 : 1 - Math.exp(-dt * 22);
    this.hard += ((isHard ? 1 : 0) - this.hard) * quick;
    const kind = tool === "toy" ? KINDS[aim.toy] : null;
    const wide = tool === "toy" ? kind!.r * 1.15 : REACH[tool] * size;
    // A finger is fat on a small picture: the line has to show round it.
    const isSmall = Math.min(w, h) < 480;
    own.uWide.value = isSmall ? 1.25 : 1;
    const r =
      wide * (1 - 0.42 * this.hard) * (isSmall && aim.isDown ? 1.12 : 1);
    this.r += (r - this.r) * quick;
    own.uR.value = this.r;
    this.lay(aim.top ?? f.ground, x, z, isNew ? 1 : 1 - Math.exp(-dt * 30));
    ink.copy(LINE[tool]).lerp(RED, this.hard);
    own.uShow.value = aim.isDown ? 1 : 0.8;
    own.uDash.value = tool === "boom" ? 26 : 0;
    own.uTurn.value = isCalm ? 0 : this.time * 0.22;
    own.uKind.value =
      tool === "dig" ? 0 : tool === "boom" ? 2 : tool === "toy" ? 3 : 1;

    const here = surfaceOf(f.ground, x, z, REACH.dig * size * 0.5);
    own.uLevel.value =
      tool === "dig"
        ? isHard
          ? here
          : Math.max(
              here - DEEPEST,
              Math.min(here - biteOf("dig", size), lowest(f, x, z))
            )
        : here + biteOf(tool === "stone" ? "stone" : "pile", size);
    this.point(aim, f, isHard, quick);

    this.ghost.visible = kind !== null;
    if (kind) {
      const { ghost } = this;
      ghost.geometry = thing(aim.toy);
      const bob = isCalm ? 0 : Math.sin(this.time * 3) * 0.25;
      ghost.position.set(x, levelAt(f, x, z) + 2.6 + bob, z);
      if (!isCalm) ghost.rotation.y += dt * 0.7;
    }
  }

  /** How the land lies under the ring. */
  private lay(land: Float32Array, x: number, z: number, quick: number): void {
    const { lie, r } = this;
    const at = (dx: number, dz: number) =>
      surfaceOf(land, x + dx * r, z + dz * r, 0.7);
    const [w, e, n, s] = [at(-1, 0), at(1, 0), at(0, -1), at(0, 1)];
    lie.x += ((w + e + n + s) / 4 - lie.x) * quick;
    lie.y += ((e - w) / (2 * r) - lie.y) * quick;
    lie.z += ((s - n) / (2 * r) - lie.z) * quick;
  }

  /** The way out: the lowest place round it, if there is one. */
  private point(aim: Aim, f: Field, isHard: boolean, quick: number): void {
    const { own } = this;
    const flow = own.uFlow;
    if (aim.tool !== "dig") {
      flow.value = 0;
      return;
    }
    const { x, z, top } = aim;
    const high = top
      ? (a: number, b: number) => surfaceOf(top, a, b, 0.8)
      : (a: number, b: number) => levelAt(f, a, b);
    let [sx, sz, sum, least] = [0, 0, 0, Infinity];
    const ROUND = 20;
    const list: number[] = [];
    for (let i = 0; i < ROUND; i += 1) {
      const a = (i / ROUND) * Math.PI * 2;
      const y = high(x + Math.cos(a) * 5, z + Math.sin(a) * 5);
      list.push(y);
      sum += y / ROUND;
      least = Math.min(least, y);
    }
    list.forEach((y, i) => {
      const a = (i / ROUND) * Math.PI * 2;
      const pull = Math.exp(-(y - least) * 3);
      sx += Math.cos(a) * pull;
      sz += Math.sin(a) * pull;
    });
    const isClear = sum - least > 0.35 && !isHard;
    flow.value += ((isClear ? 1 : 0) - flow.value) * quick;
    if (!isClear) return;
    const way = Math.atan2(sz, sx);
    const off = way - own.uWay.value;
    const turn = off - Math.round(off / (Math.PI * 2)) * Math.PI * 2;
    own.uWay.value += turn * (flow.value < 0.1 ? 1 : quick * 0.6);
  }

  dispose(): void {
    for (const g of this.gone) g.dispose();
  }
}

/** How much of the bite would meet rock. */
function hardShare(f: Field, x: number, z: number, size: number): number {
  const r = 1.6 * size;
  let n = isTooHard(f, x, z) ? 2 : 0;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    if (isTooHard(f, x + Math.cos(a) * r, z + Math.sin(a) * r)) n += 1;
  }
  return n / 8;
}

function lowest(f: Field, x: number, z: number): number {
  let least = heightAt(f, x, z);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const r = REACH.dig * 1.15;
    least = Math.min(
      least,
      heightAt(f, x + Math.cos(a) * r, z + Math.sin(a) * r)
    );
  }
  return least;
}
