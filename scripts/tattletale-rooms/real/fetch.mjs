// Downloads what sources.json lists from Poly Haven (all CC0) into WORK/dl,
// each in a folder of its own, checked against the md5 Poly Haven gives.
//   ROOM_WORK=... node fetch.mjs
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const WORK = process.env.ROOM_WORK;
// ROOM: another place's folder beside this one.
if (!WORK) throw new Error("Set ROOM_WORK to a folder outside the repo");
const ROOT = path.join(WORK, "dl");
const HEAD = { "User-Agent": "generic-client" };
const { models, kinds, surfaces } = JSON.parse(
  fs.readFileSync(
    path.join(
      import.meta.dirname,
      "..",
      process.env.ROOM ?? "real",
      "sources.json"
    )
  )
);

async function get(url, file, md5) {
  if (fs.existsSync(file)) return;
  if (new URL(url).hostname !== "dl.polyhaven.org")
    throw new Error(`Not Poly Haven: ${url}`);
  const r = await fetch(url, { headers: HEAD });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const b = Buffer.from(await r.arrayBuffer());
  if (md5 && crypto.createHash("md5").update(b).digest("hex") !== md5)
    throw new Error(`Wrong md5: ${url}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, b);
}
const about = async (id) =>
  (
    await fetch(`https://api.polyhaven.com/files/${id}`, { headers: HEAD })
  ).json();

async function model(id, m) {
  const dir = path.join(ROOT, "m", id);
  const j = await about(id);
  const g = j.gltf["1k"].gltf;
  await get(g.url, path.join(dir, `${id}.gltf`), g.md5);
  for (const [k, v] of Object.entries(g.include)) {
    const p = path.normalize(k);
    if (p.startsWith("..") || path.isAbsolute(p)) throw new Error(`Path: ${k}`);
    await get(v.url, path.join(dir, p), v.md5);
  }
  // Leaves and fringe: what is see-through is a picture of its own.
  const wanted = Object.values(m.cutout ?? {});
  const find = (o) => {
    for (const v of Object.values(o ?? {})) {
      if (typeof v !== "object" || v === null) continue;
      const name = v.url
        ?.split("/")
        .pop()
        .replace(/_1k(?=\.)/, "");
      if (name && wanted.includes(name) && v.url.includes("/1k/")) return v;
      const f = find(v);
      if (f) return f;
    }
  };
  for (const w of wanted) {
    const file = path.join(dir, "textures", w);
    if (fs.existsSync(file)) continue;
    const v = find(j);
    if (!v) throw new Error(`No picture ${w} for ${id}`);
    await get(v.url, file, v.md5);
  }
}

async function surface({ from }) {
  const j = await about(from);
  for (const [map, name] of [
    ["Diffuse", "diff"],
    ["nor_gl", "nor"],
    ["Rough", "rough"],
    ["AO", "ao"],
  ]) {
    const v = j[map]?.["1k"]?.jpg ?? j[map]?.["1k"]?.png;
    if (v)
      await get(
        v.url,
        path.join(ROOT, "t", from, name + path.extname(v.url)),
        v.md5
      );
  }
}

const jobs = [
  ...Object.entries({ ...kinds, ...models }).map(([id, m]) => [
    id,
    () => model(id, m),
  ]),
  ...Object.values(surfaces).map((s) => [s.from, () => surface(s)]),
];
await Promise.all(
  [...Array(4)].map(async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      await j[1]();
      console.log("ok", j[0]);
    }
  })
);
