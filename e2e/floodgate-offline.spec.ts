import { expect, test, type Page } from "@playwright/test";

// The worker only runs in a secure context (localhost counts), and the e2e
// build keeps it off unless the page is opened with ?offline.
test.use({ serviceWorkers: "allow" });
test.setTimeout(120_000);

const ready = (page: Page) =>
  expect(page.locator('main[data-ready="true"]')).toBeVisible({
    timeout: 60_000,
  });

test("plays with no network after one visit", async ({ page, context }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/floodgate?offline");
  await ready(page);
  // The page and its code are kept once the worker has taken over.
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = await caches.keys();
          const name = names.find((one) => one.startsWith("floodgate-"));
          if (!name) return false;
          const cache = await caches.open(name);
          return Boolean(await cache.match("/floodgate"));
        }),
      { timeout: 45_000 }
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await ready(page);
  expect(errors).toEqual([]);
});
