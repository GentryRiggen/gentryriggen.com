import { expect, test } from "@playwright/test";

/** The games console: choosing, playing and coming back. */

test(
  "a game played is the one to continue",
  { tag: "@smoke" },
  async ({ page }) => {
    await page.goto("/games");
    const rail = page.getByTestId("console-rail");
    const tile = rail.locator('[data-game="planet-smasher"]');
    await tile.click();
    await expect(
      page.getByRole("heading", { name: "Planet Smasher" })
    ).toBeVisible();
    await expect(page).toHaveURL(/\/games$/);
    await page.getByTestId("console-play").click();
    await expect(page).toHaveURL(/\/planet-smasher$/);
    // The game itself notes that it was played.
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("gr:played:v1")))
      .toContain("planet-smasher");

    await page.goBack();
    await expect(page.getByTestId("console-launch")).toHaveCount(0);
    await page.goto("/games");
    await expect(page.getByTestId("console-play")).toHaveText("Continue");
    await expect(
      page.getByRole("heading", { name: "Planet Smasher" })
    ).toBeVisible();
  }
);

for (const [name, width, height] of [
  ["very small phone", 320, 568],
  ["narrow phone", 360, 640],
  ["phone", 375, 667],
  ["phone on its side", 667, 375],
  ["iPad", 744, 1133],
  ["iPad on its side", 1133, 744],
] as const) {
  test(`everything fits on a ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/games");
    await page.waitForTimeout(600);
    for (const id of ["console-play", "console-rail"]) {
      const box = await page.getByTestId(id).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y).toBeGreaterThan(50);
      expect(box!.y + box!.height).toBeLessThanOrEqual(height);
    }
    const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
    expect(heading!.y).toBeGreaterThan(50);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(width);
    // The tabs stop before the sound button.
    const last = await page
      .getByRole("button", { name: "Stats" })
      .boundingBox();
    const sound = await page.getByRole("switch").boundingBox();
    expect(last!.x + last!.width).toBeLessThanOrEqual(sound!.x);
  });
}
