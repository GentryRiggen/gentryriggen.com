import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
} from "three";
import { FLOOR, SIZE } from "@/lib/floodgate/grid";
import type { Session, Valley } from "@/lib/floodgate/types";
import { FIELD, TAIL, type Shared } from "./glsl";

/**
 * The room the block stands in: a dark wooden table, a softly lit room far
 * behind it in the valley's own sky colours, a brass plaque, dust in the air.
 * It also keeps the light: dusty and flat while the valley sleeps, clearer
 * with each place that wakes, golden once all are awake.
 */

/** The block stands on a plinth of turned wood, a little wider than itself. */
const EDGE = 5.5;
const PLINTH = SIZE + EDGE * 2;
const PLINTH_HIGH = 7;
const TABLE = FLOOR - PLINTH_HIGH;
/** How long a change of the light takes, in seconds. */
const EASE = 3.2;
const SPECKS = 150;

const f = (n: number) => n.toFixed(2);

/** The room behind, out of focus: what the table and the varnish mirror. */
const ROOM = /* glsl */ `
uniform vec3 uWall;
uniform vec3 uLow;
uniform vec3 uGlow;
uniform vec3 uSun;
uniform float uDawn;
/** A lamp far behind, gone round and soft. */
float disc(vec2 p, vec2 at, float r) { return smoothstep(r, r * 0.72, length(p - at)); }
vec3 roomAt(vec3 way) {
  float up = way.y;
  float turn = atan(way.x, way.z);
  // Dark by the floor, warm where the wall meets it, the sky's own blue above.
  vec3 c = mix(uLow * 0.5, uLow, smoothstep(-0.55, -0.06, up));
  c = mix(c, uWall, smoothstep(-0.04, 0.34, up));
  c *= mix(1.0, 0.42, smoothstep(0.25, 1.0, up));
  // The side the sun comes from is a great soft window.
  float side = 0.5 + 0.5 * dot(normalize(vec2(way.x, way.z) + 1e-4), normalize(uSun.xz));
  c *= (0.6 + 0.75 * side * side) * mix(0.9, 1.35, uDawn);
  c += uGlow * 0.34 * pow(side, 7.0) * exp(-pow((up - 0.2) * 2.6, 2.0));
  // Tall shapes with nothing sharp about them: shelves, curtains.
  float tall = sin(turn * 5.0 + 0.7) * 0.5 + sin(turn * 11.0 + 2.1) * 0.3 + sin(turn * 19.0) * 0.2;
  c *= 1.0 + 0.16 * tall * smoothstep(-0.2, 0.05, up) * smoothstep(0.75, 0.25, up);
  float lamps = 0.0;
  for (int i = 0; i < 7; i += 1) {
    float k = float(i);
    vec2 at = vec2(-2.9 + k * 0.93 + 0.23 * sin(k * 5.1), 0.09 + 0.07 * sin(k * 3.7));
    lamps += disc(vec2(turn, up), at, 0.045 + 0.02 * sin(k * 2.3)) * (0.5 + 0.5 * sin(k * 7.9));
  }
  c += uGlow * lamps * 0.16;
  // Golden hour comes into the room as well.
  return mix(c, dot(c, vec3(0.3, 0.5, 0.2)) * vec3(1.45, 1.0, 0.66), 0.6 * uDawn);
}
`;

const VERT = /* glsl */ `
varying vec3 vW;
varying vec3 vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const WALL_FRAG = /* glsl */ `${ROOM}
varying vec3 vW;
void main() {
  gl_FragColor = vec4(roomAt(normalize(vW - vec3(0.0, ${f(TABLE)}, 0.0))), 1.0);
  ${TAIL}
}`;

/** Wood, for the table and the plinth: `p` runs along the grain in x. */
const WOOD = /* glsl */ `
uniform sampler2D tNoise;
/** Colour, and in a how open the grain is. */
vec4 wood(vec2 p, float board) {
  vec2 q = p + vec2(board * 37.0, board * 11.0);
  vec4 wide = texture2D(tNoise, q * vec2(0.0024, 0.021));
  // The rings of the tree, cut lengthways: long flames.
  float ring = sin((q.y * 0.55 + wide.r * 17.0 + wide.g * 5.0) * 1.9);
  vec4 fine = texture2D(tNoise, q * vec2(0.011, 0.31));
  vec4 pore = texture2D(tNoise, q * vec2(0.035, 0.9) + 0.3);
  float tone = 0.62 + 0.2 * ring * (0.6 + 0.8 * wide.b) + 0.5 * (fine.r - 0.5) + 0.22 * (pore.b - 0.5);
  vec3 c = mix(vec3(0.036, 0.0175, 0.0095), vec3(0.165, 0.078, 0.035), clamp(tone, 0.0, 1.0));
  c *= 0.84 + 0.32 * fract(board * 0.618);
  return vec4(c, fine.r * 0.7 + pore.b * 0.3);
}`;

const TABLE_FRAG = /* glsl */ `${FIELD}${ROOM}${WOOD}
uniform vec3 uSunC;
uniform vec3 uSkyA;
uniform vec3 uEarth;
uniform vec3 uRock;
varying vec3 vW;
/** How much of a soft lamp a box on the table hides. */
float under(vec2 p, vec2 half1, float soft) {
  vec2 d = abs(p) - half1;
  float out1 = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  return smoothstep(soft, -soft * 0.35, out1);
}
void main() {
  vec2 p = vW.xz;
  float r = length(p);
  vec3 eye = vW - cameraPosition;
  float far = length(eye);
  eye /= far;
  // Broad boards, running from side to side.
  float at = p.y / 31.0 + 0.5;
  float board = floor(at);
  float in1 = abs(fract(at) - 0.5) * 31.0;
  vec4 w = wood(p, board);
  // A seam thinner than a dot of the screen is drawn wider and fainter.
  float dot1 = max(fwidth(p.y), 0.001);
  float seam = smoothstep(15.5 - max(0.14, dot1 * 1.6), 15.5, in1) * min(1.0, 0.14 / dot1);
  vec3 c = w.rgb * (1.0 - 0.7 * seam);

  // The lamp's pool of light, longer the way it shines, and the room's own.
  vec2 lit = p + normalize(uSun.xz) * 12.0;
  float pool = exp(-dot(lit, lit) / mix(11500.0, 15000.0, uDawn));
  vec3 light = uSunC * pool * mix(0.62, 0.95, uDawn) + uSkyA * (0.16 + 0.5 * pool);
  // The block's long soft shadow away from the lamp, and the dark right by it.
  vec2 off = -uSun.xz / max(0.3, uSun.y) * 17.0;
  float s = 0.0;
  for (int i = 1; i <= 5; i += 1) {
    float k = float(i) / 5.0;
    s = max(s, under(p - off * k, vec2(${f(PLINTH / 2)}), 4.0 + 24.0 * k) * (1.0 - 0.35 * k));
  }
  light *= 1.0 - 0.74 * s;
  vec2 d = abs(p) - ${f(PLINTH / 2)};
  float gap = length(max(d, 0.0));
  light *= 1.0 - 0.55 * exp(-gap * 0.16) - 0.4 * exp(-gap * 1.1);
  c *= light;

  // Varnish: it mirrors the plinth and the cut side of the block, softer the
  // higher up they are, and past them the room.
  vec4 lean = texture2D(tNoise, p * vec2(0.004, 0.03));
  vec3 way = normalize(vec3(eye.x + (lean.r - 0.5) * 0.05, -eye.y, eye.z + (lean.g - 0.5) * 0.05 + (w.a - 0.5) * 0.03));
  float gloss = 0.05 + 0.95 * pow(1.0 - max(0.0, -eye.y), 5.0);
  vec3 seen = roomAt(way);
  vec2 inv = 1.0 / (sign(way.xz) * max(abs(way.xz), vec2(1e-4)));
  vec2 a = (-sign(inv) * ${f(PLINTH / 2)} - p) * inv;
  vec2 b = (sign(inv) * ${f(PLINTH / 2)} - p) * inv;
  float t = max(a.x, a.y);
  if (t > 0.0 && t < min(b.x, b.y)) {
    vec3 hit = vW + way * t;
    float top = groundAt(clamp(hit.xz, -HALF, HALF)).x;
    float up = hit.y - ${f(TABLE)};
    float soft = 0.6 + t * 0.12;
    vec3 side = mix(vec3(0.05, 0.024, 0.012), mix(uRock, uEarth, smoothstep(FLOOR, top, hit.y)) * 0.42, smoothstep(${f(PLINTH_HIGH - 0.8)}, ${f(PLINTH_HIGH + 0.8)}, up));
    float face = a.x > a.y ? -sign(way.x) * uSun.x : -sign(way.z) * uSun.z;
    side *= uSunC * max(0.0, face) + uSkyA * 0.8;
    seen = mix(seen, side, smoothstep(top + soft, top - soft, hit.y));
  }
  c += seen * gloss * (1.7 - 0.6 * w.a) * (1.0 - 0.6 * seam);
  // A long sheen where the window lies in the varnish.
  float sheen = pow(max(0.0, dot(way, normalize(uSun + vec3(0.0, 0.1, 0.0)))), 9.0);
  c += uGlow * sheen * 0.05 * (1.0 - s) * (0.7 + 0.6 * w.a);

  // The table's far edge goes out of focus into the room.
  vec3 back = roomAt(normalize(vec3(eye.x, max(eye.y, -0.02), eye.z)));
  // Out of the lamp's reach only the room's own blue dusk lies on it.
  c = mix(c, mix(uWall, dot(uWall, vec3(0.3, 0.5, 0.2)) * vec3(1.3, 0.84, 0.55), 0.8 * uDawn) * (0.32 + 0.5 * w.a) * (1.0 - 0.5 * seam), 0.52 * (1.0 - pool) * smoothstep(75.0, 190.0, r));
  c = mix(c, back, smoothstep(190.0, 470.0, r));
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
}`;

const PLINTH_FRAG = /* glsl */ `${ROOM}${WOOD}
uniform vec3 uSunC;
uniform vec3 uSkyA;
uniform sampler2D tPlaque;
varying vec3 vW;
varying vec3 vN;
float bell(float x) { return exp(-x * x); }
/** How far the turned side stands out, by height (0 at the table, 1 on top). */
float turned(float v) {
  float foot = smoothstep(0.26, 0.2, v) * 1.1;
  float hollow = -0.9 * bell((v - 0.42) / 0.12);
  float roll = 0.75 * sqrt(max(0.0, 1.0 - pow((v - 0.72) / 0.12, 2.0)));
  return foot + hollow + roll + 0.6 * smoothstep(0.86, 0.9, v);
}
void main() {
  vec3 n = normalize(vN);
  bool isTop = n.y > 0.5;
  float v = (vW.y - ${f(TABLE)}) / ${f(PLINTH_HIGH)};
  bool isX = abs(n.x) > 0.5;
  float along = isTop ? (abs(vW.x) > abs(vW.z) ? vW.z : vW.x) : isX ? vW.z : vW.x;
  float across = isTop ? max(abs(vW.x), abs(vW.z)) : vW.y;
  vec4 w = wood(vec2(along * 1.5, across * 2.4 + 90.0), isX ? 3.0 : 8.0);
  vec3 c = w.rgb * 1.25;
  float ao = 1.0;
  if (!isTop) {
    // Taken across as much as a dot of the screen covers, or it would flicker.
    float e = max(0.02, fwidth(v) * 0.8);
    float lean = (turned(v + e) - turned(v - e)) / (2.0 * e * ${f(PLINTH_HIGH)});
    n = normalize(n - vec3(0.0, lean * 0.9, 0.0));
    ao = mix(0.35, 1.0, smoothstep(-1.0, 0.4, turned(v))) * mix(0.45, 1.0, smoothstep(0.0, 0.22, v));
  } else {
    // A bead round the lip, and the dark under the block.
    float edge = across - ${f(SIZE / 2)};
    float lip = (edge - ${f(EDGE - 0.75)}) / 0.75;
    vec2 out1 = abs(vW.x) > abs(vW.z) ? vec2(sign(vW.x), 0.0) : vec2(0.0, sign(vW.z));
    n = normalize(vec3(out1.x * clamp(lip, -0.8, 1.0), 1.0, out1.y * clamp(lip, -0.8, 1.0)));
    ao = mix(0.22, 1.0, smoothstep(0.0, 3.6, edge)) * (1.0 - 0.6 * bell((lip + 1.0) * 4.0));
  }
  float shine = 0.05;
  vec3 seenIn = vec3(1.0);
  // The plaque in the middle of the two long sides.
  if (!isTop && !isX) {
    vec2 q = vec2(vW.x * n.z / max(0.01, abs(n.z)) / 38.0, (v - 0.5) / 0.76);
    vec2 out2 = abs(q) - vec2(0.5);
    if (max(out2.x, out2.y) < 0.0) {
      vec4 m = texture2D(tPlaque, q + 0.5);
      if (m.a > 0.5) {
        vec2 px = vec2(1.0 / 1024.0, 1.0 / 144.0);
        float dx = texture2D(tPlaque, q + 0.5 + vec2(px.x, 0.0)).r - texture2D(tPlaque, q + 0.5 - vec2(px.x, 0.0)).r;
        float dy = texture2D(tPlaque, q + 0.5 + vec2(0.0, px.y)).r - texture2D(tPlaque, q + 0.5 - vec2(0.0, px.y)).r;
        n = normalize(vec3(-dx * 0.8, -dy * 0.8 + 0.18, sign(vN.z)));
        float brush = texture2D(tNoise, vec2(vW.x * 0.02, vW.y * 1.7)).b;
        c = mix(vec3(0.055, 0.03, 0.012), vec3(0.4, 0.235, 0.075) * (0.8 + 0.4 * brush), smoothstep(0.25, 0.75, m.r));
        shine = 0.42 * m.r;
        seenIn = vec3(1.0, 0.74, 0.4);
        ao = 1.0;
      }
    }
  }
  vec3 eye = normalize(cameraPosition - vW);
  vec3 r = reflect(-eye, n);
  float lamp = 0.35 + 0.65 * max(0.0, dot(n, normalize(eye + vec3(0.0, 0.6, 0.0))));
  c *= (uSunC * max(0.0, dot(n, uSun)) * 0.75 + uSkyA * 1.15 * lamp + uSunC * 0.14 * lamp) * ao;
  float fres = shine + (1.0 - shine) * pow(1.0 - max(0.0, dot(n, eye)), 5.0) * 0.7;
  c += seenIn * roomAt(r) * fres * 2.0 * ao;
  c += seenIn * uSunC * pow(max(0.0, dot(n, normalize(eye + uSun))), 50.0) * (0.12 + shine) * ao;
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
}`;

const SPECK_VERT = /* glsl */ `
uniform float uTime;
uniform float uLively;
uniform float uDawn;
uniform vec2 uPx;
attribute vec4 luck;
varying float vA;
void main() {
  float t = uTime * mix(0.15, 1.0, uLively);
  vec3 p = position;
  p += vec3(sin(t * 0.11 + luck.x * 40.0), sin(t * 0.083 + luck.y * 40.0) * 0.6, cos(t * 0.097 + luck.z * 40.0)) * 9.0;
  p.y = mod(p.y - t * 0.22 * (0.4 + luck.w), 74.0) + 14.0;
  vec4 m = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * m;
  float size = (0.16 + 0.3 * luck.w * luck.w) * projectionMatrix[1][1] * uPx.y * 0.5 / max(8.0, -m.z);
  gl_PointSize = clamp(size, 1.5, 9.0);
  // It shows as it turns, and not right before the lens.
  float turn = 0.5 + 0.5 * sin(t * (0.4 + luck.x) + luck.z * 30.0);
  vA = turn * turn * smoothstep(12.0, 40.0, -m.z) * mix(0.5, 0.26, uDawn);
}`;
const SPECK_FRAG = /* glsl */ `
uniform vec3 uGlow;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(uGlow * vA * smoothstep(1.0, 0.1, d), 1.0);
  ${TAIL}
}`;

/** The valley's name cut into brass. Red: how high. Alpha: the plate. */
function engrave(c: HTMLCanvasElement, name: string): void {
  c.width = 1024;
  c.height = 144;
  const g = c.getContext("2d");
  if (!g) return;
  const plate = (inset: number, r: number) => {
    const [x, y, w, h] = [inset, inset, 1024 - inset * 2, 144 - inset * 2];
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  g.clearRect(0, 0, 1024, 144);
  g.fillStyle = "#fff";
  plate(4, 24);
  g.fill();
  g.strokeStyle = "#000";
  g.lineWidth = 3;
  plate(13, 15);
  g.stroke();
  g.fillStyle = "#000";
  for (const x of [42, 982]) {
    g.beginPath();
    g.arc(x, 72, 7, 0, 7);
    g.fill();
  }
  const text = name.toUpperCase().split("").join("\u200a\u200a");
  g.textAlign = "center";
  g.textBaseline = "middle";
  let size = 118;
  do {
    size -= 4;
    g.font = `600 ${size}px Georgia, "Times New Roman", serif`;
  } while (g.measureText(text).width > 860 && size > 40);
  g.fillText(text, 512, 77);
}

/** 0 with everything asleep, 1 with everything awake. */
function wokenIn(s: Session): number {
  // Dares and the flood years have nothing to wake: a fine day, not yet golden.
  if (s.mode !== "play" || !s.goals.length) return 0.62;
  return s.goals.filter((g) => g.isDone).length / s.goals.length;
}

export class Studio {
  readonly group = new Group();
  /** 0 to 1, eased: how awake the valley looks. The last pass grades by it. */
  readonly dawn: { value: number };
  /** The dust in the air, for the last pass. */
  readonly haze = new Color();
  private readonly wall = { value: new Color() };
  private readonly low = { value: new Color() };
  private readonly glow = { value: new Color() };
  private readonly plaque: CanvasTexture;
  private readonly base = {
    sun: new Color(),
    sky: new Color(),
    bounce: new Color(),
    grass: new Color(),
  };
  private lamp = 1.28;
  private readonly dust: Points;
  private readonly gone: { dispose(): void }[] = [];

  constructor(private readonly u: Shared) {
    this.dawn = u.uDawn;
    this.plaque = new CanvasTexture(document.createElement("canvas"));
    this.plaque.minFilter = LinearMipmapLinearFilter;
    this.plaque.magFilter = LinearFilter;
    this.plaque.anisotropy = 4;
    const own = {
      uWall: this.wall,
      uLow: this.low,
      uGlow: this.glow,
      tPlaque: { value: this.plaque },
    };
    const make = (vertexShader: string, fragmentShader: string, more = {}) => {
      const m = new ShaderMaterial({
        uniforms: { ...u, ...own },
        vertexShader,
        fragmentShader,
        ...more,
      });
      this.gone.push(m);
      return m;
    };
    const ball = new SphereGeometry(900, 24, 16);
    const top = new PlaneGeometry(1700, 1700).rotateX(-Math.PI / 2);
    const box = new BoxGeometry(PLINTH, PLINTH_HIGH, PLINTH);
    const specks = new BufferGeometry();
    const at = new Float32Array(SPECKS * 3);
    const luck = new Float32Array(SPECKS * 4);
    for (let i = 0; i < SPECKS; i += 1) {
      at[i * 3] = (Math.random() - 0.5) * 210;
      at[i * 3 + 1] = Math.random() * 74;
      at[i * 3 + 2] = (Math.random() - 0.5) * 210;
      for (let k = 0; k < 4; k += 1) luck[i * 4 + k] = Math.random();
    }
    specks.setAttribute("position", new BufferAttribute(at, 3));
    specks.setAttribute("luck", new BufferAttribute(luck, 4));
    this.gone.push(ball, top, box, specks, this.plaque);

    const back = new Mesh(ball, make(VERT, WALL_FRAG, { side: BackSide }));
    const table = new Mesh(top, make(VERT, TABLE_FRAG));
    table.position.y = TABLE;
    const plinth = new Mesh(box, make(VERT, PLINTH_FRAG));
    plinth.position.y = FLOOR - PLINTH_HIGH / 2 - 0.02;
    this.dust = new Points(
      specks,
      make(SPECK_VERT, SPECK_FRAG, {
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    );
    this.dust.renderOrder = 9;
    // What the block hides is not worked out: they are drawn after it.
    back.renderOrder = 3;
    table.renderOrder = 2;
    for (const m of [back, table, plinth, this.dust]) {
      m.frustumCulled = false;
      this.group.add(m);
    }
  }

  /** The room takes the valley's own sky; call after the colours are set. */
  dress(valley: Valley): void {
    const { u, base } = this;
    base.sun.copy(u.uSunC.value);
    base.sky.copy(u.uSkyA.value);
    base.bounce.copy(u.uBounce.value);
    base.grass.copy(u.uGrass.value);
    // Meadow, not enamel: more yellow in it and less blue, where it hasn't
    // got that already.
    const green = 1 - Math.min(1, base.grass.r / base.grass.g);
    base.grass.multiply(
      new Color(1, 1, 1).lerp(
        new Color(1.32, 1.02, 0.8),
        Math.min(1, green * 2)
      )
    );
    u.uGrass.value.copy(base.grass);
    const bright = (c: Color, to: number, grey: number) => {
      const l = c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
      c.lerp(new Color(l, l, l), grey);
      return c.multiplyScalar(to / Math.max(0.02, l));
    };
    bright(this.wall.value.copy(u.uSkyTop.value), 0.085, 0.05);
    bright(this.low.value.copy(u.uSkyLow.value), 0.085, 0.1);
    this.glow.value.copy(u.uSkyLow.value).lerp(u.uSunC.value, 0.4);
    bright(this.glow.value, 0.9, 0);
    engrave(this.plaque.image as HTMLCanvasElement, valley.name);
    this.plaque.needsUpdate = true;
    this.dawn.value = -1;
  }

  /** Eases the light towards how much of the valley is awake. */
  update(s: Session, dt: number, isTitle = false): void {
    const { u, base, dawn } = this;
    // The title shows a valley at its best, whatever is still asleep in it.
    const want = isTitle ? 0.85 : wokenIn(s);
    if (dawn.value < 0) dawn.value = want;
    else dawn.value += (want - dawn.value) * (1 - Math.exp(-dt / EASE));
    // And under a brighter lamp: words and their shade lie over it.
    const lamp = isTitle ? 1.28 : 1;
    this.lamp += (lamp - this.lamp) * (1 - Math.exp(-dt / 0.6));
    const k = dawn.value;
    const dusty = 1 - k;
    // Through dust the sun is weak and white, and the light comes from
    // everywhere; at the end it is low, strong and gold.
    const sun = u.uSunC.value.copy(base.sun);
    const l = sun.r * 0.3 + sun.g * 0.6 + sun.b * 0.1;
    sun.lerp(new Color(l * 1.02, l, l * 0.93), dusty * 0.6);
    sun.multiply(
      new Color(1 + 0.1 * k * k, 1 + 0.01 * k * k, 1 - 0.17 * k * k)
    );
    sun.multiplyScalar((0.92 + 0.2 * k) * this.lamp);
    const sky = u.uSkyA.value.copy(base.sky);
    const g = sky.r * 0.3 + sky.g * 0.6 + sky.b * 0.1;
    sky.lerp(new Color(g * 1.08, g, g * 0.9), dusty * 0.35);
    sky.multiplyScalar((1.14 - 0.04 * k) * this.lamp);
    u.uBounce.value.copy(base.bounce).multiplyScalar(1.15 - 0.15 * k);
    this.haze.copy(u.uSkyLow.value).lerp(new Color(0.6, 0.55, 0.5), 0.6);
  }

  /** Fewer things in the air on a device that can't keep up. */
  thin(much: number): void {
    this.dust.geometry.setDrawRange(0, Math.floor(SPECKS * much));
  }

  dispose(): void {
    for (const g of this.gone) g.dispose();
  }
}
