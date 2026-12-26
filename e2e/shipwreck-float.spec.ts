import { test, expect, type Page } from "@playwright/test";

/**
 * Floating on the wreckage (1.79): from the rail while she goes under, the
 * player paddles, hops to another piece, whistles for the lifeboat and comes
 * back. Local only (CI runs `smoke.spec.ts`).
 */

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "WebGL is only reliable in headless Chromium"
);

const float = (page: Page) =>
  page.evaluate(() => window.__shipwreck!.getFloat!());

test("floats, paddles, hops and is fetched by the lifeboat", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.evaluate(() => window.__shipwreck!.setShip!("titanic"));
  await page.evaluate(() => window.__shipwreck!.startReal!());
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          const end = performance.now() + 2000;
          while (!h.getState!().done && performance.now() < end) h.pump!(200);
          return h.getState!().done;
        }),
      { timeout: 300_000, intervals: [100] }
    )
    .toBe(true);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT - 130);
  });
  await page.getByTestId("shipwreck-float-rail").click();
  await expect(page.getByTestId("shipwreck-float-hud")).toHaveAttribute(
    "data-on",
    "door"
  );

  // Paddle at the deck chairs until they are in reach, and hop.
  await expect
    .poll(
      async () => {
        await page.evaluate(() => {
          const h = window.__shipwreck!;
          const f = h.getFloat!();
          if (!f) return;
          const me = f.rides.find((r) => r.kind === f.on)!;
          const to = f.rides.find((r) => r.kind === "chairs")!;
          const turn = Math.atan2(-(to.z - me.z), to.x - me.x) - f.look;
          h.setWalkInput!(Math.cos(turn), -Math.sin(turn));
        });
        return (await float(page))?.near;
      },
      { timeout: 60_000, intervals: [100] }
    )
    .toBe("chairs");
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 0));
  await page.getByTestId("shipwreck-float-hop").click();
  await expect
    .poll(async () => (await float(page))?.on, { timeout: 20_000 })
    .toBe("chairs");
  await expect(page.getByTestId("shipwreck-float-count")).toHaveText("2 of 7");

  await page.getByTestId("shipwreck-float-whistle").click();
  await expect
    .poll(async () => (await float(page))?.near, { timeout: 60_000 })
    .toBe("boat");
  await page.getByTestId("shipwreck-float-hop").click();
  await expect
    .poll(async () => (await float(page))?.on, { timeout: 20_000 })
    .toBe("boat");

  await page.getByTestId("shipwreck-float-leave").click();
  await expect(page.getByTestId("shipwreck-float-hud")).toHaveCount(0);
});
