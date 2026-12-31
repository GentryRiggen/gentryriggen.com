import { expect, test, type Page } from "@playwright/test";

// Headless Chromium has no GPU and no longer falls back to software WebGL on
// its own, so ask for SwiftShader (Chromium only; WebKit refuses these flags).
test.use({
  launchOptions: [
    async ({ browserName }, use) =>
      use(
        browserName === "chromium"
          ? {
              args: [
                "--enable-unsafe-swiftshader",
                "--use-angle=swiftshader",
                "--mute-audio",
              ],
            }
          : {}
      ),
    { scope: "worker" },
  ],
});
// Software WebGL renders slowly.
test.setTimeout(150_000);

const main = (page: Page) => page.getByTestId("floodgate");
const SLOW = { timeout: 60_000 };

async function open(page: Page) {
  await page.goto("/floodgate");
  await expect(main(page)).toHaveAttribute("data-ready", "true", SLOW);
}

async function play(page: Page) {
  await page.getByTestId("play").click();
  await expect(main(page)).toHaveAttribute("data-screen", "play", SLOW);
  await expect(page.getByTestId("lever")).toBeVisible();
}

/** All the water there is, in cubic units or so. */
const water = (page: Page) =>
  page.evaluate(() => {
    const { water: depths } = window.__floodgate!.engine()!.session.field;
    let sum = 0;
    for (const depth of depths) sum += depth;
    return sum;
  });

/** How much lower the ground lies than it did when the valley was new. */
const dug = (page: Page) =>
  page.evaluate(() => {
    const { ground, first } = window.__floodgate!.engine()!.session.field;
    let sum = 0;
    for (let i = 0; i < ground.length; i += 1)
      sum += Math.max(0, first[i] - ground[i]);
    return sum;
  });

test("pull the lever, dig, and find the land as it was left", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  await play(page);

  // Dry, with an arrow at the lever; one pull and there is a river.
  await expect(page.getByTestId("lever-arrow")).toBeVisible();
  expect(await water(page)).toBeLessThan(1);
  const lever = (await page.getByTestId("lever").boundingBox())!;
  await page.mouse.move(lever.x + 24, lever.y + lever.height / 6);
  await page.mouse.down();
  await page.mouse.move(lever.x + 24, lever.y + lever.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId("lever")).toHaveAttribute("data-gate", "1");
  await expect(page.getByTestId("lever-arrow")).toBeHidden();
  await expect.poll(() => water(page), SLOW).toBeGreaterThan(5);

  // A drag across the valley leaves a ditch.
  const { width, height } = page.viewportSize()!;
  await page.getByTestId("tool-dig").click();
  await page.mouse.move(width * 0.42, height * 0.45);
  await page.mouse.down();
  await page.mouse.move(width * 0.58, height * 0.55, { steps: 12 });
  await expect.poll(() => dug(page), SLOW).toBeGreaterThan(2);
  await page.mouse.up();

  // Something found, then the ditch and the find are there tomorrow.
  await page.getByTestId("back").click();
  await expect(main(page)).toHaveAttribute("data-screen", "title", SLOW);
  await page.evaluate(() => {
    const key = "floodgate:v1";
    const save = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...save, finds: ["trex"] }));
  });
  await open(page);
  await play(page);
  expect(await dug(page)).toBeGreaterThan(1);
  expect(
    await page.evaluate(() => window.__floodgate!.progress().finds)
  ).toEqual(["trex"]);
  await page.getByTestId("open-finds").click();
  await expect(page.getByTestId("find-trex")).toHaveAttribute(
    "data-found",
    "true"
  );
  await page.getByTestId("finds-page-close").click();

  // Put back: the ditch has gone, the find hasn't.
  await page.getByTestId("put-back").click();
  await page.getByTestId("put-back-yes").click();
  await expect.poll(() => dug(page), SLOW).toBeLessThan(1);
  expect(errors).toEqual([]);
});

test("Hold it!: a flood comes down, and once is one tap from again", async ({
  page,
}) => {
  await open(page);
  await page.getByTestId("hold-it").click();
  await page.getByTestId("hold-start").click();
  await page.getByTestId("let-it-come").click();
  await expect(page.getByTestId("flood-now")).toBeVisible(SLOW);
  // The town gets wet at once.
  await page.evaluate(() => {
    const { field } = window.__floodgate!.engine()!.session;
    const flood = () => field.water.fill(3);
    flood();
    window.setInterval(flood, 30);
  });
  await expect(page.getByTestId("hold-over")).toBeVisible(SLOW);
  await expect(page.getByTestId("hold-again")).toBeVisible();
});

test(
  "fits every screen, and nothing scrolls sideways",
  {
    tag: "@smoke",
  },
  async ({ page }) => {
    await open(page);
    await play(page);
    for (const id of ["dig", "pile", "stone", "boom", "toy"]) {
      const box = (await page.getByTestId(`tool-${id}`).boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(63);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    }
    const sideways = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(sideways).toBeLessThanOrEqual(0);
  }
);
