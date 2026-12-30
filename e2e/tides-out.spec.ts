import { expect, test, type Page } from "@playwright/test";

// Headless Chromium has no GPU and no longer falls back to software WebGL on
// its own, so ask for SwiftShader (Chromium only; WebKit refuses these flags).
test.use({
  launchOptions: [
    async ({ browserName }, use) =>
      use(
        browserName === "chromium"
          ? {
              args: [
                "--enable-unsafe-swiftshader",
                "--use-angle=swiftshader",
                "--mute-audio",
              ],
            }
          : {}
      ),
    { scope: "worker" },
  ],
});
// Software WebGL renders slowly.
test.setTimeout(150_000);

const main = (page: Page) => page.getByTestId("tides-out");
const stage = (page: Page, name: string) =>
  expect(main(page)).toHaveAttribute("data-stage", name, { timeout: 60_000 });

async function open(page: Page) {
  await page.goto("/tides-out");
  await expect(main(page)).toHaveAttribute("data-ready", "true", {
    timeout: 60_000,
  });
}

/** Three heaves on the chain the first time, then straight to the bottom. */
async function pull(page: Page) {
  await expect(async () => {
    const name = await main(page).getAttribute("data-stage");
    if (name === "title")
      await page.getByTestId("pull").click({ timeout: 2_000 });
    expect(name).not.toBe("title");
  }).toPass({ timeout: 60_000 });
  await expect(async () => {
    await page.evaluate(() => window.__tidesOut!.skip());
    expect(await main(page).getAttribute("data-stage")).toBe("drive");
  }).toPass({ timeout: 60_000 });
}

test("pull the plug, do a job, keep the stars", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  await stage(page, "title");
  await pull(page);

  // She drives.
  const from = await page.evaluate(
    () => window.__tidesOut!.engine()!.session.drive.x
  );
  await page.keyboard.down("ArrowUp");
  await expect
    .poll(() =>
      page.evaluate(
        (x) => Math.abs(window.__tidesOut!.engine()!.session.drive.x - x),
        from
      )
    )
    .toBeGreaterThan(8);
  await page.keyboard.up("ArrowUp");

  // A job from the list: its card, the count-in, and a clock.
  await page.getByTestId("open-jobs").click();
  await page.getByTestId("pick-treasure").click();
  await page.getByTestId("job-go").click();
  await expect(page.getByTestId("quit")).toBeVisible();
  // Home with plenty, as the sea comes back.
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const s = window.__tidesOut!.engine()!.session;
          if (s.run?.phase !== "go") return false;
          s.run.banked = 999;
          s.run.t = s.run.limit - 0.1;
          return true;
        }),
      { timeout: 60_000 }
    )
    .toBe(true);
  await expect(page.getByTestId("end-card")).toBeVisible({ timeout: 60_000 });
  const stars = () =>
    page.evaluate(
      () => window.__tidesOut!.progress().stars["coral-treasure"] ?? 0
    );
  expect(await stars()).toBeGreaterThan(0);

  await page.reload();
  await expect(main(page)).toHaveAttribute("data-ready", "true", {
    timeout: 60_000,
  });
  expect(await stars()).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("a part bought in the garage is on her for good", async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.__tidesOut!.setProgress({ earned: 500 }));
  await pull(page);
  await page.getByTestId("open-garage").click();
  await stage(page, "garage");
  await page.getByTestId("buy-engine").click();
  expect(
    await page.evaluate(() => window.__tidesOut!.progress().parts.engine)
  ).toBe(1);
  await page.getByTestId("garage-close").click();
  await stage(page, "drive");
  await page.reload();
  await open(page);
  expect(
    await page.evaluate(() => window.__tidesOut!.progress().parts.engine)
  ).toBe(1);
});

test(
  "everything to press is on the screen and big enough",
  { tag: "@smoke" },
  async ({ page }) => {
    await open(page);
    const size = page.viewportSize()!;
    const fits = async (id: string) => {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.width, id).toBeGreaterThanOrEqual(44);
      expect(box.height, id).toBeGreaterThanOrEqual(44);
      expect(box.x, id).toBeGreaterThanOrEqual(0);
      expect(box.y, id).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, id).toBeLessThanOrEqual(size.width);
      expect(box.y + box.height, id).toBeLessThanOrEqual(size.height);
    };
    await fits("pull");
    await pull(page);
    for (const id of [
      "open-seas",
      "open-jobs",
      "open-garage",
      "open-lost",
      "turbo",
      "honk",
    ])
      await fits(id);
  }
);
