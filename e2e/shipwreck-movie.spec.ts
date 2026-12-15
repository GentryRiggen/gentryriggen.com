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

  await page.getByTestId("shipwreck-ship-titanic").click();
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

test("movie mode: the first card holds, then speed, pause and scrub keep the movie", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.startMovie));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-movie").click();
  await page.waitForFunction(
    () => window.__shipwreck?.getState?.().movie === true
  );
  const state = () => page.evaluate(() => window.__shipwreck!.getState!());

  // The first card ("11:40 PM — Iceberg!") fades in and holds: watched in
  // the page on every frame (a poll from here can miss most of it), fully
  // shown for at least 2 s before it fades.
  const card = page.getByTestId("shipwreck-movie-chapter");
  const held = await page.evaluate(
    () =>
      new Promise<{ text: string; ms: number }>((resolve) => {
        let from: number | null = null;
        let text = "";
        const look = () => {
          const el = document.querySelector<HTMLElement>(
            '[data-testid="shipwreck-movie-chapter"]'
          );
          const full =
            el !== null && Number(getComputedStyle(el).opacity) > 0.99;
          const now = performance.now();
          if (full && from === null) {
            from = now;
            text = el!.textContent ?? "";
          }
          if (!full && from !== null) {
            resolve({ text, ms: now - from });
            return;
          }
          requestAnimationFrame(look);
        };
        look();
      })
  );
  expect(held.text).toBe("11:40 PM — Iceberg!");
  expect(held.ms).toBeGreaterThanOrEqual(2000);

  // Thin bars in portrait (the inset plus 1.5rem; no inset here).
  const bottomBar = (await page
    .getByTestId("shipwreck-movie-bar-bottom")
    .boundingBox())!;
  expect(bottomBar.height).toBeLessThan(30);

  const controls = page.getByTestId("shipwreck-movie-controls");
  /** The bar fades when left alone: a tap on its strip brings it back. */
  const showControls = async () => {
    if ((await controls.getAttribute("data-shown")) !== "true")
      await page
        .getByTestId("shipwreck-movie-controls-strip")
        .click({ position: { x: 4, y: 4 } });
    await expect(controls).toHaveAttribute("data-shown", "true");
  };

  // A speed: the base pace; still the movie on the cinematic camera.
  await showControls();
  await page.getByTestId("shipwreck-movie-speed-100").click();
  let s = await state();
  expect(s.speed).toBe(100);
  expect(s.movie).toBe(true);
  expect(s.camera).toBe("cinematic");
  await showControls();
  await page.getByTestId("shipwreck-movie-speed-10").click();
  expect((await state()).speed).toBe(10);

  // Pause: the bar stays up while paused.
  await showControls();
  await page.getByTestId("shipwreck-movie-play").click();
  s = await state();
  expect(s.playing).toBe(false);
  expect(s.movie).toBe(true);
  expect(s.camera).toBe("cinematic");

  // Scrub: a tap on the bar's timeline seeks; still the movie, and no
  // card left over from before.
  const before = s.t;
  const slider = controls.getByTestId("shipwreck-timeline");
  const box = (await slider.boundingBox())!;
  await slider.click({ position: { x: box.width * 0.3, y: box.height / 2 } });
  await page.waitForFunction((t0) => {
    const st = window.__shipwreck!.getState!();
    return Math.abs(st.t - t0) > 1;
  }, before);
  s = await state();
  expect(s.movie).toBe(true);
  expect(s.camera).toBe("cinematic");
  await expect(card).toHaveCount(0);
  await page.waitForTimeout(1000);
  await expect(card).toHaveCount(0);

  // Play again from there.
  await showControls();
  await page.getByTestId("shipwreck-movie-play").click();
  s = await state();
  expect(s.playing).toBe(true);
  expect(s.movie).toBe(true);
  // Landscape: the bars are 8vh again.
  await page.setViewportSize({ width: 844, height: 390 });
  await expect
    .poll(
      async () =>
        (await page.getByTestId("shipwreck-movie-bar-bottom").boundingBox())!
          .height
    )
    .toBeGreaterThan(30);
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
    await page.getByTestId("shipwreck-ship-titanic").click();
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
