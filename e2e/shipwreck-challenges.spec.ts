import { test, expect, type Page } from "@playwright/test";

/**
 * Ship crash challenges (1.56): the title's Challenges button opens a grid
 * of puzzles; a card opens its aim screen with the challenge's ships and
 * locks; a try plays to an end card with its stars, which the save keeps
 * across a reload. Local only (CI runs `smoke.spec.ts`).
 */

/** An iPad mini on its side. */
const IPAD_MINI_LANDSCAPE = { width: 1133, height: 744 };

async function openGame(page: Page) {
  await page.setViewportSize(IPAD_MINI_LANDSCAPE);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.openChallenge));
}

/** Computes the run ahead in big steps and shows its end card. */
async function toEndCard(page: Page) {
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
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  return end;
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("a challenge played to three stars keeps them after a reload", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  test.setTimeout(300_000);
  const errors = collectErrors(page);
  await openGame(page);

  // The title's big Challenges button opens the grid, nothing won yet.
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-challenges-open").click();
  const grid = page.getByTestId("shipwreck-challenges");
  await expect(grid).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "challenges"
  );
  await expect(
    grid.locator('[data-testid^="shipwreck-challenge-stars-"]')
  ).toHaveCount(12);
  await expect(page.getByTestId("shipwreck-challenges-total")).toContainText(
    "0"
  );

  // A card opens its aim screen: the Carpathia aimed at the Lusitania.
  await page.getByTestId("shipwreck-challenge-lusitania-slow").click();
  const editor = page.getByTestId("shipwreck-editor");
  await expect(editor).toBeVisible();
  await expect(editor).toHaveAttribute("data-ship", "lusitania");
  await expect(editor).toContainText("Sink the Lusitania");
  await expect(page.getByTestId("shipwreck-challenge-goals")).toContainText(
    "At Slow speed"
  );
  // It starts at Full speed (Go straight away wins nothing).
  await expect(page.getByTestId("shipwreck-ram-speed-full")).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  // Slow, from ahead, into her boiler room 3: on the floor, three stars.
  await page.evaluate(() =>
    window.__shipwreck!.playChallenge!({
      hitCompartmentId: "br3",
      angleDeg: 110,
      speed: "slow",
    })
  );
  const end = await toEndCard(page);
  const stars = page.getByTestId("shipwreck-challenge-end");
  await expect(stars).toHaveAttribute("data-stars", "3");
  await expect(stars).toContainText("Three stars");
  await expect(end.getByTestId("shipwreck-challenge-again")).toBeVisible();
  await expect(end.getByTestId("shipwreck-challenge-next")).toBeVisible();
  await expect(end.getByTestId("shipwreck-watch-again")).toHaveCount(0);
  expect(
    await page.evaluate(() => window.__shipwreck!.getChallengeEnd!())
  ).toEqual({ id: "lusitania-slow", stars: 3 });
  expect(
    await page.evaluate(() => window.__shipwreck!.challengeStars!())
  ).toEqual({ "lusitania-slow": 3 });

  // Next challenge: the Andrea Doria bumps the Stockholm.
  await end.getByTestId("shipwreck-challenge-next").click();
  await expect(editor).toHaveAttribute("data-ship", "stockholm");

  // Kept after a reload.
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck?.openChallenge));
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-challenges-open").click();
  await expect(
    page.getByTestId("shipwreck-challenge-stars-lusitania-slow")
  ).toHaveAttribute("data-stars", "3");
  await expect(
    page.getByTestId("shipwreck-challenge-stars-fitz-float")
  ).toHaveAttribute("data-stars", "0");
  await expect(page.getByTestId("shipwreck-challenges-total")).toContainText(
    "3"
  );
  // The title's own choices are untouched: still the Titanic.
  await page.getByTestId("shipwreck-challenges-back").click();
  expect(await page.evaluate(() => window.__shipwreck!.ship!())).toBe(
    "titanic"
  );
  expect(errors).toEqual([]);
});

test("a challenge's locked sea leaves the other sea off, and a miss gives a hint", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  test.setTimeout(300_000);
  const errors = collectErrors(page);
  await openGame(page);
  await page.evaluate(() => window.__shipwreck!.openChallenge!("empress-fast"));
  const editor = page.getByTestId("shipwreck-editor");
  await expect(editor).toHaveAttribute("data-ship", "empress");
  await expect(page.getByTestId("shipwreck-ram-sea-olympic")).toBeDisabled();
  await expect(page.getByTestId("shipwreck-ram-sea-empress")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  // Go straight away: she sinks, but too slowly for a star.
  await page.getByTestId("shipwreck-go").click();
  const end = await toEndCard(page);
  await expect(page.getByTestId("shipwreck-challenge-end")).toHaveAttribute(
    "data-stars",
    "0"
  );
  await expect(page.getByTestId("shipwreck-challenge-hint")).toBeVisible();
  expect(
    await page.evaluate(() => window.__shipwreck!.challengeStars!())
  ).toEqual({});
  // Try again: back to the aim screen, the same ships.
  await end.getByTestId("shipwreck-challenge-again").click();
  await expect(editor).toHaveAttribute("data-ship", "empress");
  await expect(page.getByTestId("shipwreck-ram-sea-olympic")).toBeDisabled();
  expect(errors).toEqual([]);
});
