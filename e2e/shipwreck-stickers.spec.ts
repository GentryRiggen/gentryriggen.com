import { test, expect, type Page } from "@playwright/test";
import { findsFor } from "@/lib/shipwreck/dive/finds";
import { ALL_STICKERS } from "@/lib/shipwreck/stickers";

/**
 * The Captain's sticker book (1.60): an older save opens with the stickers
 * it already proves, the title's button counts them, the book shows a
 * cover and one page per ship, and walking her decks slaps a new sticker
 * on, which a reload keeps. Local only (CI runs `smoke.spec.ts`).
 *
 * `STICKER_SHOTS=<dir>` also saves the screenshots for the release.
 */

const IPAD_MINI_PORTRAIT = { width: 744, height: 1133 };
const IPAD_MINI_LANDSCAPE = { width: 1133, height: 744 };
const PHONE = { width: 390, height: 844 };
const SHOTS = process.env.STICKER_SHOTS;

async function shot(page: Page, name: string) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

/** A save from 1.57 (v3): the Vasa's dive done, a challenge won. */
const V3 = {
  v: 3,
  settings: { sound: false, camera: "orbit" },
  seen: { realNight: true, endings: ["sank"], rammed: true },
  lastWhatIf: [],
  ship: "vasa",
  found: { vasa: findsFor("vasa").map((f) => f.id) },
  stars: { "carpathia-break": 3 },
};

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("an older save opens the book with the stickers it earned", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  test.setTimeout(120_000);
  const errors = collectErrors(page);
  await page.addInitScript((save) => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("shipwreck:v1", JSON.stringify(save));
      sessionStorage.setItem("seeded", "1");
    }
  }, V3);
  await page.setViewportSize(IPAD_MINI_PORTRAIT);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));

  // Back-filled: the crash, the Vasa's treasures, and three stars for both
  // the Carpathia and the Queen Mary.
  await page.getByTestId("shipwreck-tab-things").click();
  const button = page.getByTestId("shipwreck-stickers-open-book");
  await expect(page.getByTestId("shipwreck-stickers-title-count")).toHaveText(
    `4 / ${ALL_STICKERS.length}`
  );
  // Let the ship come up behind the title before the picture.
  if (SHOTS) await page.waitForTimeout(4000);
  await shot(page, "01-title-button");

  await button.click();
  const book = page.getByTestId("shipwreck-stickers");
  await expect(book).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "stickers"
  );
  const pageEl = page.getByTestId("shipwreck-stickers-page");
  await expect(pageEl).toHaveAttribute("data-page", "cover");
  await expect(
    page.getByTestId("shipwreck-sticker-book:crash")
  ).toHaveAttribute("data-earned", "true");
  await expect(
    page.getByTestId("shipwreck-sticker-book:ten-sunk")
  ).toHaveAttribute("data-earned", "false");
  await shot(page, "02-book-cover");

  // "Open the book" opens the chosen ship's page: the Vasa's treasure.
  await page.getByTestId("shipwreck-stickers-open").click();
  await expect(pageEl).toHaveAttribute("data-page", "vasa");
  await expect(
    page.getByTestId("shipwreck-sticker-vasa:finds")
  ).toHaveAttribute("data-earned", "true");
  // The Vasa is in no challenge and has no decks to walk: no such sticker.
  await expect(page.getByTestId("shipwreck-sticker-vasa:stars")).toHaveCount(0);
  await shot(page, "03-earned-page");

  // The Queen Mary's tab: her three stars from the Carpathia challenge.
  await page.getByTestId("shipwreck-stickers-tab-mary").click();
  await expect(pageEl).toHaveAttribute("data-page", "mary");
  await expect(
    page.getByTestId("shipwreck-sticker-mary:stars")
  ).toHaveAttribute("data-earned", "true");

  // The Titanic: nothing yet, every sticker a grey outline with its hint.
  await page.getByTestId("shipwreck-stickers-tab-titanic").click();
  await expect(pageEl).toHaveAttribute("data-page", "titanic");
  await expect(pageEl.locator('[data-earned="true"]')).toHaveCount(0);
  await expect(pageEl).toContainText("Walk on her decks");
  await shot(page, "04-locked-page");

  // The arrows and the keyboard turn pages.
  await page.getByTestId("shipwreck-stickers-next").click();
  await expect(pageEl).toHaveAttribute("data-page", "olympic");
  await page.keyboard.press("ArrowLeft");
  await expect(pageEl).toHaveAttribute("data-page", "titanic");

  // Landscape, then back to the title.
  await page.setViewportSize(IPAD_MINI_LANDSCAPE);
  await page.getByTestId("shipwreck-stickers-tab-vasa").click();
  await shot(page, "05-landscape-page");
  await page.getByTestId("shipwreck-stickers-back").click();
  await expect(book).toHaveCount(0);

  // Her own name in "Make her yours": the sticker slaps on at once.
  await page.setViewportSize(IPAD_MINI_PORTRAIT);
  await page.getByTestId("shipwreck-tab-ships").click();
  await page.getByTestId("shipwreck-livery").click();
  await page.getByTestId("shipwreck-studio-open").click();
  await page.getByTestId("shipwreck-studio-name").fill("SEA DOG");
  const toast = page.getByTestId("shipwreck-sticker-toast");
  await expect(toast).toHaveAttribute("data-sticker", "vasa:name");
  await expect(toast).toContainText("My ship");
  await page.waitForTimeout(650);
  await shot(page, "06-slap-on");
  await page.getByTestId("shipwreck-studio-done").click();
  await page.getByTestId("shipwreck-tab-things").click();
  await expect(page.getByTestId("shipwreck-stickers-title-count")).toHaveText(
    `5 / ${ALL_STICKERS.length}`
  );
  expect(errors).toEqual([]);
});

test("walking her decks slaps a sticker on, and a reload keeps it", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  test.setTimeout(180_000);
  const errors = collectErrors(page);
  await page.setViewportSize(IPAD_MINI_LANDSCAPE);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.evaluate(() => window.__shipwreck!.setShip!("titanic"));
  await page.getByTestId("shipwreck-tab-things").click();
  await expect(page.getByTestId("shipwreck-stickers-title-count")).toHaveText(
    `0 / ${ALL_STICKERS.length}`
  );
  await page.getByTestId("shipwreck-tab-ships").click();
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  const walk = page.getByTestId("shipwreck-walk");
  await expect(walk).toBeEnabled({ timeout: 60_000 });
  await page.evaluate(() => window.__shipwreck!.pause!());
  await walk.click();

  const toast = page.getByTestId("shipwreck-sticker-toast");
  await expect(toast).toBeVisible();
  await expect(toast).toHaveAttribute("data-sticker", "titanic:walk");
  await expect(toast).toContainText("On deck");
  // It goes by itself after a few seconds.
  await expect(toast).toHaveCount(0, { timeout: 15_000 });

  // Saved: back to the title (the save is written) and reload.
  await page.getByTestId("shipwreck-back").click();
  await page.getByTestId("shipwreck-tab-things").click();
  await expect(page.getByTestId("shipwreck-stickers-title-count")).toHaveText(
    `1 / ${ALL_STICKERS.length}`
  );
  await page.reload();
  await page.getByTestId("shipwreck-tab-things").click();
  await expect(page.getByTestId("shipwreck-stickers-title-count")).toHaveText(
    `1 / ${ALL_STICKERS.length}`
  );
  expect(errors).toEqual([]);
});

test("the book on a phone", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  await page.setViewportSize(PHONE);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.getScreen));
  await shot(page, "07-phone-title");
  await page.getByTestId("shipwreck-tab-things").click();
  await page.getByTestId("shipwreck-stickers-open-book").click();
  await page.getByTestId("shipwreck-stickers-open").click();
  const pageEl = page.getByTestId("shipwreck-stickers-page");
  await expect(pageEl).toHaveAttribute("data-page", "titanic");
  // Nothing spills sideways off the screen.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await shot(page, "08-phone-page");
});
