import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Recipe } from "./recipe";

/** three.js's own unpacker of pictures: one copy for every place. */
const BASIS = "/tattletale/rooms/real/basis/";

/**
 * A file of the room, by the name of its bake: they are kept for as long as a
 * year, and an old mesh under new light (or behind new rules) is a broken room.
 */
export const fileOf = (
  { base, bake }: Pick<Recipe, "base" | "bake">,
  name: string
) => `${base}${name}?v=${bake}`;

type Vec = [number, number, number];

/** What the bake wrote down about itself (scripts/tattletale-rooms/real). */
export interface RoomInfo {
  size: number;
  range: number;
  fire: number;
  grid: { lo: Vec; hi: Vec; n: Vec };
  env: { at: Vec; lo: Vec; hi: Vec };
  /** Strings of fairy lights: from x, y, z, to x, and how many on it. */
  strings: [number, number, number, number, number][];
  /** Watts of each of those. */
  fairy: number;
  cameras: Record<string, { at: Vec; to: Vec; fov: number }>;
}

export interface RoomAssets {
  info: RoomInfo;
  room: THREE.Group;
  /** Every thing there is to be, once. */
  kinds: THREE.Group;
  extras: Record<string, THREE.Group>;
  tex: Record<string, THREE.Texture>;
  light: THREE.Texture;
  /** Off the walls: red, green, blue and the fire. And then all light there is. */
  air: THREE.Data3DTexture[];
  env: THREE.WebGLRenderTarget;
  /** How light the air is where the reflections were taken. */
  open: number;
  /** Estimated bytes of pictures on the graphics card. */
  bytes: number;
}

const BRIGHTEST = 8;

function bytesOf(t: THREE.Texture): number {
  const m = (t as THREE.CompressedTexture).mipmaps;
  return m?.length
    ? m.reduce((s, x) => s + (x.data as Uint8Array).byteLength, 0)
    : 0;
}

/** Opens the reflections: cube roots of light, 32 at white. */
async function reflections(src: string): Promise<THREE.DataTexture> {
  const img = new Image();
  img.src = src;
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

/** What a volume of light says at a place: only the mean of it. */
function meanAt({ grid }: RoomInfo, half: Uint16Array, at: Vec): number {
  const [nx, ny, nz] = grid.n;
  const near = at.map((v, i) => {
    const t = ((v - grid.lo[i]) / (grid.hi[i] - grid.lo[i])) * (grid.n[i] - 1);
    return Math.max(0, Math.min(grid.n[i] - 1.001, t));
  });
  const [x, y, z] = near.map(Math.floor);
  const [fx, fy, fz] = near.map((t) => t % 1);
  let sum = 0;
  for (let k = 0; k < 8; k++) {
    const [a, b, c] = [k & 1, (k >> 1) & 1, k >> 2];
    const i =
      (Math.min(nz - 1, z + c) * ny + Math.min(ny - 1, y + b)) * nx +
      Math.min(nx - 1, x + a);
    sum +=
      THREE.DataUtils.fromHalfFloat(half[i * 4]) *
      (a ? fx : 1 - fx) *
      (b ? fy : 1 - fy) *
      (c ? fz : 1 - fz);
  }
  return sum;
}

/** Fetched while there is time, so that it is near once it is wanted. */
export const fetchRoom = (recipe: Recipe): Promise<unknown> =>
  Promise.all(
    [
      ...[
        "room.json",
        "room.glb",
        "kinds.glb",
        "env.webp",
        "probes.bin",
        ...recipe.pictures.map((n) => `${n}.ktx2`),
        ...(recipe.extras ?? []).map((n) => `${n}.glb`),
      ].map((name) => fileOf(recipe, name)),
      `${BASIS}basis_transcoder.js`,
      `${BASIS}basis_transcoder.wasm`,
    ].map((src) =>
      fetch(src)
        .then((r) => r.arrayBuffer())
        .catch(() => undefined)
    )
  );

export async function loadRoom(
  recipe: Recipe,
  renderer: THREE.WebGLRenderer,
  onProgress: (share: number) => void,
  /** Nobody wants it any more: then the card is never touched again. */
  isOff: () => boolean
): Promise<RoomAssets | null> {
  const ktx = new KTX2Loader().setTranscoderPath(BASIS).detectSupport(renderer);
  const file = (name: string) => fileOf(recipe, name);
  const { pictures, extras = [] } = recipe;
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let done = 0;
  const jobs = pictures.length + extras.length + 5;
  const step = <T>(p: Promise<T>) =>
    p.then((v) => {
      onProgress(++done / jobs);
      return v;
    });
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex: Record<string, THREE.Texture> = {};
  const more: Record<string, THREE.Group> = {};
  const [info, room, kinds, hdr, airRaw] = await Promise.all([
    step(fetch(file("room.json")).then((r) => r.json() as Promise<RoomInfo>)),
    step(gltf.loadAsync(file("room.glb"))),
    step(gltf.loadAsync(file("kinds.glb"))),
    step(reflections(file("env.webp"))),
    step(fetch(file("probes.bin")).then((r) => r.arrayBuffer())),
    ...extras.map((n) =>
      step(
        gltf.loadAsync(file(`${n}.glb`)).then((g) => {
          more[n] = g.scene;
        })
      )
    ),
    ...pictures.map((n) =>
      step(
        ktx.loadAsync(file(`${n}.ktx2`)).then((t) => {
          const flat = /^(light|atlas|cutout|kinds)/.test(n);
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
  if (isOff()) {
    for (const t of Object.values(tex)) t.dispose();
    return null;
  }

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
  const parts = [0, 1, 2, 3, 4].map((i) =>
    half.slice(i * count, (i + 1) * count)
  );
  const all = parts[4];
  // Right beside a bulb the air is far lighter than anything it stands for.
  const f = THREE.DataUtils.fromHalfFloat;
  for (let i = 0; i < count; i += 4) {
    const k = BRIGHTEST / f(all[i]);
    if (k >= 1) continue;
    for (let c = 0; c < 4; c++)
      all[i + c] = THREE.DataUtils.toHalfFloat(f(all[i + c]) * k);
  }
  const air = parts.map(volume);

  hdr.mapping = THREE.EquirectangularReflectionMapping;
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
    kinds: kinds.scene,
    extras: more,
    tex,
    light: tex.light,
    air,
    env,
    open: meanAt(info, all, info.env.at),
    bytes,
  };
}
