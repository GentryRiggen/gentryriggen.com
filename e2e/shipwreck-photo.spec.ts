import fs from "node:fs";
import path from "node:path";
import { test, expect, type Locator, type Page } from "@playwright/test";

/**
 * Snap a photo (1.59): the camera in the story's rail, on the movie's bar,
 * while walking and on a dive; the flash, the postcard (the 3D frame
 * without the HUD, her name, the time and a caption), the night paused
 * under it and played again on close, and the album on the title. Local
 * only (CI runs `smoke.spec.ts`).
 *
 * `SHIPWRECK_SHOTS=<dir>` also writes screenshots and the photos made.
 */

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "WebGL is only reliable in headless Chromium"
);

const SHOTS = process.env.SHIPWRECK_SHOTS ?? "";

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

/** The photo on the card, as the PNG/JPEG bytes the player would get. */
async function photoBytes(page: Page): Promise<Buffer> {
  const b64 = await page
    .getByTestId("shipwreck-photo-image")
    .evaluate(async (img: HTMLImageElement) => {
      const blob = await (await fetch(img.src)).blob();
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = "";
      for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
      return btoa(s);
    });
  return Buffer.from(b64, "base64");
}

/** The photo's size and how varied the picture part is (not one flat colour). */
async function photoLook(page: Page) {
  return page
    .getByTestId("shipwreck-photo-image")
    .evaluate((img: HTMLImageElement) => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      // The photo part (inside the 48 px border, above the text band).
      const d = ctx.getImageData(60, 60, c.width - 120, c.height - 380).data;
      let sum = 0;
      let sq = 0;
      let n = 0;
      for (let i = 0; i < d.length; i += 4 * 97) {
        const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
        sum += l;
        sq += l * l;
        n += 1;
      }
      const mean = sum / n;
      return {
        w: img.naturalWidth,
        h: img.naturalHeight,
        mean,
        sd: Math.sqrt(Math.max(0, sq / n - mean * mean)),
      };
    });
}

/** Computes her night up to `t` (software WebGL draws few frames). */
async function computeTo(page: Page, t: number) {
  await expect
    .poll(
      () =>
        page.evaluate((to) => {
          const h = window.__shipwreck!;
          const end = performance.now() + 2000;
          while (
            !h.getState!().done &&
            h.getState!().computedT < to &&
            performance.now() < end
          )
            h.pump!(200);
          return h.getState!().done || h.getState!().computedT >= to;
        }, t),
      { timeout: 300_000, intervals: [100] }
    )
    .toBe(true);
}

async function open(page: Page) {
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.startReal));
}

/** Waits for the card to hold a finished photo. */
async function cardReady(page: Page) {
  await expect(page.getByTestId("shipwreck-photo-card")).toHaveAttribute(
    "data-status",
    "ready",
    { timeout: 20_000 }
  );
}

/** Whether two boxes overlap (by more than a pixel). */
function overlaps(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
) {
  return (
    a.x + 1 < b.x + b.width &&
    b.x + 1 < a.x + a.width &&
    a.y + 1 < b.y + b.height &&
    b.y + 1 < a.y + a.height
  );
}

/** The camera is on screen and covers no other visible button. */
async function cameraClear(page: Page, camera: Locator) {
  await expect(camera).toBeVisible();
  const box = (await camera.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
  const others = await page.evaluate(() => {
    const out: { id: string; x: number; y: number; w: number; h: number }[] =
      [];
    for (const el of document.querySelectorAll<HTMLElement>(
      'button, [role="slider"]'
    )) {
      const id = el.dataset.testid ?? el.getAttribute("aria-label") ?? "";
      if (/photo|movie-touch|stage/.test(id)) continue;
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      if (r.width === 0 || st.visibility === "hidden") continue;
      if (el.closest('[aria-hidden="true"], [inert]')) continue;
      out.push({ id, x: r.x, y: r.y, w: r.width, h: r.height });
    }
    return out;
  });
  for (const o of others) {
    expect
      .soft(
        overlaps(box, { x: o.x, y: o.y, width: o.w, height: o.h }),
        `the camera covers ${o.id}`
      )
      .toBe(false);
  }
}

test("snap a photo in her story: a postcard without the HUD, kept in the album", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await open(page);
  // No photos yet: the album says how to take one.
  await page.getByTestId("shipwreck-tab-things").click();
  await expect(page.getByTestId("shipwreck-photos-open")).toContainText(
    "None yet"
  );
  await page.getByTestId("shipwreck-tab-ships").click();

  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeTo(page, 1300);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(1300);
    h.play!();
  });
  await page.waitForTimeout(500);
  await cameraClear(page, page.getByTestId("shipwreck-photo"));
  await shot(page, "story-hud");

  await page.getByTestId("shipwreck-photo").click();
  await expect(page.getByTestId("shipwreck-photo-flash")).toHaveCount(1);
  await cardReady(page);
  // The moment is frozen under the card.
  expect(
    await page.evaluate(() => window.__shipwreck!.getState!().playing)
  ).toBe(false);
  const look = await photoLook(page);
  expect(look.w).toBe(1536);
  expect(look.h).toBe(1388);
  // A real frame, not a blank one (black, white or one flat colour).
  expect(look.sd).toBeGreaterThan(4);
  await expect(page.getByTestId("shipwreck-photo-image")).toHaveAttribute(
    "alt",
    /^Titanic, \d{1,2}:\d{2} (AM|PM): .+/
  );
  await expect(page.getByTestId("shipwreck-photo-share")).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, "story-card");
  if (SHOTS)
    fs.writeFileSync(
      path.join(SHOTS, "photo-story.jpg"),
      await photoBytes(page)
    );

  // Save (headless Chromium has no share sheet): a download.
  const download = page.waitForEvent("download");
  await page.getByTestId("shipwreck-photo-share").click();
  expect((await download).suggestedFilename()).toMatch(
    /^shipwreck-titanic-\d{4}-\d{2}-\d{2}-\d{6}\.jpg$/
  );
  await expect(page.getByTestId("shipwreck-photo-said")).toHaveText("Saved!");

  // Close: the night plays on.
  await page.getByTestId("shipwreck-photo-close").click();
  await expect(page.getByTestId("shipwreck-photo-card")).toHaveCount(0);
  expect(
    await page.evaluate(() => window.__shipwreck!.getState!().playing)
  ).toBe(true);

  // The album, from the title: the photo is there, and can be deleted.
  await page.getByTestId("shipwreck-back").click();
  await page.getByTestId("shipwreck-tab-things").click();
  await expect(page.getByTestId("shipwreck-photos-open")).not.toContainText(
    "None yet"
  );
  await shot(page, "title-my-photos");
  await page.getByTestId("shipwreck-photos-open").click();
  await expect(page.getByTestId("shipwreck-album-item")).toHaveCount(1);
  await shot(page, "album");
  await page.getByTestId("shipwreck-album-item").click();
  await expect(page.getByTestId("shipwreck-album-photo")).toBeVisible();
  await page.getByTestId("shipwreck-album-delete").click();
  await expect(page.getByTestId("shipwreck-album-delete")).toHaveText(
    /Yes, delete it/
  );
  await page.getByTestId("shipwreck-album-delete").click();
  await expect(page.getByTestId("shipwreck-album-empty")).toBeVisible();
  await page.getByTestId("shipwreck-album-back").click();
  await expect(page.getByTestId("shipwreck-photos-open")).toContainText(
    "None yet"
  );
  expect(errors).toEqual([]);
});

for (const vp of [
  { name: "ipad-mini-portrait", width: 744, height: 1133 },
  { name: "phone", width: 390, height: 844 },
]) {
  test(`the movie has the camera on its bar, and the movie goes on after, ${vp.name}`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await open(page);
    await page.getByTestId("shipwreck-ship-titanic").click();
    await page.getByTestId("shipwreck-movie").click();
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().movie === true
    );
    const camera = page.getByTestId("shipwreck-movie-photo");
    await cameraClear(page, camera);
    await page.waitForFunction(
      () => (window.__shipwreckRenderInfo?.calls ?? 0) > 0
    );
    await page.waitForTimeout(1500);
    await shot(page, `movie-bar-${vp.name}`);
    // The bar may have faded meanwhile: a touch on its strip brings it back.
    await page.getByTestId("shipwreck-movie-controls-strip").hover();
    await expect(page.getByTestId("shipwreck-movie-controls")).toHaveAttribute(
      "data-shown",
      "true"
    );
    await camera.click();
    await cardReady(page);
    expect((await photoLook(page)).w).toBe(1176);

    await page.waitForTimeout(400);
    await shot(page, `movie-card-${vp.name}`);
    if (SHOTS)
      fs.writeFileSync(
        path.join(SHOTS, `photo-movie-${vp.name}.jpg`),
        await photoBytes(page)
      );
    await page.getByTestId("shipwreck-photo-close").click();
    const s = await page.evaluate(() => window.__shipwreck!.getState!());
    expect(s.movie).toBe(true);
    expect(s.playing).toBe(true);
  });
}

for (const vp of [
  { name: "ipad-mini-landscape", width: 1133, height: 744 },
  { name: "ipad-mini-portrait", width: 744, height: 1133 },
  { name: "phone", width: 390, height: 844 },
  { name: "phone-landscape", width: 844, height: 390 },
]) {
  test(`the camera covers no control: story and walk, ${vp.name}`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await open(page);
    await page.getByTestId("shipwreck-ship-titanic").click();
    await page.getByTestId("shipwreck-real-night").click();
    await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
    await page.waitForTimeout(500);
    await cameraClear(page, page.getByTestId("shipwreck-photo"));
    await shot(page, `layout-story-${vp.name}`);
    await computeTo(page, 60);
    await page.evaluate(() => window.__shipwreck!.startWalk!());
    await page.waitForFunction(
      () => window.__shipwreck!.getState!().camera === "walk"
    );
    await page.waitForTimeout(1500);
    await cameraClear(page, page.getByTestId("shipwreck-photo"));
    await shot(page, `layout-walk-${vp.name}`);
    await page.getByTestId("shipwreck-photo").click();
    await cardReady(page);
    expect((await photoLook(page)).sd).toBeGreaterThan(4);
    await shot(page, `walk-card-${vp.name}`);
  });
}

test("a dive has the camera over the sonar", async ({ page }) => {
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await open(page);
  await page.evaluate(() => window.__shipwreck!.startReal!());
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeTo(page, Number.POSITIVE_INFINITY);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  await expect(page.getByTestId("shipwreck-end")).toBeVisible({
    timeout: 30_000,
  });
  await page.getByTestId("shipwreck-dive").click();
  await page.waitForFunction(() => window.__shipwreck!.getDive!() !== null);
  await page.evaluate(() => window.__shipwreck!.skipDiveDown!());
  const camera = page.getByTestId("shipwreck-dive-photo");
  await expect(camera).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  await cameraClear(page, camera);
  await shot(page, "dive-hud");
  await camera.click();
  await cardReady(page);
  await expect(page.getByTestId("shipwreck-photo-image")).toHaveAttribute(
    "alt",
    /m down: Diving down to her wreck$/
  );
  await page.waitForTimeout(400);
  await shot(page, "dive-card");
  if (SHOTS)
    fs.writeFileSync(
      path.join(SHOTS, "photo-dive.jpg"),
      await photoBytes(page)
    );
});
