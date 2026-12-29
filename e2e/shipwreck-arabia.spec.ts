import { test, expect, type Page } from "@playwright/test";

/**
 * The steamboat Arabia (1.102): a snag sinks her, slow ahead saves her, and
 * she is dug up from under a farm. Local only (CI runs `smoke.spec.ts`).
 */

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "WebGL is only reliable in headless Chromium"
);

async function open(page: Page) {
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
}

async function toTheEnd(page: Page) {
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pause!();
          h.pump!(200);
          h.seek!(1e6);
          return h.getOutcome!();
        }),
      { timeout: 90_000, intervals: [100] }
    )
    .not.toBeNull();
}

const info = (page: Page) => page.evaluate(() => window.__shipwreckDig!.info());

test("a snag sinks her, and her end card digs her up", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  await page.getByTestId("shipwreck-ship-arabia").click();
  await page.getByTestId("shipwreck-real-night").click();
  await toTheEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "aground");
  await expect(page.getByTestId("shipwreck-dive")).toHaveCount(0);
  await page.getByTestId("shipwreck-dig").click();
  await page.waitForFunction(() => window.__shipwreckDig?.info().isReady);

  // How she got stuck plays the first time. Time drags either way, and waits
  // for a hand on it, even at the end.
  expect((await info(page)).stage).toBe("years");
  const time = page.getByTestId("shipwreck-dig-time");
  const year = page.getByTestId("shipwreck-dig-year");
  const box = (await time.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 10, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 1, y, { steps: 6 });
  await expect(year).toHaveText("1987");
  await page.mouse.move(box.x + box.width * 0.2, y, { steps: 6 });
  await expect(year).toHaveText("1856");
  await page.mouse.move(box.x + box.width - 1, y, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(700);
  expect((await info(page)).stage).toBe("years");
  // Watched again and left alone, it goes on to the field by itself.
  await page.getByTestId("shipwreck-dig-skip").click();
  await page.getByTestId("shipwreck-dig-years").click();
  await expect
    .poll(async () => (await info(page)).stage, { timeout: 120_000 })
    .toBe("search");
  await page.getByTestId("shipwreck-dig-years").click();
  await page.getByTestId("shipwreck-dig-skip").click();
  expect((await info(page)).stage).toBe("search");

  // Walk to her: drag the detector to where she lies.
  const here = page.getByTestId("shipwreck-dig-here");
  await expect
    .poll(
      async () => {
        const at = await page.evaluate(() =>
          window.__shipwreckDig!.spot("her")
        );
        if (at) {
          await page.mouse.move(
            Math.max(90, Math.min(1040, at[0])),
            Math.max(140, Math.min(600, at[1]))
          );
          await page.mouse.down();
          await page.waitForTimeout(700);
          await page.mouse.up();
        }
        return here.isVisible();
      },
      { timeout: 60_000 }
    )
    .toBe(true);
  await here.click();

  // The hole: drag the bucket; the water needs its pumps.
  const into = page.getByTestId("shipwreck-dig-in");
  await page.waitForTimeout(1500);
  for (let k = 0; k < 24 && !(await into.isVisible()); k += 1) {
    const y = 330 + 45 * (k % 5);
    await page.mouse.move(190, y);
    await page.mouse.down();
    for (let i = 1; i <= 22; i += 1) {
      await page.mouse.move(190 + i * 35, y);
      await page.waitForTimeout(90);
    }
    await page.mouse.up();
    const pump = page.getByTestId("shipwreck-dig-pump");
    if (await pump.isVisible()) await pump.click();
  }
  await expect(into).toBeVisible();
  expect((await info(page)).pumps).toBe(3);
  await into.click();

  // Her holds: eight things out, washed, and kept.
  const { finds } = await info(page);
  expect(new Set(finds.flat()).size).toBe(8);
  for (const [n, hold] of finds.entries()) {
    for (const id of hold) {
      await expect
        .poll(async () => {
          await page.evaluate((i) => window.__shipwreckDig!.pull(i), id);
          return (await info(page)).held;
        })
        .toBe(id);
      // Three taps wash it as well as rubbing does.
      for (let tap = 0; tap < 3; tap += 1)
        await page.getByTestId("shipwreck-dig-wash").click();
      await expect(page.getByTestId("shipwreck-dig-find")).toBeVisible();
      if (id === "pickles")
        await page.getByTestId("shipwreck-dig-bite").click();
      await page.getByTestId("shipwreck-dig-next").click();
    }
    if (n === 0) await page.getByTestId("shipwreck-dig-hold").click();
  }
  await expect(page.getByTestId("shipwreck-dig-done")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("shipwreck:v1")))
    .toContain(`"${finds[1][0]}"`);

  // Again: straight to the field, with the four missing ones in it.
  await page.getByTestId("shipwreck-dig-again").click();
  await expect.poll(async () => (await info(page)).stage).toBe("search");
  const again = (await info(page)).finds.flat();
  expect(new Set([...finds.flat(), ...again]).size).toBe(12);
  await page.getByTestId("shipwreck-dig-back").click();
  await expect(end).toBeVisible();
  expect(errors).toEqual([]);
});

test("slow ahead saves her, and the big dig is in Games", async ({ page }) => {
  test.setTimeout(150_000);
  await open(page);
  await page.getByTestId("shipwreck-ship-arabia").click();
  await page.getByTestId("shipwreck-what-if").click();
  await page.getByTestId("whatif-snag-speed").click();
  await page.getByTestId("shipwreck-go").click();
  await toTheEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(page.getByTestId("shipwreck-dig")).toHaveCount(0);

  await open(page);
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-dig-title").click();
  await page.waitForFunction(() => window.__shipwreckDig?.info().isReady);
  await page.getByTestId("shipwreck-dig-back").click();
  await expect(page.getByTestId("shipwreck-dig-title")).toBeVisible();
});
