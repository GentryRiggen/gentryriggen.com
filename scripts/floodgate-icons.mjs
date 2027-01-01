/**
 * Renders the Floodgate home-screen icons into public/floodgate-icons/: a
 * stone sluice gate in a slice of earth, with white water bursting out under
 * its door. It is a small scene worked out ray by ray in a shader (SCENE), in
 * headless Chrome; no pictures go in.
 *
 * File names carry a version (gameIconPaths in lib/game-kit/metadata.ts): iOS
 * keeps an icon by URL, so a changed icon that already shipped needs a new
 * name AND the page's `iconVersion` bumped.
 *
 * Usage: node scripts/floodgate-icons.mjs [folder]
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const OUT_DIR = path.resolve(
  process.argv[2] ??
    path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "../public/floodgate-icons"
    )
);
const SIZE = 1024;
/** Rays a side for each dot. */
const SHARP = 3;

const SCENE = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 off;
/** How far away: Android cuts a circle out of the maskable one. */
uniform float far;
out vec4 color;

float hash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; }
  return s;
}
float box(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r;
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}

const float DOOR = .98;

/** Two pillars of big blocks, every other one wider, and a stone on top. */
float stone(vec3 p) {
  vec3 q = p; q.x = abs(q.x);
  float row = floor(q.y / .46);
  float wide = mod(row, 2.) * .09;
  float in_ = mod(q.y, .46) - .23;
  float rows = box(vec3(q.x - 1.3 , in_, q.z + .1), vec3(.36 + wide, .222, .52 + wide * .6), .05);
  rows = max(rows, q.y - 2.3);
  float core = box(q - vec3(1.3, 1.1, -.12), vec3(.34, 1.2, .46), .02);
  float d = min(rows, core);
  d = min(d, box(q - vec3(0., 2.52, -.08), vec3(1.92, .22, .66), .07));
  d = min(d, box(q - vec3(0., 2.82, -.08), vec3(1.3, .12, .48), .05));
  return d - .035 * (fbm(p * 5.) - .5);
}
float door(vec3 p) {
  float d = box(p - vec3(0., DOOR + .8, -.12), vec3(.98, .8, .1), .02);
  float y = p.y - DOOR;
  float rib = mod(y, .4) - .2;
  if (y > 0. && y < 1.6)
    d = min(d, box(vec3(p.x, rib, p.z - .02), vec3(.98, .062, .1), .03));
  d = min(d, box(vec3(abs(p.x) - .5, p.y - DOOR - .8, p.z + .01), vec3(.055, .8, .09), .02));
  return d;
}
/** The screw that lifts the door, and its wheel. */
float iron(vec3 p) {
  vec3 q = p - vec3(0., 3.27, -.02);
  float d = length(vec2(length(q.xy) - .47, q.z)) - .085;
  float a = atan(q.y, q.x);
  float s = 6.2831853 / 6.;
  a = mod(a + s * .5, s) - s * .5;
  vec2 r = length(q.xy) * vec2(cos(a), sin(a));
  d = min(d, max(length(vec2(r.y, q.z)) - .05, abs(r.x - .24) - .24));
  d = min(d, length(q) - .15);
  return d;
}
float earthTop(vec3 p) {
  return 1.88 + .12 * sin(p.x * 1.3 + .6) + .10 * (fbm(vec3(p.xz * 2., 3.)) - .5)
    + .2 * smoothstep(1.6, 3.6, abs(p.x));
}
float earth(vec3 p) {
  float face = p.z - .12 - .12 * (fbm(vec3(p.x * 1.6, p.y * 3.4, 1.)) - .5);
  // Hard layers stand out of the cut a little.
  face -= .05 * smoothstep(.35, .65, sin(p.y * 7.5 + .8 * sin(p.x * .9)) * .5 + .5);
  float top = (p.y - earthTop(p)) * .8;
  float d = -smin(-face, -top, .22);
  float hole = max(abs(p.x) - 1.3, p.y - 2.3);
  return max(d, -hole);
}
/** The jet falls in a bow and lands here; then it is a wild pool. */
const float LANDS = 1.35;
float wide(float z) { return .93 + .10 * z + .30 * z * z; }
/** 1 in the jet, 0 out in the pool. */
float jet(vec3 p) {
  return smoothstep(1.06, .86, abs(p.x) / wide(p.z)) * smoothstep(LANDS + .5, LANDS - .2, p.z);
}
float water(vec3 p) {
  float z = max(p.z, 0.);
  float u = p.x / wide(z);
  float fall = clamp(z / LANDS, 0., 1.);
  float high = DOOR + .03 + .22 * fall - .92 * fall * fall;
  high -= .16 * u * u * u * u * (1. - fall * .4);
  // Long cords of water along the way it runs.
  high += .13 * (fbm(vec3(u * 7., z * .9, 2.)) - .5) * (.35 + fall);
  high += .05 * (noise(vec3(u * 21., z * 1.8, 4.)) - .5) * (.3 + fall);
  // Where it lands it is thrown up again.
  float from = length(vec2(p.x * .62, (p.z - LANDS) * 1.1));
  float boil = fbm(vec3(p.x * 1.9, p.y * 1.4, z * 2.1) + 3.);
  float pool = .10 + .16 * fbm(vec3(p.x * 1.3, z * 1.6, 8.)) + (.62 * boil - .04) * exp(-from * from * 1.0);
  float d = min((p.y - pool) * .6, 1e3);
  float j = max((p.y - high) * .7, (abs(p.x) - wide(z)) * .8);
  j = max(j, p.z - LANDS - .5);
  d = smin(d, j, .22);
  return max(d, -p.z - .3);
}
/** Drops thrown up and out. */
float drops(vec3 p) {
  float d = 1e3;
  for (int i = 0; i < 90; i++) {
    float n = float(i);
    float a = hash(vec3(n, 1., 2.)), b = hash(vec3(n, 5., 3.)), c = hash(vec3(n, 9., 7.));
    float t = .35 + b * .9;
    vec3 at = vec3((a - .5) * 2. * (.6 + 1.3 * t), .3 + 2.1 * c * t - 1.1 * t * t, .8 + 1. * t);
    float r = .007 + .022 * c * hash(vec3(n, 2., 8.));
    vec3 q = p - at;
    q.y *= .75;
    d = min(d, length(q) - r);
  }
  return d;
}

vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
vec2 map(vec3 p) {
  vec2 d = vec2(earth(p), 3.);
  d = near(d, vec2(stone(p), 1.));
  d = near(d, vec2(door(p), 2.));
  d = near(d, vec2(iron(p), 5.));
  d = near(d, vec2(water(p), 4.));
  d = near(d, vec2(drops(p), 6.));
  // The bed the river runs over.
  d = near(d, vec2(p.y + .02, 3.));
  return d;
}
vec3 normal(vec3 p, float e) {
  vec2 k = vec2(1., -1.);
  return normalize(
    k.xyy * map(p + k.xyy * e).x + k.yyx * map(p + k.yyx * e).x +
    k.yxy * map(p + k.yxy * e).x + k.xxx * map(p + k.xxx * e).x);
}
float shade(vec3 p, vec3 l) {
  float s = 1., t = .04;
  for (int i = 0; i < 60; i++) {
    float d = map(p + l * t).x;
    s = min(s, 9. * d / t);
    t += clamp(d, .015, .2);
    if (s < .005 || t > 6.) break;
  }
  s = clamp(s, 0., 1.);
  return s * s * (3. - 2. * s);
}
float hollow(vec3 p, vec3 n) {
  float s = 0., k = 1.;
  for (int i = 1; i < 7; i++) {
    float h = .07 * float(i);
    s += (h - map(p + n * h).x) * k;
    k *= .78;
  }
  return clamp(1. - 1.1 * s, 0., 1.);
}
vec3 back(vec2 uv) {
  float r = length((uv - vec2(.05, .42)) * vec2(.8, 1.));
  vec3 c = mix(vec3(.045, .25, .42), vec3(.003, .014, .032), smoothstep(.0, 1.15, r));
  return c;
}
void main() {
  vec2 uv = (gl_FragCoord.xy + off) / ${SIZE}. * 2. - 1.;
  vec3 look = vec3(.04, 1.70, 0.);
  vec3 eye = look + far * normalize(vec3(.34, .27, 1.));
  vec3 f = normalize(look - eye), r = normalize(cross(f, vec3(0,1,0))), u = cross(r, f);
  vec3 ray = normalize(f * 3. + r * uv.x + u * uv.y);
  float t = far - 5.; vec2 hit = vec2(1., 0.);
  for (int i = 0; i < 260; i++) {
    hit = map(eye + ray * t);
    if (hit.x < .0006 * t || t > far + 9.) break;
    t += hit.x * .8;
  }
  vec3 c = back(uv);
  if (t < far + 9.) {
    vec3 p = eye + ray * t;
    vec3 n = normal(p, .004);
    int m = int(hit.y + .5);
    vec3 key = normalize(vec3(-.86, .60, .52));
    vec3 cool = normalize(vec3(.9, .25, .1));
    vec3 base = vec3(.5); float shine = .1, tight = 20.;
    if (m == 1) {
      float g = fbm(p * 9.);
      vec3 cell = vec3(floor(p.y / .46), sign(p.x), 3.);
      base = mix(vec3(.17, .17, .175), vec3(.43, .40, .36), g) * (.82 + .36 * hash(cell));
      base = mix(base, vec3(.2, .27, .15), .55 * smoothstep(.55, .75, fbm(p * 2.6 + 4.)) * smoothstep(1.6, .3, p.y));
    } else if (m == 2) {
      float rust = smoothstep(.45, .75, fbm(p * vec3(5., 2., 5.)));
      base = mix(vec3(.95, .16, .04), vec3(.45, .10, .04), rust * .6);
      shine = .5; tight = 28.;
    } else if (m == 3) {
      float y = p.y + .10 * sin(p.x * .9) + .12 * (fbm(vec3(p.x * 1.4, p.y * 2., 6.)) - .5);
      base = vec3(.42, .22, .10);
      base = mix(base, vec3(.74, .43, .18), smoothstep(.02, .06, y - .42) );
      base = mix(base, vec3(.50, .22, .10), smoothstep(.02, .06, y - .82) );
      base = mix(base, vec3(.86, .60, .30), smoothstep(.02, .05, y - 1.14));
      base = mix(base, vec3(.44, .22, .10), smoothstep(.02, .06, y - 1.32));
      base *= .75 + .5 * fbm(p * 11.);
      float grass = smoothstep(-.20, -.10, p.y - earthTop(p) + .07 * sin(p.x * 17.) * noise(p * 6.));
      base = mix(base, mix(vec3(.08, .19, .03), vec3(.24, .38, .07), fbm(p * 7.)), grass);
      if (p.y < .05) base = vec3(.16, .12, .10);
    } else if (m == 4 || m == 6) {
      float z = max(p.z, 0.);
      float u = p.x / wide(z), in_ = jet(p);
      // Cords of white in the jet; lace round where it lands.
      float bend = u + .05 * noise(vec3(u * 4., z * 1.6, 9.));
      float cord = .62 * fbm(vec3(bend * 13., z * .9, 5.)) + .38 * noise(vec3(bend * 44., z * 1.7, 1.));
      float lines = smoothstep(.40, .68, cord + .24 * smoothstep(.1, LANDS, z) - .10 + .12 * u * u);
      float from = length(vec2(p.x * .55, p.z - LANDS));
      vec3 q = vec3(p.x * 2.7, z * 3.4, 1.) + .9 * fbm(p * 2.4);
      float net = 1. - abs(fbm(q) * 2. - 1.) * 3.2;
      float lace = clamp(smoothstep(1.25, .35, from + .55 * (fbm(p * 3.) - .5)) + .8 * smoothstep(.45, .95, net), 0., 1.);
      float foam = mix(lace, lines, in_);
      if (m == 6) foam = 1.;
      vec3 blue = mix(vec3(.004, .07, .15), vec3(.015, .27, .43), clamp(in_ * .7 + .5 * smoothstep(.1, .5, p.y), 0., 1.));
      base = mix(blue, vec3(.93, .97, 1.), foam);
      shine = .5; tight = 50.;
    } else {
      base = vec3(.50, .23, .05) * (.7 + .5 * fbm(p * 8.));
      shine = .9; tight = 24.;
    }
    if (m == 1 || m == 3) {
      vec3 q = p * 16.; float e = .3;
      n = normalize(n - .22 * (vec3(fbm(q + vec3(e,0,0)), fbm(q + vec3(0,e,0)), fbm(q + vec3(0,0,e))) - fbm(q)) / e);
    }
    float open = hollow(p, n);
    float sun = max(dot(n, key), 0.) * shade(p + n * .01, key);
    float side = max(dot(n, cool), 0.);
    float sky = .5 + .5 * n.y;
    bool wet = m == 4 || m == 6;
    if (wet) sun = mix(sun, .5 + .5 * dot(n, key), .35);
    vec3 light = vec3(1., .74, .45) * 2.9 * sun
      + vec3(.16, .42, .80) * 1.1 * side * mix(open, 1., .3)
      + mix(vec3(.10, .10, .12), vec3(.22, .40, .62), sky) * (wet ? .85 : .42) * open;
    c = base * light;
    vec3 h = normalize(key - ray);
    c += shine * pow(max(dot(n, h), 0.), tight) * sun * vec3(1., .86, .66) * 2.;
    float edge = pow(1. - max(dot(n, -ray), 0.), 4.);
    c += edge * vec3(.10, .30, .55) * .7 * open;
    // Down into the dark at the foot, so the water stands out.
    c = mix(c, vec3(.01, .05, .10), (wet ? .0 : .7) * smoothstep(.5, -.3, p.y));
  }
  // Spray hangs where it lands.
  vec2 at = (uv - vec2(-.12, -.52)) * vec2(1.15, 1.9);
  c += vec3(.50, .66, .80) * .30 * exp(-dot(at, at) * 3.2) * (.6 + .8 * fbm(vec3(uv * 5., 1.)));
  c *= 1. - .16 * dot(uv, uv);
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  color = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal"],
});
const page = await browser.newPage();

async function shoot(far) {
  const text = await page.evaluate(
    async ({ scene, size, sharp, far }) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
      const program = gl.createProgram();
      const add = (kind, source) => {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        const log = gl.getShaderInfoLog(shader);
        if (log) throw new Error(log);
        gl.attachShader(program, shader);
      };
      add(
        gl.VERTEX_SHADER,
        `#version 300 es
        void main() {
          vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.;
          gl_Position = vec4(p, 0., 1.);
        }`
      );
      add(gl.FRAGMENT_SHADER, scene);
      gl.linkProgram(program);
      gl.useProgram(program);
      gl.uniform1f(gl.getUniformLocation(program, "far"), far);
      gl.enable(gl.SCISSOR_TEST);
      const sum = new Float32Array(size * size * 4);
      const dots = new Uint8Array(size * size * 4);
      const step = size / 8;
      for (let k = 0; k < sharp * sharp; k += 1) {
        gl.uniform2f(
          gl.getUniformLocation(program, "off"),
          ((k % sharp) + 0.5) / sharp - 0.5,
          (Math.floor(k / sharp) + 0.5) / sharp - 0.5
        );
        // A tile at a time, or the graphics card is thought to be stuck.
        for (let i = 0; i < 64; i += 1) {
          gl.scissor((i % 8) * step, Math.floor(i / 8) * step, step, step);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.finish();
        }
        gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, dots);
        for (let i = 0; i < dots.length; i += 1) sum[i] += dots[i];
      }
      const flat = document.createElement("canvas");
      flat.width = flat.height = size;
      const image = new ImageData(size, size);
      for (let y = 0; y < size; y += 1)
        for (let i = 0; i < size * 4; i += 1)
          image.data[(size - 1 - y) * size * 4 + i] =
            sum[y * size * 4 + i] / (sharp * sharp);
      flat.getContext("2d").putImageData(image, 0, 0);
      return flat.toDataURL("image/png");
    },
    { scene: SCENE, size: SIZE, sharp: SHARP, far }
  );
  return Buffer.from(text.split(",")[1], "base64");
}

await mkdir(OUT_DIR, { recursive: true });
const near = await shoot(7.2);
const whole = await shoot(9.8);
await browser.close();
for (const [name, size, from] of [
  ["apple-touch-icon", 180, near],
  ["icon-192", 192, near],
  ["icon-512", 512, near],
  ["icon-512-maskable", 512, whole],
]) {
  await sharp(from)
    .resize(size, size)
    .sharpen({ sigma: 0.6 })
    .removeAlpha()
    .png({ compressionLevel: 9, palette: size > 200, quality: 95 })
    .toFile(path.join(OUT_DIR, `${name}-v1.png`));
  console.log(`wrote ${name}-v1.png`);
}
