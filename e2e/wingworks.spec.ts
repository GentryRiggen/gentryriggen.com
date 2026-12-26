import { test, expect, type Page } from "@playwright/test";

/** Opens the hangar and waits for the save and the test hook. */
async function open(page: Page) {
  await page.goto("/wingworks");
  await page.waitForFunction(() => Boolean(window.__wingworks));
  await expect(page.getByTestId("wingworks-waiting")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Fly" })).toBeVisible();
}

const state = (page: Page) => page.evaluate(() => window.__wingworks!.state());

test("the hangar fits the screen without scrolling sideways @smoke", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.getByTestId("game-menu-open")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the starter plane is shown; a wing placed then undone leaves it as it was", async ({
  page,
}) => {
  await open(page);
  const before = await state(page);
  expect(before.name).toBe("Starter");
  expect(before.parts.length).toBeGreaterThan(5);

  // Take a wing off, then put it back where it was, then undo that.
  const wing = before.parts.find((p) => p.part === "wing-small")!;
  await page.evaluate((uid) => window.__wingworks!.remove(uid), wing.uid);
  const bare = await state(page);
  expect(bare.parts.length).toBeLessThan(before.parts.length);
  const placed = await page.evaluate(() =>
    window.__wingworks!.place("wing-small", "root", "wing-r")
  );
  expect(placed).toBe(true);
  expect((await state(page)).parts.length).toBe(before.parts.length);
  await page.evaluate(() => window.__wingworks!.undo());
  expect((await state(page)).parts.length).toBe(bare.parts.length);
  await page.evaluate(() => window.__wingworks!.undo());
  expect((await state(page)).parts.map((p) => p.part)).toEqual(
    before.parts.map((p) => p.part)
  );
});

test("Fly shows the flight HUD and Hangar returns with the plane unchanged", async ({
  page,
}) => {
  await open(page);
  const before = await state(page);
  await page.getByRole("button", { name: "Fly" }).click();
  await expect(page.getByTestId("flight")).toBeVisible();
  await expect(page.getByTestId("flight-fuel")).toBeVisible();
  await page.evaluate(() => window.__wingworks!.flight?.fastForward(4));
  await page.getByRole("button", { name: "Back to hangar" }).click();
  await expect(page.getByRole("button", { name: "Fly" })).toBeVisible();
  expect(await state(page)).toEqual(before);
});

test("a delivery to Palm Key: picked on the board, landed there, its stars kept after a reload", async ({
  page,
}) => {
  // A real landing and a reload: slow in a software-drawn browser.
  test.setTimeout(120_000);
  await open(page);
  await page.getByTestId("board-button").click();
  await page.getByTestId("job-crate-next-door").click();
  await expect(page.getByTestId("job-chip")).toBeVisible();
  await page.getByRole("button", { name: "Fly" }).click();
  await page.waitForFunction(() => Boolean(window.__wingworks?.flight));
  await expect(page.getByTestId("job-strip")).toBeVisible({ timeout: 30_000 });
  // Off the home runway, then put on Palm Key's approach (runway palm,
  // centre 2300, -900, heading 2.77) for the robot pilot to land.
  expect(
    await page.evaluate(() => window.__wingworks!.flight!.fastForward(15))
  ).toBe("flying");
  await page.evaluate(() => {
    const h = 2.77;
    window.__wingworks!.flight!.place({
      x: 2300 - 1700 * Math.cos(h),
      y: 110,
      z: -900 - 1700 * Math.sin(h),
      heading: h,
    });
  });
  expect(
    await page.evaluate(() => window.__wingworks!.flight!.land(400, "palm"))
  ).toBe("landed");
  const card = page.getByTestId("flight-end");
  // The card waits 0.6 s of drawn frames, slow in a software-drawn browser.
  await expect(card).toHaveAttribute("data-ending", "delivered", {
    timeout: 30_000,
  });
  await expect(card.getByRole("heading")).toHaveText("Delivered");
  const stars = Number(
    await card.getByTestId("delivery-stars").getAttribute("data-stars")
  );
  expect(stars).toBeGreaterThanOrEqual(1);
  expect((await state(page)).found).toContain("land-palm");
  await page.reload();
  await open(page);
  expect((await state(page)).stars["crate-next-door"]).toBe(stars);
});

test("a plane that can't lift ends in Can't lift off, and Back leaves it unchanged", async ({
  page,
}) => {
  await open(page);
  // Take every wing off: the prop still pulls, but nothing lifts it.
  for (;;) {
    const s = await state(page);
    const wing = s.parts.find((p) => p.part === "wing-small");
    if (!wing) break;
    await page.evaluate((uid) => window.__wingworks!.remove(uid), wing.uid);
  }
  const before = await state(page);
  expect(before.parts.some((p) => p.part === "wing-small")).toBe(false);
  await page.getByRole("button", { name: "Fly" }).click();
  await expect(page.getByTestId("flight")).toBeVisible();
  await page.waitForFunction(() => Boolean(window.__wingworks?.flight));
  const phase = await page.evaluate(() =>
    window.__wingworks!.flight!.fastForward(12)
  );
  expect(phase).toBe("stuck");
  const card = page.getByTestId("flight-end");
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-ending", "stuck");
  await expect(card.getByRole("heading")).toHaveText("Can't lift off");
  await expect(card.getByRole("button", { name: /Fly again/ })).toHaveCount(0);
  await card.getByRole("button", { name: /Hangar/ }).click();
  await expect(page.getByRole("button", { name: "Fly" })).toBeVisible();
  expect(await state(page)).toEqual(before);
});

test("a crazy plane flies: balloons rise, the booster button fires and they drop off", async ({
  page,
}) => {
  await open(page);
  // A balloon on each wing tip and a booster under each wing (mirror on).
  const wing = (await state(page)).parts.find((p) => p.part === "wing-small")!;
  for (const [part, socket] of [
    ["balloon", "tip"],
    ["booster", "under"],
  ] as const) {
    const placed = await page.evaluate(
      ([part, owner, socket]) => window.__wingworks!.place(part, owner, socket),
      [part, wing.uid, socket] as const
    );
    expect(placed).toBe(true);
  }
  await page.getByRole("button", { name: "Fly" }).click();
  await expect(page.getByTestId("flight")).toBeVisible();
  await page.waitForFunction(() => Boolean(window.__wingworks?.flight));
  const y0 = (await page.evaluate(() => window.__wingworks!.flight!.where())).y;
  // The balloons lift it off; the propeller keeps the boosters for the button.
  expect(
    await page.evaluate(() => window.__wingworks!.flight!.fastForward(3))
  ).toBe("flying");
  const booster = page.getByRole("button", { name: "Booster" });
  await expect(booster).toBeVisible();
  await expect(booster).not.toHaveAttribute("data-spent", "true");
  await booster.click();
  await page.waitForFunction(
    () =>
      Object.keys(window.__wingworks!.flight!.clever().boosterLeft).length > 0
  );
  await expect(booster).toHaveAttribute("data-spent", "true");
  // They burn for a few seconds, then let go.
  expect(
    await page.evaluate(() => window.__wingworks!.flight!.fastForward(6))
  ).toBe("flying");
  const after = await page.evaluate(() => ({
    y: window.__wingworks!.flight!.where().y,
    parts: window.__wingworks!.flight!.parts(),
    lit: Object.keys(window.__wingworks!.flight!.clever().boosterLeft).length,
  }));
  expect(after.y).toBeGreaterThan(y0 + 20);
  expect(after.lit).toBe(0);
  expect(after.parts).not.toContain("booster");
  expect(after.parts.filter((p) => p === "balloon")).toHaveLength(2);
});

test("the sound switch is remembered across a reload", async ({ page }) => {
  await open(page);
  await page.getByTestId("game-menu-open").click();
  const toggle = page.getByTestId("sound-toggle");
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__wingworks));
  await page.getByTestId("game-menu-open").click();
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute(
    "aria-checked",
    "false"
  );
  expect((await state(page)).sound).toBe(false);
});

test("a renamed plane survives a reload", async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.__wingworks!.rename("Red Arrow"));
  await expect(
    page.getByRole("button", { name: "My planes: Red Arrow" })
  ).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__wingworks));
  await expect(
    page.getByRole("button", { name: "My planes: Red Arrow" })
  ).toBeVisible();
  expect((await state(page)).name).toBe("Red Arrow");
});

test("on a phone the bin never covers the tray", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await open(page);
  const bin = await page.getByTestId("bin").boundingBox();
  const tray = await page.getByTestId("parts-tray").boundingBox();
  expect(bin).not.toBeNull();
  expect(tray).not.toBeNull();
  const apart =
    bin!.x + bin!.width <= tray!.x ||
    tray!.x + tray!.width <= bin!.x ||
    bin!.y + bin!.height <= tray!.y ||
    tray!.y + tray!.height <= bin!.y;
  expect(apart).toBe(true);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("a part can be placed from the keyboard", async ({ page }) => {
  await open(page);
  const before = await state(page);
  const wing = before.parts.find((p) => p.part === "wing-small")!;
  await page.evaluate((uid) => window.__wingworks!.remove(uid), wing.uid);
  const bare = await state(page);
  // Focus the tile (the wings group is open), pick the wing up, place it.
  await page.getByTestId("tile-wing-small").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect
    .poll(async () => (await state(page)).parts.length)
    .toBeGreaterThan(bare.parts.length);
});
