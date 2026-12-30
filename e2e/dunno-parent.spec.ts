import { expect, test, type Page } from "@playwright/test";
import { levelsGrown, monthGrown } from "./support/boats";
import {
  DEVICE_KEY,
  goodRound,
  KIDS,
  stubParent,
  twoWorries,
  typePassword,
  WORRY,
} from "./support/dunnoParentStub";
import { madeUpSet } from "./support/dunnoSetsStub";

// The grown-up's pages, against a stand-in for their function and for Google.

test.use({ viewport: { width: 390, height: 844 } });

/** Longer than a double tap: what somebody who looks first takes. */
const look = (page: Page) => page.waitForTimeout(750);

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });

/** Robin's round in a list. A worry begins with "Robin," instead. */
const ROW = /^Robin(?!,)/;

async function openRound(page: Page) {
  await page.goto("/dunno/parent");
  await typePassword(page);
  await button(page, ROW).click();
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

  await button(page, ROW).click();
  await expect(button(page, "Review 2 questions")).toBeVisible();
  await expect(button(page, "Approve")).toHaveCount(0);
  await button(page, "Review 2 questions").click();
  await look(page);

  const worry = page.locator("#question-worry");
  await worry.getByRole("button", { name: /^Play/ }).click();
  await expect.poll(() => stub.clips.length).toBe(1);
  expect(stub.clips[0]).toMatch(/^Bearer /);
  // It ends by itself, and gives the button back.
  await expect(worry.getByRole("button", { name: /^Play/ })).toBeVisible();
  await expect(worry.getByRole("alert")).toHaveCount(0);
  await worry.getByRole("button", { name: /looked at this/ }).click();

  await button(page, "Next one that needs you").click();
  await expect(page.locator("#question-decide")).toBeInViewport();
  await expect(worry).toHaveCount(0);
  await look(page);
  await button(page, /^Learned it/).click();
  await look(page);

  await button(page, "Approve").dblclick();
  await expect(button(page, "Just approve")).toBeVisible();
  expect(stub.reviews).toHaveLength(0);
  await page.waitForTimeout(600);
  await button(page, "Just approve").dblclick();
  await expect(page.getByText("Robin's round is approved.")).toBeVisible();
  expect(stub.reviews).toEqual([
    {
      turn: 9,
      results: { decide: "learned" },
      seenFlags: ["a3"],
      then: { approve: true },
    },
  ]);

  await expect(
    page.getByRole("region", { name: "Earlier rounds" }).getByRole("button", {
      name: /^Robin.*knew it/,
    })
  ).toBeVisible();

  const kept = await page.evaluate(() => JSON.stringify(localStorage));
  expect(kept).not.toMatch(/robin|tummy/i);
  await button(page, "Sign out").click();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.getByText("Robin")).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(stub.others).toEqual([]);
});

test("a good round is heard, approved and answered without opening it", async ({
  page,
}) => {
  const stub = await stubParent(page, { round: goodRound() });
  await page.goto("/dunno/parent");
  await typePassword(page);
  await button(page, "Hear Robin explain why the dog barked").click();
  await expect.poll(() => stub.clips.length).toBe(1);
  await expect(
    page.getByText("why you can’t see stars in the day")
  ).toBeVisible();

  // The second half lands on what came up there, and picks nothing.
  await button(page, "Approve").dblclick();
  await expect(button(page, "Just approve")).toBeInViewport({ ratio: 1 });
  expect(stub.reviews).toHaveLength(0);
  await look(page);
  await button(page, /Great explaining/).click();
  await page.getByLabel("Or your own words").fill("You told me about stars!");
  await expect(button(page, /Great explaining/)).toHaveAttribute(
    "aria-pressed",
    "false"
  );
  await button(page, "Approve and send it").dblclick();
  await expect(page.getByText(/will read them your note/)).toBeVisible();
  expect(stub.reviews).toEqual([
    {
      turn: 9,
      results: {},
      seenFlags: [],
      then: { approve: true, cheer: "You told me about stars!" },
    },
  ]);
  await expect(page.getByText("You’re all caught up")).toBeVisible();
  const kept = await page.evaluate(() => JSON.stringify(localStorage));
  expect(kept).not.toMatch(/stars/i);
});

test("the note fits the smallest phone, in a card and in a round", async ({
  page,
}) => {
  await stubParent(page, { round: goodRound() });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/dunno/parent");
  await typePassword(page);
  const fits = async (words: string) => {
    await button(page, "Approve").click();
    await expect(button(page, "Just approve")).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(words)).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      )
    ).toBeLessThanOrEqual(0);
  };
  await fits("A note for Robin?");
  await button(page, ROW).click();
  await look(page);
  await fits("Approve Robin’s round? You can’t change it after that.");
});

test("picks what a child works on, and it is still there after", async ({
  page,
}) => {
  const stub = await stubParent(page);
  await page.goto("/dunno/parent");
  await typePassword(page);
  await button(page, "Children").click();
  await button(page, "Not asked yet").first().click();
  await button(page, "Work on this: Time and money").click();
  await button(page, "Work on this: Main idea").click();
  await expect(page.getByText("time and money, main idea")).toBeVisible();
  await expect
    .poll(() => stub.changes[stub.changes.length - 1])
    .toEqual({ focus: ["time-money", "main-idea"] });
  await button(page, "Today").click();
  await button(page, "Children").click();
  await expect(page.getByText("time and money, main idea")).toBeVisible();
});

test("the password again, in the middle of it, loses nothing", async ({
  page,
}) => {
  const stub = await stubParent(page);
  await openRound(page);
  // The second half of a double tap lands on the button that came there.
  await button(page, "Send some back").dblclick();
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

  for (const apart of [250, 400]) {
    test(`on a worry marks one, ${apart} ms apart`, async ({ page }) => {
      const stub = await stubParent(page, { round: twoWorries() });
      // Tall enough for both, so that nothing has to scroll.
      await page.setViewportSize({ width: 390, height: 1_800 });
      await openRound(page);
      await button(page, "Review 1 question").click();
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
      await expect(
        page.getByText("somebody was mean", { exact: true })
      ).toBeVisible();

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

  test("that opens a question decides nothing in it", async ({ page }) => {
    await stubParent(page);
    await openRound(page);
    await page.goto("/dunno/parent#round/r1/decide");
    const choice = button(page, /^Not yet/);
    await choice.scrollIntoViewIfNeeded();
    const { x, y } = (await choice.boundingBox())!;
    await look(page);
    await page.goto("/dunno/parent#round/r1/missed");
    await page.goto("/dunno/parent#round/r1/decide");
    await expect(choice).toBeVisible();
    await page.touchscreen.tap(x + 9, y + 9);
    await expect(choice).toHaveAttribute("aria-pressed", "false");
  });
});

test("the longest name with no space in it never scrolls the page sideways", async ({
  page,
}) => {
  const kids = [{ ...KIDS[0], name: "W".repeat(30) }];
  await stubParent(page, { kids, boat: monthGrown() });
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
  await button(page, /^W+(?!,)/)
    .last()
    .click();
  await expect(page.getByRole("heading", { name: /s round$/ })).toBeVisible();
  await fits();
  await button(page, "Review 2 questions").click();
  await expect(page.locator("#question-worry")).toBeVisible();
  await fits();
  await button(page, /s round$/).click();
  await look(page);
  await button(page, "Delete this round").click();
  await fits();
  await look(page);
  await button(page, "Keep it").click();
  await look(page);
  await button(page, "Send some back").click();
  await fits();
  await look(page);
  await button(page, "Cancel").click();
  await button(page, "Back to Today").click();
  await button(page, "Children").click();
  await expect(page.getByText("Where help is needed")).toBeVisible();
  await fits();
  await button(page, /^Change/).click();
  await fits();
  await button(page, /^Delete W/).click();
  await expect(page.getByText(/for good/)).toBeVisible();
  await fits();
});

test("the phone's Back goes to the round, then the list, and choices are still there", async ({
  page,
}) => {
  await stubParent(page);
  await openRound(page);
  await button(page, "Review 2 questions").click();
  await look(page);
  await button(page, "Next one that needs you").click();
  await look(page);
  await button(page, /^Knew it/).click();
  // Once, however many questions were gone through.
  await page.goBack();
  await expect(button(page, "Review 1 question")).toBeVisible();
  await page.goBack();
  await expect(page.getByText("Ready to review")).toBeVisible();
  await button(page, ROW).click();
  await expect(button(page, "Review 1 question")).toBeVisible();
});

test("a wide screen has the round and a question side by side", async ({
  page,
}) => {
  await stubParent(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await openRound(page);
  await expect(page.locator("#question-worry")).toBeVisible();
  await button(page, /What is a sail for/).click();
  await expect(page.locator("#question-missed")).toBeVisible();
  await expect(page.locator("#question-worry")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /s round$/ })).toBeVisible();
  // Back leaves the round, not each question that was open.
  await page.goBack();
  await expect(page.getByText("Ready to review")).toBeVisible();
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
    await expect(button(page, "Send some back")).toBeInViewport({ ratio: 1 });
  }
});

test("a child's boat says where help is needed, and fits every width", async ({
  page,
}) => {
  const stub = await stubParent(page, { boat: monthGrown() });
  await page.goto("/dunno/parent");
  await typePassword(page);
  await button(page, "Children").click();
  const card = page.getByRole("article").filter({ hasText: "Robin" });
  await expect(
    card.getByRole("group", { name: "The boat of Robin" })
  ).toBeVisible();
  await expect(card).toContainText("Stumped by: how many apples were left");
  await expect(card).toContainText("At home: Tell a tiny story");
  await card.getByRole("button", { name: "Work on this: Main idea" }).click();
  await expect
    .poll(() => stub.changes[stub.changes.length - 1])
    .toEqual({ focus: ["main-idea"] });
  await card.getByRole("button", { name: "Every skill" }).click();
  await expect(card.getByRole("listitem")).toHaveCount(14);
  for (const width of [320, 390, 744, 1133]) {
    await page.setViewportSize({ width, height: 800 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth
      )
    ).toBeLessThanOrEqual(0);
  }
});

test("levels that moved are said, and go back; a resting skill wakes", async ({
  page,
}) => {
  const days = ["2026-12-20", "2026-12-27"];
  const at = Date.now() - 60_000;
  const by = "rule";
  const kids = KIDS.map((kid) => ({
    ...kid,
    levels: { ...kid.levels, "main-idea": 3, science: 2 },
    moves: [
      { skill: "science", from: 3, to: 2, at, by, days },
      { skill: "main-idea", from: 2, to: 3, at, by, days },
    ],
  }));
  const stub = await stubParent(page, { boat: levelsGrown(), kids });
  await page.goto("/dunno/parent");
  await typePassword(page);
  const news = page.getByRole("region", { name: "Levels that moved" });
  await expect(news.getByRole("listitem")).toHaveCount(4);
  await expect(news).toContainText("Science: down to grade 1, harder");
  await look(page);
  await button(page, "Undo Science for Robin").click();
  await expect(news.getByRole("listitem")).toHaveCount(3);
  expect(stub.changes).toEqual([{ levels: { science: 3 } }]);
  await expect(page.getByText("Science is back at grade 2")).toBeVisible();

  await button(page, "Children").click();
  const card = page.getByRole("article").filter({ hasText: "Robin" });
  await card.getByRole("button", { name: "Wake: Place value" }).click();
  await expect(
    card.getByRole("button", { name: "Let rest: Place value" })
  ).toBeVisible();
  expect(stub.changes[1]).toEqual({ wake: "place-value", isAwake: true });
});

test("a set is asked for, checked, changed and given, and only then", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const stub = await stubParent(page, { round: goodRound() });
  stub.draftMs = 1_500;
  await page.goto("/dunno/parent");
  await typePassword(page);
  await button(page, "Sets").click();
  await button(page, "Our trip to the lighthouse museum").click();
  await button(page, "Write 5 questions").click();
  await expect(page.getByLabel("Writing your set")).toBeVisible();
  await expect(page.getByText("Check this one")).toHaveCount(1);
  const isTooWide = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(isTooWide).toBe(false);
  await look(page);

  // The marked one comes into sight, and nothing is given.
  await button(page, "Give it to Robin").click();
  await expect(page.getByText("Check this one")).toBeInViewport();
  expect(stub.saved).toHaveLength(0);
  await look(page);
  await page
    .getByRole("article", { name: "Question 3" })
    .getByRole("button", { name: "Another one instead" })
    .click();
  await expect(page.getByText(/painted in stripes/)).toBeVisible();
  await look(page);
  await button(page, "Leave out question 5").click();
  await look(page);
  await button(page, "Change question 1").click();
  await page.getByLabel("Question", { exact: true }).fill("Why is it so tall?");
  await button(page, "Done").click();
  await look(page);
  await button(page, "Give it to Robin").dblclick();
  await expect(page.getByText(/Robin has “Lighthouses” now/)).toBeVisible();
  expect(stub.saved).toHaveLength(1);
  expect(stub.saved[0].questions.map(({ say }) => say)).toEqual([
    "Why is it so tall?",
    expect.stringMatching(/^How does a sailor/),
    expect.stringMatching(/painted in stripes/),
    expect.stringMatching(/^What did a lighthouse keeper/),
  ]);

  // What they typed is on their phone only while the page is open.
  const kept = await page.evaluate(() => JSON.stringify(localStorage));
  expect(kept).not.toMatch(/lighthouse|robin/i);

  await look(page);
  await button(page, /^Lighthouses/).click();
  await button(page, "Try it yourself").click();
  await expect(
    page.getByRole("heading", { name: "From your set" })
  ).toBeVisible();
  await expect(page.getByText("Why is it so tall?")).toBeVisible();
  expect(errors).toEqual([]);
  expect(stub.others).toEqual([]);
});

test("a set that is done is given again, and a failure says what helps", async ({
  page,
}) => {
  const stub = await stubParent(page, {
    round: goodRound(),
    sets: [madeUpSet({ left: { robin: 0 } })],
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dunno/parent");
  await typePassword(page);
  await button(page, "Sets").click();
  await button(page, /^Lighthouses/).click();
  await expect(page.getByText("Robin has done all of it")).toBeInViewport();
  await look(page);
  await button(page, "Give it again").click();
  await expect(page.getByText(/Robin has “Lighthouses” again/)).toBeVisible();
  await look(page);
  await button(page, /^Lighthouses/).click();
  await expect(page.getByText("Robin has this set")).toBeVisible();
  await expect(button(page, "Give it again")).toHaveCount(0);
  await look(page);
  await button(page, "All sets").click();

  stub.noDraft = "no_credit";
  const topic = page.getByLabel("What should they learn?");
  await topic.fill("Tides");
  await button(page, "Write 5 questions").click();
  await expect(
    page.getByText(/raise the limit at openrouter/)
  ).toBeInViewport();
  await expect(topic).toHaveValue("Tides");
});
