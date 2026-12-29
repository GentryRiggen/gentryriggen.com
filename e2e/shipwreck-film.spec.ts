import { test, expect } from "@playwright/test";

/** The Titanic's film (1.72): in from the Games tab, and back out. */
test("the Titanic's film plays, ends and goes back to her", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 744, height: 1133 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-film-open").click();
  await expect(page.getByTestId("shipwreck-film")).toBeVisible();
  // One WebGL context: the night scene is gone while the film is up.
  await expect(page.getByTestId("shipwreck-stage")).toHaveCount(0);
  await page.waitForFunction(() => window.__titanicFilm?.isReady(), null, {
    timeout: 120_000,
  });
  const from = await page.evaluate(() => window.__titanicFilm!.film());
  await expect
    .poll(() => page.evaluate(() => window.__titanicFilm!.film()), {
      timeout: 30_000,
    })
    .toBeGreaterThan(from);

  // The crowd and the music (1.82) are on, and each has its switch.
  for (const id of ["shipwreck-film-people", "shipwreck-film-music"]) {
    const button = page.getByTestId(id);
    await page.keyboard.press("Shift");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "false");
  }
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("shipwreck:v1")!).settings
  );
  expect(saved).toMatchObject({ filmPeople: false, filmMusic: false });

  await page.evaluate(() => window.__titanicFilm!.seek(250));
  await page.getByTestId("shipwreck-film-done").click({ timeout: 60_000 });
  await expect(page.getByTestId("shipwreck-film-open")).toBeFocused();
  // Back to her on the Ships tab.
  await page.getByTestId("shipwreck-tab-ships").click();
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText("Titanic");
  expect(errors).toEqual([]);
});
