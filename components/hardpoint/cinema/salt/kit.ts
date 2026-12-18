import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { wornMetal } from "../../hangar/models/mech.js";

/**
 * What the salt film (0.69.0) is made of: the Reset look's materials,
 * made on the device, and the tricks that keep a whole Walker to a few
 * draw calls. Model-agnostic: any Walker the models build is re-skinned
 * by what its materials are for, never by its parts.
 */

/** A repeatable random: the same film on every device. */
export function dice(seed: number): () => number {
  let s = seed % 2147483647 || 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const canvasOf = (w: number, h = w) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  if (!x) throw new Error("No 2D canvas");
  return [c, x] as const;
};

function texture(c: HTMLCanvasElement, isColour = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (isColour) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Soft blots of a tone, for ground and stone. */
function blots(
  x: CanvasRenderingContext2D,
  rnd: () => number,
  size: number,
  count: number,
  [small, big]: readonly [number, number],
  tone: (r: () => number) => string,
  [low, high]: readonly [number, number]
) {
  for (let i = 0; i < count; i++) {
    const px = rnd() * size;
    const py = rnd() * size;
    const r = small + rnd() * rnd() * (big - small);
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    const t = tone(rnd);
    g.addColorStop(0, `rgba(${t},${low + rnd() * (high - low)})`);
    g.addColorStop(1, `rgba(${t},0)`);
    x.fillStyle = g;
    // Wrapped, so the tile has no seams.
    for (const ox of [-size, 0, size])
      for (const oy of [-size, 0, size]) {
        if (px + ox + r < 0 || px + ox - r > size) continue;
        if (py + oy + r < 0 || py + oy - r > size) continue;
        x.save();
        x.translate(ox, oy);
        x.fillRect(px - r, py - r, 2 * r, 2 * r);
        x.restore();
      }
  }
}

function grain(
  x: CanvasRenderingContext2D,
  rnd: () => number,
  size: number,
  count: number,
  alpha: number
) {
  for (let i = 0; i < count; i++) {
    const v = rnd() < 0.5 ? 0 : 255;
    x.fillStyle = `rgba(${v},${v},${v},${rnd() * alpha})`;
    x.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

const made = new Map<string, THREE.Texture>();
const once = <T extends THREE.Texture>(key: string, make: () => T): T => {
  const had = made.get(key);
  if (had) return had as T;
  const t = make();
  made.set(key, t);
  return t;
};

/** The field: green under gold, mown in strips, wet in the low parts. */
export function fieldTexture(): THREE.Texture {
  return once("field", () => {
    const N = 512;
    const rnd = dice(5);
    const [c, x] = canvasOf(N);
    x.fillStyle = "#6b7a35";
    x.fillRect(0, 0, N, N);
    blots(
      x,
      rnd,
      N,
      220,
      [16, 120],
      (r) =>
        r() < 0.5 ? "176,150,62" : r() < 0.5 ? "82,108,44" : "140,128,60",
      [0.15, 0.45]
    );
    grain(x, rnd, N, 9000, 0.12);
    return texture(c);
  });
}

/**
 * Rock salt, cut: white with soft grey strata and the scallops of the old
 * cutting machines. Colour, and a height map for its bumps.
 */
export function saltTexture(): { map: THREE.Texture; bumpMap: THREE.Texture } {
  const map = once("salt", () => {
    const N = 512;
    const rnd = dice(17);
    const [c, x] = canvasOf(N);
    x.fillStyle = "#f1efea";
    x.fillRect(0, 0, N, N);
    // Strata: soft bands, a few darker.
    for (let y = 0; y < N; y += 3 + rnd() * 10) {
      const a = rnd() < 0.15 ? 0.16 + rnd() * 0.1 : rnd() * 0.06;
      x.fillStyle = `rgba(${rnd() < 0.5 ? "150,146,140" : "190,184,172"},${a})`;
      x.fillRect(0, y, N, 1 + rnd() * 5);
    }
    blots(x, rnd, N, 90, [10, 90], () => "255,255,255", [0.1, 0.35]);
    blots(x, rnd, N, 40, [8, 50], () => "170,164,154", [0.05, 0.15]);
    grain(x, rnd, N, 14000, 0.1);
    return texture(c);
  });
  const bumpMap = once("salt-bump", () => {
    const N = 512;
    const rnd = dice(19);
    const [c, x] = canvasOf(N);
    x.fillStyle = "#808080";
    x.fillRect(0, 0, N, N);
    // The cutter's scallops: arcs in rows.
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 6; col++) {
        const cx = (col + (row % 2) * 0.5) * (N / 6);
        const cy = row * (N / 8);
        const g = x.createRadialGradient(cx, cy, 4, cx, cy, N / 7);
        g.addColorStop(0, "rgba(40,40,40,.5)");
        g.addColorStop(0.85, "rgba(180,180,180,.25)");
        g.addColorStop(1, "rgba(128,128,128,0)");
        x.fillStyle = g;
        x.fillRect(cx - N / 7, cy - N / 7, (2 * N) / 7, (2 * N) / 7);
      }
    grain(x, rnd, N, 20000, 0.5);
    return texture(c, false);
  });
  return { map, bumpMap };
}

/** The keel plate: MERIDIAN and a serial, cut into pale metal. */
export function keelTexture(font: string): THREE.Texture {
  return once(`keel-${font}`, () => {
    const W = 1024;
    const H = 256;
    const [c, x] = canvasOf(W, H);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#d9dcdf");
    g.addColorStop(1, "#b9bdc2");
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    const rnd = dice(29);
    // Brushed.
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(255,255,255,${rnd() * 0.12})`;
      x.fillRect(rnd() * W, rnd() * H, 30 + rnd() * 200, 1);
    }
    x.strokeStyle = "rgba(60,64,70,.55)";
    x.lineWidth = 3;
    x.strokeRect(14, 14, W - 28, H - 28);
    x.textAlign = "center";
    x.textBaseline = "middle";
    const cut = (text: string, size: number, y: number, spacing: number) => {
      x.font = `600 ${size}px ${font}`;
      if ("letterSpacing" in x)
        (x as unknown as { letterSpacing: string }).letterSpacing =
          `${spacing}px`;
      // Engraved: a dark cut with a lit lower lip.
      x.fillStyle = "rgba(255,255,255,.7)";
      x.fillText(text, W / 2, y + 2);
      x.fillStyle = "#3a3f46";
      x.fillText(text, W / 2, y);
    };
    cut("MERIDIAN", 128, H * 0.44, 26);
    cut("WORKS  ·  FRAME 0417  ·  CORE NOT FITTED", 30, H * 0.8, 6);
    return texture(c);
  });
}

/** A soft round dot, for glints, motes and glows. */
export function dotTexture(): THREE.Texture {
  return once("dot", () => {
    const [c, x] = canvasOf(64);
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.3, "rgba(255,255,255,.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return texture(c);
  });
}

export function disposeTextures(): void {
  made.forEach((t) => t.dispose());
  made.clear();
}

/* ---------- The Reset look on any Walker ---------- */

/** How a re-skinned Walker's light and dust are driven, live. */
export interface Skin {
  /** Its eye: 0 dark glass, 1 lit. */
  eye: { value: number };
  /** Its seams: 0 dark, 1 lit. */
  seams: { value: number };
  /** Salt dust on what faces up: 0 none, 1 thick. */
  dust: { value: number };
  materials: THREE.Material[];
}

const lum = (c: THREE.Color) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;

/**
 * Dust on what faces up, in a material's own shader. A merged or
 * instanced model's normals are already the world's, near enough: these
 * stand upright and only ever turn round.
 */
function withDust(
  m: THREE.MeshStandardMaterial,
  dust: { value: number },
  tone: THREE.Color
) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uDust = dust;
    s.uniforms.uDustTone = { value: tone };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vUp;")
      .replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\nvUp = objectNormal.y;"
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vUp; uniform float uDust; uniform vec3 uDustTone;"
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float settled = smoothstep(.35, .85, vUp) * uDust;
        diffuseColor.rgb = mix(diffuseColor.rgb, uDustTone, settled * .8);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, smoothstep(.35, .85, vUp) * uDust);"
      );
  };
  m.customProgramCacheKey = () => "salt-dust";
}

interface SkinOptions {
  /** The light in its seams and eye. */
  light?: string;
  /** Pale ceramic panels, or a bare frame (its panels left off). */
  isBare?: boolean;
  /** Dust from the start. */
  dust?: number;
}

/**
 * Re-skins a built Walker in the Reset look: pale ceramic panels, a dark
 * mechanical frame, brushed light metal, smoked glass where its lights
 * are, and thin light seams. Its panels come off for a bare frame. Every
 * model the game builds names its materials armour, plate2, frame,
 * chrome, neon and hot; anything else is sorted by how dark it is.
 */
export function reskin(
  root: THREE.Object3D,
  { light = "#f4efe4", isBare = false, dust = 0 }: SkinOptions = {}
): Skin {
  const skin: Skin = {
    eye: { value: 0 },
    seams: { value: 0 },
    dust: { value: dust },
    materials: [],
  };
  const glow = new THREE.Color(light);
  const tone = new THREE.Color("#ece8e0");
  const W = wornMetal();
  const panel = (color: string, rough: number) => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.05,
      roughness: rough,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
      bumpMap: W.bumpMap,
      bumpScale: 0.35,
    });
    withDust(m, skin.dust, tone);
    return m;
  };
  const metal = (color: string, metalness: number, rough: number) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness: rough,
    });
    withDust(m, skin.dust, tone);
    return m;
  };
  const ceramic = panel("#e6e3dc", 0.38);
  const second = panel("#c9ccd0", 0.42);
  // A bare frame is clean white bone; under panels it is dark machinery.
  const frame = isBare
    ? metal("#e4e3df", 0.25, 0.4)
    : metal("#34383e", 0.7, 0.42);
  const bright = isBare ? metal("#f2f3f4", 0.6, 0.3) : metal("#b9bec5", 1, 0.3);
  const seams = new THREE.MeshBasicMaterial({ color: "#2d3238" });
  const eye = new THREE.MeshPhysicalMaterial({
    color: "#15191e",
    metalness: 0.2,
    roughness: 0.08,
    clearcoat: 1,
    emissive: glow,
    emissiveIntensity: 0,
  });
  skin.materials.push(ceramic, second, frame, bright, seams, eye);
  const off = new THREE.Color("#2d3238");
  const on = glow.clone().multiplyScalar(1.6);
  // Its seams and eye follow the handles: read every frame by the film.
  const sync = () => {
    seams.color.copy(off).lerp(on, skin.seams.value);
    eye.emissiveIntensity = 2.4 * skin.eye.value;
  };
  seams.onBeforeRender = sync;
  eye.onBeforeRender = sync;
  const drop: THREE.Object3D[] = [];
  root.traverse((k) => {
    if (!(k instanceof THREE.Mesh)) return;
    const was = (Array.isArray(k.material) ? k.material[0] : k.material) as
      THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
    const name = was?.name ?? "";
    let next: THREE.Material;
    if (name === "hot") next = eye;
    else if (name === "neon") next = seams;
    else if (was?.transparent) {
      drop.push(k);
      return;
    } else if (name === "chrome") next = bright;
    else if (name === "frame") next = frame;
    else if (name === "armour") next = ceramic;
    else if (name === "plate2") next = second;
    else {
      const l = lum(was?.color ?? new THREE.Color(0.2, 0.2, 0.2));
      next = l < 0.03 ? frame : l > 0.25 ? ceramic : second;
    }
    if (isBare && (next === ceramic || next === second || next === seams)) {
      drop.push(k);
      return;
    }
    if (isBare && next === eye) next = frame;
    k.material = next;
    k.castShadow = k.receiveShadow = true;
  });
  drop.forEach((k) => k.removeFromParent());
  return skin;
}

/* ---------- Few draw calls ---------- */

/** Drops any triangle with a corner that isn't a number (a few models have them). */
function finite(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = g.attributes.position;
  const keep: number[] = [];
  for (let t = 0; t < pos.count; t += 3) {
    let isOk = true;
    for (let k = t; k < t + 3 && isOk; k++)
      isOk = Number.isFinite(pos.getX(k) + pos.getY(k) + pos.getZ(k));
    if (isOk) keep.push(t);
  }
  if (keep.length * 3 === pos.count) return g;
  const out = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(g.attributes)) {
    const size = attr.itemSize;
    const data = new Float32Array(keep.length * 3 * size);
    keep.forEach((t, i) => {
      for (let k = 0; k < 3; k++)
        for (let c = 0; c < size; c++)
          data[(i * 3 + k) * size + c] = attr.getComponent(t + k, c);
    });
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  g.dispose();
  return out;
}

/** Only what every merged geometry needs. */
function plain(
  g: THREE.BufferGeometry,
  m: THREE.Matrix4
): THREE.BufferGeometry {
  let out = g.index ? g.toNonIndexed() : g.clone();
  // A kept box would be recomputed over NaN corners before finite() runs.
  out.boundingBox = null;
  out.boundingSphere = null;
  out.applyMatrix4(m);
  for (const name of Object.keys(out.attributes))
    if (!["position", "normal", "uv"].includes(name)) out.deleteAttribute(name);
  out = finite(out);
  if (!out.attributes.normal) out.computeVertexNormals();
  if (!out.attributes.uv)
    out.setAttribute(
      "uv",
      new THREE.BufferAttribute(
        new Float32Array(out.attributes.position.count * 2),
        2
      )
    );
  out.clearGroups();
  return out;
}

/**
 * A posed model baked into one mesh per material, in the world's frame:
 * a hundred parts drawn in a handful of calls. Its old geometry is freed.
 */
export function bake(root: THREE.Object3D): THREE.Group {
  root.updateMatrixWorld(true);
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const old: THREE.BufferGeometry[] = [];
  root.traverse((k) => {
    if (!(k instanceof THREE.Mesh) || !k.visible) return;
    let shown = true;
    for (let p: THREE.Object3D | null = k; p; p = p.parent)
      if (!p.visible) shown = false;
    if (!shown || Array.isArray(k.material)) return;
    const list = byMaterial.get(k.material) ?? [];
    list.push(plain(k.geometry, k.matrixWorld));
    byMaterial.set(k.material, list);
    old.push(k.geometry);
  });
  const out = new THREE.Group();
  byMaterial.forEach((list, material) => {
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = mesh.receiveShadow = true;
    out.add(mesh);
  });
  new Set(old).forEach((g) => g.dispose());
  return out;
}

/** A baked model, drawn at every one of `places` in one call a material. */
export function instance(
  baked: THREE.Group,
  places: readonly THREE.Matrix4[]
): THREE.Group {
  const out = new THREE.Group();
  for (const k of baked.children) {
    if (!(k instanceof THREE.Mesh)) continue;
    const many = new THREE.InstancedMesh(
      k.geometry,
      k.material as THREE.Material,
      places.length
    );
    places.forEach((m, i) => many.setMatrixAt(i, m));
    many.castShadow = many.receiveShadow = true;
    many.computeBoundingSphere();
    out.add(many);
  }
  return out;
}

/** Frees what a set made: geometry and materials, once each. */
export function disposeTree(root: THREE.Object3D): void {
  const seen = new Set<{ dispose: () => void }>();
  root.traverse((k) => {
    const mesh = k as THREE.Mesh;
    if (mesh.geometry) seen.add(mesh.geometry);
    const m = mesh.material;
    if (Array.isArray(m)) m.forEach((x) => seen.add(x));
    else if (m) seen.add(m);
  });
  seen.forEach((k) => k.dispose());
}
