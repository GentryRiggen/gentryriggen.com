import { test, expect, type Page } from "@playwright/test";

/** Bath time (1.70): a 3D-printed toy ship in the bath, start to finish. */

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "WebGL is only reliable in Chromium"
);

const info = (page: Page) =>
  page.evaluate(() => window.__shipwreckBath!.info());

async function until(page: Page, phase: string) {
  await page.waitForFunction(
    (p) => window.__shipwreckBath?.info().phase === p,
    phase,
    { timeout: 60_000 }
  );
}

async function afloat(page: Page, ship: string) {
  await page.waitForFunction(
    (id) => {
      const i = window.__shipwreckBath?.info();
      return Boolean(i && i.ship === id && i.isReady && i.phase === "float");
    },
    ship,
    { timeout: 90_000 }
  );
}

/** Plays to the end of a sinking at once. */
async function toTheEnd(page: Page) {
  await until(page, "sinking");
  await page.evaluate(() => {
    const { total, clock } = window.__shipwreckBath!.info();
    window.__shipwreckBath!.skip((total ?? 0) - clock);
  });
  await until(page, "done");
}

test("an ice cube, the plug, another toy, holes, and out again", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-bath-open").click();
  await afloat(page, "titanic");
  // One WebGL context: the night scene is gone while the bath is up.
  await expect(page.getByTestId("shipwreck-stage")).toHaveCount(0);

  await page.getByTestId("shipwreck-bath-filament-red").click();
  await page.getByTestId("shipwreck-bath-ice").click();
  await toTheEnd(page);
  expect((await info(page)).sank).toBe(true);
  await expect(page.getByTestId("shipwreck-bath-end")).toContainText(
    "The real Titanic went down just like this"
  );

  await page.getByTestId("shipwreck-bath-plug").click();
  await until(page, "empty");
  await page.getByTestId("shipwreck-bath-fill").click();
  await until(page, "float");

  await page.getByTestId("shipwreck-bath-toys").click();
  await page.getByTestId("shipwreck-bath-toy-fitzgerald").click();
  await afloat(page, "fitzgerald");
  await page.waitForTimeout(1500);
  await page.getByTestId("shipwreck-bath-holes").click();
  await expect(page.getByTestId("shipwreck-bath-water")).toBeDisabled();
  await page.waitForTimeout(800);
  const shipAt = (await info(page)).shipAt!;
  for (const dx of [-110, -70, -30, 10, 50, 90]) {
    await page.mouse.click(shipAt[0] + dx, shipAt[1] + 8 + dx * 0.12);
    await page.waitForTimeout(150);
  }
  expect((await info(page)).pokes).toBeGreaterThanOrEqual(4);
  await page.getByTestId("shipwreck-bath-water").click();
  await toTheEnd(page);
  expect((await info(page)).sank).toBe(true);

  // Her toy and her plastic are kept.
  await page.getByTestId("shipwreck-bath-back").click();
  await expect(page.getByTestId("shipwreck-bath-open")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-bath-open").click();
  await afloat(page, "fitzgerald");
  expect((await info(page)).filament).toBe("red");
  expect(errors).toEqual([]);
});

test("everything fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-bath-open").click();
  await afloat(page, "titanic");
  for (const id of [
    "ice",
    "duck",
    "splash",
    "holes",
    "toys",
    "back",
    "sound",
    "look",
  ]) {
    const box = (await page.getByTestId(`shipwreck-bath-${id}`).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(375);
    expect(box.y + box.height).toBeLessThanOrEqual(667);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test("the bathroom's twelve surprises, kept", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-bath-open").click();
  await afloat(page, "titanic");
  await page.getByTestId("shipwreck-bath-look").click();
  await page.waitForTimeout(3500);
  const ids = [
    ...["duck", "cat", "shark", "chest", "diver", "printer"],
    ...["window", "shower", "taps", "bottles", "toilet", "lights"],
  ];
  for (const [i, id] of ids.entries()) {
    // (The shark swims and a soap bubble may drift in the way: tap again.)
    await expect(async () => {
      const at = await page.evaluate(
        (s) => window.__shipwreckBath!.spot(s),
        id
      );
      await page.mouse.click(at![0], at![1]);
      expect((await info(page)).surprises).toBe(i + 1);
    }).toPass({ timeout: 15_000 });
  }
  await expect(page.getByTestId("shipwreck-bath-words")).toContainText("hat");
  await page.getByTestId("shipwreck-bath-look-back").click();
  await expect(page.getByTestId("shipwreck-bath-ice")).toBeVisible();

  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-bath-open").click();
  await afloat(page, "titanic");
  expect((await info(page)).surprises).toBe(12);
  expect(errors).toEqual([]);
});

test.describe("on an iPad's screen", () => {
  test.use({ deviceScaleFactor: 2 });
  test("the 3D bath eases off on a slow device, and stays there", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 900, height: 600 });
    await page.goto("/shipwreck");
    await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));
    await page.getByTestId("shipwreck-tab-games").click();
    await page.getByTestId("shipwreck-bath-open").click();
    await afloat(page, "titanic");
    // Every frame costs far too long, as on an old iPad.
    await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>(
        '[data-testid="shipwreck-bath-canvas"] canvas'
      )!;
      const sizes: number[] = [];
      Object.assign(window, { __sizes: sizes });
      new MutationObserver(() => sizes.push(canvas.width)).observe(canvas, {
        attributes: true,
        attributeFilter: ["width"],
      });
      const slow = () => {
        const until = performance.now() + 40;
        while (performance.now() < until);
        requestAnimationFrame(slow);
      };
      requestAnimationFrame(slow);
    });
    await page.waitForTimeout(6000);
    for (const id of ["red", "blue", "gold", "red"]) {
      await page.getByTestId(`shipwreck-bath-filament-${id}`).click();
      await page.waitForTimeout(700);
    }
    const sizes = await page.evaluate(
      () => (window as unknown as { __sizes: number[] }).__sizes
    );
    // Only ever smaller, and only when the screen had pixels to give up.
    expect(sizes.length).toBeGreaterThan(0);
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
  });
});

test("Bath time in 2D: slime, a throw, holes, the end, and kept", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-bath-open").click();
  await afloat(page, "titanic");
  await page.getByTestId("shipwreck-bath-flip").click();
  await expect(page.getByTestId("shipwreck-bath-flat")).toBeVisible();
  await expect(page.getByTestId("shipwreck-bath-canvas")).toHaveCount(0);
  await afloat(page, "titanic");
  expect((await info(page)).isFlat).toBe(true);
  await page.getByTestId("shipwreck-bath-goo").click();
  await expect(page.getByTestId("shipwreck-bath-words")).toContainText("Slime");
  expect((await info(page)).goo).toBe("slime");

  // Picked up, she comes along; let go, she falls back in.
  await page.waitForTimeout(3000);
  const at = (await info(page)).shipAt!;
  await page.mouse.move(at[0], at[1]);
  await page.mouse.down();
  await page.mouse.move(at[0], at[1] - 200, { steps: 12 });
  expect((await info(page)).shipAt![1]).toBeLessThan(at[1] - 60);
  await page.mouse.up();
  await page.waitForTimeout(4000);
  expect(Math.abs((await info(page)).shipAt![1] - at[1])).toBeLessThan(40);

  await page.getByTestId("shipwreck-bath-holes").click();
  await page.waitForTimeout(1000);
  const her = (await info(page)).shipAt!;
  for (let i = 0; i < 9; i += 1) {
    await page.mouse.click(her[0] - 200 + i * 48, her[1]);
    await page.waitForTimeout(80);
  }
  expect((await info(page)).pokes).toBeGreaterThanOrEqual(8);
  await page.getByTestId("shipwreck-bath-water").click();
  await toTheEnd(page);
  expect((await info(page)).sank).toBe(true);
  await page.getByTestId("shipwreck-bath-again").click();
  await page.getByTestId("shipwreck-bath-ice").click();
  await toTheEnd(page);
  await page.getByTestId("shipwreck-bath-plug").click();
  await until(page, "empty");

  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));
  await page.getByTestId("shipwreck-tab-games").click();
  await page.getByTestId("shipwreck-bath-open").click();
  await afloat(page, "titanic");
  expect((await info(page)).isFlat).toBe(true);
  await page.getByTestId("shipwreck-bath-flip").click();
  await expect(page.getByTestId("shipwreck-bath-canvas")).toBeVisible();
  await afloat(page, "titanic");
  expect(errors).toEqual([]);
});
