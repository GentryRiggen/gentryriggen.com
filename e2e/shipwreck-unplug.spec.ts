import { test, expect } from "@playwright/test";

/**
 * Unplug! (1.96): the plug out, the ship stuck and shoved through, the sea
 * bed searched, the sea filled again, and a find kept after a reload. Local
 * only (CI runs `smoke.spec.ts`).
 */

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "WebGL is only reliable in headless Chromium"
);

test("pulls the plug, looks about the sea bed and fills it up", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-unplug-open").click();
  await page.waitForFunction(
    () => window.__shipwreckUnplug?.info().isReady === true,
    null,
    { timeout: 90_000 }
  );
  const info = () => page.evaluate(() => window.__shipwreckUnplug!.info());
  const skip = (s: number) =>
    page.evaluate((x) => window.__shipwreckUnplug!.skip(x), s);
  const root = page.getByTestId("shipwreck-unplug");

  // Four pulls on the button, and one on the sea itself.
  for (let i = 0; i < 4; i += 1)
    await page.getByTestId("shipwreck-unplug-heave").click();
  const box = (await root.boundingBox())!;
  await page.mouse.click(box.width / 2, box.height * 0.45);
  await expect(root).toHaveAttribute("data-phase", "pop");
  await skip(5);
  await expect(root).toHaveAttribute("data-phase", "drain");
  await page.mouse.click(box.width / 2, box.height * 0.6);
  await page.getByTestId("shipwreck-unplug-duck").click();
  await expect.poll(async () => (await info()).thrown).toBe(2);
  await skip(25);
  await expect(root).toHaveAttribute("data-phase", "stuck");
  for (let i = 0; i < 6; i += 1)
    await page.getByTestId("shipwreck-unplug-shove").click();
  await skip(2);
  await expect(root).toHaveAttribute("data-phase", "ride");
  // Down the drain: a hand on the button, and on to the tap.
  const right = (await page
    .getByTestId("shipwreck-unplug-steer-right")
    .boundingBox())!;
  await page.mouse.move(right.x + 20, right.y + 20);
  await page.mouse.down();
  await skip(3);
  await page.mouse.up();
  await skip(50);
  await expect(page.getByTestId("shipwreck-unplug-rode")).toContainText(
    "BONK!"
  );
  const best = await page.evaluate(
    () => JSON.parse(localStorage.getItem("shipwreck:v1")!).drainBest
  );
  expect(best).toBeGreaterThan(0);
  await page.getByTestId("shipwreck-unplug-ride-on").click();
  await skip(12);
  await expect(root).toHaveAttribute("data-phase", "dry");

  // The octopus runs off twice, then gives up: tapped where it is.
  for (let i = 0; i < 3; i += 1) {
    await page.waitForTimeout(2600);
    const angle = await page.evaluate(() => {
      const h = window.__shipwreckUnplug!;
      return h.info().things.find((t) => t.id === "octopus")!.angle;
    });
    if (i === 0)
      await page.evaluate((a) => window.__shipwreckUnplug!.look(a), angle);
    await expect(page.getByTestId("shipwreck-unplug-find")).toHaveCount(0);
    await page.waitForTimeout(400);
    const spot = await page.evaluate(() =>
      window.__shipwreckUnplug!.spot("octopus")
    );
    expect(spot).not.toBeNull();
    await page.mouse.click(spot![0], spot![1]);
  }
  await expect(page.getByTestId("shipwreck-unplug-find")).toContainText(
    "octopus"
  );
  await page.getByTestId("shipwreck-unplug-next").click();
  await expect(page.getByTestId("shipwreck-unplug-count")).toContainText(
    "1 of"
  );

  await page.getByTestId("shipwreck-unplug-fill").click();
  await skip(20);
  await expect(page.getByTestId("shipwreck-unplug-done")).toContainText(
    "found 1 of"
  );
  await page.getByTestId("shipwreck-unplug-again").click();
  await expect(root).toHaveAttribute("data-phase", "ready");
  await page.getByTestId("shipwreck-unplug-back").click();
  await expect(page.getByTestId("shipwreck-unplug-open")).toBeVisible();
  const kept = await page.evaluate(
    () => JSON.parse(localStorage.getItem("shipwreck:v1")!).seabed
  );
  expect(kept).toEqual(["octopus"]);
  expect(errors).toEqual([]);
});
