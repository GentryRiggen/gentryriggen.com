// WORK/out and WORK/tex to public/tattletale/rooms/real: meshes with meshopt,
// pictures as KTX2. Needs ktx2-encoder, @gltf-transform/* and meshoptimizer
// installed in WORK/nodework (they are not the site's dependencies).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const WORK = process.env.ROOM_WORK;
if (!WORK) throw new Error("Set ROOM_WORK to a folder outside the repo");
// Another place: ROOM, its folder beside this one. Its pack.json says which
// pictures, { name: ["color" | "data" | "normal", size?, quality?] }, and which
// .glb files besides room and kinds.
const ROOM = process.env.ROOM ?? "real";
const sharp = createRequire(import.meta.url)("sharp");
// Their exports are for `import` only, so the import has to come from in there.
const loader = path.join(WORK, "nodework/load.mjs");
fs.writeFileSync(
  loader,
  [
    "ktx2-encoder",
    "@gltf-transform/core",
    "@gltf-transform/extensions",
    "@gltf-transform/functions",
    "meshoptimizer",
  ]
    .map((m, i) => `export * as m${i} from "${m}";`)
    .join("\n")
);
const { m0, m1, m2, m3: F, m4 } = await import(pathToFileURL(loader).href);
const { encodeToKTX2 } = m0;
const { NodeIO } = m1;
const { ALL_EXTENSIONS } = m2;
const { MeshoptEncoder, MeshoptDecoder } = m4;

const DEST = path.resolve(
  import.meta.dirname,
  "../../../public/tattletale/rooms",
  ROOM
);
const CACHE = path.join(WORK, "ktx");
fs.mkdirSync(DEST, { recursive: true });
fs.mkdirSync(CACHE, { recursive: true });
const [only, one] = process.argv.slice(2);

const imageDecoder = async (b) => {
  const { data, info } = await sharp(Buffer.from(b))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};
// Small and good enough for colour and roughness; full quality for bumps and light.
const SMALL = { isUASTC: false, qualityLevel: 190, compressionLevel: 2 };
const FINE = {
  isUASTC: true,
  needSupercompression: true,
  uastcLDRQualityLevel: 2,
  enableRDO: true,
  rdoQualityLevel: 1.0,
};
const COLOR = {
  isPerceptual: true,
  isSetKTX2SRGBTransferFunc: true,
  generateMipmap: true,
};
const DATA = {
  isPerceptual: false,
  isSetKTX2SRGBTransferFunc: false,
  generateMipmap: true,
};
// A bump as two slices, its x in the colour and its y in the alpha: a third of
// the size of the finer kind, and the shader works out the third number.
const BUMPS = { ...SMALL, ...DATA, qualityLevel: 245, isXY: true };
const own =
  ROOM === "real"
    ? null
    : JSON.parse(
        fs.readFileSync(path.join(import.meta.dirname, "..", ROOM, "pack.json"))
      );
const SORTS = {
  color: { ...SMALL, ...COLOR },
  data: { ...SMALL, ...DATA },
  normal: BUMPS,
};
const GRANS = [
  // The encoder stops at 12 megapixels a picture.
  ["atlas_color", { ...SMALL, ...COLOR, qualityLevel: 230 }],
  ["kinds_color", { ...SMALL, ...COLOR, qualityLevel: 235 }],
  ["kinds_normal", BUMPS, 2048],
  ["kinds_orm", { ...SMALL, ...DATA }, 2048],
  ["atlas_normal", BUMPS],
  ["atlas_orm", { ...SMALL, ...DATA }],
  ["cutout_color", { ...SMALL, ...COLOR }],
  ["floor_color", { ...SMALL, ...COLOR, qualityLevel: 230 }],
  ["floor_normal", BUMPS],
  ["floor_orm", { ...SMALL, ...DATA }],
  ["walnut_color", { ...SMALL, ...COLOR }],
  ["walnut_orm", { ...SMALL, ...DATA }, 512],
  ["brick_color", { ...SMALL, ...COLOR }],
  ["brick_normal", BUMPS],
  ["plaster_normal", BUMPS],
  ["carpet_normal", BUMPS],
  ["velvet_normal", BUMPS],
  ["linen_normal", BUMPS],
  ["rug_color", { ...SMALL, ...COLOR, qualityLevel: 230 }],
  ["wallpaper_color", { ...SMALL, ...COLOR }],
  ["books_color", { ...SMALL, ...COLOR }],
  ["garden_color", { ...SMALL, ...COLOR }],
  ["granny_color", { ...SMALL, ...COLOR, qualityLevel: 210 }],
  ["granny_normal", BUMPS, 512],
];
const list = own
  ? Object.entries(own.pictures).map(([name, [sort, size, q]]) => [
      name,
      {
        ...SORTS[sort],
        ...(q && { qualityLevel: q }),
      },
      size,
    ])
  : GRANS;

async function slices(png) {
  const { data, info } = await sharp(png)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  const out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    out.fill(data[i * 3], i * 4, i * 4 + 3);
    out[i * 4 + 3] = data[i * 3 + 1];
  }
  return sharp(out, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();
}

async function picture(png, name, { isXY, ...opts }) {
  if (isXY) png = await slices(png);
  const key = crypto
    .createHash("md5")
    .update(png)
    .update(JSON.stringify(opts))
    .digest("hex")
    .slice(0, 12);
  const f = path.join(CACHE, `${name}.${key}.ktx2`);
  if (!fs.existsSync(f))
    fs.writeFileSync(
      f,
      await encodeToKTX2(new Uint8Array(png), { ...opts, imageDecoder })
    );
  fs.copyFileSync(f, path.join(DEST, `${name}.ktx2`));
  console.log(name, (fs.statSync(f).size / 1024).toFixed(0), "KB");
}

if (!only || only === "tex")
  for (const [name, opts, size] of list) {
    if (one && !name.startsWith(one)) continue;
    const file = path.join(WORK, "tex", `${name}.png`);
    const png = size
      ? await sharp(file)
          .resize(size, null, { kernel: "lanczos3" })
          .png()
          .toBuffer()
      : fs.readFileSync(file);
    await picture(png, name, opts);
  }

/** The picture for reflections, as cube roots of light in an ordinary WebP. */
async function reflections() {
  const b = fs.readFileSync(path.join(WORK, "out/env.hdr"));
  const head = b.indexOf("\n\n") + 2;
  const eol = b.indexOf("\n", head);
  const [, h, , w] = b.toString("latin1", head, eol).split(" ");
  const W = Number(w),
    H = Number(h);
  const out = Buffer.alloc(W * H * 3);
  let p = eol + 1;
  const line = new Uint8Array(W * 4);
  for (let y = 0; y < H; y++) {
    p += 4; // every row says again how wide it is
    for (let c = 0; c < 4; c++)
      for (let x = 0; x < W;) {
        const n = b[p++];
        if (n > 128) line.fill(b[p++], c * W + x, c * W + (x += n - 128));
        else for (let i = 0; i < n; i++) line[c * W + x++] = b[p++];
      }
    for (let x = 0; x < W; x++) {
      const e = 2 ** (line[3 * W + x] - 136);
      for (let c = 0; c < 3; c++)
        out[(y * W + x) * 3 + c] =
          Math.cbrt(Math.min(1, (line[c * W + x] * e) / 32)) * 255 + 0.5;
    }
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 92, effort: 6, smartSubsample: true })
    .toFile(path.join(DEST, "env.webp"));
  fs.rmSync(path.join(DEST, "env.hdr"), { force: true });
  console.log("env", fs.statSync(path.join(DEST, "env.webp")).size >> 10, "KB");
}

if (!only || only === "room") {
  const meta = JSON.parse(fs.readFileSync(path.join(WORK, "out/room.json")));
  const raw = fs.readFileSync(path.join(WORK, "out/light.rgba"));
  const png = await sharp(raw, {
    raw: { width: meta.size, height: meta.size, channels: 4 },
  })
    .png()
    .toBuffer();
  await picture(png, "light", {
    ...FINE,
    ...DATA,
    generateMipmap: false,
    rdoQualityLevel: 0.4,
  });
  await reflections();
  fs.copyFileSync(
    path.join(WORK, "out/probes.bin"),
    path.join(DEST, "probes.bin")
  );
  fs.writeFileSync(path.join(DEST, "room.json"), JSON.stringify(meta));
}

if (!only || only === "room" || only === "mesh") {
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      "meshopt.encoder": MeshoptEncoder,
      "meshopt.decoder": MeshoptDecoder,
    });
  for (const n of ["room", "kinds", ...(own?.extras ?? [])]) {
    if (one && n !== one) continue;
    const doc = await io.read(path.join(WORK, "out", `${n}.glb`));
    await doc.transform(
      F.dedup({ propertyTypes: ["Accessor", "Mesh"] }),
      F.weld(),
      F.meshopt({
        encoder: MeshoptEncoder,
        level: "medium",
        quantizePosition: 15,
        quantizeNormal: 10,
        quantizeTexcoord: 14,
        quantizeColor: 8,
      })
    );
    await io.write(path.join(DEST, `${n}.glb`), doc);
    console.log(
      n,
      (fs.statSync(path.join(DEST, `${n}.glb`)).size / 1024).toFixed(0),
      "KB"
    );
  }
}
if (!only || only === "icons") {
  fs.mkdirSync(path.join(DEST, "icons"), { recursive: true });
  for (const f of fs.readdirSync(path.join(WORK, "out/icons")))
    await sharp(path.join(WORK, "out/icons", f))
      .resize(192)
      .webp({ quality: 84, effort: 6 })
      .toFile(path.join(DEST, "icons", f.replace(".png", ".webp")));
}
const total = fs
  .readdirSync(DEST, { recursive: true })
  .reduce((s, f) => s + fs.statSync(path.join(DEST, f)).size, 0);
console.log("total", (total / 1e6).toFixed(2), "MB");

// What is in them, in eight letters: the game asks for them by it, so nobody
// gets half an old room out of their browser.
const sum = crypto.createHash("sha1");
for (const f of fs.readdirSync(DEST, { recursive: true }).sort()) {
  const at = path.join(DEST, f);
  if (fs.statSync(at).isFile()) sum.update(f).update(fs.readFileSync(at));
}
fs.writeFileSync(
  path.resolve(
    import.meta.dirname,
    "../../../components/tattletale",
    own ? `inside/places/${ROOM}/bake.ts` : "rooms/real/bake.ts"
  ),
  `/** Which bake the files are of. Written by scripts/tattletale-rooms/real/pack.mjs. */
export const BAKE = "${sum.digest("hex").slice(0, 8)}";
`
);
