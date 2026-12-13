import { test, expect, type Page } from "@playwright/test";

/** The movie's letterbox bars, however the overlay names them. */
function bars(page: Page) {
  return page
    .locator(
      '[data-testid="shipwreck-movie-bars"], [data-testid="shipwreck-movie-bar-top"]'
    )
    .first();
}

test("Watch the movie: no HUD, bars and the first chapter; a tap gives the HUD back", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.startMovie));

  await page.getByTestId("shipwreck-movie").click();
  await page.waitForFunction(
    () =>
      window.__shipwreck?.getScreen() === "night" &&
      window.__shipwreck?.getState?.().movie === true
  );
  const state = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(state.camera).toBe("cinematic");
  expect(state.ship).toBe("titanic");

  // The HUD is tucked away (still mounted, invisible and inert).
  await expect(page.getByTestId("shipwreck-hud")).toBeHidden();
  await expect(bars(page)).toBeVisible();
  // The Titanic's first event is the iceberg at t=0: its card comes at once.
  await expect(page.getByTestId("shipwreck-movie-chapter")).toBeVisible({
    timeout: 20_000,
  });

  // Any touch hands control back: the free camera and the HUD. Tapped at
  // the left middle, clear of the bars and the chapter card.
  const touch = page.getByTestId("shipwreck-movie-touch");
  const box = (await touch.boundingBox())!;
  await touch.click({ position: { x: 40, y: box.height / 2 } });
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect(bars(page)).toBeHidden();
  await expect(page.getByTestId("shipwreck-movie-touch")).toHaveCount(0);
  const after = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(after.movie).toBe(false);
  expect(after.camera).toBe("orbit");
  expect(errors).toEqual([]);
});

// The dock fits the movie button on a phone each way and an iPad each way.
for (const [width, height] of [
  [390, 844],
  [844, 390],
  [744, 1133],
  [1133, 744],
]) {
  test(`the movie button fits the title's dock at ${width}x${height} @smoke`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/shipwreck");
    const movie = page.getByTestId("shipwreck-movie");
    await expect(movie).toBeVisible();
    await expect(movie).toHaveAccessibleName("Watch the movie");
    const box = await movie.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(64);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(height);
    // Play and What if? stay on screen beside it.
    for (const id of ["shipwreck-real-night", "shipwreck-what-if"]) {
      const b = await page.getByTestId(id).boundingBox();
      expect(b, id).not.toBeNull();
      expect(b!.x + b!.width, id).toBeLessThanOrEqual(width);
      expect(b!.y + b!.height, id).toBeLessThanOrEqual(height);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
