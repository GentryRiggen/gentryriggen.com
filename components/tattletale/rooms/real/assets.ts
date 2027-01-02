import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const BASE = "/tattletale/rooms/real/";

type Vec = [number, number, number];

/** What the bake wrote down about itself (scripts/tattletale-rooms/real). */
export interface RoomInfo {
  size: number;
  range: number;
  fire: number;
  grid: { lo: Vec; hi: Vec; n: Vec };
  env: { at: Vec; lo: Vec; hi: Vec };
  /** Every fairy light. */
  sparks: Vec[];
  cameras: Record<string, { at: Vec; to: Vec; fov: number }>;
}

export interface RoomAssets {
  info: RoomInfo;
  room: THREE.Group;
  things: THREE.Group;
  tex: Record<string, THREE.Texture>;
  light: THREE.Texture;
  /** Red, green, blue, the fire, and all of it together. */
  air: THREE.Data3DTexture[];
  env: THREE.WebGLRenderTarget;
  envSh: THREE.Vector4[];
  /** Estimated bytes of pictures on the graphics card. */
  bytes: number;
}

const PICTURES = [
  "atlas_color",
  "atlas_normal",
  "atlas_orm",
  "cutout_color",
  "floor_color",
  "floor_normal",
  "floor_orm",
  "walnut_color",
  "walnut_orm",
  "brick_color",
  "brick_normal",
  "plaster_normal",
  "carpet_normal",
  "velvet_normal",
  "linen_normal",
  "rug_color",
  "wallpaper_color",
  "books_color",
  "garden_color",
  "granny_color",
  "granny_normal",
  "light",
];

function bytesOf(t: THREE.Texture): number {
  const m = (t as THREE.CompressedTexture).mipmaps;
  return m?.length
    ? m.reduce((s, x) => s + (x.data as Uint8Array).byteLength, 0)
    : 0;
}

/** Opens the reflections: cube roots of light, 32 at white. */
async function reflections(): Promise<THREE.DataTexture> {
  const img = new Image();
  img.src = `${BASE}env.webp`;
  await img.decode();
  const c = document.createElement("canvas");
  const w = (c.width = img.width),
    h = (c.height = img.height);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, w, h).data;
  const steps = new Uint16Array(256);
  for (let i = 0; i < 256; i++)
    steps[i] = THREE.DataUtils.toHalfFloat((i / 255) ** 3 * 32);
  const one = THREE.DataUtils.toHalfFloat(1);
  const out = new Uint16Array(w * h * 4);
  for (let i = 0; i < out.length; i += 4) {
    out[i] = steps[px[i]];
    out[i + 1] = steps[px[i + 1]];
    out[i + 2] = steps[px[i + 2]];
    out[i + 3] = one;
  }
  const t = new THREE.DataTexture(
    out,
    w,
    h,
    THREE.RGBAFormat,
    THREE.HalfFloatType
  );
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.flipY = true;
  t.needsUpdate = true;
  return t;
}

/** The picture of the room, as light from each side: mean and direction. */
function gather(hdr: THREE.DataTexture): THREE.Vector4[] {
  const { data, width: w, height: h } = hdr.image;
  const half = hdr.type === THREE.HalfFloatType;
  const src = data as unknown as Uint16Array | Float32Array;
  const at = (i: number) =>
    half ? THREE.DataUtils.fromHalfFloat(src[i]) : src[i];
  const s = [0, 0, 0, 0];
  let total = 0;
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const phi = ((x + 0.5) / w - 0.5) * Math.PI * 2;
      // The first row is the top.
      const th = (0.5 - (y + 0.5) / h) * Math.PI;
      const c = Math.cos(th);
      const i = (y * w + x) * 4;
      const l = at(i) * 0.2126 + at(i + 1) * 0.7152 + at(i + 2) * 0.0722;
      const d = [Math.cos(phi) * c, Math.sin(th), Math.sin(phi) * c];
      s[0] += l * c;
      for (let k = 0; k < 3; k++) s[k + 1] += l * d[k] * c;
      total += c;
    }
  const m = s.map((v) => v / total);
  // Irradiance from the first two bands: pi * mean, and 2 pi * the first.
  return [
    new THREE.Vector4(
      Math.PI * m[0],
      2 * Math.PI * m[1],
      2 * Math.PI * m[2],
      2 * Math.PI * m[3]
    ),
  ];
}

export async function loadRoom(
  renderer: THREE.WebGLRenderer,
  onProgress: (share: number) => void
): Promise<RoomAssets> {
  const ktx = new KTX2Loader()
    .setTranscoderPath(`${BASE}basis/`)
    .detectSupport(renderer);
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let done = 0;
  const jobs = PICTURES.length + 5;
  const step = <T>(p: Promise<T>) =>
    p.then((v) => {
      onProgress(++done / jobs);
      return v;
    });
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex: Record<string, THREE.Texture> = {};
  const [info, room, things, hdr, airRaw] = await Promise.all([
    step(fetch(`${BASE}room.json`).then((r) => r.json() as Promise<RoomInfo>)),
    step(gltf.loadAsync(`${BASE}room.glb`)),
    step(gltf.loadAsync(`${BASE}things.glb`)),
    step(reflections()),
    step(fetch(`${BASE}probes.bin`).then((r) => r.arrayBuffer())),
    ...PICTURES.map((n) =>
      step(
        ktx.loadAsync(`${BASE}${n}.ktx2`).then((t) => {
          const flat = n === "light" || n.startsWith("atlas") || n === "cutout";
          t.wrapS = t.wrapT = flat
            ? THREE.ClampToEdgeWrapping
            : THREE.RepeatWrapping;
          t.anisotropy = n === "light" ? 1 : aniso;
          tex[n] = t;
        })
      )
    ),
  ]);
  ktx.dispose();

  const [nx, ny, nz] = info.grid.n;
  const count = nx * ny * nz * 4;
  const half = new Uint16Array(airRaw);
  const volume = (d: Uint16Array) => {
    const t = new THREE.Data3DTexture(
      d as unknown as Uint16Array<ArrayBuffer>,
      nx,
      ny,
      nz
    );
    t.format = THREE.RGBAFormat;
    t.type = THREE.HalfFloatType;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    return t;
  };
  const parts = [0, 1, 2, 3].map((i) => half.slice(i * count, (i + 1) * count));
  const all = new Uint16Array(count);
  const f = THREE.DataUtils.fromHalfFloat;
  for (let i = 0; i < count; i++)
    all[i] = THREE.DataUtils.toHalfFloat(
      f(parts[0][i]) * 0.2126 +
        f(parts[1][i]) * 0.7152 +
        f(parts[2][i]) * 0.0722 +
        f(parts[3][i]) * 0.55
    );
  const air = [...parts, all].map(volume);

  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const envSh = gather(hdr);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromEquirectangular(hdr);
  pm.dispose();
  hdr.dispose();

  const bytes =
    Object.values(tex).reduce((s, t) => s + bytesOf(t), 0) +
    env.width * env.height * 8 +
    air.length * count * 2;
  return {
    info,
    room: room.scene,
    things: things.scene,
    tex,
    light: tex.light,
    air,
    env,
    envSh,
    bytes,
  };
}
