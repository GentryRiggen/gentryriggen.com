import { test, expect } from "@playwright/test";

test.describe("Home Page", () => {
  test("shows the intro and the games", { tag: "@smoke" }, async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: "Gentry Riggen" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /All my games in one place/ })
    ).toBeVisible();
  });

  test(
    "the games link opens the games",
    { tag: "@smoke" },
    async ({ page }) => {
      await page.goto("/");
      await page.getByTestId("games-link").click();
      await expect(page).toHaveURL(/\/games$/);
      await expect(page.getByTestId("console-play")).toBeVisible();
    }
  );
});

/* The inline theme script in app/layout.tsx runs on every page; a syntax
   error there breaks them all, so check a few kinds of page. */
for (const path of ["/", "/ship-builder/versions"]) {
  test(
    `${path} loads without script errors`,
    { tag: "@smoke" },
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.goto(path);
      await page.waitForLoadState("load");
      expect(errors).toEqual([]);
    }
  );
}
