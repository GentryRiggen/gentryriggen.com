import { test, expect, type Page } from "@playwright/test";
import { SHIP_IDS } from "@/lib/shipwreck/ships";

/** Draw calls with every hull and landmark on screen (R13). */
const CALL_BUDGET = 160;

async function openLineUp(page: Page) {
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-lineup-open").click();
  await expect(page.getByTestId("shipwreck-lineup")).toBeVisible();
  // Every ship in the registry joins the row (one a frame).
  await page.waitForFunction(
    (n) => {
      const i = window.__shipwreckLineup?.info();
      return Boolean(i && i.total === n && i.built === n);
    },
    SHIP_IDS.length,
    { timeout: 90_000 }
  );
}

async function settled(page: Page) {
  await page.waitForFunction(
    () => window.__shipwreckLineup?.info().turning === false,
    null,
    { timeout: 60_000 }
  );
}

test("line them up: every ship, the budget, stand them up, tap for words, back", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await openLineUp(page);
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "lineup"
  );
  // One WebGL context: the night scene is gone while the line-up is up.
  await expect(page.getByTestId("shipwreck-stage")).toHaveCount(0);

  // The whole row in view: every hull drawn, within the budget.
  const lying = await page.evaluate(() => window.__shipwreckLineup!.info());
  expect(lying.calls).toBeGreaterThan(SHIP_IDS.length * 5);
  expect(lying.calls).toBeLessThan(CALL_BUDGET);

  // Tap the Titanic: her card, in plain words.
  const at = await page.evaluate(() =>
    window.__shipwreckLineup!.screenOf("titanic")
  );
  expect(at).not.toBeNull();
  await page.mouse.click(at!.x, at!.y);
  const card = page.getByTestId("shipwreck-lineup-card");
  await expect(card).toContainText("Titanic");
  await expect(card).toContainText("269 metres (883 feet) long.");
  await page.getByTestId("shipwreck-lineup-card-close").click();
  await expect(card).toHaveCount(0);

  // Stand them up: they stand, still within the budget, and the card
  // says how tall.
  await page.getByTestId("shipwreck-lineup-stand").click();
  await expect(page.getByTestId("shipwreck-lineup-stand")).toHaveText(
    /Lie them down/
  );
  await settled(page);
  const standing = await page.evaluate(() => window.__shipwreckLineup!.info());
  expect(standing.mode).toBe("stand");
  expect(standing.calls).toBeLessThan(CALL_BUDGET);
  const up = await page.evaluate(() =>
    window.__shipwreckLineup!.screenOf("titanic")
  );
  await page.mouse.click(up!.x, up!.y);
  await expect(card).toContainText("Stood on her stern");

  // Drag along the row: the view moves.
  await page.getByTestId("shipwreck-lineup-card-close").click();
  const before = await page.evaluate(() => window.__shipwreckLineup!.view());
  await page.mouse.wheel(0, -600);
  await page.mouse.move(600, 300);
  await page.mouse.down();
  await page.mouse.move(400, 300, { steps: 5 });
  await page.mouse.up();
  const after = await page.evaluate(() => window.__shipwreckLineup!.view());
  expect(after!.halfW).toBeLessThan(before!.halfW);
  await expect(card).toHaveCount(0);

  // Back: the title and its night scene again.
  await page.getByTestId("shipwreck-lineup-back").click();
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await expect(page.getByTestId("shipwreck-stage")).toBeVisible();
  await page.waitForFunction(
    () => (window.__shipwreckRenderInfo?.calls ?? 0) > 0,
    null,
    { timeout: 60_000 }
  );
  expect(errors).toEqual([]);
});

for (const [width, height] of [
  [744, 1133],
  [1133, 744],
  [390, 844],
]) {
  test(`the line-up fits ${width}x${height} with its controls on screen @smoke`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/shipwreck");
    await page.getByTestId("shipwreck-lineup-open").click();
    await expect(page.getByTestId("shipwreck-lineup")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
    for (const id of [
      "shipwreck-lineup-back",
      "shipwreck-lineup-fit",
      "shipwreck-lineup-stand",
    ]) {
      const box = await page.getByTestId(id).boundingBox();
      expect(box, id).not.toBeNull();
      expect(box!.x, id).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, id).toBeLessThanOrEqual(width);
      expect(box!.y + box!.height, id).toBeLessThanOrEqual(height);
      expect(Math.min(box!.width, box!.height), id).toBeGreaterThanOrEqual(44);
    }
  });
}
