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
const url =
  process.env.ROOM_URL ?? "http://localhost:3472/tattletale/inside?seed=5";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal", "--enable-gpu"],
});
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__inside, null, { timeout: 90000 });
const [W, H] = [800, 600];
const rows = await page.evaluate(
  ([w, h]) => {
    const { stage, booth, play } = window.__inside;
    const { gl, scene, look, things, room } = stage;
    // Nothing else is drawn from now on: this is all one long frame.
    const camera = booth.camera.clone();
    camera.fov = 38;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const target = (n, m) => {
      const t = booth.look.clone();
      t.isXRRenderTarget = true; // as the game's asScreen has it
      t.setSize(n, m);
      return t;
    };
    const [big, tiny] = [target(w, h), target(64, 64)];
    /** Gran's photo of whatever is there. */
    const snap = ({ x, y, z }, as, t = big) => {
      const from = room.spies.reduce((a, b) =>
        Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b
      );
      camera.position.set(from.x, from.y, from.z);
      camera.lookAt(x, y + 0.15, z);
      camera.updateMatrixWorld();
      look.draw(gl, scene, camera, t, { as, focus: 2 });
      const out = new Uint8Array(t.width * t.height * 4);
      gl.readRenderTargetPixels(t, 0, 0, t.width, t.height, out);
      return out;
    };
    /** Takes a thing away, and brings a new one the way a player comes. */
    const swap = (key) => {
      const old = things.all.get(key);
      const at = old.root.position.clone();
      const turn = old.root.rotation.y;
      things.group.remove(old.root);
      old.dispose();
      things.all.delete(key);
      things.sync(play.seen.things, null);
      const { root } = things.all.get(key);
      // By way of the middle of the floor, drawn there, as in a real round.
      root.position.set(2.9, 0, 1.9);
      root.rotation.y = turn + 2;
      snap(root.position, "count", tiny);
      root.position.copy(at);
      root.rotation.y = turn;
    };
    // You are not one of them, and would be in the way of some.
    stage.ghost.visible = false;
    stage.hidePin();
    look.open(new Set());
    let shown = false;
    const b64 = (a) => {
      let s = "";
      for (let i = 0; i < a.length; i += 32768)
        s += String.fromCharCode(...a.subarray(i, i + 32768));
      return btoa(s);
    };
    const theirs = play.seen.things.filter((t) => t.key !== stage.key);
    return theirs.map(({ key, kind }) => {
      const at = things.all.get(key).root.position.clone();
      const before = ["count", "photo"].map((as) => snap(at, as));
      const again = snap(at, "photo");
      swap(key);
      const after = ["count", "photo"].map((as) => snap(at, as));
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
      const { root } = things.all.get(key);
      root.position.x += 0.01;
      const moved = snap(at, "count");
      root.position.x -= 0.01;
      const isShown = kind === "teapot" && !shown;
      shown ||= isShown;
      return {
        name: kind,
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
