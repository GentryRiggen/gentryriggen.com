import { test, expect, type Page } from "@playwright/test";
import type { ToolId } from "../lib/planet-smasher/tools";

// Headless Chromium has no GPU and no longer falls back to software WebGL on
// its own, so ask for SwiftShader (Chromium only; WebKit refuses these flags).
test.use({
  launchOptions: [
    async ({ browserName }, use) =>
      use(
        browserName === "chromium"
          ? { args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] }
          : {}
      ),
    { scope: "worker" },
  ],
});

// Software WebGL renders slowly.
test.setTimeout(120_000);
const START = 8_000_000_000;

async function open(page: Page) {
  await page.goto("/planet-smasher");
  await expect(page.getByTestId("planet-canvas")).toBeVisible({
    timeout: 60_000,
  });
  await page.waitForFunction(() => Boolean(window.__planetSmasher), null, {
    timeout: 60_000,
  });
}

/** The population shown on the odometer (its aria-label, as a number). */
async function population(page: Page): Promise<number> {
  const label = await page
    .getByRole("img", { name: /^[\d,]+$/ })
    .first()
    .getAttribute("aria-label");
  return Number((label ?? "").replace(/,/g, ""));
}

async function centre(page: Page) {
  const box = await page.getByTestId("planet-canvas").boundingBox();
  if (!box) throw new Error("no canvas");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Fire each tool at the canvas centre and wait for it to land or end. */
async function runTools(page: Page, tools: readonly string[]) {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  await page.waitForFunction(
    () => (window.__planetSmasherRenderInfo?.().calls ?? 0) > 0,
    null,
    { timeout: 60_000 }
  );
  await page.evaluate(() => window.__planetSmasher!.unlockAll());
  for (const tool of tools) {
    const before = await page.evaluate(
      () => window.__planetSmasher!.state().planet!.population
    );
    await page.evaluate(
      (id) => window.__planetSmasher!.fire(id as ToolId, 0.5, 0.5),
      tool
    );
    // The population drops, or the planet has ended.
    await page.waitForFunction(
      (start) => {
        const s = window.__planetSmasher!.state();
        return s.phase !== "playing" || s.planet!.population < start;
      },
      before,
      { timeout: 90_000 }
    );
    const phase = await page.evaluate(
      () => window.__planetSmasher!.state().phase
    );
    if (phase !== "playing") {
      await page.waitForFunction(
        () => window.__planetSmasher!.state().phase === "ended",
        null,
        { timeout: 90_000 }
      );
      await page.getByRole("button", { name: /new planet/i }).click();
      await page.waitForFunction(
        () => window.__planetSmasher!.state().phase === "playing",
        null,
        { timeout: 30_000 }
      );
    }
  }
  expect(errors).toEqual([]);
}

test.describe("planet smasher", () => {
  test("loads the globe and arsenal @smoke", async ({ page }) => {
    await open(page);
    await expect(
      page.getByTestId("planet-canvas").locator("canvas")
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Asteroid" })
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("img", { name: "8,000,000,000" }).first()
    ).toBeVisible();
  });

  test("tapping the planet fires and drops the population @smoke", async ({
    page,
  }) => {
    await open(page);
    // Let the scene draw a frame before the first tap.
    await page.waitForFunction(
      () => (window.__planetSmasherRenderInfo?.().calls ?? 0) > 0,
      null,
      { timeout: 60_000 }
    );
    const { x, y } = await centre(page);
    // A tap lands once the scene is ready; tap again until it counts.
    await expect
      .poll(
        async () => {
          await page.mouse.click(x, y);
          await page.waitForTimeout(1000);
          return population(page);
        },
        { timeout: 60_000 }
      )
      .toBeLessThan(START);
  });

  test("dragging rotates without firing @smoke", async ({ page }) => {
    await open(page);
    const { x, y } = await centre(page);
    await page.mouse.move(x - 60, y);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 6 });
    await page.mouse.move(x + 60, y, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(1500);
    expect(await population(page)).toBe(START);
  });

  test("reaching an ending shows New planet", async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.__planetSmasher!.forceEnding("shatter"));
    const button = page.getByRole("button", { name: /new planet/i });
    await expect(button).toBeVisible({ timeout: 90_000 });
    await button.click();
    await expect(
      page.getByRole("img", { name: "8,000,000,000" }).first()
    ).toBeVisible();
    await expect(button).toBeHidden();
  });

  for (const [label, tools] of [
    [
      "1.1",
      [
        "nukeTwin",
        "nukeRain",
        "ufoSwarm",
        "gravityBeam",
        "nanobots",
        "mothership",
      ],
    ],
    ["1.2", ["monster", "tsunami", "sunDive", "planetCollision"]],
    ["1.7", ["rubberDuck"]],
  ] as const) {
    test(`each ${label} tool runs without page errors`, async ({ page }) => {
      await runTools(page, tools);
    });
  }

  test("each new world can be picked and nuked", async ({ page }) => {
    test.setTimeout(300_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await open(page);
    await page.waitForFunction(
      () => (window.__planetSmasherRenderInfo?.().calls ?? 0) > 0,
      null,
      { timeout: 60_000 }
    );
    await page.evaluate(() => window.__planetSmasher!.unlockAll());
    for (const [name, id] of [
      ["Magmar", "lava"],
      ["Sweetopia", "candy"],
      ["Aquaria", "ocean"],
    ] as const) {
      await page.getByRole("button", { name: "Choose a planet" }).click();
      await page.getByRole("button", { name, exact: true }).click();
      await page.waitForFunction(
        (planet) =>
          window.__planetSmasher!.state().progress.planetId === planet &&
          window.__planetSmasher!.state().planet?.planetId === planet,
        id,
        { timeout: 60_000 }
      );
      const before = await page.evaluate(
        () => window.__planetSmasher!.state().planet!.population
      );
      await page.evaluate(() => window.__planetSmasher!.fire("nuke", 0.5, 0.5));
      await page.waitForFunction(
        (start) => {
          const s = window.__planetSmasher!.state();
          return s.phase !== "playing" || s.planet!.population < start;
        },
        before,
        { timeout: 90_000 }
      );
      if (
        (await page.evaluate(() => window.__planetSmasher!.state().phase)) !==
        "playing"
      ) {
        await page.waitForFunction(
          () => window.__planetSmasher!.state().phase === "ended",
          null,
          { timeout: 90_000 }
        );
        await page.getByRole("button", { name: /new planet/i }).click();
        await page.waitForFunction(
          () => window.__planetSmasher!.state().phase === "playing",
          null,
          { timeout: 30_000 }
        );
      }
    }
    expect(errors).toEqual([]);
  });

  test("the trophy shelf opens with 20 trophies", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Trophies" }).click();
    await expect(page.getByTestId("trophy-tile")).toHaveCount(20);
    await expect(page.getByTestId("trophy-tile").first()).toBeVisible();
    await page.getByRole("button", { name: "Close trophies" }).click();
    await expect(
      page.getByRole("dialog", { name: "Trophy shelf" })
    ).toBeHidden();
  });

  test("progress survives a reload", async ({ page }) => {
    await open(page);
    // This test is about saving, so it hits the store directly (the same hit
    // an impact makes, which saves). A fired shot only scores when its effect
    // lands, effects step at most 0.05 s a frame (fxClock), and the queue
    // keeps 12, dropping the oldest. Under CI's software WebGL (about 1-2 fps
    // since 1.4.0's displaced planet) an asteroid needed many seconds to land,
    // so re-firing evicted every one in flight and no point ever counted.
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const game = window.__planetSmasher!;
            // One asteroid can lose less than a whole point (oceans hold almost
            // nobody), and a crater already hit pays less: spread the hits.
            for (let i = 0; i < 6; i++) {
              game.state().hit("asteroid", 0.1 + i * 0.15, 0.5);
            }
            return game.state().progress.points;
          }),
        { timeout: 60_000 }
      )
      .toBeGreaterThan(0);
    const points = await page.evaluate(
      () => window.__planetSmasher!.state().progress.points
    );
    await page.reload();
    await page.waitForFunction(
      () => Boolean(window.__planetSmasher?.state().planet),
      null,
      {
        timeout: 60_000,
      }
    );
    expect(
      await page.evaluate(() => window.__planetSmasher!.state().progress.points)
    ).toBe(points);
  });
});
