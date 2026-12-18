// The look (0.66.0, replacing the blacklight paint): white ceramic over a
// dark frame, smoked glass and thin seams of light, reflecting an open sky,
// one lamp and its soft shadow, and a glow that only the lights give off.
// Used for every rendered picture and live in the game, so it has to be
// cheap: one pass for the scene, four small ones for the glow, one to finish.
import * as THREE from "three";
import { dice } from "./marks.js";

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
/** A light's halo: since 0.66.0, its own clean colour. */
export const bleedOf = (neon) => glowOf(neon);

/**
 * The ceramic each side's machines are made of: panels and second plates.
 * Pale everywhere (0.66.0); the side shows in its light, not its paint.
 */
export const BODY = {
  brass: ["#f2f1ee", "#3d3f44"],
  rattlers: ["#f0f1f2", "#3a3d43"],
  quiet: ["#eff0f3", "#383b44"],
  overwatch: ["#f0f2f4", "#383e46"],
  neutral: ["#f0f1f2", "#3a3f47"],
};

const canvas = (w, h = w) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};

/* ---------- Readying a machine ---------- */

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

/* ---------- The finish (0.66.0: white ceramic, smoked glass, light) ---------- */

/**
 * How each part is finished: its colour (`c`, or the body's first or second
 * tone), how rough and how metal it is, and whether panel lines are cut in.
 */
const FINISH = {
  armour: { body: 0, rough: 0.24, metal: 0, coat: 0.8, lines: 1 },
  plate2: { body: 1, rough: 0.34, metal: 0.05, coat: 0.4, lines: 1 },
  cloth: { c: "#d9dde2", rough: 0.75, metal: 0 },
  suit: { c: "#2b3038", rough: 0.55, metal: 0.1 },
  white: { c: "#f3f4f5", rough: 0.32, metal: 0, coat: 0.5, lines: 1 },
  frame: { c: "#2a2e35", rough: 0.36, metal: 0.7 },
  chrome: { c: "#b8bec7", rough: 0.24, metal: 1 },
  mirror: { c: "#e3e7ec", rough: 0.08, metal: 1 },
  glass: { c: "#07090d", rough: 0.04, metal: 0.4, coat: 1 },
  // What people wear: flight suits, not paint.
  jacket: { c: "#e9ebee", rough: 0.5, metal: 0 },
  trim: { c: "#9aa1ab", rough: 0.42, metal: 0.2 },
  trousers: { c: "#2a2f37", rough: 0.6, metal: 0 },
  web: { c: "#5d6470", rough: 0.6, metal: 0 },
  holster: { c: "#23272e", rough: 0.5, metal: 0 },
  buckle: { c: "#c3c8cf", rough: 0.25, metal: 1 },
  pack: { c: "#c9cdd3", rough: 0.4, metal: 0.1 },
  plate: { c: "#eef0f2", rough: 0.3, metal: 0, coat: 0.5 },
  glove: { c: "#1d2026", rough: 0.55, metal: 0 },
  boot: { c: "#22262c", rough: 0.5, metal: 0 },
  sole: { c: "#111317", rough: 0.7, metal: 0 },
  helmet: { c: "#f1f2f4", rough: 0.26, metal: 0, coat: 0.8 },
  tail: { c: "#6b4a33", rough: 0.6, metal: 0 },
  rubber: { c: "#16181c", rough: 0.8, metal: 0 },
  // Hair (0.67.0): its own colour, set where it is built.
  hair: { rough: 0.6, metal: 0, own: 1 },
  skin: { c: "#b98068", rough: 0.6, metal: 0 },
  lips: { c: "#9a5552", rough: 0.5, metal: 0 },
  visor: { c: "#0a0d12", rough: 0.05, metal: 0.3, coat: 1, lens: 1 },
};
/** Faces (0.63.0) are coloured point by point: only how they take light. */
const TINTED = { rough: 0.55, metal: 0 };

/** Each side's light, as the look guide has it. Older paints map onto it. */
export const GLOW = {
  "#e4ff1a": "#f2c14e",
  "#ff2e9f": "#ff4d3d",
  "#ff3b1f": "#ff4d3d",
  "#9b5cff": "#9b7bff",
  "#12e2ff": "#3fd8ff",
  "#e8eeff": "#eef3ff",
};
export const glowOf = (neon) => GLOW[String(neon).toLowerCase()] ?? neon;

/** The panel lines cut into the ceramic: red is a groove, green a lit seam. */
let linesMap = null;
function panelLines() {
  if (linesMap) return linesMap;
  const N = 1024;
  const [c, x] = canvas(N);
  const rnd = dice(5);
  x.fillStyle = "#000";
  x.fillRect(0, 0, N, N);
  const cut = (px, py, w, t, d) => {
    if (d > 0 && rnd() < 0.8) {
      const k = 0.32 + rnd() * 0.36;
      if (w > t) {
        cut(px, py, w * k, t, d - 1);
        cut(px + w * k, py, w * (1 - k), t, d - 1);
      } else {
        cut(px, py, w, t * k, d - 1);
        cut(px, py + t * k, w, t * (1 - k), d - 1);
      }
      return;
    }
    x.strokeStyle = "#ff0000";
    x.lineWidth = 2;
    x.strokeRect(px, py, w, t);
    // Now and then a seam carries light along one side of a panel.
    if (rnd() < 0.22) {
      x.strokeStyle = "#ffff00";
      x.lineWidth = 3;
      x.beginPath();
      const isTop = rnd() < 0.5;
      x.moveTo(px + 6, isTop ? py : py + t);
      x.lineTo(px + w * (0.4 + rnd() * 0.5), isTop ? py : py + t);
      x.stroke();
    }
  };
  cut(0, 0, N, N, 4);
  linesMap = new THREE.CanvasTexture(c);
  linesMap.wrapS = linesMap.wrapT = THREE.RepeatWrapping;
  linesMap.anisotropy = 8;
  return linesMap;
}

/** One part, finished. The alpha it writes is its glow. */
function ceramic(role, o) {
  const R = ROLES[role] ?? ROLES.armour;
  const F = o.isTinted ? TINTED : (FINISH[role] ?? FINISH.armour);
  const colour = new THREE.Color(
    o.isTinted
      ? "#ffffff"
      : F.own
        ? o.own
        : (F.c ?? (F.body === 1 ? o.body[1] : o.body[0]))
  );
  const opts = {
    color: colour,
    roughness: F.rough,
    metalness: F.metal,
    vertexColors: !!o.isTinted,
    side: THREE.DoubleSide,
  };
  const m = F.coat
    ? new THREE.MeshPhysicalMaterial({
        ...opts,
        clearcoat: F.coat,
        clearcoatRoughness: 0.12,
      })
    : new THREE.MeshStandardMaterial(opts);
  m.name = role;
  const uniforms = {
    uLines: { value: panelLines() },
    uRust: { value: o.map ?? panelLines() },
    uHasRust: { value: o.map ? 1 : 0 },
    uPaint: { value: new THREE.Color(o.neon) },
    uFit: { value: o.fit },
    uHasLines: { value: F.lines ? 1 : 0 },
    uPower: o.power,
    uWave: o.wave,
    uCloth: { value: R.isCloth ? 1 : 0 },
    uLens: { value: F.lens ? 1 : 0 },
    uWind: o.wind,
  };
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec3 aP, aN; varying vec3 vP0, vN0;
        uniform vec2 uWind; uniform float uCloth;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vP0 = aP; vN0 = aN;
        // Cloth hangs from the shoulders: the hem moves most.
        float loose = uCloth * uWind.y * pow(clamp((10.4 - aP.y) / 9., 0., 1.), 1.5);
        transformed += loose * vec3(sin(uWind.x * 1.3 + aP.y * .5) * .3, 0., sin(uWind.x * 2.1 + aP.x * .9 + aP.y * .7) * .55 - .2);`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vP0, vN0;
        uniform sampler2D uLines, uRust;
        uniform vec3 uPaint; uniform vec4 uFit;
        uniform float uHasRust, uHasLines, uPower, uLens;
        ${WAVE}
        vec3 triplanar(sampler2D t, vec3 q, vec3 w3){
          return texture2D(t, q.zy).rgb * w3.x + texture2D(t, q.xz).rgb * w3.y + texture2D(t, q.xy).rgb * w3.z;
        }`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        vec3 n0 = normalize(vN0);
        vec2 on0 = woken(vP0);
        float power = uPower * on0.x;
        vec3 q = (vP0 - uFit.xyz) * uFit.w;
        vec3 w3 = pow(abs(n0), vec3(8.)); w3 /= w3.x + w3.y + w3.z;
        vec3 cutIn = triplanar(uLines, q * 1.6, w3) * uHasLines;
        float groove = smoothstep(.25, .8, cutIn.r);
        float seamLit = smoothstep(.3, .8, cutIn.g) * groove;
        diffuseColor.rgb *= 1. - .78 * groove;
        roughnessFactor = mix(roughnessFactor, .8, groove);
        if (uHasRust > .5) {
          // Bare and weathered: grey primer, dust from the ground up.
          vec3 r0 = q * 1.4;
          vec3 grime = triplanar(uRust, r0, w3);
          float dirt = smoothstep(.15, .55, grime.r) * (.55 + .45 * smoothstep(9., 1., vP0.y));
          diffuseColor.rgb = mix(vec3(.3, .31, .33) * (.6 + .4 * diffuseColor.g), vec3(.09, .085, .08), dirt * .75);
          roughnessFactor = mix(roughnessFactor, .9, .7 + .3 * dirt);
        }`
      )
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
        vec3 col = gl_FragColor.rgb;
        float glow = 0.;
        // Thin seams of light between the panels.
        col += uPaint * seamLit * 2.2 * power * (1. - uHasRust);
        glow += seamLit * power * (1. - uHasRust);
        // A visor: dark glass, lit from inside along its lower edge.
        if (uLens > .5) {
          float band = smoothstep(.06, .0, abs(n0.y + .12));
          col += uPaint * (.12 + 1.6 * band) * power;
          glow += (.25 + .75 * band) * power;
        }
        // Power waking: a bright front runs over it.
        col += uPaint * on0.y * (.4 + 2. * groove);
        glow += on0.y * .6;
        gl_FragColor = vec4(col, glow);`
      );
  };
  m.customProgramCacheKey = () =>
    `hp-ceramic-${F.coat ? 1 : 0}-${o.isTinted ? 1 : 0}`;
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
  neon = glowOf(neon);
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
      m = light(c.multiplyScalar(2.4 * level), uWave);
      m.name = old.name;
      m.userData.level = level;
    } else if (old.isMeshStandardMaterial && !old.transparent) {
      m = ceramic(old.name || (old.metalness > 0.9 ? "chrome" : "armour"), {
        ...o,
        map: old.map,
        own: old.color,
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

/**
 * A clean, soft backdrop (0.66.0): a slate sky that pales to a hazy
 * horizon behind the machine, and a pale floor that holds its shadow.
 * Writes no glow.
 */
function surface({ isFloor, tint, shadow = 0.7, lift = 1 }) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uTint: { value: new THREE.Color(tint) },
      uShadow: { value: shadow },
      uLift: { value: lift },
      uIsFloor: { value: isFloor ? 1 : 0 },
      uSky: { value: new THREE.Color("#0c1118") },
      uHaze: { value: new THREE.Color("#4c5866") },
      uGround: { value: new THREE.Color("#7c838b") },
    });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = uv;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vAt; uniform float uShadow, uLift, uIsFloor; uniform vec3 uTint, uSky, uHaze, uGround; ${NOISE3}`
      )
      .replace(
        "#include <opaque_fragment>",
        `float lit = clamp(reflectedLight.directDiffuse.r * 1.6, 0., 1.);
        float grain = n3(vec3(vAt * 700., 1.)) - .5;
        vec3 col;
        if (uIsFloor > .5) {
          float d = length(vAt - .5) * 2.;
          col = mix(uGround, uSky * .9, smoothstep(.04, .55, d)) * mix(1. - uShadow, 1., lit);
        } else {
          float y = vAt.y;
          col = mix(uHaze, uSky, smoothstep(.02, .7, y));
          col += uTint * .1 * exp(-pow((y - .1) / .12, 2.)) * exp(-pow((vAt.x - .5) / .3, 2.));
          col *= .7 + .45 * exp(-pow((vAt.x - .5) / .4, 2.));
        }
        col *= uLift * (1. + grain * .03);
        gl_FragColor = vec4(col, 0.);`
      );
  };
  m.customProgramCacheKey = () => "hp-room";
  return m;
}

/** How big the wall is, in the model's own units. */
const WALL = 46;

/**
 * Puts a wall and a floor behind a Walker. Returns them to be disposed.
 * `style` and `faction` are what the old painted halls took: still accepted.
 * @param {THREE.Scene} scene
 * @param {{ neon: string, isArena?: boolean, style?: string, faction?: string }} o
 */
export function buildHall(scene, { neon, isArena = false }) {
  const tint = new THREE.Color(glowOf(neon));
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(WALL, WALL),
    surface({ isFloor: false, tint, lift: isArena ? 0.8 : 1 })
  );
  // Its foot is on the floor: nothing shows below.
  wall.position.set(0, WALL / 2, -13);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    surface({ isFloor: true, tint, shadow: 0.62 })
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
  const l = new THREE.DirectionalLight(0xfff3e4, Math.PI * 1.3);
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
 * What a ceramic panel reflects (0.66.0): an open sky that pales to a
 * bright horizon over darker ground, and two soft windows of light. Made
 * once per renderer.
 */
const skies = new WeakMap();
export function skyLight(renderer) {
  if (skies.has(renderer)) return skies.get(renderer);
  const room = new THREE.Scene();
  room.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(50, 48, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader:
          "varying vec3 vW; void main(){ vW = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader: `varying vec3 vW; void main(){
          float y = vW.y;
          vec3 top = vec3(.22, .3, .44), hor = vec3(1., .98, .95), gnd = vec3(.09, .09, .085);
          vec3 c = y > 0. ? mix(hor, top, pow(y, .55)) : mix(hor * .45, gnd, pow(-y, .35));
          gl_FragColor = vec4(c, 1.); }`,
      })
    )
  );
  const pane = (w, h, at, level) => {
    const k = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(level, level, level * 0.97),
        side: THREE.DoubleSide,
      })
    );
    k.position.set(...at);
    k.lookAt(0, 0, 0);
    room.add(k);
  };
  pane(34, 14, [-22, 28, 24], 5);
  pane(6, 34, [34, 8, -24], 2.6);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  room.traverse((k) => {
    k.geometry?.dispose();
    k.material?.dispose();
  });
  skies.set(renderer, map);
  return map;
}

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
    void main(){
      vec4 a = texture2D(tA, vUv); a.a = clamp(a.a, 0., 1.);
      vec3 col = a.rgb;
      // Corners and crevices hold the dark.
      float z0 = z(vUv), dark = 0.; float turn = h1(vUv*px)*6.28;
      for(int i=0;i<10;i++){ float f=(float(i)+.5)/10., an=float(i)*2.4+turn; float dz=z0-z(vUv+vec2(cos(an),sin(an))*sqrt(f)*13.*unit/px);
        dark += smoothstep(ao*.02, ao*.25, dz)*(1.-smoothstep(ao*1.2, ao*3., dz)); }
      col *= 1.-.6*smoothstep(.2,.95,dark/10.)*(1.-a.a);
      // Light bleeds a little close in, and softly further out.
      vec3 b = texture2D(tN,vUv).rgb*.8*(1.-.5*a.a);
      vec3 g = mix(texture2D(tW,vUv).rgb, halo*dot(texture2D(tW,vUv).rgb, vec3(.33)), .25)*.6;
      col += (b+g)*glow;
      // Filmic: bright light goes white at its core, colour holds round it.
      col *= expose*.62;
      col = clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14), 0., 1.);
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
      if (!scene.environment) {
        scene.environment = skyLight(renderer);
        scene.environmentIntensity = 0.55;
      }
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
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(tall, tall),
      surface({ isFloor: false, tint: glowOf(neon), shadow: 0.3, lift: 0.9 })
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
