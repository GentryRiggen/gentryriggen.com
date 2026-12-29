import { test, expect, type Page } from "@playwright/test";
import { SHIP_IDS } from "@/lib/shipwreck/ships";
import { THUMB_URLS } from "@/lib/shipwreck/thumbs";

// The worker only runs in a secure context (localhost counts), and the e2e
// build keeps it off unless the page is opened with ?offline.
test.use({ serviceWorkers: "allow" });
test.setTimeout(120_000);

/**
 * Her night needs the lazily loaded 3D chunks too: wait until the worker has
 * stopped adding files before the network goes.
 */
async function waitForWorkerToSettle(page: Page) {
  await page.waitForLoadState("networkidle");
  let stored = -1;
  await expect
    .poll(
      async () => {
        const n = await page.evaluate(async () => {
          const names = await caches.keys();
          const cache = await caches.open(
            names.find((x) => x.startsWith("shipwreck-")) ?? ""
          );
          return (await cache.keys()).length;
        });
        const same = n === stored;
        stored = n;
        return same;
      },
      { intervals: [1000], timeout: 30_000 }
    )
    .toBe(true);
}

test("shows the title screen with no network after one visit", async ({
  page,
  context,
}) => {
  await page.goto("/shipwreck?offline");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();

  // The worker takes control, then has the page, its chunks, the manifest
  // and the icons stored.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null)
    )
    .toBe(true);
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = await caches.keys();
          const cache = await caches.open(
            names.find((n) => n.startsWith("shipwreck-")) ?? ""
          );
          const urls = (await cache.keys()).map((request) => request.url);
          return {
            page: urls.some((url) => url.endsWith("/shipwreck")),
            chunks: urls.filter((url) => url.includes("/_next/static/")).length,
            manifest: urls.some((url) =>
              url.endsWith("/shipwreck.webmanifest")
            ),
            icons: urls.filter((url) => url.includes("/shipwreck-icons/"))
              .length,
            // Every ship's picture, also those never scrolled to (1.64).
            thumbs: urls.filter((url) => url.includes("/shipwreck-thumbs/"))
              .length,
            version: urls.some((url) => url.includes("version.json")),
          };
        }),
      { timeout: 30_000 }
    )
    .toMatchObject({
      page: true,
      manifest: true,
      icons: 4,
      thumbs: SHIP_IDS.length,
      version: false,
    });

  // Offline: the game loads from the worker.
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.getByTestId("shipwreck-ship-titanic").click();
  // The facts for grown-ups wait behind the "i".
  await expect(page.getByText(/More than 1,500 people died/)).toBeHidden();
  await page.getByTestId("shipwreck-about").click();
  await expect(page.getByText(/More than 1,500 people died/)).toBeVisible();

  // Every ship's picture comes from the worker.
  expect(
    await page.evaluate(
      (urls) =>
        Promise.all(
          urls.map(async (u) => (await fetch(u)).headers.get("content-type"))
        ),
      [...THUMB_URLS]
    )
  ).toEqual(THUMB_URLS.map(() => "image/webp"));

  // Her afternoon too: the Lusitania is in the same stored files.
  await page.getByTestId("shipwreck-ship-lusitania").click();
  await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
    "Lusitania"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "lusitania"
  );
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("coast")), {
      timeout: 30_000,
    })
    .toBe(true);
  await expect
    .poll(
      () => page.evaluate(() => window.__shipwreck!.getState!().computedT),
      { timeout: 30_000 }
    )
    .toBeGreaterThan(0);
});

test("starts the Edmund Fitzgerald's storm with no network after one visit", async ({
  page,
  context,
}) => {
  await page.goto("/shipwreck?offline");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null)
    )
    .toBe(true);
  // The page's loaded files are stored (the page posts them to the worker).
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = await caches.keys();
          const cache = await caches.open(
            names.find((n) => n.startsWith("shipwreck-")) ?? ""
          );
          const urls = (await cache.keys()).map((request) => request.url);
          return urls.some((url) => url.endsWith("/shipwreck"));
        }),
      { timeout: 30_000 }
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-ship-fitzgerald").click();
  await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
    "Edmund Fitzgerald"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "fitzgerald"
  );
  await expect
    .poll(
      () => page.evaluate(() => window.__shipwreck!.isShown!("storm-sky")),
      { timeout: 30_000 }
    )
    .toBe(true);
  await expect
    .poll(
      () => page.evaluate(() => window.__shipwreck!.getState!().computedT),
      { timeout: 30_000 }
    )
    .toBeGreaterThan(0);
});

test("starts the HMHS Britannic's morning with no network after one visit", async ({
  page,
  context,
}) => {
  await page.goto("/shipwreck?offline");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null)
    )
    .toBe(true);
  // The page's loaded files are stored (the page posts them to the worker).
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = await caches.keys();
          const cache = await caches.open(
            names.find((n) => n.startsWith("shipwreck-")) ?? ""
          );
          const urls = (await cache.keys()).map((request) => request.url);
          return urls.some((url) => url.endsWith("/shipwreck"));
        }),
      { timeout: 30_000 }
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-ship-britannic").click();
  await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
    "Britannic"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "britannic"
  );
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("coast")), {
      timeout: 30_000,
    })
    .toBe(true);
  await expect
    .poll(
      () => page.evaluate(() => window.__shipwreck!.getState!().computedT),
      { timeout: 30_000 }
    )
    .toBeGreaterThan(0);
});

test("starts the Carpathia's morning with no network after one visit", async ({
  page,
  context,
}) => {
  await page.goto("/shipwreck?offline");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null)
    )
    .toBe(true);
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = await caches.keys();
          const cache = await caches.open(
            names.find((n) => n.startsWith("shipwreck-")) ?? ""
          );
          const urls = (await cache.keys()).map((request) => request.url);
          return urls.some((url) => url.endsWith("/shipwreck"));
        }),
      { timeout: 30_000 }
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-ship-carpathia").click();
  await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
    "Carpathia"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "carpathia"
  );
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("day-sky")), {
      timeout: 30_000,
    })
    .toBe(true);
  await expect
    .poll(
      () => page.evaluate(() => window.__shipwreck!.getState!().computedT),
      { timeout: 30_000 }
    )
    .toBeGreaterThan(0);
});

test("starts the Costa Concordia's night with no network after one visit", async ({
  page,
  context,
}) => {
  await page.goto("/shipwreck?offline");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null)
    )
    .toBe(true);
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = await caches.keys();
          const cache = await caches.open(
            names.find((n) => n.startsWith("shipwreck-")) ?? ""
          );
          const urls = (await cache.keys()).map((request) => request.url);
          return urls.some((url) => url.endsWith("/shipwreck"));
        }),
      { timeout: 30_000 }
    )
    .toBe(true);

  await waitForWorkerToSettle(page);

  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-ship-concordia").click();
  await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
    "Costa Concordia"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "concordia"
  );
  await expect
    .poll(
      () => page.evaluate(() => window.__shipwreck!.isShown!("giglio-lights")),
      {
        // Built a little each frame (few frames a second in software GL).
        timeout: 120_000,
      }
    )
    .toBe(true);
  await expect
    .poll(
      () => page.evaluate(() => window.__shipwreck!.getState!().computedT),
      { timeout: 30_000 }
    )
    .toBeGreaterThan(0);
});

test("starts the Poseidon's wave night with no network after one visit", async ({
  page,
  context,
}) => {
  await page.goto("/shipwreck?offline");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null)
    )
    .toBe(true);
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = await caches.keys();
          const cache = await caches.open(
            names.find((n) => n.startsWith("shipwreck-")) ?? ""
          );
          const urls = (await cache.keys()).map((request) => request.url);
          return urls.some((url) => url.endsWith("/shipwreck"));
        }),
      { timeout: 30_000 }
    )
    .toBe(true);
  await waitForWorkerToSettle(page);

  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-ship-poseidon").click();
  await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
    "Poseidon"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "poseidon"
  );
  await expect
    .poll(
      () => page.evaluate(() => window.__shipwreck!.getState!().computedT),
      { timeout: 30_000 }
    )
    .toBeGreaterThan(0);
  // She can be walked since 1.27, offline too (her deck map is in the page).
  await expect(page.getByTestId("shipwreck-walk")).toBeVisible();
});
