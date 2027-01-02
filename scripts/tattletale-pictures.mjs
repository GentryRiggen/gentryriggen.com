/**
 * Takes Tattletale's pictures from the game itself: the home-screen icons (you,
 * as a lamp), both covers, the site's menu's and the large one for the games
 * console (the title, with no words), and the picture of each house that the
 * title is chosen from.
 *
 *   npx next dev -p 3461
 *   node scripts/tattletale-pictures.mjs [icons|cover|wide|houses]
 *
 * They are cached for a long time: one that has shipped and changes needs a new
 * name (`iconVersion` in app/tattletale/page.tsx, or RETAKEN in
 * lib/game-kit/covers.ts for a cover, or `SMALL` in ui/fronts.ts).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const URL = process.env.TATTLETALE_URL ?? "http://localhost:3461/tattletale";
const only = process.argv[2];
const ICONS = "public/tattletale-icons";
const COVER = "public/game-covers/v1/tattletale-2.webp";
/** "wide" takes only this one: the small one is cached for a year. */
const WIDE = "public/game-covers/v1/wide/tattletale-2.webp";
const HOUSES = "public/tattletale-houses/v1";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal"],
});

/** The game, as large as asked, with nothing written on it. */
async function open(width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
  });
  await page.goto(URL, { waitUntil: "domcontentloaded" });
  // Her house, and its nights: that is where the canvas is.
  await page.click("[data-testid=place-house]", { timeout: 90_000 });
  await page.click("[data-testid=side-hide]");
  await page.waitForSelector("[data-testid=tattletale][data-ready=true]", {
    timeout: 90_000,
  });
  await page.addStyleTag({
    content: "main > :not(canvas), nextjs-portal { visibility: hidden }",
  });
  return page;
}

/** A picture made smaller, as the bytes of a file. */
async function shrink(page, png, width, height, type) {
  const url = await page.evaluate(
    async ([src, w, h, as]) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, w, h);
      return c.toDataURL(as, 0.86);
    },
    [png.toString("base64"), width, height, type]
  );
  return Buffer.from(url.split(",")[1], "base64");
}

if (!only || only === "icons") {
  const page = await open(512, 512);
  const shot = async (tall) => {
    await page.evaluate((tall) => {
      const g = window.__tattletale.game;
      g.start(1, 7, window.__tattletale.save().houses.gran.memory);
      g.speed = 0;
      const r = g.round;
      r.phase = "hunt";
      // You, as a lamp, against the stars in the children's room.
      const x = 6.7;
      for (const t of r.things) if (t.f === 2) t.x = 14;
      Object.assign(r.kid, { as: "lamp", fold: 0, giggle: 0 });
      Object.assign(r.kid.at, { f: 2, x, face: 1, link: null });
      r.gran.at.x = 16;
      g.look.snow.points.visible = false;
      g.eye.camera.near = 1;
      g.eye.camera.updateProjectionMatrix();
      g.watch = { x, y: 2 * 2.8 + 1.43, tall };
      g.eye.cut(g.watch);
    }, tall);
    await page.waitForTimeout(1200);
    // And lit, which in a round you never are.
    await page.evaluate(() =>
      window.__tattletale.game.look.scene.traverse((o) => {
        const up = o.material?.uniforms?.uGlowUp;
        if (up && up.value < 0.2)
          Object.defineProperty(up, "value", { get: () => 0.9, set() {} });
      })
    );
    await page.waitForTimeout(400);
    return page.screenshot();
  };
  mkdirSync(ICONS, { recursive: true });
  const near = await shot(0.64);
  // Android may cut up to a fifth off every side.
  const far = await shot(1.12);
  for (const [name, png, size] of [
    ["apple-touch-icon-v1", near, 180],
    ["icon-192-v1", near, 192],
    ["icon-512-v1", near, 512],
    ["icon-512-maskable-v1", far, 512],
  ])
    writeFileSync(
      `${ICONS}/${name}.png`,
      await shrink(page, png, size, size, "image/png")
    );
  await page.close();
}

if (!only || only === "houses") {
  const page = await open(960, 600);
  mkdirSync(HOUSES, { recursive: true });
  for (const [id, place] of [
    ["gran", "house"],
    ["boat", "boat"],
  ]) {
    await page.evaluate((place) => {
      const press = (id) =>
        document.querySelector(`[data-testid=${id}]`).click();
      press("leave");
      setTimeout(() => press(`place-${place}`), 300);
      setTimeout(() => press("side-hide"), 600);
    }, place);
    await page.waitForFunction(
      (id) => window.__tattletale.game.house.id === id,
      id
    );
    await page.evaluate(() => {
      const g = window.__tattletale.game;
      const { x0, x1, y1 } = g.eye.view;
      const tall = (x1 - x0) * (600 / 960) * 1.09;
      g.watch = { x: (x0 + x1) / 2, y: y1 / 2 - 0.55, tall };
      g.eye.cut(g.watch);
      // Small as it is, the house is all there is to see: no thoughts over it.
      g.look.cloud.group.scale.setScalar(0);
      Object.defineProperty(g.look.cloud.group, "visible", {
        get: () => false,
        set() {},
      });
    });
    await page.waitForTimeout(4000);
    await sharp(await page.screenshot())
      .resize(640, 400)
      .webp({ quality: 80 })
      .toFile(`${HOUSES}/${id}.webp`);
  }
  await page.close();
}

if (!only || only === "cover" || only === "wide") {
  const page = await open(960, 600);
  await page.evaluate(() => {
    const g = window.__tattletale.game;
    g.watch = { x: 9.1, y: 4.35, tall: 12.6 };
    g.eye.cut(g.watch);
  });
  await page.waitForTimeout(6000);
  const shot = await page.screenshot();
  await sharp(shot).resize(1440, 900).webp({ quality: 78 }).toFile(WIDE);
  if (only !== "wide")
    writeFileSync(COVER, await shrink(page, shot, 960, 600, "image/webp"));
  await page.close();
}
await browser.close();
