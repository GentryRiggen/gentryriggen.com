import { test, expect, type Page } from "@playwright/test";
import { SHIP_IDS } from "@/lib/shipwreck/ships";

/**
 * Draw calls with every hull and landmark on screen (R13). Each ship's low
 * tier is 7 to 20 calls; 160 until 1.38, when the Empress (11) and the
 * Storstad (10) took the row to 161 with thirteen ships. 1.39's American
 * Heritage and Atlantic Asphalt took it to 179 standing: the budget rose
 * by the 18 they add. 1.43's Carnival Triumph takes the row to 206 lying
 * down: the budget rises to 214, keeping a little headroom. 1.44's
 * Endurance takes it to 216 lying down: the budget rises to 224. 1.46's
 * Andrea Doria and Stockholm take it to 236 lying down (20 more): the
 * budget rises to 244. 1.47's Queen Elizabeth and 1.48's Queen Mary take
 * it to 258 lying down (22 more): the budget rises to 266.
 * The Vasa, the Lexington, the Felicity Ace and the $1 yacht since took it
 * to 278, and 1.76's Arizona adds one: the budget rises to 287.
 * The Tokio Express and the Queen Anne's Revenge take it to 294 lying
 * down: the budget rises to 302.
 */
const CALL_BUDGET = 302;

async function openLineUp(page: Page) {
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-tab-games").click();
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

  await page.screenshot({ path: "test-results/lineup-row.png" });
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

  // Tap the Icon of the Seas: the biggest, sailing today.
  const icon = await page.evaluate(() =>
    window.__shipwreckLineup!.screenOf("icon")
  );
  expect(icon).not.toBeNull();
  await page.mouse.click(icon!.x, icon!.y);
  await expect(card).toContainText("Icon of the Seas");
  await expect(card).toContainText(
    "The biggest ship in the game, and one of the biggest in the world. She is sailing today and has never sunk."
  );
  await expect(card).not.toContainText("made-up");
  await page.screenshot({ path: "test-results/lineup-icon-card.png" });
  await page.getByTestId("shipwreck-lineup-card-close").click();
  await expect(card).toHaveCount(0);

  // Her sisters at sea today: the Legend ties her for the biggest, the
  // Wonder is one of the biggest in the world.
  const SEAS = [
    {
      ship: "legend",
      name: "Legend of the Seas",
      line: "The biggest ship in the game, and one of the biggest in the world. She is sailing today and has never sunk.",
    },
    {
      ship: "wonder",
      name: "Wonder of the Seas",
      line: "One of the biggest ships in the world, almost as long as the Icon of the Seas. She is sailing today and has never sunk.",
    },
  ] as const;
  for (const { ship, name, line } of SEAS) {
    const at = await page.evaluate(
      (id) => window.__shipwreckLineup!.screenOf(id),
      ship
    );
    expect(at, `${ship} in the row`).not.toBeNull();
    // On screen, not just placed: the tap lands on her.
    expect(at!.x, `${ship} on screen`).toBeGreaterThan(0);
    expect(at!.x, `${ship} on screen`).toBeLessThan(1133);
    expect(at!.y, `${ship} on screen`).toBeGreaterThan(0);
    expect(at!.y, `${ship} on screen`).toBeLessThan(744);
    await page.mouse.click(at!.x, at!.y);
    await expect(card).toContainText(name);
    await expect(card).toContainText(line);
    await expect(card).not.toContainText("made-up");
    await page.screenshot({ path: `test-results/lineup-${ship}-card.png` });
    await page.getByTestId("shipwreck-lineup-card-close").click();
    await expect(card).toHaveCount(0);
  }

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

/** Tap a ship in the row (her card opens). */
async function tapShip(page: Page, id: string) {
  const at = await page.evaluate(
    (i) => window.__shipwreckLineup!.screenOf(i),
    id
  );
  expect(at, id).not.toBeNull();
  await page.mouse.click(at!.x, at!.y);
  await expect(page.getByTestId("shipwreck-lineup-card")).toBeVisible();
}

async function wears(page: Page, id: string, livery: string) {
  await page.waitForFunction(
    ([i, l]) => window.__shipwreckLineup?.info().liveries[i] === l,
    [id, livery] as const
  );
}

test("line them up: repaint ships in their cards, within the budget, remembered", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await openLineUp(page);
  // Each ship starts in her real paint (nothing saved yet).
  const first = await page.evaluate(() => window.__shipwreckLineup!.info());
  expect(first.liveries.titanic).toBe("white-star-1912");

  // Three ships in fun paints, each from her card's chips.
  const picks: Array<[string, string]> = [
    ["titanic", "fun-cunard"],
    ["lusitania", "fun-lavender"],
    ["fitzgerald", "fun-blue-hull"],
  ];
  const card = page.getByTestId("shipwreck-lineup-card");
  for (const [ship, livery] of picks) {
    await tapShip(page, ship);
    const chip = card.locator(
      `[data-testid="shipwreck-paint"][data-livery="${livery}"]`
    );
    const box = await chip.boundingBox();
    expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(56);
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await wears(page, ship, livery);
    await page.getByTestId("shipwreck-lineup-card-close").click();
  }

  // The whole row again (no flight): every hull, still within the budget.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByTestId("shipwreck-lineup-fit").click();
  await page.waitForFunction(
    (n) => (window.__shipwreckLineup?.info().calls ?? 0) > n,
    SHIP_IDS.length * 5
  );
  const painted = await page.evaluate(() => window.__shipwreckLineup!.info());
  expect(painted.calls).toBeLessThan(CALL_BUDGET);

  // Her paint in the game too: the title's Titanic wears it.
  await page.getByTestId("shipwreck-lineup-back").click();
  await page.getByTestId("shipwreck-ship-titanic").click();
  await expect(page.getByTestId("shipwreck-livery")).toHaveAttribute(
    "data-current",
    "fun-cunard"
  );

  // And after a reload, the row starts in the paints they picked.
  await page.reload();
  await openLineUp(page);
  for (const [ship, livery] of picks) await wears(page, ship, livery);
  expect(errors).toEqual([]);
});

test("a phone on its side: every paint in her card shows without scrolling @smoke", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await openLineUp(page);
  await page.getByTestId("shipwreck-lineup-fit").click();
  await settled(page);
  await tapShip(page, "titanic");
  const card = page.getByTestId("shipwreck-lineup-card");
  const body = page.getByTestId("shipwreck-lineup-card-body");
  const scrolls = await body.evaluate(
    (el) => el.scrollHeight - el.clientHeight
  );
  expect(scrolls).toBeLessThanOrEqual(1);
  const box = (await card.boundingBox())!;
  for (const chip of await card.getByTestId("shipwreck-paint").all()) {
    const b = (await chip.boundingBox())!;
    expect(b.y).toBeGreaterThanOrEqual(box.y);
    expect(b.y + b.height).toBeLessThanOrEqual(box.y + box.height);
  }
  // The cross is on screen and closes it.
  await page.getByTestId("shipwreck-lineup-card-close").click();
  await expect(card).toHaveCount(0);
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
    await page.getByTestId("shipwreck-tab-games").click();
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

for (const [width, height] of [
  [1180, 820],
  [390, 844],
  [844, 390],
]) {
  test(`the whole row at ${width}x${height}: the Seas ships' whole names, overlapping nothing`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openLineUp(page);
    await page.getByTestId("shipwreck-lineup-fit").click();
    await settled(page);
    for (const [id, name] of [
      ["icon", "Icon"],
      ["legend", "Legend"],
      ["wonder", "Wonder"],
    ]) {
      const label = page.getByTestId(`shipwreck-lineup-label-${id}`);
      await expect(label, id).toBeVisible();
      await expect(label, id).toContainText(name);
      await expect(
        page.getByTestId(`shipwreck-lineup-label-sub-${id}`),
        id
      ).toHaveText("of the Seas");
    }
    // Every name's box, as drawn: on screen, and none on another.
    const boxes = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '[data-testid^="shipwreck-lineup-label-"]:not([data-testid*="-sub-"])'
        ),
      ].map((e) => {
        const r = e.getBoundingClientRect();
        return {
          id: e.dataset.testid ?? "",
          x0: r.left,
          x1: r.right,
          y0: r.top,
          y1: r.bottom,
        };
      })
    );
    for (const b of boxes) {
      expect(b.x0, b.id).toBeGreaterThanOrEqual(0);
      expect(b.x1, b.id).toBeLessThanOrEqual(width);
      expect(b.y0, b.id).toBeGreaterThanOrEqual(0);
    }
    const clashes: string[] = [];
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1)
          clashes.push(`${a.id} / ${b.id}`);
      }
    expect(clashes).toEqual([]);
  });
}
