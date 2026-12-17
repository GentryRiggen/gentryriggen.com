// The blacklight look: dark, matte, hand-painted machines with fluorescent
// paint on them, one lamp, and a glow that only the paint gives off. Used
// for every rendered picture and live in the game, so it has to be cheap:
// one pass for the scene, four small ones for the glow, one to finish.
import * as THREE from "three";
import { wornMetal } from "./mech.js";
import {
  brush,
  chalk,
  chalkArc,
  dice,
  drip,
  hand,
  smear,
  spray,
  stencil,
  tag,
  throwPaint,
  wearOff,
} from "./marks.js";

/** @typedef {"splat" | "brush" | "lights"} PaintStyle */
/** @typedef {{ materials: THREE.Material[], power: { value: number }, wave: { value: number }, wind: { value: THREE.Vector2 } }} Paint */

/** The ways paint goes on. Splats are the game's look. */
export const STYLES = ["splat", "brush", "lights"];

/** What each paint bleeds into: deeper, warmer or cooler, never olive. */
export const BLEED = {
  "#e4ff1a": "#ff8c00",
  "#ff2e9f": "#d000d8",
  "#9b5cff": "#4a22ff",
  "#12e2ff": "#1460ff",
  "#ff3b1f": "#ff0a4a",
  "#e8eeff": "#6a6cff",
  // The paints you can buy.
  "#a6ff00": "#1fae00",
  "#ff3dc8": "#8a1cff",
  "#ffc21a": "#ff6a00",
  "#ff1f4a": "#c8005a",
  "#ff7a1a": "#ff1e00",
  "#dbe6f5": "#5a5cff",
  "#20e6ff": "#0a6cff",
  "#ffffff": "#ff2a2a",
  "#ffc93d": "#ff7a00",
  // Juno and Cass (0.63.0).
  "#ff5a6e": "#d0105a",
  "#5ab4ff": "#3a2cff",
};
export const bleedOf = (neon) => BLEED[neon] ?? neon;

/** The colour under the paint, dark enough to make it pop. */
export const BODY = {
  brass: ["#4c1a3a", "#1f0c1a"],
  rattlers: ["#1d256e", "#0e1036"],
  quiet: ["#0f4250", "#081d26"],
  overwatch: ["#3d1f55", "#1b0e2d"],
  neutral: ["#34344a", "#181820"],
};

const canvas = (w, h = w) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};

/* ---------- The paint on a machine ---------- */

const ATLAS = 1024;
/**
 * Two throws of paint at a machine, seen from where they were thrown:
 * red holds the front one, green the back one. Covers the whole model.
 */
const atlases = new Map();
function atlas(style, faction, seed, kind) {
  const key = [style, faction, seed, kind].join("-");
  if (atlases.has(key)) return atlases.get(key);
  const side = (n) => {
    const [c, x] = canvas(ATLAS);
    const rnd = dice(seed * 7919 + n * 104729 + 13);
    x.fillStyle = "#000";
    x.fillRect(0, 0, ATLAS, ATLAS);
    x.fillStyle = x.strokeStyle = "#fff";
    const N = ATLAS;
    if (style === "splat") {
      if (kind === "walker") {
        // Across one shoulder and the chest, and up the other leg.
        const f = n ? -1 : 1;
        const at = (px, py) => [N * (0.5 + f * px), N * (0.5 - py)];
        throwPaint(x, rnd, at(-0.205, 0.165), N * 0.1, {
          dir: f > 0 ? 0.75 : 2.4,
        });
        throwPaint(x, rnd, at(0.13, -0.27), N * 0.1, { dir: -1.4 });
        throwPaint(x, rnd, at(0.27, 0.02), N * 0.05, { dir: 1.2 });
        throwPaint(x, rnd, at(-0.13, -0.42), N * 0.045, { dir: -1.5 });
      } else if (kind === "bust") {
        // Faces are for reading: it catches a shoulder and the jaw.
        const f = n ? -1 : 1;
        throwPaint(x, rnd, [N * (0.5 - f * 0.21), N * 0.78], N * 0.1, {
          dir: f > 0 ? -0.9 : -2.2,
          reach: 1.2,
        });
        throwPaint(x, rnd, [N * (0.5 + f * 0.3), N * 0.66], N * 0.035, {
          dir: -1.2,
        });
        // And one across the cheek, clear of the eyes.
        throwPaint(x, rnd, [N * (0.5 + f * 0.115), N * 0.5], N * 0.05, {
          dir: f > 0 ? -0.75 : -2.4,
          reach: 1.5,
        });
      } else if (kind === "figure") {
        // Over one shoulder and down the chest, then the other thigh.
        const f = n ? -1 : 1;
        const at = (px, py) => [N * (0.5 + f * px), N * (0.5 - py)];
        throwPaint(x, rnd, at(0.085, 0.215), N * 0.055, {
          dir: f > 0 ? 2.2 : 0.9,
        });
        throwPaint(x, rnd, at(-0.07, -0.13), N * 0.045, { dir: -1.5 });
        throwPaint(x, rnd, at(0.07, -0.43), N * 0.026, { dir: -1.2 });
      } else {
        const a = rnd() * 6.28;
        const d = N * (0.1 + rnd() * 0.08);
        const o = [N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d];
        throwPaint(x, rnd, o, N * 0.125, { dir: a + Math.PI });
        throwPaint(
          x,
          rnd,
          [N / 2 - Math.cos(a) * N * 0.24, N / 2 - Math.sin(a) * N * 0.24],
          N * 0.06,
          { dir: a }
        );
      }
    } else if (style === "brush") {
      const rows =
        kind === "walker" ? [0.2, 0.33, 0.53, 0.71, 0.9] : [0.34, 0.66];
      const w = N * (kind === "walker" ? 0.05 : 0.085);
      rows.forEach((py, i) => {
        const y = N * py + (rnd() - 0.5) * 30;
        const from = N * (i % 2 ? 0.46 : 0.08) + rnd() * 40;
        const to = from + N * (0.42 + rnd() * 0.06);
        if (faction === "rattlers")
          tag(
            x,
            rnd,
            [
              [from, y + w],
              [from + (to - from) * 0.4, y - w],
              [from + (to - from) * 0.5, y + w * 0.8],
              [to, y - w * 1.1],
            ],
            w * 0.34,
            { drips: 0.5, length: 80 }
          );
        else if (faction === "quiet")
          [0, 1, 2, 3].forEach((k) =>
            brush(
              x,
              rnd,
              [from + N * 0.08 + k * w * 0.62, y - w * 1.4 + (k % 3) * 9],
              [from + N * 0.1 + k * w * 0.62, y + w * (1.6 + rnd())],
              w * 0.46,
              { dry: 0.7 }
            )
          );
        else if (faction === "overwatch")
          [-1, 0, 1].forEach((k) =>
            brush(
              x,
              rnd,
              [from, y + k * w * 0.62],
              [to - k * 30, y + k * w * 0.62],
              w * 0.34,
              { dry: 0.35 }
            )
          );
        else brush(x, rnd, [from, y], [to, y - 22], w * 1.5, { dry: 0.5 });
      });
    }
    return [c, x];
  };
  const [c, x] = side(0);
  const [back] = side(1);
  const a = x.getImageData(0, 0, ATLAS, ATLAS);
  const b = back.getContext("2d").getImageData(0, 0, ATLAS, ATLAS);
  for (let i = 0; i < a.data.length; i += 4) a.data[i + 1] = b.data[i];
  x.putImageData(a, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  atlases.set(key, t);
  return t;
}

const FAR = 99;
/**
 * Fixes every point of a model to where it was when it was built, so paint
 * stays put when it turns or poses, and measures each point's distance to
 * the nearest hard edge, where a dry brush would catch.
 */
export function anchor(root) {
  if (root.userData.isAnchored) return;
  root.userData.isAnchored = true;
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const m = new THREE.Matrix4();
  const nm = new THREE.Matrix3();
  const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
  const v = new THREE.Vector3();
  root.traverse((k) => {
    if (!k.isMesh || !k.material) return;
    if (k.geometry.attributes.aP) return;
    const g = k.geometry.index ? k.geometry.toNonIndexed() : k.geometry.clone();
    const pos = g.attributes.position;
    if (!g.attributes.normal) g.computeVertexNormals();
    const nor = g.attributes.normal;
    const n = pos.count;
    m.multiplyMatrices(toRoot, k.matrixWorld);
    nm.getNormalMatrix(m);
    const P = new Float32Array(n * 3);
    const Q = new Float32Array(n * 3);
    const E = new Float32Array(n * 3).fill(FAR);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i)
        .applyMatrix4(m)
        .toArray(P, i * 3);
      v.fromBufferAttribute(nor, i)
        .applyMatrix3(nm)
        .normalize()
        .toArray(Q, i * 3);
    }
    const given = g.attributes.aE;
    if (given) E.set(given.array);
    else if (n < 4200) {
      // Which triangles share an edge, and how sharply they meet.
      const id = (i) =>
        `${Math.round(P[i * 3] * 400)},${Math.round(P[i * 3 + 1] * 400)},${Math.round(P[i * 3 + 2] * 400)}`;
      const ids = Array.from({ length: n }, (_, i) => id(i));
      const faces = [];
      const edges = new Map();
      for (let t = 0; t < n; t += 3) {
        a.fromArray(P, t * 3);
        b.fromArray(P, t * 3 + 3);
        c.fromArray(P, t * 3 + 6);
        const f = b.clone().sub(a).cross(v.copy(c).sub(a));
        const area = f.length();
        faces.push([f.normalize(), area]);
        if (area < 1e-9) continue;
        for (let e = 0; e < 3; e++) {
          const [p, q] = [ids[t + ((e + 1) % 3)], ids[t + ((e + 2) % 3)]];
          const key = p < q ? p + "|" + q : q + "|" + p;
          if (!edges.has(key)) edges.set(key, []);
          edges.get(key).push(t / 3);
        }
      }
      for (let t = 0; t < n; t += 3) {
        const [f, area] = faces[t / 3];
        if (area < 1e-9) continue;
        for (let e = 0; e < 3; e++) {
          const [i, j] = [t + ((e + 1) % 3), t + ((e + 2) % 3)];
          const key =
            ids[i] < ids[j] ? ids[i] + "|" + ids[j] : ids[j] + "|" + ids[i];
          const isHard = edges
            .get(key)
            ?.some(
              (o) =>
                o !== t / 3 && faces[o][1] > 1e-9 && f.dot(faces[o][0]) < 0.9
            );
          if (!isHard) continue;
          const len = a.fromArray(P, i * 3).distanceTo(b.fromArray(P, j * 3));
          for (let w = 0; w < 3; w++)
            E[(t + w) * 3 + e] = w === e ? area / Math.max(len, 1e-6) : 0;
        }
      }
    }
    g.setAttribute("aP", new THREE.BufferAttribute(P, 3));
    g.setAttribute("aN", new THREE.BufferAttribute(Q, 3));
    g.setAttribute("aE", new THREE.BufferAttribute(E, 3));
    k.geometry = g;
  });
}

const ROLES = {
  // How much thrown paint sticks, and how light the part is.
  armour: { coat: 1, tone: 1 },
  plate2: { coat: 0.95, tone: 1, isSecond: true },
  cloth: { coat: 0.9, tone: 0.85, isCloth: true },
  suit: { coat: 0.5, tone: 0.75, isSecond: true },
  white: { coat: 1, tone: 1.5, isPale: true },
  frame: { coat: 0, tone: 0.5, isSecond: true },
  chrome: { coat: 0.35, tone: 1.15, isSteel: true },
  mirror: { coat: 0.2, tone: 1.4, isSteel: true },
  glass: { coat: 0, tone: 0.14, isSecond: true },
  // What people wear.
  skin: { coat: 0, tone: 1, is: "#9a5a4a", isSoft: true },
  lips: { coat: 0, tone: 1, is: "#83403f", isSoft: true },
  jacket: { coat: 1, tone: 1.15, isSoft: true },
  trim: { coat: 0.6, tone: 1.8, isSecond: true, isSoft: true },
  trousers: { coat: 1, tone: 1, is: "#2e2a48", isSoft: true },
  web: { coat: 0.3, tone: 1, is: "#6f6890", isSoft: true },
  holster: { coat: 0.8, tone: 0.8, is: "#332a3c", isSoft: true },
  buckle: { coat: 0.2, tone: 1.2, isSteel: true, isSoft: true },
  pack: { coat: 0.9, tone: 2, isSecond: true, isSoft: true },
  plate: { coat: 1, tone: 1.6, isSoft: true },
  glove: { coat: 0.8, tone: 0.8, is: "#2a2436", isSoft: true },
  boot: { coat: 0.9, tone: 0.8, is: "#332a3c", isSoft: true },
  sole: { coat: 0.2, tone: 0.7, is: "#17131f", isSoft: true },
  helmet: { coat: 1, tone: 1.5, isSoft: true },
  tail: { coat: 0.1, tone: 1.2, is: "#7a4a2a", isSoft: true },
  rubber: { coat: 0, tone: 0.8, is: "#1d1928", isSoft: true },
  // Faces (0.63.0): coloured point by point, so only how they take paint.
  eye: { coat: 0, tone: 1, is: "#ffffff", isSoft: true, isWet: true },
  lash: { coat: 0, tone: 1, is: "#ffffff", isSoft: true },
  brow: { coat: 0, tone: 1, is: "#ffffff", isSoft: true },
  hair: { coat: 0, tone: 1, is: "#ffffff", isSoft: true },
  teeth: { coat: 0, tone: 1, is: "#ffffff", isSoft: true },
  dark: { coat: 0, tone: 1, is: "#ffffff", isSoft: true },
  visor: { coat: 0, tone: 0.2, isSecond: true, isSoft: true, isLens: true },
};

const NOISE3 = `
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

/**
 * Power spreading out from the cockpit as a Walker wakes: how awake a point
 * is (x), and how bright the front passing over it (y). The head is last,
 * so the eyes come on once everything else has. `uWave` is how far it has
 * come; AWAKE is everywhere, and HEAD_ONLY is just the eyes, in the dark.
 */
const WAVE = `
uniform float uWave;
vec2 woken(vec3 p){
  float d = length((p - vec3(0., 8.4, 1.)) * vec3(1., 1., .6));
  float head = smoothstep(10.1, 10.6, p.y) * (1. - smoothstep(1.3, 1.9, abs(p.x)));
  if (uWave < -5.) return vec2(mix(.02, 1., head), 0.);
  d += 9. * head;
  return vec2(mix(.04, 1., 1. - smoothstep(uWave - .9, uWave, d)), exp(-pow((d - uWave + .5) / .55, 2.)));
}`;
const AWAKE = 1e3;
export const HEAD_ONLY = -10;

/** A light, dark until the power reaches it. */
function light(color, wave) {
  const m = new THREE.MeshBasicMaterial({ color });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWave = wave;
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 aP; varying vec3 vP0;"
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP0 = aP;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vP0; ${WAVE}`
      )
      .replace(
        "#include <opaque_fragment>",
        "#include <opaque_fragment>\nvec2 on0 = woken(vP0); gl_FragColor.rgb *= on0.x + on0.y;"
      );
  };
  m.customProgramCacheKey = () => "hp-light";
  return m;
}

/** One dark, matte, hand-painted part. The alpha it writes is its glow. */
function matte(role, o) {
  const R = ROLES[role] ?? ROLES.armour;
  const [first, second] = o.body;
  const body = new THREE.Color(
    o.isTinted
      ? "#ffffff"
      : R.is
        ? R.is
        : R.isPale
          ? "#b9b4d6"
          : R.isSteel
            ? "#4c4a68"
            : R.isSecond
              ? second
              : first
  ).multiplyScalar(R.tone);
  const m = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    vertexColors: !!o.isTinted,
  });
  m.name = role;
  const uniforms = {
    uAtlas: { value: o.atlas },
    uSeam: { value: wornMetal().bumpMap },
    uRust: { value: o.map ?? wornMetal().bumpMap },
    uHasRust: { value: o.map ? 1 : 0 },
    uPaint: { value: new THREE.Color(o.neon) },
    uBleed: { value: new THREE.Color(bleedOf(o.neon)) },
    uBody: { value: body },
    uFit: { value: o.fit },
    uFrom: { value: o.from },
    uCoat: { value: R.coat },
    uPower: o.power,
    uWave: o.wave,
    uCloth: { value: R.isCloth ? 1 : 0 },
    uSoft: { value: R.isCloth || R.isSoft ? 1 : 0 },
    uLens: { value: R.isLens ? 1 : 0 },
    uWind: o.wind,
  };
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec3 aP, aN, aE; varying vec3 vP0, vN0, vE;
        uniform vec2 uWind; uniform float uCloth;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vP0 = aP; vN0 = aN; vE = aE;
        // Cloth hangs from the shoulders: the hem moves most.
        float loose = uCloth * uWind.y * pow(clamp((10.4 - aP.y) / 9., 0., 1.), 1.5);
        transformed += loose * vec3(sin(uWind.x * 1.3 + aP.y * .5) * .3, 0., sin(uWind.x * 2.1 + aP.x * .9 + aP.y * .7) * .55 - .2);`
      );
    s.fragmentShader = s.fragmentShader
      // Its own colour goes in with the paint, not with the light.
      .replace("#include <color_fragment>", "")
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vP0, vN0, vE;
        uniform sampler2D uAtlas, uSeam, uRust;
        uniform vec3 uPaint, uBleed, uBody, uFrom; uniform vec4 uFit;
        uniform float uCoat, uHasRust, uPower, uSoft, uLens;
        ${NOISE3}
        ${WAVE}
        // Paint thrown along d: what it hit, sharp and as a soft halo.
        vec2 thrown(vec3 q, vec3 n, vec3 d, float isBack){
          vec3 r = normalize(cross(vec3(0.,1.,0.), d)), u = cross(d, r);
          vec2 at = vec2(dot(q, r), dot(q, u)) + .5;
          float hit = smoothstep(.02, .3, dot(n, d)) * step(0., at.x) * step(at.x, 1.) * step(0., at.y) * step(at.y, 1.);
          vec2 sharp = texture2D(uAtlas, at).rg, soft = texture2D(uAtlas, at, 4.).rg;
          return vec2(mix(sharp.r, sharp.g, isBack), mix(soft.r, soft.g, isBack)) * hit;
        }`
      )
      .replace(
        "#include <opaque_fragment>",
        `
        vec3 n0 = normalize(vN0);
        vec2 on0 = woken(vP0);
        float power = uPower * on0.x;
        vec3 q = (vP0 - uFit.xyz) * uFit.w;
        vec3 w3 = pow(abs(n0), vec3(6.)); w3 /= w3.x + w3.y + w3.z;
        vec3 s0 = q * 2.2;
        float seam = dot(w3, vec3(texture2D(uSeam, s0.zy).r, texture2D(uSeam, s0.xz).r, texture2D(uSeam, s0.xy).r));
        seam = mix(seam, .72, uSoft);
        float fine = n3(q * 210.), mid = n3(q * 46.), broad = n3(q * 9.);

        // Light: one lamp, and what falls from above.
        vec3 wn = inverseTransformDirection(normal, viewMatrix);
        float key = reflectedLight.directDiffuse.r;
        float lum = key * .92 + (.5 + .5 * wn.y) * .13;
        // Laid on with a brush: the light breaks up as it falls off.
        lum += (mid * .6 + fine * .4 - .5) * .22 * smoothstep(.02, .3, lum);

        vec3 body = uBody;
        #ifdef USE_COLOR
        body *= vColor.rgb;
        #endif
        if (uHasRust > .5) {
          vec3 r0 = q * 1.4;
          vec3 run = texture2D(uRust, r0.zy).rgb * w3.x + texture2D(uRust, r0.xz).rgb * w3.y + texture2D(uRust, r0.xy).rgb * w3.z;
          // What is left of the old paint, flaking off a deep red rust that
          // starts at the edges and runs down.
          float worn = 1. - smoothstep(0., .09 / uFit.w, min(vE.x, min(vE.y, vE.z)));
          float eaten = n3(q * vec3(17., 6., 17.)) * .62 + mid * .26 + fine * .12 + worn * .2 + (run.r - run.b) * .5;
          vec3 red = mix(vec3(.05, .012, .012), vec3(.3, .062, .018), smoothstep(.02, .3, run.r) * (.45 + .75 * fine));
          body = mix(body * .8 + .012, red, smoothstep(.62, .69, eaten));
        }
        body *= .8 + .4 * broad;
        float grey = dot(body, vec3(.3, .6, .1));
        vec3 shade = mix(body, vec3(.12, .06, .42) * (grey + .06) * 1.6, .62) * .2;
        vec3 light = mix(body * 2.1, vec3(1., .93, 1.) * (grey + .05), .3);
        vec3 col = mix(shade, body, smoothstep(.04, .62, lum));
        col = mix(col, light, smoothstep(.62, 1.1, lum));
        col *= mix(.34, 1., smoothstep(.12, .5, seam));

        // A dry brush along the edges, where the lamp reaches them.
        float px = length(fwidth(vP0)) * .7;
        float wide = max(.0046 / uFit.w, px * .8);
        float away = min(vE.x, min(vE.y, vE.z));
        float edge = 1. - smoothstep(wide * .35, wide * (.8 + mid * .9), away);
        edge *= smoothstep(.2, .55, fine * .5 + broad * .6);
        col = mix(col, light * 2.4, edge * (.1 + .9 * smoothstep(.06, .7, lum)) * .75);

        // The room glows back from behind, in the paint's deeper colour.
        vec3 v = normalize(vViewPosition);
        float rim = pow(1. - abs(dot(normal, v)), 2.6);
        col += uBleed * rim * smoothstep(.15, .9, abs(normal.x)) * (.3 + .7 * power) * .3;

        // Paint: dry and powdery, so it breaks up at its edges.
        vec2 p = max(thrown(q, n0, normalize(uFrom), 0.), thrown(q, n0, normalize(uFrom * vec3(-1., 1., -1.)), 1.));
        float tooth = fine * .55 + mid * .45;
        float on = smoothstep(.36, .62, p.x + (tooth - .5) * .42) * uCoat;
        on *= 1. - .55 * smoothstep(.6, .78, tooth) * (1. - smoothstep(.75, 1., p.y));
        vec3 wet = mix(uBleed, uPaint, smoothstep(.12, .6, p.y + (tooth - .5) * .3));
        float thin = smoothstep(.35, .75, n3(q * vec3(26., 9., 26.)) * .6 + fine * .4);
        wet = mix(wet, uBleed, (1. - thin) * .34);
        vec3 lit = wet * (.5 + .55 * min(key, 1.) + .2 * (mid - .5)) * mix(.1, 1., power);
        lit *= mix(.72, 1., smoothstep(.1, .42, seam));
        col += uBleed * p.y * uCoat * .16 * power * (1. - on);
        col = mix(col, lit, on);
        float glow = on * power;
        // A visor: lit from inside, brightest along its lower edge.
        if (uLens > .5) {
          float band = smoothstep(-.75, .35, n0.x * .8 + n0.y * .5 + .1);
          col = mix(uBleed * .55, uPaint * 1.2, band) * mix(.06, 1., power);
          col += smoothstep(.06, .02, abs(n0.x + n0.y * .35 + .32)) * uPaint * .7 * power;
          col += vec3(.5) * smoothstep(.035, .01, abs(n0.x + n0.y * .35 + .2)) * power;
          glow = .55 * power;
        }
        col += mix(uBleed, uPaint, .5) * on0.y * (.35 + .5 * seam); glow += on0.y * .5;
        gl_FragColor = vec4(col, glow);`
      );
  };
  m.customProgramCacheKey = () => "hp-paint";
  return m;
}

/**
 * Paints a built model. `kind`: walker, unit, bust or figure. `power` is
 * how strongly it glows, 0 to 1: the returned handle changes it live.
 * @returns {Paint}
 */
export function paintModel(
  root,
  {
    faction,
    neon,
    style = "splat",
    kind = "unit",
    seed = 1,
    body = [...(BODY[faction] ?? BODY.neutral)],
    from = kind === "unit" ? [-1, 0.3, 0.95] : [-0.3, 0.12, 1],
    power = 1,
  }
) {
  anchor(root);
  // Gold trim, for a Warlord.
  if (root.userData.trim) body = [body[0], root.userData.trim];
  const box = new THREE.Box3();
  const at = new THREE.Vector3();
  root.traverse((k) => {
    const P = k.isMesh && !k.userData.isLoose && k.geometry.attributes.aP;
    if (!P) return;
    for (let i = 0; i < P.count; i += 3) {
      at.fromBufferAttribute(P, i);
      if (Number.isFinite(at.x + at.y + at.z)) box.expandByPoint(at);
    }
  });
  const size = box.getSize(new THREE.Vector3());
  const mid = box.getCenter(new THREE.Vector3());
  const tall =
    kind === "walker"
      ? 15
      : kind === "figure"
        ? 7
        : Math.max(size.x, size.y, size.z) * 1.04;
  if (kind === "walker") mid.set(0, 7, 0);
  if (kind === "figure") mid.set(0, 3.4, 0);
  const fit = new THREE.Vector4(mid.x, mid.y, mid.z, 1 / tall);
  const uPower = { value: power };
  const uWave = { value: AWAKE };
  const uWind = { value: new THREE.Vector2(0, 0) };
  const o = {
    atlas: atlas(style, faction, seed, kind),
    neon,
    body,
    fit,
    from: new THREE.Vector3(...from),
    power: uPower,
    wave: uWave,
    wind: uWind,
  };
  const made = new Map();
  root.traverse((k) => {
    if (!k.isMesh) return;
    const old = k.material;
    if (made.has(old)) {
      k.material = made.get(old);
      return;
    }
    let m = old;
    if (old.name === "neon" || old.name === "hot") {
      // Lights keep how bright they were set; only the bloom is ours.
      const level = Math.min(
        1.6,
        Math.max(old.color.r, old.color.g, old.color.b) / 2.6
      );
      const c = new THREE.Color(neon);
      if (old.name === "hot") c.lerp(new THREE.Color("#ffffff"), 0.72);
      m = light(c.multiplyScalar(1.5 * level), uWave);
      m.name = old.name;
      m.userData.level = level;
    } else if (old.isMeshStandardMaterial && !old.transparent) {
      m = matte(old.name || (old.metalness > 0.9 ? "chrome" : "armour"), {
        ...o,
        map: old.map,
        isTinted: old.vertexColors,
      });
    }
    made.set(old, m);
    if (m !== old) old.dispose();
    k.material = m;
  });
  return {
    materials: [...made.values()],
    power: uPower,
    wave: uWave,
    wind: uWind,
  };
}

/** Something that only catches the light: ground, grass, a distant wreck. */
export function dull(
  color,
  side = /** @type {THREE.Side} */ (THREE.FrontSide)
) {
  const m = new THREE.MeshLambertMaterial({ color, side });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      "#include <opaque_fragment>\ngl_FragColor.a = 0.;"
    );
  };
  m.customProgramCacheKey = () => "hp-dull";
  return m;
}

/* ---------- The room ---------- */

/** What is on the wall behind a card or a face: one thing, dim. */
function wallArt(style, faction, colour, seed) {
  const W = 1024;
  const [c, x] = canvas(W);
  const rnd = dice(seed * 31 + 9);
  x.fillStyle = "#000";
  x.fillRect(0, 0, W, W);
  x.fillStyle = x.strokeStyle = colour;
  const M = W / 2;
  const put = (img, px, py, s, rot = 0) => {
    x.save();
    x.translate(px, py);
    x.rotate(rot);
    x.drawImage(img, -s / 2, -s / 2, s, s);
    x.restore();
  };
  const jit = (v) => (rnd() - 0.5) * v;
  const at = [M + 150 + jit(90), M - 150 + jit(80)];
  if (style === "lights") {
    put(
      stencil(faction, colour, 768, { weight: 0.7, wear: 2 }),
      ...at,
      420,
      jit(0.2)
    );
  } else if (faction === "quiet") {
    hand(x, rnd, at, 120, 0.2 + jit(0.3), 330);
    hand(x, rnd, [M - 210 + jit(60), M + 10 + jit(60)], 80, -0.3, 150);
  } else if (faction === "overwatch") {
    [70, 130].forEach((r) => chalkArc(x, rnd, at, r, 0, 6.3, 8, { passes: 3 }));
    chalk(x, rnd, [at[0] - 210, at[1]], [at[0] + 210, at[1]], 6, { passes: 3 });
    chalk(x, rnd, [at[0], at[1] - 210], [at[0], at[1] + 310], 6, { passes: 3 });
  } else if (faction === "brass") {
    put(
      stencil(faction, colour, 768, { weight: 1.25, wear: 2.4 }),
      ...at,
      340,
      0.06 + jit(0.2)
    );
  } else if (faction === "neutral") {
    chalkArc(x, rnd, at, 120, 0, 6.3, 12, { passes: 3 });
  } else if (style === "brush") {
    tag(
      x,
      rnd,
      [
        [M - 280, M + 30],
        [M + 30, M - 215],
        [M + 80, M - 60],
        [M + 360, M - 260],
      ],
      15,
      { drips: 1.3, length: 200 }
    );
  }
  if (style === "splat") {
    const o = [at[0] + 90 + jit(80), at[1] + 130 + jit(80)];
    throwPaint(
      x,
      rnd,
      faction === "rattlers" ? at : o,
      faction === "rattlers" ? 120 : 52,
      {
        dir: rnd() * 6.28,
      }
    );
    spray(x, rnd, [M, M], 400, { n: 300, size: 1 });
  }
  wearOff(x, rnd, W, W, 0.12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The wall and floor a Walker stands in front of. */
function hallArt(style, faction, colour, isFloor) {
  const W = 1024;
  const [c, x] = canvas(W);
  const rnd = dice(isFloor ? 77 : 41);
  x.fillStyle = "#000";
  x.fillRect(0, 0, W, W);
  x.fillStyle = x.strokeStyle = colour;
  const M = W / 2;
  const at = (px, py) => [M + (px / WALL) * W, W - (py / WALL) * W];
  if (isFloor) {
    // What ran off it, round its feet.
    if (style === "splat")
      for (let i = 0; i < 9; i++) {
        const a = rnd() * 6.28;
        const d = 18 + rnd() * 70;
        throwPaint(
          x,
          rnd,
          [M + Math.cos(a) * d, M + Math.sin(a) * d],
          6 + rnd() * 15,
          {
            dir: a,
            drips: 0,
          }
        );
      }
    else if (style === "brush")
      [-120, -40, 40, 120].forEach((p) =>
        brush(x, rnd, [M + p, M - 260], [M + p + 4, M + 300], 12, { dry: 0.7 })
      );
  } else {
    if (style === "splat") {
      throwPaint(x, rnd, at(-8.5, 11.5), 62, { dir: -0.8, reach: 0.9 });
      throwPaint(x, rnd, at(9, 6), 34, { dir: -2.4 });
      spray(x, rnd, at(0, 9), 300, { n: 500, size: 1.1 });
    } else {
      x.globalAlpha = style === "brush" ? 0.9 : 0.6;
      const art = stencil(faction, colour, 768, {
        weight: style === "brush" ? 1.2 : 0.8,
        wear: 2,
      });
      const [ax, ay] = at(0, 10);
      x.drawImage(art, ax - 210, ay - 210, 420, 420);
      x.globalAlpha = 1;
    }
  }
  wearOff(x, rnd, W, W, 0.1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A flat, matte surface: its marks are dim and don't glow. */
function surface(map, { gain, base, pool, shadow = 0.75 }) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uMap: { value: map },
      uGain: { value: gain },
      uBase: { value: new THREE.Color(base) },
      uPool: { value: new THREE.Vector4(...pool) },
      uShadow: { value: shadow },
    });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = uv;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vAt; uniform sampler2D uMap; uniform float uGain, uShadow; uniform vec3 uBase; uniform vec4 uPool; ${NOISE3}`
      )
      .replace(
        "#include <opaque_fragment>",
        `float lit = clamp(reflectedLight.directDiffuse.r * 1.6, 0., 1.);
        float d = length((vAt - uPool.xy) * vec2(1., uPool.w)) / uPool.z;
        float pool = exp(-d * d * 1.6);
        float grain = n3(vec3(vAt * 900., 1.)) * .5 + n3(vec3(vAt * 240., 4.)) * .5;
        vec3 col = uBase * pool * (.55 + .9 * grain) * mix(1. - uShadow, 1., lit);
        col += texture2D(uMap, vAt).rgb * uGain * (.5 + .7 * grain) * mix(1. - uShadow * .6, 1., lit);
        gl_FragColor = vec4(col, 0.);`
      );
  };
  m.customProgramCacheKey = () => "hp-surface";
  return m;
}

/** How big the wall is, in the model's own units. */
const WALL = 46;

/** Puts a wall and a floor behind a Walker. Returns them to be disposed. */
export function buildHall(scene, { style, faction, neon, isArena = false }) {
  const deep = bleedOf(neon);
  const dim = new THREE.Color(deep).lerp(new THREE.Color("#3a2c70"), 0.55);
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(WALL, WALL),
    surface(hallArt(style, faction, deep, false), {
      gain: isArena ? 0.035 : 0.045,
      base: dim.clone().multiplyScalar(0.035),
      pool: [0.5, 0.2, 0.24, 0.9],
    })
  );
  // Its foot is on the floor: nothing shows below.
  wall.position.set(0, WALL / 2, -13);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    surface(hallArt(style, faction, deep, true), {
      gain: 0.22,
      base: dim.clone().multiplyScalar(0.2),
      pool: [0.5, 0.5, 0.13, 1],
      shadow: 0.94,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.01;
  wall.receiveShadow = floor.receiveShadow = true;
  scene.add(wall, floor);
  return [wall, floor];
}

/** The one lamp: up, to the left of whoever looks, a little in front. */
export function addLamp(
  scene,
  mid,
  size,
  view,
  { up = 0.85, side = -0.75, front = 0.75, mapSize = 2048 } = {}
) {
  const right = new THREE.Vector3()
    .crossVectors(new THREE.Vector3(0, 1, 0), view)
    .normalize();
  const l = new THREE.DirectionalLight(0xffffff, Math.PI);
  l.position
    .copy(mid)
    .addScaledVector(right, side * size)
    .addScaledVector(new THREE.Vector3(0, 1, 0), up * size)
    .addScaledVector(view, front * size);
  l.target.position.copy(mid);
  l.castShadow = true;
  const q = l.shadow.camera;
  q.left = q.bottom = -size * 0.7;
  q.right = q.top = size * 0.7;
  q.near = 0.1;
  q.far = size * 4;
  l.shadow.mapSize.set(mapSize, mapSize);
  l.shadow.normalBias = size * 0.0022;
  l.shadow.bias = -0.0004;
  l.shadow.radius = 2.5;
  scene.add(l, l.target);
  return l;
}

/* ---------- Drawing it ---------- */

const NOISE2 = `
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }`;

/**
 * Draws a scene with the glow. `unit` is how many pixels one hundredth of
 * the picture's design height is, so a glow is the same size at any
 * resolution.
 */
export function makePainter(renderer, { isAlpha = false } = {}) {
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const target = (o) =>
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, ...o });
  const A = target({ samples: 4 });
  A.depthTexture = new THREE.DepthTexture(1, 1);
  const [n1, n2, w1, w2] = [0, 1, 2, 3].map(() => target());
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(quad);
  const shader = (fragmentShader, uniforms) =>
    new THREE.ShaderMaterial({
      vertexShader:
        "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `varying vec2 vUv; ${NOISE2} ${fragmentShader}`,
      uniforms: Object.fromEntries(
        Object.entries(uniforms).map(([k, value]) => [k, { value }])
      ),
      depthTest: false,
      depthWrite: false,
    });
  const blur = shader(
    `uniform sampler2D t; uniform vec2 d; uniform float isFirst;
    void main(){ vec3 s=vec3(0.); float w=0.;
      for(int i=-8;i<=8;i++){ float g=exp(-float(i*i)/22.); vec4 q=texture2D(t,vUv+d*float(i));
        s+=min(q.rgb, vec3(3.))*mix(1., min(q.a, 1.), isFirst)*g; w+=g; }
      gl_FragColor=vec4(s/w,1.); }`,
    { t: null, d: new THREE.Vector2(), isFirst: 0 }
  );
  const finish = shader(
    `uniform sampler2D tA, tN, tW, tD; uniform vec3 halo; uniform vec2 px; uniform float unit, near, far, ao, isAlpha, glow, expose;
    float z(vec2 uv){ float d=texture2D(tD,uv).x; return near*far/(far-d*(far-near)); }
    vec3 deepen(vec3 b, float k){ float m=max(b.r,max(b.g,b.b)), w=min(b.r,min(b.g,b.b)); return mix(b, mix(halo*m, vec3(m)*vec3(.55,.45,1.), smoothstep(.35,.8,w/max(m,.001))), k); }
    void main(){
      vec2 p = vUv*px/unit;
      vec4 a = texture2D(tA, vUv); a.a = clamp(a.a, 0., 1.);
      vec3 col = a.rgb;
      // Corners and crevices hold the dark.
      float z0 = z(vUv), dark = 0.; float turn = h1(vUv*px)*6.28;
      for(int i=0;i<10;i++){ float f=(float(i)+.5)/10., an=float(i)*2.4+turn; float dz=z0-z(vUv+vec2(cos(an),sin(an))*sqrt(f)*13.*unit/px);
        dark += smoothstep(ao*.02, ao*.25, dz)*(1.-smoothstep(ao*1.2, ao*3., dz)); }
      col *= 1.-.85*smoothstep(.2,.95,dark/10.)*(1.-a.a);
      // Paint dust close in, a soft glow further out.
      vec2 q = vUv+(vec2(vn(p*.12),vn(p*.12+30.))-.5)*7.*unit/px;
      float dust = .35+1.3*smoothstep(.35,.8, vn(p*.55)*.55+h1(floor(p*1.3))*.45);
      vec3 b = deepen(texture2D(tN,q).rgb,.6)*.75*dust*(1.-.6*a.a);
      vec3 g = deepen(texture2D(tW,vUv).rgb,.9)*.62;
      col += (b+g)*glow;
      col = 1.-exp(-col*expose);
      // A dry, chalky surface.
      col *= .93+.14*vn(p*.9);
            col = mix(col*12.92, 1.055*pow(col, vec3(1./2.4))-.055, step(.0031308, col));
      // On nothing: whatever was drawn is solid, and its glow is light.
        float al = 1.;
        if(isAlpha>.5){ float solid=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i%2,i/2)-.5; solid+=step(texture2D(tD,vUv+o/px).x,.99999)*.25; } al=clamp(max(solid, max(col.r,max(col.g,col.b))),0.,1.); }
        gl_FragColor = vec4(col+(h1(vUv*px+.5)-.5)/170.*step(.5,al), al);
    }`,
    {
      tA: A.texture,
      tN: n2.texture,
      tW: w2.texture,
      tD: A.depthTexture,
      halo: new THREE.Color(),
      px: new THREE.Vector2(),
      unit: 1,
      near: 0.1,
      far: 100,
      ao: 1,
      glow: 1,
      expose: 1.5,
      isAlpha: isAlpha ? 1 : 0,
    }
  );
  let [w, h] = [1, 1];
  const run = (material, to) => {
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(stage, cam);
  };
  const soften = (from, a, b, sigma, isFirst) => {
    const step = sigma / 3.3;
    blur.uniforms.isFirst.value = isFirst;
    blur.uniforms.t.value = from.texture;
    blur.uniforms.d.value.set(step / w, 0);
    run(blur, a);
    blur.uniforms.isFirst.value = 0;
    blur.uniforms.t.value = a.texture;
    blur.uniforms.d.value.set(0, step / h);
    run(blur, b);
  };
  return {
    /** Readies a scene's shaders, off the main thread where it can. */
    async warm(scene, camera) {
      renderer.setRenderTarget(A);
      await renderer.compileAsync(scene, camera);
    },
    /** In device pixels. */
    setSize(width, height) {
      [w, h] = [
        Math.max(1, Math.round(width)),
        Math.max(1, Math.round(height)),
      ];
      A.setSize(w, h);
      for (const t of [n1, n2]) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
      for (const t of [w1, w2]) t.setSize(Math.ceil(w / 8), Math.ceil(h / 8));
      finish.uniforms.px.value.set(w, h);
    },
    render(scene, camera, { neon, unit, depth = 1, glow = 1, expose = 1.5 }) {
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(A);
      renderer.clear();
      renderer.render(scene, camera);
      soften(A, n1, n2, 5 * unit, 1);
      soften(n2, w1, w2, 34 * unit, 0);
      const u = finish.uniforms;
      u.halo.value.set(bleedOf(neon));
      u.unit.value = unit;
      u.near.value = camera.near;
      u.far.value = camera.far;
      u.ao.value = depth;
      u.glow.value = glow;
      u.expose.value = expose;
      run(finish, null);
    },
    dispose() {
      A.depthTexture.dispose();
      [A, n1, n2, w1, w2].forEach((t) => t.dispose());
      blur.dispose();
      finish.dispose();
      quad.geometry.dispose();
    },
  };
}

const DESIGN = {
  card: 600,
  face: 600,
  icon: 620,
  title: 1500,
  arena: 1200,
  stage: 1120,
};

/** Finishes a still from the photo studio: paints it, lights it, draws it. */
export function paintOver(
  st,
  {
    kind,
    faction,
    neon,
    style = "splat",
    body,
    seed = 1,
    models,
    power = 1,
    focus = null,
    lamp = null,
  }
) {
  const { s, c, r } = st;
  const isClose = kind === "card" || kind === "face";
  const box = new THREE.Box3();
  models.forEach((g) => {
    const isFigure = g.userData.kind === "figure";
    paintModel(g, {
      faction,
      neon,
      style,
      seed,
      power,
      ...(body ? { body } : {}),
      kind:
        kind === "card"
          ? "unit"
          : kind === "face"
            ? "bust"
            : isFigure
              ? "figure"
              : "walker",
    });
    g.updateMatrixWorld(true);
    g.traverse((k) => {
      if (!k.isMesh) return;
      k.castShadow = k.receiveShadow = true;
      const b = new THREE.Box3().setFromObject(k);
      if (Number.isFinite(b.min.length() + b.max.length())) box.union(b);
    });
  });
  // `focus`: only this much of it is in the picture, so light just that.
  const mid = focus
    ? new THREE.Vector3(...focus.at)
    : box.getCenter(new THREE.Vector3());
  const size = focus?.size ?? box.getSize(new THREE.Vector3()).length();
  const view = c.position.clone().sub(mid).normalize();
  addLamp(
    s,
    mid,
    size,
    view,
    lamp ?? (isClose ? {} : { up: 0.7, front: 0.95 })
  );
  if (isClose) {
    const dir = c.getWorldDirection(new THREE.Vector3());
    const far = c.position.distanceTo(mid) + size * 0.8;
    const tall = 2 * Math.tan((c.fov * Math.PI) / 360) * far * 1.5;
    const deep = bleedOf(neon);
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(tall, tall),
      surface(wallArt(style, faction, deep, seed), {
        gain: 0.07,
        base: new THREE.Color(deep)
          .lerp(new THREE.Color("#3a2c70"), 0.5)
          .multiplyScalar(0.06),
        pool: [0.5, 0.46, 0.3, 1],
        shadow: 0.3,
      })
    );
    wall.position.copy(c.position).addScaledVector(dir, far);
    wall.quaternion.copy(c.quaternion);
    s.add(wall);
  } else buildHall(s, { style, faction, neon, isArena: kind === "arena" });
  c.near = Math.max(0.1, c.position.distanceTo(mid) - size * 1.5);
  c.far = c.position.distanceTo(mid) + size * 3;
  c.updateProjectionMatrix();
  const painter = makePainter(r);
  const px = r.getDrawingBufferSize(new THREE.Vector2());
  painter.setSize(px.x, px.y);
  painter.render(s, c, {
    neon,
    unit: px.y / DESIGN[kind],
    depth: size * 0.05,
    glow: 0.15 + 0.85 * power,
    expose: kind === "card" ? 1.9 : 1.5,
  });
  painter.dispose();
  return st;
}
