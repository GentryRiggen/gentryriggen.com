import { expect, test, type Page } from "@playwright/test";
import {
  DEVICE_KEY,
  KIDS,
  stubParent,
  twoWorries,
  typePassword,
  WORRY,
} from "./support/dunnoParentStub";

// The grown-up's pages, against a stand-in for their function and for Google.

test.use({ viewport: { width: 390, height: 844 } });

/** Longer than a double tap: what somebody who looks first takes. */
const look = (page: Page) => page.waitForTimeout(750);

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });

async function openRound(page: Page) {
  await page.goto("/dunno/parent");
  await typePassword(page);
  await button(page, /Robin.*Open$/).click();
  await expect(page.getByRole("heading", { name: /s round$/ })).toBeVisible();
  await look(page);
}

test("looks, listens, decides and approves, and nothing is left behind", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const stub = await stubParent(page);
  await page.goto("/dunno/parent");
  await typePassword(page);

  // The worry is on the front page, whole, and only ever text.
  await expect(page.getByText(WORRY)).toBeVisible();
  expect(await page.evaluate(() => "__hit" in window)).toBe(false);

  await button(page, /Robin.*Open$/).click();
  await expect(button(page, "2 still need you")).toBeVisible();
  await look(page);
  await expect(button(page, "Approve")).toHaveCount(0);

  const worry = page.locator("#question-worry");
  await worry.getByRole("button", { name: /^Play/ }).click();
  await expect.poll(() => stub.clips.length).toBe(1);
  expect(stub.clips[0]).toMatch(/^Bearer /);
  // It ends by itself, and gives the button back.
  await expect(worry.getByRole("button", { name: /^Play/ })).toBeVisible();
  await expect(worry.getByRole("alert")).toHaveCount(0);
  await worry.getByRole("button", { name: /looked at this/ }).click();

  await button(page, "1 still needs you").click();
  await expect(page.locator("#question-decide")).toBeInViewport();
  await look(page);
  await button(page, /^Learned it/).click();
  await look(page);

  await button(page, "Approve").dblclick();
  await expect(button(page, "Yes, approve")).toBeVisible();
  expect(stub.reviews).toHaveLength(0);
  await page.waitForTimeout(600);
  await button(page, "Yes, approve").dblclick();
  await expect(page.getByText("Robin's round is approved.")).toBeVisible();
  expect(stub.reviews).toEqual([
    {
      turn: 9,
      results: { decide: "learned" },
      seenFlags: ["a3"],
      then: { approve: true },
    },
  ]);

  await button(page, "Past").click();
  await expect(button(page, /Robin.*Open$/)).toBeVisible();

  const kept = await page.evaluate(() => JSON.stringify(localStorage));
  expect(kept).not.toMatch(/robin|tummy/i);
  await button(page, "Sign out").click();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.getByText("Robin")).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(stub.others).toEqual([]);
});

test("the password again, in the middle of it, loses nothing", async ({
  page,
}) => {
  const stub = await stubParent(page);
  await openRound(page);
  // The second half of a double tap lands on the button that came there.
  await button(page, "Have another go").dblclick();
  await expect(page.getByRole("checkbox", { name: /sail/ })).toBeChecked();
  await page.getByText("Where did the pup go?").click();
  await page.waitForTimeout(600);
  expect(stub.reviews).toEqual([]);
  stub.isTooOld = true;
  await button(page, "Send back 2 questions").click();
  await expect(page.getByText("Your password again, please")).toBeVisible();
  await expect(page.getByText("Where did the pup go?")).toBeHidden();
  await typePassword(page);
  await expect(page.getByText(/^Sent back\. Robin/)).toBeVisible();
  expect(stub.reviews).toEqual([
    {
      turn: 9,
      results: {},
      seenFlags: [],
      then: { redo: ["missed", "worry"] },
    },
  ]);
});

test.describe("a double tap", () => {
  test.use({ hasTouch: true });

  const looked = /looked at/i;
  const marked = (page: Page) =>
    page.getByRole("button", { name: "Looked at", exact: true });
  const placeOf = async (page: Page, nth: number) => {
    const box = await button(page, looked).nth(nth).boundingBox();
    return { x: box!.x + 20, y: box!.y + box!.height / 2 };
  };

  for (const at of ["the front page", "the round"]) {
    for (const apart of [250, 400]) {
      test(`on a worry marks one, ${apart} ms apart, on ${at}`, async ({
        page,
      }) => {
        const stub = await stubParent(page, { round: twoWorries() });
        // Tall enough for both, so that nothing has to scroll.
        await page.setViewportSize({ width: 390, height: 1_800 });
        if (at === "the round") await openRound(page);
        else {
          await page.goto("/dunno/parent");
          await typePassword(page);
        }
        await expect(button(page, looked)).toHaveCount(2);
        await look(page);
        const first = await placeOf(page, 0);
        const second = await placeOf(page, 1);

        // In the same place, where the next one used to come up.
        await page.touchscreen.tap(first.x, first.y);
        await page.waitForTimeout(apart);
        await page.touchscreen.tap(first.x, first.y);
        await expect(marked(page)).toHaveCount(1);
        expect(stub.looks).toEqual([["a1"]]);
        expect(await placeOf(page, 0)).toEqual(first);
        expect(await placeOf(page, 1)).toEqual(second);
        await expect(page.getByText("somebody was mean")).toBeVisible();

        // And on the next one itself.
        await look(page);
        stub.round = twoWorries();
        await page.reload();
        await expect(button(page, looked)).toHaveCount(2);
        await look(page);
        await page.touchscreen.tap(first.x, first.y);
        await page.waitForTimeout(apart);
        await page.touchscreen.tap(second.x, second.y);
        await look(page);
        expect(stub.looks).toEqual([["a1"], ["a1"]]);

        // Meant, it works.
        await page.touchscreen.tap(second.x, second.y);
        await expect(marked(page)).toHaveCount(2);
        expect(stub.looks[2]).toEqual(["a2"]);
      });
    }
  }

  test("on Change picks nothing", async ({ page }) => {
    await stubParent(page);
    await openRound(page);
    const change = page.locator("#question-worry").getByText("Change");
    await change.scrollIntoViewIfNeeded();
    const box = (await change.boundingBox())!;
    await page.touchscreen.tap(box.x + 9, box.y + 9);
    await page.waitForTimeout(250);
    // Wherever the choices have come up.
    const knew = page
      .locator("#question-worry")
      .getByRole("button", { name: /^Not yet/ });
    const choice = (await knew.boundingBox())!;
    await page.touchscreen.tap(choice.x + 9, choice.y + 9);
    await expect(knew).toBeVisible();
    await expect(page.getByText("Your choice.")).toHaveCount(0);
  });
});

test("the longest name with no space in it never scrolls the page sideways", async ({
  page,
}) => {
  const kids = [{ ...KIDS[0], name: "W".repeat(30) }];
  await stubParent(page, { kids });
  await page.setViewportSize({ width: 320, height: 568 });
  const fits = async () =>
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      )
    ).toBeLessThanOrEqual(0);
  await page.goto("/dunno/parent");
  await typePassword(page);
  await expect(page.getByText(WORRY)).toBeVisible();
  await fits();
  await button(page, /Open$/).click();
  await expect(page.getByRole("heading", { name: /s round$/ })).toBeVisible();
  await fits();
  await look(page);
  await button(page, "Delete this round").click();
  await fits();
  await look(page);
  await button(page, "Keep it").click();
  await look(page);
  await button(page, "Have another go").click();
  await fits();
  await button(page, "Children").click();
  await button(page, /^Change/).click();
  await fits();
  await button(page, /^Delete W/).click();
  await expect(page.getByText(/for good/)).toBeVisible();
  await fits();
});

test("the phone's Back goes to the list, and choices are still there", async ({
  page,
}) => {
  await stubParent(page);
  await openRound(page);
  await button(page, /^Knew it/).click();
  await page.goBack();
  await expect(page.getByText("Waiting for you")).toBeVisible();
  await button(page, /Robin.*Open$/).click();
  await expect(button(page, "1 still needs you")).toBeVisible();
});

test("a device the children play on has no way in", async ({ page }) => {
  const stub = await stubParent(page);
  await page.addInitScript(
    (key) => localStorage.setItem(key, "home.key"),
    DEVICE_KEY
  );
  await page.goto("/dunno/parent");
  await expect(page.getByText("Open this on your phone")).toBeVisible();
  await expect(page.getByLabel("Password")).toHaveCount(0);
  expect(stub.others).toEqual([]);
});

test("draws nothing when another page has it in a frame", async ({ page }) => {
  await stubParent(page);
  await page.goto("/dunno/parent");
  await expect(page.getByLabel("Password")).toBeVisible();
  await page.evaluate(() => {
    const frame = document.createElement("iframe");
    frame.src = "/dunno/parent";
    document.body.replaceChildren(frame);
  });
  const inside = page.frameLocator("iframe");
  await expect(inside.getByRole("link", { name: /^Open Dunno/ })).toBeVisible();
  await expect(inside.getByLabel("Password")).toHaveCount(0);
  await inside.getByRole("link").click();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("fits a phone and an iPad", { tag: "@smoke" }, async ({ page }) => {
  await stubParent(page);
  await openRound(page);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [744, 1133],
  ]) {
    await page.setViewportSize({ width, height });
    const sideways = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(sideways).toBeLessThanOrEqual(0);
    await expect(button(page, "Have another go")).toBeInViewport({ ratio: 1 });
  }
});
