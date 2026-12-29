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
  await page.getByTestId("shipwreck-tab-games").click();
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
  // A piano too, and another where the sea is tapped.
  await page.getByTestId("shipwreck-unplug-piano").click();
  await expect(page.getByTestId("shipwreck-unplug-piano")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await page.mouse.click(box.width / 2, box.height * 0.6);
  await expect.poll(async () => (await info()).thrown).toBe(4);
  await skip(25);
  await expect(root).toHaveAttribute("data-phase", "stuck");
  for (let i = 0; i < 6; i += 1)
    await page.getByTestId("shipwreck-unplug-shove").click();
  await skip(2);
  await expect(root).toHaveAttribute("data-phase", "ride");
  // Down the drain: a hand on the button, and out at the Moon.
  await page.evaluate(() => window.__shipwreckUnplug!.end("moon"));
  const right = (await page
    .getByTestId("shipwreck-unplug-steer-right")
    .boundingBox())!;
  await page.mouse.move(right.x + 20, right.y + 20);
  await page.mouse.down();
  await skip(3);
  await page.mouse.up();
  await skip(50);
  await expect(page.getByTestId("shipwreck-unplug-rode")).toContainText(
    "Place 1 of 4"
  );
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("shipwreck:v1")!)
  );
  expect(saved.drainBest).toBeGreaterThan(0);
  expect(saved.drainEnds).toEqual(["moon"]);
  // Every thing there is poked where it is, and then the UFO comes.
  await page.waitForTimeout(600);
  for (const id of ["diver", "floaty", "tan", "earth"]) {
    const at = (await info()).stay!.spots[id]!;
    await page.mouse.click(at[0], at[1]);
    await expect.poll(async () => (await info()).stay!.poked).toContain(id);
  }
  await expect(page.getByTestId("shipwreck-unplug-words")).toContainText(
    "UFO",
    { timeout: 15_000 }
  );
  await page.getByTestId("shipwreck-unplug-ride-on").click();
  await expect(root).toHaveAttribute("data-phase", "gulp", { timeout: 15_000 });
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

  // The buggy: a thumb pushed up, off she goes, and down the plug hole.
  await page.getByTestId("shipwreck-unplug-drive").click();
  await expect.poll(async () => (await info()).drive).not.toBeNull();
  await page.waitForTimeout(1500);
  const from = (await info()).drive!;
  await page.mouse.move(box.width * 0.4, box.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(box.width * 0.4, box.height * 0.6 - 90, { steps: 4 });
  await page.waitForTimeout(700);
  await page.mouse.up();
  const to = (await info()).drive!;
  expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(4);
  const next = page.getByTestId("shipwreck-unplug-next");
  await page.waitForTimeout(400);
  if (await next.isVisible()) await next.click();
  await page.evaluate(() => window.__shipwreckUnplug!.put(24, 0, Math.PI));
  await page.evaluate(() => window.__shipwreckUnplug!.drive(0, -1));
  await expect(page.getByTestId("shipwreck-unplug-words")).toContainText(
    "PLUG HOLE",
    { timeout: 15_000 }
  );
  await page.evaluate(() => window.__shipwreckUnplug!.drive(0, 0));
  await page.waitForTimeout(400);

  await page.getByTestId("shipwreck-unplug-fill").click();
  await skip(20);
  await expect(page.getByTestId("shipwreck-unplug-done")).toContainText(
    /found \d+ of/
  );
  await page.getByTestId("shipwreck-unplug-again").click();
  await expect(root).toHaveAttribute("data-phase", "ready");
  await page.getByTestId("shipwreck-unplug-back").click();
  await expect(page.getByTestId("shipwreck-unplug-open")).toBeVisible();
  const kept = await page.evaluate(
    () => JSON.parse(localStorage.getItem("shipwreck:v1")!).seabed
  );
  expect(kept).toContain("octopus");
  expect(errors).toEqual([]);
});
