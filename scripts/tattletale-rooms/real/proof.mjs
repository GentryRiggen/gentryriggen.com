/**
 * Is a player lit exactly like the things that were always there?
 *
 *   npx next dev -p 3472 &  node scripts/tattletale-rooms/real/proof.mjs [folder for pictures]
 *
 * For every thing in the room: takes Gran's photo of it, takes it away, brings
 * in a new one the way a player comes, puts it in the same place, takes the
 * photo again, and compares them dot by dot. A dot or two may change where two
 * faces lie in each other: then whichever is drawn first wins.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import sharp from "sharp";

const out = process.argv[2];
const url = process.env.ROOM_URL ?? "http://localhost:3472/tattletale/look-a";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal", "--enable-gpu"],
});
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__room, null, { timeout: 90000 });
const [W, H] = [800, 600];
const rows = await page.evaluate(
  ([w, h]) => {
    const r = window.__room;
    r.stop();
    const b64 = (a) => {
      let s = "";
      for (let i = 0; i < a.length; i += 32768)
        s += String.fromCharCode(...a.subarray(i, i + 32768));
      return btoa(s);
    };
    return r.things.map((t, i) => {
      const before = ["count", "photo"].map((as) => r.snap(i, as, w, h));
      const again = r.snap(i, "photo", w, h);
      r.swap(i);
      const after = ["count", "photo"].map((as) => r.snap(i, as, w, h));
      const off = (a, b) => {
        let most = 0;
        let dots = 0;
        for (let k = 0; k < a.length; k += 4) {
          const d = Math.max(
            Math.abs(a[k] - b[k]),
            Math.abs(a[k + 1] - b[k + 1]),
            Math.abs(a[k + 2] - b[k + 2])
          );
          if (d) dots += 1;
          most = Math.max(most, d);
        }
        return { most, dots };
      };
      // And it must be able to see a difference: the same, a centimetre off.
      const at = r.things[i].position.clone();
      r.things[i].position.x += 0.01;
      const moved = r.snap(i, "count", w, h, at);
      r.things[i].position.x -= 0.01;
      const isShown = t.name === "teapot" && !r.shown && (r.shown = true);
      return {
        name: t.name,
        count: off(before[0], after[0]),
        photo: off(before[1], after[1]),
        twice: off(before[1], again),
        moved: off(before[0], moved),
        pictures: isShown ? [b64(before[1]), b64(after[1])] : null,
      };
    });
  },
  [W, H]
);
await browser.close();

let worst = 0;
let isBlind = false;
for (const r of rows) {
  worst = Math.max(worst, r.count.dots, r.photo.dots);
  isBlind ||= r.moved.dots < 20;
  console.log(
    `${r.name.padEnd(11)} count: ${r.count.dots} dots differ, by ${r.count.most} of 255 at most;  photo: ${r.photo.dots}, ${r.photo.most}  (twice: ${r.twice.dots}; a centimetre off: ${r.moved.dots})`
  );
  if (!r.pictures || !out) continue;
  mkdirSync(out, { recursive: true });
  const [a, b] = r.pictures.map((p) => Buffer.from(p, "base64"));
  const diff = Buffer.alloc(a.length);
  for (let i = 0; i < a.length; i++)
    diff[i] = i % 4 === 3 ? 255 : Math.min(255, Math.abs(a[i] - b[i]) * 20);
  const raw = { raw: { width: W, height: H, channels: 4 } };
  const turned = (p) => sharp(p, raw).flip().png().toBuffer();
  await sharp({
    create: { width: W * 3 + 20, height: H, channels: 3, background: "#fff" },
  })
    .composite(
      await Promise.all(
        [a, b, diff].map(async (p, i) => ({
          input: await turned(p),
          left: i * (W + 10),
          top: 0,
        }))
      )
    )
    .png()
    .toFile(`${out}/fair-light.png`);
}
console.log(
  `\n${rows.length} things; at most ${worst} of ${W * H} dots differ${isBlind ? ", BUT ONE THAT MOVED WAS NOT SEEN" : ""}.`
);
process.exitCode = worst > 3 || isBlind ? 1 : 0;
