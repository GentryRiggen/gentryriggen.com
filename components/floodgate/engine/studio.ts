import {
  BackSide,
  BoxGeometry,
  Color,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
} from "three";
import { FLOOR, SIZE } from "@/lib/floodgate/grid";
import { TAIL, type Shared } from "./glsl";

/** The dim room the block stands in: a table, a wall far off, one warm lamp. */

/** The block stands on a dark tray, a little wider than itself. */
const TRAY = SIZE + 9;
const TRAY_HIGH = 2.2;
const TABLE = FLOOR - TRAY_HIGH;

const ROOM = /* glsl */ `
uniform vec3 uWall;
uniform vec3 uGlow;
float grainy(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 wall(vec3 way) {
  float up = way.y;
  vec3 c = uWall * mix(0.32, 0.9, smoothstep(-0.5, 0.15, up)) * mix(1.0, 0.45, smoothstep(0.1, 0.9, up));
  return c;
}
`;

const WALL_FRAG = /* glsl */ `${ROOM}
varying vec3 vW;
void main() {
  gl_FragColor = vec4(wall(normalize(vW)), 1.0);
  ${TAIL}
}`;

const TABLE_FRAG = /* glsl */ `${ROOM}
uniform vec3 uSun;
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
  vec3 far = wall(normalize(vec3(eye.x, max(eye.y, -0.02 * length(eye)), eye.z)));
  // The lamp's pool of light.
  float pool = exp(-r * r / 21000.0);
  vec3 c = uWall * 0.45 + uGlow * pool * 0.09;
  // Its long soft shadow away from the lamp, and the dark right under it.
  vec2 off = -uSun.xz / max(0.3, uSun.y) * 14.0;
  float s = 0.0;
  for (int i = 1; i <= 4; i += 1) {
    float k = float(i) / 4.0;
    s = max(s, under(p - off * k, vec2(${(TRAY / 2).toFixed(1)}), 5.0 + 20.0 * k) * (1.0 - 0.3 * k));
  }
  c *= 1.0 - 0.74 * s;
  c *= 1.0 - 0.6 * under(p, vec2(${(TRAY / 2).toFixed(1)}), 9.0);
  c = mix(c, far, smoothstep(120.0, 520.0, r));
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
}`;

const TRAY_FRAG = /* glsl */ `${ROOM}
uniform vec3 uSun;
uniform vec3 uSunC;
uniform vec3 uSkyA;
varying vec3 vW;
varying vec3 vN;
void main() {
  vec3 n = normalize(vN);
  vec3 eye = normalize(cameraPosition - vW);
  vec3 r = reflect(-eye, n);
  vec3 c = vec3(0.018, 0.017, 0.019);
  float edge = max(abs(vW.x), abs(vW.z)) - ${(SIZE / 2).toFixed(1)};
  float close = smoothstep(0.0, 4.0, edge);
  c += c * (uSunC * max(0.0, dot(n, uSun)) + uSkyA) * close;
  float f = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(n, eye)), 5.0);
  c += (wall(r) * 1.6 + uGlow * 0.1 * smoothstep(0.55, 0.95, dot(r, normalize(uSun + vec3(0.0, 0.25, 0.0))))) * f * mix(0.35, 1.0, close);
  // A thin line of brass round its top.
  float brass = n.y > 0.5 ? smoothstep(0.4, 0.3, abs(edge - 3.6)) : 0.0;
  c = mix(c, vec3(0.5, 0.33, 0.13) * (uSunC * 0.16 * max(0.0, uSun.y) + uSkyA * 0.5), brass);
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
}`;

const VERT = /* glsl */ `
varying vec3 vW;
varying vec3 vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export class Studio {
  readonly group = new Group();
  private readonly wall = { value: new Color(0x2a2c33) };
  private readonly glow = { value: new Color(0xffd9a0) };
  private readonly gone: { dispose(): void }[] = [];

  constructor(private readonly u: Shared) {
    const own = { uWall: this.wall, uGlow: this.glow };
    const make = (fragmentShader: string, more = {}) => {
      const m = new ShaderMaterial({
        uniforms: { ...u, ...own },
        vertexShader: VERT,
        fragmentShader,
        ...more,
      });
      this.gone.push(m);
      return m;
    };
    const ball = new SphereGeometry(900, 24, 16);
    const table = new PlaneGeometry(1700, 1700).rotateX(-Math.PI / 2);
    const tray = new BoxGeometry(TRAY, TRAY_HIGH, TRAY);
    this.gone.push(ball, table, tray);
    const back = new Mesh(ball, make(WALL_FRAG, { side: BackSide }));
    const top = new Mesh(table, make(TABLE_FRAG));
    top.position.y = TABLE;
    const plinth = new Mesh(tray, make(TRAY_FRAG));
    plinth.position.y = FLOOR - TRAY_HIGH / 2 - 0.02;
    for (const m of [back, top, plinth]) {
      m.frustumCulled = false;
      this.group.add(m);
    }
  }

  /** The room takes a little of the valley's own sky. */
  dress(): void {
    const c = this.wall.value.copy(this.u.uSkyTop.value);
    const grey = c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
    c.lerp(new Color(grey, grey, grey), 0.35);
    c.multiplyScalar(0.04 / Math.max(0.02, grey));
    this.glow.value.copy(this.u.uSunC.value).multiplyScalar(0.3);
  }

  dispose(): void {
    for (const g of this.gone) g.dispose();
  }
}
