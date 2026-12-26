import { expect, test, type Page } from "@playwright/test";

// The worker only runs in a secure context (localhost counts), and the e2e
// build keeps it off unless the page is opened with ?offline.
test.use({ serviceWorkers: "allow" });
test.setTimeout(120_000);

const ready = (page: Page) =>
  expect(page.locator("main[data-screen]")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 }
  );

test("plays with no network after one visit", async ({ page, context }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/bug-safari?offline");
  await ready(page);

  // The settings say when it is all on the device, pictures included, even
  // though only the title has been seen.
  await page.getByLabel("Sound and settings").click();
  await expect(page.getByTestId("offline-line")).toContainText(
    "plays with no internet",
    { timeout: 45_000 }
  );
  await page.getByTestId("settings-done").click();

  await context.setOffline(true);
  await page.reload();
  await ready(page);
  await page.getByTestId("play").click();
  await page.getByLabel("What's your name, explorer?").fill("Sam");
  await page.getByTestId("name-done").click();
  await ready(page);
  await page.getByTestId("back").click();
  await ready(page);

  // Every picture on the map and in the book is there.
  const missing = () =>
    page.evaluate(() =>
      Array.from(document.images)
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.src)
    );
  await expect(page.getByTestId("place-jungle")).toBeVisible();
  await expect.poll(missing).toEqual([]);
  await page.getByTestId("open-book").click();
  await expect.poll(missing).toEqual([]);
  await page.getByLabel(/Back/).first().click();

  // Raising works too, and the save survives another offline reload.
  await page.getByTestId("open-raise").click();
  await expect.poll(missing).toEqual([]);
  await page.getByTestId("baby-luna").click();
  await ready(page);
  await page.getByTestId("raise-act").click();
  await page.reload();
  await ready(page);
  await expect(page.getByText("Hello again, Sam!")).toBeVisible();
  expect(errors).toEqual([]);
});
