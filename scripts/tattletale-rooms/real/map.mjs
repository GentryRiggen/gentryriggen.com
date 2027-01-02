// An old-looking map of the world for the globe, as WORK/tex/globe_map.png.
// The coasts are Natural Earth's (public domain), as packed by world-atlas.
//   ROOM_WORK=... node map.mjs
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const sharp = createRequire(import.meta.url)("sharp");
const WORK = process.env.ROOM_WORK;
if (!WORK) throw new Error("Set ROOM_WORK to a folder outside the repo");
const FROM = "https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-50m.json";
const SHA =
  "619477ff690c086885e45cb91707d783805561bd75ae8e437b7d4694b0204e0f";
const file = path.join(WORK, "dl/world/land-50m.json");
if (!fs.existsSync(file)) {
  const r = await fetch(FROM, { headers: { "User-Agent": "generic-client" } });
  if (!r.ok) throw new Error(`${r.status} ${FROM}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
const raw = fs.readFileSync(file);
const sha = crypto.createHash("sha256").update(raw).digest("hex");
if (sha !== SHA) throw new Error(`Wrong sha256: ${sha}`);
const topo = JSON.parse(raw);
const { scale, translate } = topo.transform;
const arcs = topo.arcs.map((a) => {
  let x = 0,
    y = 0;
  return a.map(([dx, dy]) => [
    (x += dx) * scale[0] + translate[0],
    (y += dy) * scale[1] + translate[1],
  ]);
});
const W = 2048,
  H = 1024;
const px = ([lon, lat]) =>
  `${(((lon + 180) / 360) * W).toFixed(1)} ${(((90 - lat) / 180) * H).toFixed(1)}`;
const ring = (ids) =>
  "M" +
  ids
    .flatMap((i, k) => {
      const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i];
      return k ? a.slice(1) : a;
    })
    .map(px)
    .join("L") +
  "Z";
const land = topo.objects.land.geometries
  .flatMap((g) => (g.type === "Polygon" ? [g.arcs] : g.arcs))
  .map((p) => p.map(ring).join(""))
  .join("");
const grid = [...Array(25).keys()]
  .map((i) => `M${(i * W) / 24} 0V${H}`)
  .concat([...Array(13).keys()].map((i) => `M0 ${(i * H) / 12}H${W}`))
  .join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><filter id="a" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".006 .009" numOctaves="4" seed="4"/>
<feColorMatrix values="0 0 0 0 .55  0 0 0 0 .42  0 0 0 0 .16  0 0 0 0 0  1.6 0 0 0 -.5"/></filter>
<filter id="b" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".008 .011" numOctaves="4" seed="9"/>
<feComponentTransfer><feFuncR type="linear" slope="1.5" intercept="-.1"/></feComponentTransfer>
<feColorMatrix values=".55 0 0 0 .42  -.05 .25 0 0 .36  0 0 .1 0 .16  0 0 0 0 1"/></filter>
<clipPath id="c"><path d="${land}"/></clipPath></defs>
<rect width="100%" height="100%" fill="#4f7a78"/>
<path d="${grid}" stroke="#2c4a49" stroke-width="1.4" fill="none" opacity=".55"/>
<path d="${land}" fill="none" stroke="#9db89f" stroke-width="15" stroke-linejoin="round" opacity=".45"/>
<path d="${land}" fill="none" stroke="#c9cfa8" stroke-width="7" stroke-linejoin="round" opacity=".5"/>
<g clip-path="url(#c)"><rect width="100%" height="100%" filter="url(#b)"/></g>
<path d="${land}" fill="none" stroke="#3c2a17" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M0 ${H / 2}H${W}" stroke="#8c2f22" stroke-width="3"/>
</svg>`;
await sharp(Buffer.from(svg))
  .png()
  .toFile(path.join(WORK, "tex/globe_map.png"));
console.log("globe_map.png");
