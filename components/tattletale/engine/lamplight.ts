import {
  LinearFilter,
  Matrix4,
  NoBlending,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type IUniform,
  type PerspectiveCamera,
  type Texture,
} from "three";
import { LAMPS } from "../craft/stuff";
import { FRONT, STOREY } from "./layout";

/**
 * Where the lamps don't reach: the dark under a table and in the folds of
 * things, and what every lamp throws on the wall. It is felt out from the last
 * picture, which has how far away everything is in its fourth channel, at half
 * the size, a few feelers at a time. While nothing moves they add up, so that
 * edges get softer and softer; when something does, old ones are forgotten.
 */

const VERT = /* glsl */ `varying vec2 vU;
void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** From a place in the picture to the place in the house it is a picture of. */
const WHERE = /* glsl */ `
uniform sampler2D tScene;
uniform vec2 uPart;
uniform vec3 uEye;
uniform mat4 uBack;
uniform mat4 uThere;
/** Which way is nearer: what the fourth channel is measured along. */
uniform vec4 uWay;
vec3 way(vec2 u) { vec4 p = uBack * vec4(u * 2.0 - 1.0, 1.0, 1.0); return p.xyz / p.w - uEye; }
float far(vec2 u) { return texture2D(tScene, clamp(u, 0.0, 0.999) * uPart).a; }
vec3 put(vec2 u, float z) { vec3 d = way(u); return uEye + d * ((z - uWay.w - dot(uEye, uWay.xyz)) / dot(d, uWay.xyz)); }
vec3 at(vec2 u) { return put(u, far(u)); }
vec2 on(vec3 p) { vec4 c = uThere * vec4(p, 1.0); return c.xy / c.w * 0.5 + 0.5; }
`;

const FEEL = /* glsl */ `
#define ROOMS ROOM_COUNT
#define LAMPS ${LAMPS}
#define STEPS STEP_COUNT
varying vec2 vU;
${WHERE}
uniform vec2 uDot;
uniform vec2 uSize;
uniform float uTurn;
uniform float uTan;
uniform vec4 uRooms[ROOMS];
uniform vec4 uLampAt[ROOMS * LAMPS];
uniform vec3 uLampColor[ROOMS * LAMPS];
uniform vec4 uHers;
uniform float uHersRoom;

float seen(vec3 p, vec3 n, vec3 lamp, float wide, float turn, float jump) {
  // A lamp isn't a point: each feeler goes to another part of it.
  float a = turn * 6.2832;
  lamp += vec3(cos(a), sin(a) * 0.6, sin(a * 1.7)) * wide * sqrt(jump);
  vec3 to = lamp - p;
  float d = length(to);
  // Never as far as its own shade.
  float most = min(d - 0.42, 1.9);
  if (most < 0.05 || dot(to, n) < 0.0) return 1.0;
  to /= d;
  vec3 from = p + n * 0.03;
  float dark = 0.0;
  for (int i = 0; i < STEPS; i += 1) {
    float t = (float(i) + jump) / float(STEPS);
    t *= t;
    vec3 s = from + to * (0.025 + t * most);
    vec2 u = on(s);
    if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) break;
    float before = far(u) - dot(s, uWay.xyz) - uWay.w;
    float is = smoothstep(0.02, 0.06, before) * smoothstep(0.85, 0.6, before);
    dark = max(dark, is * (1.0 - t * 0.55));
  }
  return 1.0 - dark;
}

void main() {
  float z = far(vU);
  gl_FragColor = vec4(1.0);
  // The sky, and whatever is a long way off, is left alone.
  if (z < -12.0) return;
  vec3 p = put(vU, z);
  // Which way it faces: from whichever neighbour is part of the same thing.
  vec3 l = at(vU - vec2(uDot.x, 0.0)), r = at(vU + vec2(uDot.x, 0.0));
  vec3 d = at(vU - vec2(0.0, uDot.y)), u = at(vU + vec2(0.0, uDot.y));
  vec3 tx = abs(l.z - z) < abs(r.z - z) ? p - l : r - p;
  vec3 ty = abs(d.z - z) < abs(u.z - z) ? p - d : u - p;
  vec3 n = normalize(cross(tx, ty));
  vec2 dot2 = floor(vU * uSize);
  float rub = fract(52.9829189 * fract(dot(dot2, vec2(0.06711056, 0.00583715))) + uTurn);
  float rub2 = fract(rub * 7.13 + uTurn * 1.618 + 0.37);

  // Folds and corners.
  float span = (dot(uEye, uWay.xyz) + uWay.w - z) * uTan * 2.0;
  float reach = 0.5;
  vec2 wide = vec2(reach * uSize.y / uSize.x, reach) / span;
  float fold = 0.0;
  for (int i = 0; i < 8; i += 1) {
    float a = rub * 6.2832 + float(i) * 2.39996;
    float k = (float(i) + rub2) / 8.0;
    vec3 v = at(vU + vec2(cos(a), sin(a)) * wide * k) - p;
    float v2 = dot(v, v);
    fold += max(0.0, dot(v, n) - 0.012) / (v2 + 0.012) * pow(max(0.0, 1.0 - v2 / (reach * reach)), 2.0) * reach;
  }
  gl_FragColor.r = clamp(1.0 - fold * 0.34, 0.0, 1.0);
  if (p.z < -1.9 || p.z > ${(FRONT + 0.02).toFixed(2)}) return;

  vec3 here = p + n * 0.06;
  int room = -1;
  for (int i = 0; i < ROOMS; i += 1) {
    vec4 o = uRooms[i];
    float y = here.y - o.z * ROOM_TALL;
    if (here.x > o.x && here.x < o.y && y > -0.05 && y < ROOM_TALL - 0.05) room = i;
  }
  if (room < 0) return;
  gl_FragColor.g = seen(p, n, uLampAt[room * LAMPS].xyz, 0.17, rub, rub2);
  vec3 c = uLampColor[room * LAMPS + 1];
  if (c.r > 0.001) gl_FragColor.b = seen(p, n, uLampAt[room * LAMPS + 1].xyz, 0.13, rub2, rub);
  if (uHers.w > 0.001 && abs(uHersRoom - float(room)) < 0.5)
    gl_FragColor.a = seen(p, n, uHers.xyz, 0.05, rub2, rub);
}`;

const SETTLE = /* glsl */ `
varying vec2 vU;
${WHERE}
uniform sampler2D tNew;
uniform sampler2D tOld;
uniform mat4 uWas;
uniform vec2 uDot;
uniform float uKeep;
void main() {
  float z = far(vU);
  vec4 p = uWas * vec4(put(vU, z), 1.0);
  vec2 was = p.xy / p.w * 0.5 + 0.5;
  bool isIn = was.x > 0.0 && was.x < 1.0 && was.y > 0.0 && was.y < 1.0;
  if (uKeep > 0.99) {
    gl_FragColor = isIn ? texture2D(tOld, was) : vec4(1.0);
    return;
  }
  vec4 sum = vec4(0.0), least = vec4(1.0), most = vec4(0.0);
  float all = 0.0;
  for (int i = -1; i <= 1; i += 1)
    for (int j = -1; j <= 1; j += 1) {
      vec2 u = vU + vec2(float(i), float(j)) * uDot * 1.5;
      vec4 c = texture2D(tNew, u);
      // What is in front of something else has its own light.
      float w = exp(-abs(far(u) - z) * 9.0) + 1e-4;
      sum += c * w;
      all += w;
      least = min(least, c);
      most = max(most, c);
    }
  sum /= all;
  vec4 old = clamp(texture2D(tOld, was), least, most);
  gl_FragColor = mix(sum, old, isIn ? uKeep : 0.0);
}`;

/** How carefully: feelers to each lamp. */
export type Care = 1 | 2;
const FEELERS: Record<Care, number> = { 1: 5, 2: 9 };

type Draw = (m: ShaderMaterial, into: WebGLRenderTarget) => void;

export class Lamplight {
  private readonly raw = this.target();
  private now = this.target();
  private old = this.target();
  private readonly feel: ShaderMaterial;
  private readonly settle: ShaderMaterial;
  private readonly there = new Matrix4();
  private readonly was = new Matrix4();
  private turn = 0;
  private isNew = true;

  constructor(
    scene: Texture,
    /** How much of it there is a picture in. */
    part: Vector2,
    /** What the set is lit with, and is told in return. */
    private readonly set: Record<string, IUniform>,
    rooms: number,
    care: Care
  ) {
    const shared = {
      tScene: { value: scene },
      uPart: { value: part },
      uEye: { value: new Vector3() },
      uBack: { value: new Matrix4() },
      uThere: { value: this.there },
      uWay: set.uWay,
      uDot: { value: new Vector2() },
    };
    const make = (fragmentShader: string, uniforms: Record<string, IUniform>) =>
      new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader,
        uniforms: { ...shared, ...uniforms },
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
        toneMapped: false,
      });
    this.feel = make(
      FEEL.replace("ROOM_COUNT", String(rooms))
        .replace("STEP_COUNT", String(FEELERS[care]))
        .replace(/ROOM_TALL/g, STOREY.toFixed(3)),
      {
        uSize: { value: new Vector2() },
        uTurn: { value: 0 },
        uTan: { value: 1 },
        uRooms: set.uRooms,
        uLampAt: set.uLampAt,
        uLampColor: set.uLampColor,
        uHers: set.uHers,
        uHersRoom: set.uHersRoom,
      }
    );
    this.settle = make(SETTLE, {
      tNew: { value: this.raw.texture },
      tOld: { value: null },
      uWas: { value: this.was },
      uKeep: { value: 0 },
    });
  }

  private target(): WebGLRenderTarget {
    return new WebGLRenderTarget(4, 4, {
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthBuffer: false,
      generateMipmaps: false,
    });
  }

  /** So many bytes, for the sums. */
  resize(w: number, h: number): void {
    const a = Math.max(2, Math.floor(w / 2));
    const b = Math.max(2, Math.floor(h / 2));
    for (const t of [this.raw, this.now, this.old]) t.setSize(a, b);
    const { uDot, uSize } = this.feel.uniforms;
    (uDot.value as Vector2).set(1 / a, 1 / b);
    (uSize.value as Vector2).set(a, b);
    (this.set.uLitSize.value as Vector2).set(a, b);
    this.isNew = true;
  }

  /** From the picture just drawn, for the one after it. Or only laid where the
   * camera is now, with nothing new felt out. */
  draw(camera: PerspectiveCamera, pass: Draw, isOld: boolean): void {
    const f = this.feel.uniforms;
    this.was.copy(this.there);
    this.there.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse
    );
    (f.uBack.value as Matrix4).copy(this.there).invert();
    (f.uEye.value as Vector3).copy(camera.position);
    f.uTan.value = Math.tan((camera.fov * Math.PI) / 360);
    const isNew = !isOld || this.isNew;
    if (isNew) {
      this.turn = (this.turn + 0.61803) % 1;
      f.uTurn.value = this.turn;
      pass(this.feel, this.raw);
    }
    const s = this.settle.uniforms;
    s.tOld.value = this.old.texture;
    s.uKeep.value = this.isNew ? 0 : isNew ? 0.86 : 1;
    this.isNew = false;
    pass(this.settle, this.now);
    this.set.uLit.value = this.now.texture;
    this.set.uLitOn.value = 1;
    (this.set.uLitAt.value as Matrix4).copy(this.there);
    [this.now, this.old] = [this.old, this.now];
  }

  dispose(): void {
    this.set.uLitOn.value = 0;
    this.set.uLit.value = null;
    for (const t of [this.raw, this.now, this.old]) t.dispose();
    this.feel.dispose();
    this.settle.dispose();
  }
}
