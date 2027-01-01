/**
 * Every picture of Floodgate on its screens, the shared menu's cover and the
 * home page's card, taken in the game itself.
 *
 *   npx next dev -p 3425        (in another terminal)
 *   node scripts/floodgate-pictures.mjs [valleys|dares|finds|cards ...]
 *
 * None named: all of them. PICTURES_TO=/some/folder puts them there instead of
 * in public/, to look at first. "dares" also writes down where in each picture
 * its signs stand (components/floodgate/ui/dareSpots.json): commit that too.
 *
 * They are cached for a year: a changed one that already shipped needs a new
 * folder (DIR in components/floodgate/ui/pictures.ts) or COVER_VERSION in
 * lib/game-kit/covers.ts.
 */
import fs from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.GAMES_URL ?? "http://localhost:3425";
const OUT = process.env.PICTURES_TO ?? "public";
const ART = `${OUT}/floodgate-art/v1`;
const SPOTS = process.env.PICTURES_TO
  ? `${OUT}/dareSpots.json`
  : "components/floodgate/ui/dareSpots.json";
const which = process.argv.slice(2);
/** Also one alone: "creek-4" is that dare's picture. */
const isOn = (what) =>
  which.length === 0 ||
  which.includes(what) ||
  (what === "dares" && which.some((w) => /^[a-z]+-\d$/.test(w)));
for (const dir of [ART, `${OUT}/game-covers/v1`, `${OUT}/home/games`])
  fs.mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal", "--ignore-gpu-blocklist"],
});

/** The game with nothing over it but the valley. */
async function stage(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => console.error("page:", e.message));
  // Somebody saving a file mustn't load the page again in the middle of it.
  let isDeaf = false;
  await page.routeWebSocket(/webpack-hmr|_next/, (ws) => {
    const to = ws.connectToServer();
    to.onMessage((m) => isDeaf || ws.send(m));
    ws.onMessage((m) => to.send(m));
  });
  await page.goto(`${BASE}/floodgate`);
  await page.waitForSelector('main[data-ready="true"]', {
    state: "attached",
    timeout: 90_000,
  });
  isDeaf = true;
  await page.addStyleTag({
    content:
      "main > :not(canvas), nextjs-portal { visibility: hidden !important }",
  });
  return page;
}

async function open(page, valley) {
  await page.evaluate((id) => window.__floodgate.open(id, "play"), valley);
  await page.waitForSelector(`main[data-valley="${valley}"][data-screen=play]`);
  await page.waitForTimeout(600);
}

async function shoot(page, file, width, height, quality = 84, wait = 1800) {
  await page.waitForTimeout(wait);
  const png = await page.screenshot();
  let pic = sharp(png).resize(width, height, { fit: "cover" });
  // Small, and beside each other: a little more light on them.
  if (width < 700) pic = pic.modulate({ brightness: 1.08, saturation: 1.06 });
  await (
    file.endsWith(".jpg")
      ? pic.jpeg({ quality, mozjpeg: true })
      : pic.webp({ quality })
  ).toFile(file);
  console.log(file);
}

/** Lets the river run, and floods a little at the end. */
const run = (page, river, flood = 0) =>
  page.evaluate(
    ([river, flood]) => {
      const e = window.__floodgate.engine();
      e.setGate(1);
      e.skip(river);
      if (flood) {
        e.setGate(2);
        e.skip(flood);
      }
    },
    [river, flood]
  );

if (isOn("valleys")) {
  const page = await stage(1200, 750);
  for (const id of ["creek", "canyon", "volcano", "beach"]) {
    await open(page, id);
    await run(page, 45);
    await page.evaluate(() => window.__floodgate.engine().lookAt(0, 2, 0.74));
    await shoot(page, `${ART}/${id}.webp`, 960, 600);
  }
  await page.close();
}

/**
 * Where each dare's picture is taken from. `far` is how much of the block is
 * in it (1: all), `round` and `up` turn the eye from where the valley has it,
 * in radians, and `runs` lets the river go that many seconds first. What the
 * dare is about has to be in the picture: the script says so if it isn't,
 * but for a sign the picture does `without`.
 */
const DARES = {
  "creek-1": { x: 15, z: 10, far: 0.24 },
  "creek-2": { x: 4, z: -14, far: 0.21, without: "want-0" },
  "creek-3": { x: 4, z: -6, far: 0.22 },
  "creek-4": { x: -39, z: 1.5, far: 0.19, up: 0.35 },
  "creek-5": { x: -28, z: -9, far: 0.36, up: 0.22 },
  "creek-6": { x: 16, z: 23.5, far: 0.16, round: -0.4, up: 0.35 },
  "canyon-1": { x: 26, z: -14, far: 0.24, up: 0.25 },
  "canyon-2": { x: -28, z: 37, far: 0.2 },
  "canyon-3": { x: 1, z: 26, far: 0.29, up: 0.2 },
  "canyon-4": { x: 3, z: 43, far: 0.24 },
  "canyon-5": { x: -6, z: -27, far: 0.23, up: 0.1 },
  "canyon-6": { x: 2, z: -8, far: 0.44 },
  "volcano-1": { x: 18, z: 6, far: 0.32 },
  "volcano-2": { x: -8, z: 14, far: 0.19 },
  "volcano-3": { x: -15, z: -15, far: 0.28 },
  "volcano-4": { x: 36, z: 27, far: 0.3 },
  "volcano-5": { x: -24, z: 1.5, far: 0.36, up: 0.2 },
  "volcano-6": { x: 12, z: 2, far: 0.58 },
  "beach-1": { x: 10, z: 8, far: 0.2 },
  "beach-2": { x: 45, z: 16, far: 0.24 },
  "beach-3": { x: 0, z: 20, far: 0.13 },
  "beach-4": { x: 10, z: 11, far: 0.21, up: 0.25 },
  "beach-5": { x: -11, z: 15, far: 0.29 },
  "beach-6": { x: 21, z: -26, far: 0.26 },
};
/** A sign this near the rim of a picture is cut off, or its stem is. */
const RIM = { side: 0.1, top: 0.3, bottom: 0.04 };

if (isOn("dares")) {
  const only = which.filter((w) => w in DARES);
  const [w, h] = [960, 600];
  const page = await stage(w, h);
  const spots = fs.existsSync(SPOTS)
    ? JSON.parse(fs.readFileSync(SPOTS, "utf8"))
    : {};
  for (const [id, at] of Object.entries(DARES)) {
    if (only.length && !only.includes(id)) continue;
    await page.evaluate((id) => window.__floodgate.openDare(id), id);
    await page.waitForSelector(
      `main[data-valley="${id.split("-")[0]}"][data-screen=dare]`
    );
    await page.waitForFunction(
      (id) => window.__floodgate.engine().session.dare?.dare.id === id,
      id
    );
    await page.evaluate((at) => {
      const e = window.__floodgate.engine();
      if (at.runs) {
        e.setGate(1);
        e.skip(at.runs);
      }
      e.director.clear();
      const to = e.eye.poseOf(at.x, at.z, at.far);
      // Nearer than a finger may bring it.
      Object.assign(to, { x: at.x, z: at.z, far: e.eye.home.far * at.far });
      to.yaw += at.round ?? 0;
      to.pitch += at.up ?? 0;
      e.eye.cut(to);
    }, at);
    await page.waitForTimeout(700);
    spots[id] = await page.evaluate(
      ([w, h]) =>
        Object.fromEntries(
          window.__floodgate.pins().map((pin) => {
            const at = window.__floodgate
              .engine()
              .screenOf(pin.x, pin.z, pin.up);
            return [pin.id, [at.x / w, at.y / h].map((n) => +n.toFixed(3))];
          })
        ),
      [w, h]
    );
    for (const [pin, [x, y]] of Object.entries(spots[id])) {
      const isIn =
        x > RIM.side && x < 1 - RIM.side && y > RIM.top && y < 1 - RIM.bottom;
      if (isIn) continue;
      delete spots[id][pin];
      if (pin !== at.without)
        console.warn(`${id}: ${pin} is not in the picture (${x}, ${y})`);
    }
    await shoot(page, `${ART}/dare-${id}.webp`, 640, 400, 74, 100);
  }
  const sorted = Object.keys(DARES).filter((id) => spots[id]);
  fs.writeFileSync(
    SPOTS,
    `${JSON.stringify(Object.fromEntries(sorted.map((id) => [id, spots[id]])), null, 2)}\n`
  );
  await page.close();
}

if (isOn("finds")) {
  const page = await stage(960, 720);
  for (const id of ["creek", "canyon", "volcano", "beach"]) {
    await open(page, id);
    const finds = await page.evaluate(() =>
      window.__floodgate.engine().session.valley.finds.map((f) => f.id)
    );
    // The submarine comes last: the water has to run on for it.
    finds.sort((a, b) => (a === "submarine") - (b === "submarine"));
    for (const find of finds) {
      await page.evaluate((id) => {
        const e = window.__floodgate.engine();
        const { find } = e.session.finds.find((f) => f.find.id === id);
        const { ground, first, water } = e.session.field;
        // A wide clean pit down to its waist, with sloping sides.
        for (let i = 0; i < ground.length; i += 1) {
          const x = ((i % 256) + 0.5) / 2 - 64;
          const z = (Math.floor(i / 256) + 0.5) / 2 - 64;
          const off = Math.hypot(x - find.x, z - find.z) - find.r * 1.7;
          const pit = find.y - find.r * 0.3 + Math.max(0, off) * 0.8;
          ground[i] = Math.min(first[i], pit);
          if (off < find.r * 2) water[i] = 0;
        }
        // Nothing fallen in over it.
        for (const t of e.session.things)
          if (
            ["palm", "pine", "signpost"].includes(t.kind) &&
            Math.hypot(t.x - find.x, t.z - find.z) < find.r * 4
          )
            t.state = "gone";
        // The submarine shows itself on the sea.
        if (id === "submarine") e.skip(9);
        e.lookAt(find.x, find.z, (find.r * 6.4) / 172);
      }, find);
      await shoot(page, `${ART}/find-${find}.webp`, 480, 360);
    }
  }
  await page.close();
}

if (isOn("cards")) {
  const page = await stage(1600, 1000);
  await open(page, "creek");
  await run(page, 50);
  await page.evaluate(() => window.__floodgate.engine().lookAt(3, 16, 0.5));
  await shoot(page, `${OUT}/game-covers/v1/floodgate.webp`, 960, 600);
  await shoot(page, `${OUT}/home/games/floodgate.jpg`, 1228, 768, 82);
  await page.close();
}

await browser.close();
