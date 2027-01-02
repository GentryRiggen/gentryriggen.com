// Packs every prop's scanned textures into one shared atlas, so the whole
// room's clutter is one material. Writes WORK/tex/atlas_{color,normal,orm}.png,
// cutout_color.png (leaves, fringe) and atlas.json (where each tile is).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const sharp = createRequire(import.meta.url)("sharp");
const WORK = process.env.ROOM_WORK;
// ROOM: another place's folder beside this one.
if (!WORK) throw new Error("Set ROOM_WORK to a folder outside the repo");
const here = path.join(import.meta.dirname, "..", process.env.ROOM ?? "real");
const { models, surfaces } = JSON.parse(
  fs.readFileSync(path.join(here, "sources.json"))
);
const OUT = path.join(WORK, "tex");
const SIZE = 4096;
const TALL = 2048;
const CUT = 1024;
const GUTTER = 6; // at full size

const tiles = [];
const cuts = [];
for (const [id, m] of Object.entries(models)) {
  const dir = path.join(WORK, "dl/m", id);
  const g = JSON.parse(fs.readFileSync(path.join(dir, `${id}.gltf`)));
  const file = (t) =>
    t ? path.join(dir, g.images[g.textures[t.index].source].uri) : null;
  for (const mat of g.materials) {
    if (
      /glass|flame|chandelier_01_lamp|bulb/i.test(mat.name) ||
      m.skip?.includes(mat.name)
    )
      continue;
    const pbr = mat.pbrMetallicRoughness;
    const t = {
      id,
      name: mat.name,
      size: m.sizes?.[mat.name] ?? m.size,
      color: file(pbr.baseColorTexture),
      normal: file(mat.normalTexture),
      orm: file(pbr.metallicRoughnessTexture),
      metal: pbr.metallicFactor ?? 1,
      mul: m.mul,
      light: m.light,
      mirror: m.mirror,
    };
    if (m.cutout?.[mat.name]) {
      t.alpha = path.join(dir, "textures", m.cutout[mat.name]);
      t.size = 512;
      cuts.push(t);
    } else tiles.push(t);
  }
}
tiles.sort((a, b) => b.size - a.size);

function unmorton(n) {
  let x = 0,
    y = 0;
  for (let b = 0; b < 8; b++) {
    x |= ((n >> (2 * b)) & 1) << b;
    y |= ((n >> (2 * b + 1)) & 1) << b;
  }
  return [x, y];
}
function place(list, size, tall = size) {
  let cursor = 0;
  for (const t of list) {
    const [cx, cy] = unmorton(cursor);
    t.x = cx * 256;
    t.y = cy * 256;
    cursor += (t.size / 256) ** 2;
  }
  const full = (size * tall) / 256 ** 2;
  console.log(`${list.length} tiles, ${cursor} of ${full} cells`);
  if (cursor > full) throw new Error("The atlas is full");
}
// Placed along a Z curve, so the first half of them fill the top half exactly.
place(tiles, SIZE, TALL);
place(cuts, CUT);

async function tint(buf, t, inner) {
  const { data, info } = await sharp(buf)
    .resize(inner, inner, { kernel: "lanczos3" })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const c = info.channels;
  const out = Buffer.alloc(inner * inner * 3);
  for (let i = 0; i < inner * inner; i++) {
    const p = [
      data[i * c],
      data[i * c + (c > 2 ? 1 : 0)],
      data[i * c + (c > 2 ? 2 : 0)],
    ];
    if (t.mul) for (let k = 0; k < 3; k++) p[k] *= t.mul[k];
    if (t.light) {
      // Dye the pale upholstery and leave the dark wood alone.
      const l = (p[0] + p[1] + p[2]) / 3;
      const a = Math.min(1, Math.max(0, (l - 70) / 40));
      for (let k = 0; k < 3; k++) p[k] *= 1 + (t.light[k] - 1) * a;
    }
    for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.min(255, p[k]);
  }
  return sharp(out, { raw: { width: inner, height: inner, channels: 3 } });
}
// A mirror has to be flat: the least step in its bumps tears what it shows.
const GLASS = {
  color: [216, 217, 217],
  normal: [128, 128, 255],
  orm: [255, 46, 255],
};
async function polish(img, t, kind, inner) {
  const arm = await sharp(t.orm).resize(inner, inner).raw().toBuffer();
  const o = await img.raw().toBuffer();
  const isGlass = (i) =>
    arm[i * 3] > 215 && arm[i * 3 + 1] < 70 && arm[i * 3 + 2] > 215;
  // And a little way under its frame, or the edge would be a flight of steps.
  const more = Math.round(inner / 90);
  for (let y = 0; y < inner; y++)
    for (let x = 0; x < inner; x++) {
      let is = false;
      for (let v = -more; v <= more && !is; v++)
        for (let u = -more; u <= more && !is; u++)
          is =
            x + u >= 0 &&
            x + u < inner &&
            y + v >= 0 &&
            y + v < inner &&
            isGlass((y + v) * inner + x + u);
      if (is)
        for (let c = 0; c < 3; c++) o[(y * inner + x) * 3 + c] = GLASS[kind][c];
    }
  return sharp(o, { raw: { width: inner, height: inner, channels: 3 } });
}
const pad = (img, g) =>
  img
    .extend({ top: g, bottom: g, left: g, right: g, extendWith: "copy" })
    .png()
    .toBuffer();

async function sheet(kind, list, size, scale, file, base, tall = size) {
  const comps = [];
  for (const t of list) {
    const s = t.size * scale,
      g = Math.max(2, Math.round(GUTTER * scale * (t.size / 1024) + 1)),
      inner = s - 2 * g;
    let img;
    if (kind === "color") img = await tint(t.color, t, inner);
    else if (kind === "normal")
      img = t.normal
        ? await tint(t.normal, {}, inner)
        : sharp({
            create: {
              width: inner,
              height: inner,
              channels: 3,
              background: "#8080ff",
            },
          });
    else {
      const { data, info } = await sharp(t.orm)
        .resize(inner, inner)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const c = info.channels;
      const o = Buffer.alloc(inner * inner * 3);
      for (let i = 0; i < inner * inner; i++) {
        const isArm = /_arm_/.test(t.orm);
        o[i * 3] = isArm ? data[i * c] : 255;
        o[i * 3 + 1] = data[i * c + (c > 1 ? 1 : 0)];
        o[i * 3 + 2] = isArm && c > 2 ? data[i * c + 2] * t.metal : 0;
      }
      img = sharp(o, { raw: { width: inner, height: inner, channels: 3 } });
    }
    if (t.mirror) img = await polish(img, t, kind, inner);
    comps.push({
      input: await pad(img, g),
      left: t.x * scale,
      top: t.y * scale,
    });
    if (kind === "color")
      t.rect = [(t.x + g) / size, (t.y + g) / tall, inner / size, inner / tall];
  }
  await sharp({
    create: {
      width: size * scale,
      height: tall * scale,
      channels: 3,
      background: base,
    },
    limitInputPixels: false,
  })
    .composite(comps)
    .png({ compressionLevel: 3 })
    .toFile(path.join(OUT, file));
}
await sheet("color", tiles, SIZE, 1, "atlas_color.png", "#40352c", TALL);
await sheet("normal", tiles, SIZE, 0.5, "atlas_normal.png", "#8080ff", TALL);
await sheet("orm", tiles, SIZE, 0.5, "atlas_orm.png", "#ffb000", TALL);
await sheet("color", cuts, CUT, 1, "cutout_rgb.png", "#3a4a28");
{
  // The cutouts' alpha goes in the fourth channel.
  const comps = [];
  for (const t of cuts)
    comps.push({
      input: await sharp(t.alpha)
        .resize(t.size, t.size)
        .removeAlpha()
        .greyscale()
        .toColourspace("b-w")
        .png()
        .toBuffer(),
      left: t.x,
      top: t.y,
    });
  const a = await sharp({
    create: { width: CUT, height: CUT, channels: 3, background: "#000" },
  })
    .composite(comps)
    .greyscale()
    .toColourspace("b-w")
    .raw()
    .toBuffer();
  await sharp(path.join(OUT, "cutout_rgb.png"))
    .joinChannel(a, { raw: { width: CUT, height: CUT, channels: 1 } })
    .png()
    .toFile(path.join(OUT, "cutout_color.png"));
}
const rects = {};
for (const t of tiles) rects[t.name] = { atlas: "atlas", rect: t.rect };
for (const t of cuts) rects[t.name] = { atlas: "cutout", rect: t.rect };
fs.writeFileSync(path.join(OUT, "atlas.json"), JSON.stringify(rects, null, 1));

for (const [name, s] of Object.entries(surfaces)) {
  const src = (m) => {
    for (const e of ["jpg", "png"]) {
      const f = path.join(WORK, "dl/t", s.from, `${m}.${e}`);
      if (fs.existsSync(f)) return f;
    }
    return null;
  };
  const maps = s.maps ?? ["diff", "nor", "rough"];
  if (maps.includes("diff"))
    await (
      await tint(src("diff"), s, s.size)
    )
      .png()
      .toFile(path.join(OUT, `${name}_color.png`));
  if (maps.includes("nor"))
    await (
      await tint(src("nor"), {}, s.size)
    )
      .png()
      .toFile(path.join(OUT, `${name}_normal.png`));
  if (maps.includes("rough")) {
    const one = async (f) =>
      f
        ? sharp(f)
            .resize(s.size, s.size)
            .removeAlpha()
            .greyscale()
            .toColourspace("b-w")
            .raw()
            .toBuffer()
        : Buffer.alloc(s.size * s.size, 255);
    const [ao, ro] = [await one(src("ao")), await one(src("rough"))];
    const o = Buffer.alloc(s.size * s.size * 3);
    for (let i = 0; i < s.size * s.size; i++) {
      o[i * 3] = ao[i];
      o[i * 3 + 1] = ro[i];
    }
    await sharp(o, { raw: { width: s.size, height: s.size, channels: 3 } })
      .png()
      .toFile(path.join(OUT, `${name}_orm.png`));
  }
}
