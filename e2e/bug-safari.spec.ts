import { expect, test, type Page } from "@playwright/test";
import { AccountServer } from "./support/accountMock";

/** Bug Safari's core loop: catch, look, let go, and it's all still there. */

interface Seen {
  id: string;
  x: number;
  y: number;
  help: string | null;
}
interface Hooks {
  critters: () => Seen[];
  lookAt: (id: string) => void;
  skip: (seconds: number) => void;
}

const critters = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { __bugSafari: Hooks }).__bugSafari.critters()
  );
const ready = (page: Page) =>
  expect(page.locator("main[data-screen]")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 60_000 }
  );

/** Holds the mouse on one, following it, until it is caught. */
async function hold(page: Page, id: string) {
  const leave = page.getByTestId("leave");
  await expect(async () => {
    if (await leave.isVisible()) return;
    await page.evaluate(
      (one) =>
        (window as unknown as { __bugSafari: Hooks }).__bugSafari.lookAt(one),
      id
    );
    await page.waitForTimeout(100);
    const at = (await critters(page)).find((c) => c.id === id && !c.help);
    expect(at).toBeTruthy();
    if (!at) return;
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    for (let i = 0; i < 30 && !(await leave.isVisible()); i += 1) {
      await page.waitForTimeout(100);
      const now = (await critters(page)).find((c) => c.id === id && !c.help);
      if (now) await page.mouse.move(now.x, now.y);
    }
    await page.mouse.up();
    await expect(leave).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 60_000 });
}

test("catch a bug, look close, let it go, and keep it", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/bug-safari");
  await ready(page);
  await page.getByTestId("play").click();
  await page.getByLabel("What's your name, explorer?").fill("Sam");
  await page.getByTestId("name-done").click();
  await expect(page.locator("main[data-screen]")).toHaveAttribute(
    "data-screen",
    "place"
  );
  await ready(page);

  await hold(page, "ladybug");
  await expect(
    page.getByRole("heading", {
      name: /Ladybug|Bumblebee|Monarch|Mantis|Grass/,
    })
  ).toBeVisible();
  await page.getByTestId("tool-size").click();
  await expect(page.getByTestId("size-card")).toBeVisible();
  await page.getByTestId("tool-legs").click();
  await expect(page.getByTestId("look-text")).toContainText("Six legs", {
    timeout: 15_000,
  });
  await page.getByTestId("leave").click();

  // A new rank, then the beach opens.
  await expect(page.getByTestId("cheer")).toContainText("Bug Spotter", {
    timeout: 15_000,
  });
  await page.getByTestId("cheer-next").click();
  await expect(page.getByTestId("cheer")).toContainText("Sandy Beach");
  await page.getByTestId("cheer-next").click();
  await page.getByTestId("back").click();
  await expect(page.getByText(/^1 of \d+$/)).toBeVisible();

  await page.reload();
  await ready(page);
  await expect(page.getByText("Hello again, Sam!")).toBeVisible();
  await page.getByTestId("play").click();
  await ready(page);
  await expect(page.getByText(/^1 of \d+$/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("five bugs are lifted out of the pond", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/bug-safari");
  await ready(page);
  await page.evaluate(() =>
    (
      window as unknown as { __bugSafari: { rescue: () => void } }
    ).__bugSafari.rescue()
  );
  await expect(page.getByTestId("rescue-saved")).toBeVisible();
  await ready(page);
  const wet = async () => (await critters(page)).filter((c) => c.help);
  await expect.poll(async () => (await wet()).length).toBe(5);
  for (let left = 5; left > 0; left -= 1) {
    await expect(async () => {
      const [one] = await wet();
      await page.mouse.move(one.x, one.y);
      await page.mouse.down();
      await page.waitForTimeout(2300);
      await page.mouse.up();
      expect((await wet()).length).toBeLessThan(left);
    }).toPass({ timeout: 30_000 });
  }
  await expect(page.getByTestId("rescue-again")).toBeVisible({
    timeout: 20_000,
  });
  // Again puts five back in.
  await page.getByTestId("rescue-again").click();
  await expect.poll(async () => (await wet()).length).toBe(5);
});

test("every screen fits", { tag: "@smoke" }, async ({ page }) => {
  await page.goto("/bug-safari");
  await ready(page);
  const play = page.getByTestId("play");
  await expect(play).toBeInViewport({ ratio: 1 });
  await play.click();
  await expect(page.getByTestId("name-done")).toBeInViewport({ ratio: 1 });
  await page.getByTestId("name-done").click();
  await ready(page);
  await expect(page.getByTestId("back")).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("ask-mantis")).toBeInViewport({ ratio: 1 });
});

test("on a sideways phone the way out is always in view", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto("/bug-safari");
  await ready(page);
  await page.evaluate(() =>
    (
      window as unknown as { __bugSafari: { inspect: (id: string) => void } }
    ).__bugSafari.inspect("hermitcrab")
  );
  await page.getByTestId("tool-outside").click();
  await expect(page.getByTestId("leave")).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("tool-legs")).toBeInViewport({ ratio: 1 });
});

test("an iPad is told how to add it to the Home Screen", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "platform", { get: () => "MacIntel" });
    Object.defineProperty(navigator, "maxTouchPoints", { get: () => 5 });
  });
  await page.goto("/bug-safari");
  await ready(page);
  await page.getByLabel("Sound and settings").click();
  await expect(page.getByTestId("home-screen-tip")).toBeVisible();
});

test("bugs met on one device are there on the next", async ({ browser }) => {
  test.setTimeout(180_000);
  const server = new AccountServer();
  const saved = (met: Record<string, number>) =>
    JSON.stringify({
      schema: 2,
      met,
      helped: {},
      raised: 0,
      seenPlaces: ["meadow"],
    });
  const stored = (page: Page) =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("bug-safari:v2") ?? "{}").met
    );
  const signedIn = async (met: Record<string, number>, name: string) => {
    const context = await browser.newContext();
    await server.attach(context);
    const page = await context.newPage();
    await page.goto("/bug-safari/versions");
    await page.evaluate(
      ([text, typed]) => {
        localStorage.setItem("bug-safari:v2", text);
        localStorage.setItem("bug-safari:name", typed);
      },
      [saved(met), name]
    );
    await page.goto("/bug-safari");
    await ready(page);
    await page.getByRole("button", { name: /settings/i }).click();
    await page.getByTestId("account-button").click();
    // Over the whole screen, not caught inside the settings' card.
    await expect
      .poll(
        async () =>
          (await page.getByTestId("account-sheet").boundingBox())?.width
      )
      .toBe(page.viewportSize()!.width);
    await page.getByTestId("account-email").fill("kid@example.com");
    await page.getByTestId("account-send").click();
    await expect(page.getByTestId("account-waiting")).toBeVisible();
    await page.goto(server.lastLink());
    await expect(page).toHaveURL(/\/bug-safari$/);
    return { context, page };
  };

  const tablet = await signedIn({ snail: 2 }, "Zebedee");
  await expect
    .poll(() => server.keysOf("kid@example.com", "bug-safari"))
    .toEqual({ "bug-safari:v2": saved({ snail: 2 }) });

  // The other device already met someone else: both books are joined.
  const phone = await signedIn({ cicada: 1 }, "Quincy");
  await expect
    .poll(() => stored(phone.page), { timeout: 20_000 })
    .toEqual({ snail: 2, cicada: 1 });
  const all = JSON.stringify(server.keysOf("kid@example.com", "bug-safari"));
  expect(all).toContain("cicada");
  expect(all).not.toMatch(/Zebedee|Quincy/);
  await tablet.context.close();
  await phone.context.close();
});

test("a slow bug race ends with a ribbon for everybody", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem(
      "bug-safari:v2",
      JSON.stringify({
        schema: 3,
        met: { snail: 1 },
        seenPlaces: ["meadow", "beach"],
      })
    );
    localStorage.setItem("gr:invited:bug-safari", "1");
  });
  await page.goto("/bug-safari");
  await ready(page);
  await page.getByTestId("play").click();
  await ready(page);
  await page.getByTestId("open-race").click();
  await ready(page);
  await page.getByTestId("racer-snail").click();
  await ready(page);
  await page.getByTestId("cheer-on").click();
  await expect(page.getByTestId("ribbons").getByRole("listitem")).toHaveCount(
    4,
    { timeout: 180_000 }
  );
  await page.getByTestId("race-again").click();
  await expect(page.getByTestId("racer-snail")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a trick catches somebody, and a hat fits them", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    if (localStorage.getItem("bug-safari:v2")) return;
    // Met by an older version: every find and star must still be here.
    localStorage.setItem(
      "bug-safari:v2",
      JSON.stringify({
        schema: 2,
        met: Object.fromEntries(
          ["ladybug", "monarch", "bumblebee", "snail", "cicada"].map((id) => [
            id,
            3,
          ])
        ),
        seenPlaces: ["meadow", "beach", "pond", "backyard"],
      })
    );
    localStorage.setItem("gr:invited:bug-safari", "1");
  });
  await page.goto("/bug-safari");
  await ready(page);
  await page.getByTestId("play").click();
  await ready(page);
  await page.getByTestId("open-tricks").click();
  await ready(page);
  await page.getByTestId("trick-shake").click();
  await expect(page.locator("main[data-screen]")).toHaveAttribute(
    "data-screen",
    "trick"
  );
  await ready(page);
  await page.evaluate(() =>
    (
      window as unknown as { __bugSafari: { win: () => void } }
    ).__bugSafari.win()
  );
  await expect(page.getByTestId("leave")).toBeVisible({ timeout: 20_000 });
  await page.getByTestId("leave").click();
  await expect(page.getByTestId("leave")).toBeHidden({ timeout: 15_000 });
  await page.getByTestId("back").click();
  await ready(page);
  await page.getByTestId("back").click();
  await ready(page);
  await expect(page.getByText(/^[56] of \d+$/)).toBeVisible();

  await page.getByTestId("open-dress").click();
  await ready(page);
  await page.getByTestId("model-snail").click();
  await page.getByTestId("hat-crown").click();
  await page.getByTestId("snap").click();
  await expect(page.getByTestId("dress-photo")).toBeVisible();
  expect(errors).toEqual([]);
});
