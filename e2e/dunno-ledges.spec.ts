import { expect, test, type Page } from "@playwright/test";
import { LADDER } from "../lib/quiz/games/ledges/facts";
import { said, stubDunno, view, type Stub } from "./support/dunnoStub";

// Ledges, the game next to the round: sums, a wall and ink that runs out.

const KEY = "quiz:ledges:v1";
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });
const dunno = (page: Page) => page.getByTestId("ledges-dunno");
const height = (page: Page, n: number) =>
  expect(dunno(page)).toHaveAttribute("data-height", String(n));

/** They know the first sums, so on those the ink runs out. */
const knowsSome = (best: number) => ({
  best,
  rung: 2,
  isFound: true,
  pace: 1_500,
  asked: 60,
  recent: "1111011111",
  onRung: "1111",
  facts: Object.fromEntries(
    [...LADDER[0].ids, ...LADDER[1].ids].map((id, at) => [
      id,
      { right: 3, ms: 1_500, at },
    ])
  ),
  isQuiet: false,
  hasSeen: { hop: true, ink: true },
});

interface Opened {
  stub: Stub;
  errors: string[];
  /** Everything the page asked for since they pressed Play. */
  asked: string[];
}

async function home(
  page: Page,
  { best, ...change }: { best?: number; round?: Stub["round"] } = {}
): Promise<Opened> {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const stub = await stubDunno(page, change);
  if (best !== undefined) {
    await page.addInitScript(
      ([key, kept]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, kept);
      },
      [KEY, JSON.stringify({ robin: knowsSome(best) })]
    );
  }
  await page.goto("/dunno");
  await expect(button(page, "Robin")).toBeVisible();
  await page.waitForTimeout(600);
  await button(page, "Robin").click();
  return { stub, errors, asked: [] };
}

async function play(page: Page, { asked }: Opened) {
  await page.waitForTimeout(600);
  await button(page, "Play").click();
  await expect(dunno(page)).toBeVisible();
  page.on("request", (request) => asked.push(request.url()));
}

/** What belongs in the gap of the sum on the card. */
async function answer(page: Page) {
  const sum = await page.locator("[data-sum]").getAttribute("data-sum");
  const [a, op, b, , total] = sum!.split(" ");
  if (b === "?") return Number(total) - Number(a);
  const [x, y] = [Number(a), Number(b)];
  return { "+": x + y, "−": x - y, "×": x * y, "÷": x / y }[op]!;
}

async function tap(page: Page, isRight = true) {
  await expect(dunno(page)).toHaveAttribute("data-moment", "asking");
  const right = String(await answer(page));
  const ledges = page.getByRole("group", { name: "Ledges" });
  const names = await ledges
    .getByRole("button")
    .evaluateAll((all) => all.map((one) => one.getAttribute("aria-label")!));
  expect(new Set(names).size).toBe(3);
  const name = names.find((one) => (one === right) === isRight)!;
  await ledges.getByRole("button", { name, exact: true }).click();
}

test("up for a right one, down for a wrong one, and nobody is told", async ({
  page,
}) => {
  const opened = await home(page);
  await play(page, opened);
  await expect(page.getByText(/Tap the right answer/)).toBeVisible();
  for (let up = 1; up <= 3; up += 1) {
    await tap(page);
    await height(page, up);
  }
  const right = await answer(page);
  await tap(page, false);
  await height(page, 2);
  // All of the sum is there, until they go on.
  await expect(page.locator("[data-sum]")).toContainText(String(right));
  await button(page, "Go on").click();
  await tap(page);
  await height(page, 3);

  // Not a word to anyone: no function, no voice from elsewhere, nothing.
  const site = /_next|\.woff2|dunno-icons/;
  expect(opened.asked.filter((url) => !site.test(url))).toEqual([]);
  await button(page, "Stop for now").click();
  await expect(button(page, "Let’s go")).toBeVisible();
  expect(opened.stub.others).toEqual([]);
  expect(opened.stub.sent).toEqual([]);
  expect(await said(page)).toContain("Tap the right answer, and up I jump!");
  const kept = await page.evaluate((key) => localStorage.getItem(key)!, KEY);
  expect(JSON.parse(kept)).toMatchObject({ robin: { best: 3, asked: 5 } });
  expect(kept).not.toMatch(/Robin/);
  expect(opened.errors).toEqual([]);
});

test("the ink runs out, their line stays, and again is one tap", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const opened = await home(page, { best: 2 });
  await play(page, opened);
  await expect(page.getByText("my best")).toBeAttached();
  for (let up = 1; up <= 4; up += 1) {
    await tap(page);
    await height(page, up);
  }
  // Every few there is a new one, which waits for them for ever.
  const again = button(page, "Again");
  await expect(async () => {
    if (await again.isVisible()) return;
    const waits = page.getByText(/No hurry|This one again/);
    if (await waits.isVisible()) await tap(page);
    await expect(again).toBeVisible({ timeout: 6_000 });
  }).toPass({ timeout: 60_000 });
  const title = await page.getByRole("heading").textContent();
  const up = Number(/^(\d+) ledges up$/.exec(title!.trim())![1]);
  expect(up).toBeGreaterThanOrEqual(4);
  await expect(page.getByText("Past your line! It was at 2.")).toBeVisible();

  await page.waitForTimeout(600);
  await again.click();
  await height(page, 0);
  await page.reload();
  await page.waitForTimeout(600);
  await button(page, "Robin").click();
  await play(page, opened);
  const kept = await page.evaluate((key) => localStorage.getItem(key)!, KEY);
  expect(JSON.parse(kept).robin.best).toBe(up);
  expect(opened.errors).toEqual([]);
});

test("it is there in the middle of a round, and the round is kept", async ({
  page,
}) => {
  const opened = await home(page, { round: view({ index: 2 }) });
  // Straight back to the question, as ever.
  await expect(page.getByTestId("passage")).toBeVisible();
  await page.waitForTimeout(600);
  await button(page, "Stop for now").click();
  await expect(page.getByText(/right where you left them/)).toBeVisible();
  await play(page, opened);
  await tap(page);
  await button(page, "Stop for now").click();
  await page.waitForTimeout(600);
  await button(page, "Carry on").click();
  await expect(page.getByTestId("passage")).toBeVisible();
  expect(opened.errors).toEqual([]);
});

test("nothing runs out while the page is away", async ({ page }) => {
  const opened = await home(page, { best: 9 });
  await play(page, opened);
  await tap(page);
  await height(page, 1);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
    Reflect.deleteProperty(document, "visibilityState");
  });
  await expect(button(page, "Carry on")).toBeVisible();
  await page.waitForTimeout(7_000);
  await button(page, "Carry on").click();
  await tap(page);
  await height(page, 2);
});

test("fits a phone and an iPad", { tag: "@smoke" }, async ({ page }) => {
  const opened = await home(page, { best: 3 });
  await play(page, opened);
  for (const [wide, high] of [
    [744, 1133],
    [1133, 744],
    [1024, 1366],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width: wide, height: high });
    await page.waitForTimeout(150);
    const card = (await page.locator("[data-sum]").boundingBox())!;
    const him = (await dunno(page).boundingBox())!;
    const ledges = await page
      .getByRole("group", { name: "Ledges" })
      .getByRole("button")
      .all();
    expect(card.x, `${wide} × ${high}`).toBeGreaterThanOrEqual(0);
    expect(card.x + card.width).toBeLessThanOrEqual(wide);
    expect(him.y + him.height).toBeLessThanOrEqual(high);
    for (const ledge of ledges) {
      const box = (await ledge.boundingBox())!;
      expect(box.width, `${wide} × ${high}`).toBeGreaterThanOrEqual(88);
      expect(box.height, `${wide} × ${high}`).toBeGreaterThanOrEqual(70);
      expect(box.y, `${wide} × ${high}`).toBeGreaterThan(card.y + card.height);
      expect(box.y).toBeLessThan(him.y);
    }
    for (const name of ["Sound", "Stop for now"]) {
      const box = (await button(page, name).boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(wide);
    }
  }
  expect(opened.errors).toEqual([]);
});
