import {
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type Material,
  type Texture,
} from "three";
import {
  ALLEY,
  GREEN,
  LANES,
  PITCH_AT,
  RING,
} from "@/lib/tides-out/lands/match/park";
import { LANE } from "@/lib/tides-out/lands/match/bowl";
import { COURSE } from "@/lib/tides-out/lands/match/golf";
import { withPlace } from "../gear";

/** Every floor at the Big Match is painted by the place it is in the world:
 *  mown stripes, white lines, a running track, a polished lane. */

const f = (x: number) => x.toFixed(2);

const TOOLS = /* glsl */ `
uniform sampler2D uNoise;
float ink(float d, float w) {
  float a = max(fwidth(d), 0.02);
  return 1.0 - smoothstep(w - a, w + a, abs(d));
}
float inside(float d) {
  float a = max(fwidth(d), 0.02);
  return 1.0 - smoothstep(-a, a, d);
}
float box(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float stripe(float x) {
  float a = max(fwidth(x), 0.02);
  return smoothstep(-a, a, sin(x));
}
/** Mown one way and then the other. */
vec3 turf(vec2 p, float mown) {
  vec3 fine = texture2D(uNoise, p * 0.11).rgb;
  float big = texture2D(uNoise, p * 0.0075 + 0.2).r;
  vec3 c = mix(vec3(0.075, 0.25, 0.035), vec3(0.17, 0.41, 0.06), mown);
  c *= 0.78 + 0.34 * fine.g + 0.16 * texture2D(uNoise, p * 0.43).b;
  return mix(c, c * vec3(1.35, 1.12, 0.7), smoothstep(0.45, 0.75, big) * 0.5);
}
/** Red rubber, with grit in it. */
vec3 rubber(vec2 p) {
  float g = texture2D(uNoise, p * 0.5).g;
  return vec3(0.56, 0.13, 0.055) * (0.84 + 0.3 * g + 0.12 * texture2D(uNoise, p * 0.03).r);
}
vec3 boards(vec2 p) {
  float row = floor(p.y / 1.7);
  float at = p.x + fract(row * 0.618) * 40.0;
  float one = floor(at / 26.0) + row * 7.0;
  float hue = fract(sin(one * 12.99) * 43758.5);
  float grain = texture2D(uNoise, vec2(p.x * 0.012, p.y * 0.35) + hue).g;
  vec3 c = mix(vec3(0.62, 0.34, 0.12), vec3(0.83, 0.55, 0.25), hue * 0.5 + grain * 0.5);
  c *= 1.0 - 0.35 * ink(mod(p.y, 1.7) - 0.85 + 0.85, 0.05);
  return c * (1.0 - 0.25 * ink(mod(at, 26.0), 0.08));
}
const vec3 WHITE = vec3(0.9, 0.9, 0.84);
`;

const paint = (
  noise: Texture,
  color: string,
  look: { roughness?: number } = {}
): MeshStandardMaterial =>
  withPlace(
    new MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, ...look }),
    { uNoise: { value: noise } },
    TOOLS + PITCH_LINES,
    color
  );

/** A football pitch's lines, `half` its half length and width, about 0. */
const PITCH_LINES = /* glsl */ `
float pitch(vec2 q, vec2 h) {
  float w = 0.42;
  float on = ink(box(q, h), w);
  float in1 = inside(box(q, h));
  on = max(on, ink(q.x, w) * in1);
  on = max(on, ink(length(q) - 13.0, w));
  on = max(on, 1.0 - smoothstep(0.9, 1.2, length(q)));
  vec2 e = vec2(h.x - abs(q.x), q.y);
  on = max(on, ink(box(e, vec2(16.0, 21.0)), w) * in1);
  on = max(on, ink(box(e, vec2(7.0, 15.5)), w) * in1);
  on = max(on, ink(length(e - vec2(12.0, 0.0)) - 11.0, w) * step(16.0, e.x));
  return on;
}
`;

/** The park itself; and any deck in it is a sumo mat. */
export const parkFloor = (noise: Texture): Material =>
  withPlace(
    new MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    { uNoise: { value: noise } },
    TOOLS + PITCH_LINES,
    /* glsl */ `
  vec2 p = vAt.xz;
  float mid = length(p);
  vec3 c;
  if (vAt.y > 0.5 && mid < 60.0) {
    // The mat: straw, a rope, and two lines to start from.
    float g = texture2D(uNoise, p * 0.3).r;
    float weave = 0.93 + 0.07 * stripe(p.x * 4.0) * stripe(p.y * 4.0);
    c = mix(vec3(0.6, 0.36, 0.15), vec3(0.78, 0.55, 0.28), g) * weave;
    c = mix(c, vec3(0.62, 0.05, 0.05), ink(mid - 28.5, 1.0));
    c = mix(c, WHITE, max(ink(mid - 26.6, 0.35), ink(mid - 30.4, 0.35)));
    c = mix(c, WHITE, ink(abs(p.x) - 7.0, 0.7) * step(abs(p.y), 5.0));
    c = mix(c, vec3(0.05, 0.1, 0.2), smoothstep(0.6, 0.4, vUpw.y));
  } else {
    // Rings of mowing, right out to the wall.
    vec2 q = p - vec2(${f(PITCH_AT.x)}, 0.0);
    c = turf(p, 0.5 + 0.28 * (stripe(mid * 0.31) - 0.5));
    float bank = smoothstep(145.0, 152.0, mid);
    c = mix(c, turf(p * 0.7, 0.25) * vec3(1.1, 0.95, 0.9), bank);
    // Daisies, where nobody has mown.
    vec2 cell = floor(p * 0.4);
    vec2 h = fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5);
    float bud = 1.0 - smoothstep(0.08, 0.12, length(fract(p * 0.4) - 0.2 - 0.6 * h));
    c = mix(c, h.x > 0.8 ? vec3(0.95, 0.7, 0.1) : vec3(0.93), bud * step(0.86, fract(h.x * 7.3 + h.y)) * bank);
    float lane = length(vec2(max(abs(q.x) - ${f(LANES.half)}, 0.0), q.y)) - ${f(LANES.r)};
    // The pitch, in broad bands.
    c = mix(c, turf(p, stripe(q.x * 0.2855)), inside(box(q, vec2(${f(PITCH_AT.long / 2 + 5)}, ${f(PITCH_AT.wide / 2 + 5)}))));
    c = mix(c, WHITE, pitch(q, vec2(${f(PITCH_AT.long / 2)}, ${f(PITCH_AT.wide / 2)})));
    float wide = ${f(LANES.wide / 2)};
    c = mix(c, rubber(p), inside(abs(lane) - wide));
    float k = (lane + wide) / (2.0 * wide) * 4.0;
    c = mix(c, WHITE, ink((fract(k + 0.5) - 0.5) * wide * 0.5, 0.2) * inside(abs(lane) - wide - 0.4));
    // Where the race ends: chequers across it.
    vec2 e = vec2(p.x + 13.0, p.y - ${f(LANES.r)});
    float sq = mod(floor(e.x / 1.6) + floor(e.y / 1.6), 2.0);
    c = mix(c, mix(vec3(0.03), WHITE, sq), inside(box(e, vec2(3.2, wide))));
    // The lane for the pins.
    vec2 a = p - vec2(${f((ALLEY.x0 + ALLEY.x1) / 2)}, ${f(ALLEY.z)});
    vec2 al = vec2(${f((ALLEY.x0 - ALLEY.x1) / 2)}, ${f(ALLEY.wide / 2)});
    c = mix(c, vec3(0.08, 0.1, 0.16), inside(box(a, al + 1.6)));
    c = mix(c, boards(a), inside(box(a, al)));
    // The green: very short, and very smooth.
    vec2 g = p - vec2(${f(GREEN.x)}, ${f(GREEN.z)});
    float gr = length(g) - ${f(GREEN.r)} - 2.2 * sin(atan(g.y, g.x) * 3.0);
    c = mix(c, turf(p, 0.95) * vec3(0.8, 1.02, 0.9), inside(gr - 3.0));
    c = mix(c, vec3(0.2, 0.52, 0.12) * (0.92 + 0.1 * stripe(g.x * 0.8)), inside(gr));
    float hole = length(g + vec2(6.0, 4.0));
    c = mix(c, WHITE, inside(hole - 2.3));
    c = mix(c, vec3(0.01), inside(hole - 1.9));
    // Straw for the wrestling.
    float ring = length(p - vec2(${f(RING.x)}, ${f(RING.z)}));
    c = mix(c, vec3(0.64, 0.41, 0.19) * (0.85 + 0.3 * texture2D(uNoise, p * 0.3).r), inside(ring - ${f(RING.r)}));
    c = mix(c, vec3(0.6, 0.05, 0.05), ink(ring - 14.0, 0.5));
  }
  diffuseColor.rgb = c;`
  );

type Floor = "kick" | "hurdles" | "bowl" | "golf" | "dive" | "sumo";

const { half, from, to, door, green } = COURSE;
const FLOORS: Readonly<Record<Floor, string>> = {
  kick: /* glsl */ `
  vec2 p = vAt.xz;
  vec3 c = turf(p, stripe(p.x * 0.262));
  c = mix(c, WHITE, pitch(p, vec2(62.0, 52.0)));
  float far = length(p) - 100.0;
  c = mix(c, rubber(p), inside(-far));
  c = mix(c, WHITE, ink(far, 0.4));
  diffuseColor.rgb = c;`,
  hurdles: /* glsl */ `
  vec2 p = vAt.xz;
  vec3 c = turf(p, stripe(p.x * 0.18));
  c = mix(c, rubber(p), inside(abs(p.y) - 14.0));
  float lane = (p.y + 14.0) / 5.6;
  c = mix(c, WHITE, ink((fract(lane + 0.5) - 0.5) * 5.6, 0.18) * inside(abs(p.y) - 14.3));
  // Where it starts, and the tape.
  for (int i = 0; i < 2; i++) {
    vec2 e = p - vec2(i == 0 ? 9.0 : 444.0, 0.0);
    float sq = mod(floor(e.x / 1.75) + floor(e.y / 1.75), 2.0);
    float on = inside(box(e, vec2(3.5, 14.0)));
    c = mix(c, i == 0 ? WHITE : mix(vec3(0.03), WHITE, sq), i == 0 ? inside(box(e, vec2(0.6, 14.0))) : on);
  }
  diffuseColor.rgb = c;`,
  bowl: /* glsl */ `
  vec2 p = vAt.xz;
  vec3 c = vec3(0.045, 0.07, 0.12) * (0.8 + 0.4 * texture2D(uNoise, p * 0.05).r);
  // Carpet: loud, as it always is.
  vec2 cell = floor(p / 9.0);
  float h = fract(sin(dot(cell, vec2(12.98, 78.23))) * 43758.5);
  vec2 q = (fract(p / 9.0) - 0.5) * 9.0;
  float dotty = inside(h > 0.5 ? length(q) - 2.2 : abs(q.x) + abs(q.y) - 2.6);
  c = mix(c, h > 0.75 ? vec3(0.8, 0.1, 0.25) : h > 0.4 ? vec3(0.05, 0.5, 0.55) : vec3(0.85, 0.5, 0.06), dotty * step(0.35, h));
  vec2 a = p - vec2(${f((LANE.pit - 20) / 2)}, 0.0);
  float lane = box(a, vec2(${f((LANE.pit + 20) / 2)}, ${f(LANE.half + 4)}));
  c = mix(c, boards(p), inside(lane));
  // Arrows, for all the good they do.
  for (int i = -2; i <= 2; i++) {
    vec2 e = p - vec2(62.0 - abs(float(i)) * 6.0, float(i) * 5.4);
    float tri = max(abs(e.y) * 1.9 + e.x, -e.x - 2.6);
    c = mix(c, vec3(0.55, 0.06, 0.04), inside(tri - 1.4));
  }
  c = mix(c, vec3(0.08, 0.05, 0.04), ink(p.x - 18.0, 0.35) * inside(lane));
  diffuseColor.rgb = c;`,
  golf: /* glsl */ `
  vec2 p = vAt.xz;
  // Long grass everywhere, and two sorts of short.
  vec3 c = turf(p * 1.4, 0.05) * vec3(0.8, 0.92, 0.9);
  vec2 cell = floor(p * 0.16);
  vec2 h = fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5);
  float bud = 1.0 - smoothstep(0.1, 0.13, length(fract(p * 0.16) - 0.2 - 0.6 * h));
  c = mix(c, h.x > 0.6 ? vec3(0.95, 0.72, 0.12) : vec3(0.93, 0.9, 0.95), bud * step(0.6, h.y));
  float fair = box(p - vec2(0.0, ${f((from + to) / 2)}), vec2(${f(half)}, ${f((from - to) / 2)}));
  float gap = box(p - vec2(0.0, -4.0), vec2(${f(door)}, 22.0));
  float gr = length(p - vec2(${f(green.x)}, ${f(green.z)})) - ${f(green.r)};
  float k = min(min(fair, gap), gr);
  vec3 lawn = mix(vec3(0.14, 0.45, 0.09), vec3(0.24, 0.6, 0.13), stripe((p.x + p.y) * 0.35));
  lawn = mix(lawn, mix(vec3(0.18, 0.54, 0.14), vec3(0.27, 0.66, 0.18), stripe(length(p - vec2(${f(green.x)}, ${f(green.z)})) * 0.45)), inside(gr));
  c = mix(c, lawn * (0.9 + 0.2 * texture2D(uNoise, p * 0.2).g), inside(k));
  // Where she starts.
  c = mix(c, WHITE, ink(length(p - vec2(0.0, 84.0)) - 7.0, 0.5));
  diffuseColor.rgb = c;`,
  dive: /* glsl */ `
  vec2 p = vAt.xz;
  float r = length(p - vec2(104.0, 0.0));
  vec3 c = turf(p, stripe(r * 0.26));
  // Marks out of ten, for whoever lands there.
  float on = 0.0;
  on = max(on, ink(r - 24.0, 0.6));
  on = max(on, ink(r - 48.0, 0.6));
  on = max(on, ink(r - 72.0, 0.6));
  c = mix(c, WHITE, on);
  c = mix(c, rubber(p), inside(abs(length(p) - 47.0) - 60.0) * 0.0 + inside(length(p) - 64.0));
  c = mix(c, WHITE, ink(length(p) - 64.0, 0.5));
  diffuseColor.rgb = c;`,
  sumo: /* glsl */ `
  vec2 p = vAt.xz;
  float r = length(p);
  vec3 c = turf(p, stripe(atan(p.y, p.x) * 12.0));
  c = mix(c, vec3(0.62, 0.42, 0.2) * (0.8 + 0.35 * texture2D(uNoise, p * 0.22).r), inside(r - 46.0));
  c = mix(c, WHITE, ink(r - 46.0, 0.5));
  diffuseColor.rgb = c;`,
};

/** A level's own floor: a big plane, just at the ground. */
export function levelFloor(
  kind: Floor,
  noise: Texture,
  at: readonly [number, number] = [0, 0],
  size: readonly [number, number] = [900, 900]
): Mesh<PlaneGeometry, MeshStandardMaterial> {
  const g = new PlaneGeometry(size[0], size[1])
    .rotateX(-Math.PI / 2)
    .translate(at[0], -0.02, at[1]);
  const mesh = new Mesh(
    g,
    paint(noise, FLOORS[kind], {
      roughness: kind === "bowl" ? 0.34 : 0.92,
    })
  );
  mesh.material.customProgramCacheKey = () => `match-${kind}`;
  mesh.receiveShadow = true;
  return mesh;
}
