import { test, expect, type Page } from "@playwright/test";

/**
 * The great toy spill (1.87, the Tokio Express): her counter reaches the
 * real number, another wave and the pretend ducks go in, and a toy found on
 * the beach is kept. Local only (CI runs `smoke.spec.ts`).
 */

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "WebGL is only reliable in headless Chromium"
);

async function open(page: Page) {
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.evaluate(() => window.__shipwreck!.setShip!("tokio"));
}

test("spills the toys, sends another wave and goes to the beach", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await open(page);
  await page.evaluate(() => window.__shipwreck!.startReal!());
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pause!();
          h.pump!(200);
          return h.getState!().computedT > 199;
        }),
      { timeout: 60_000, intervals: [50] }
    )
    .toBe(true);
  const at = (t: number) =>
    page.evaluate((to) => {
      window.__shipwreck!.seek!(to);
      window.__shipwreck!.pause!();
    }, t);

  await at(40);
  const counter = page.getByTestId("shipwreck-toy-counter");
  await expect(counter).toHaveAttribute("data-toys", "4756940");
  await page.getByTestId("shipwreck-ducks").click();
  await expect(page.getByTestId("shipwreck-duck-note")).toContainText(
    "different ship"
  );
  await page.getByTestId("shipwreck-send-wave").click();
  await at(40);
  await expect(counter).toHaveAttribute("data-toys", "9513880");

  await at(1e6);
  await page.getByTestId("shipwreck-beach-open").click();
  await page.waitForFunction(
    () => window.__shipwreckBeach?.info().isReady === true
  );
  await page.evaluate(() => window.__shipwreckBeach!.pick("octopus"));
  await expect(page.getByTestId("shipwreck-beach-find")).toContainText(
    "octopus"
  );
  await page.getByTestId("shipwreck-beach-next").click();
  await page.getByTestId("shipwreck-beach-back").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();

  // Kept: a found toy counts on the next visit.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("shipwreck:v1")))
    .toContain("octopus");
});

test("no toy gets out past the extra-strong chains", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  await page.getByTestId("shipwreck-what-if").click();
  await page.getByText("Extra-strong chains").click();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pause!();
          h.pump!(200);
          h.seek!(1e6);
          return h.getState!().t > 199;
        }),
      { timeout: 60_000, intervals: [50] }
    )
    .toBe(true);
  await expect(page.getByText("Every container held!")).toBeVisible();
});
