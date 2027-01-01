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

const IPAD = { width: 1133, height: 744 };
const SLOW = { timeout: 60_000 };

const main = (page: Page) => page.getByTestId("floodgate");

async function open(page: Page, size = IPAD) {
  await page.setViewportSize(size);
  await page.goto("/floodgate");
  await expect(main(page)).toHaveAttribute("data-ready", "true", SLOW);
}

async function isOn(page: Page, screen: string) {
  await expect(main(page)).toHaveAttribute("data-screen", screen, SLOW);
}

/** From the town to the four valleys. */
async function toValleys(page: Page) {
  await page.getByTestId("just-dig").click();
  await expect(page.getByTestId("valley-next")).toBeVisible(SLOW);
}

/** The picture has stopped moving: a swipe before that may miss the land. */
async function isStill(page: Page) {
  const at = () =>
    page.evaluate(() => window.__floodgate!.engine()!.screenOf(0, 20, 0).x);
  let was = await at();
  await expect
    .poll(async () => {
      const before = was;
      was = await at();
      return Math.abs(was - before);
    }, SLOW)
    .toBeLessThan(0.5);
}

/** Into the valley that was dug in last. */
async function play(page: Page) {
  if (await page.getByTestId("just-dig").isVisible()) await toValleys(page);
  await page.getByTestId("play").click();
  await isOn(page, "play");
  await expect(page.getByTestId("lever")).toBeVisible();
  await page.waitForTimeout(300);
  await isStill(page);
}

/** Pulls the gate's handle all the way down: to Flood. */
async function pullDown(page: Page) {
  const box = (await page.getByTestId("lever").boundingBox())!;
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(x, box.y + box.height - 12, { steps: 8 });
  await page.mouse.up();
}

/** Seconds of the game, without waiting for them to be drawn. */
const skip = (page: Page, seconds: number) =>
  page.evaluate((s) => window.__floodgate!.engine()!.skip(s), seconds);

/** To the end of a flood year's flood, with water this deep all over. */
const sitOut = (page: Page, deep: number) =>
  page.evaluate((depth) => {
    const engine = window.__floodgate!.engine()!;
    for (let i = 0; i < 300; i += 1) {
      if (engine.session.years!.stage !== "flood") break;
      engine.session.field.water.fill(depth);
      engine.skip(0.25);
    }
  }, deep);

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

/** One swipe over the middle of the valley. */
async function swipe(page: Page, down: number) {
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width * 0.42, height * down);
  await page.mouse.down();
  await page.mouse.move(width * 0.58, height * (down + 0.08), { steps: 12 });
  await page.mouse.up();
}

test("from close by the spade is finer, and the depths can be seen", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  await play(page);
  const fine = () =>
    page.evaluate(() => window.__floodgate!.engine()!.info.fine);
  expect(await fine()).toBe(1);

  await page.mouse.move(566, 372);
  for (let i = 0; i < 10; i += 1) await page.mouse.wheel(0, -120);
  await expect.poll(fine, SLOW).toBeLessThan(0.6);

  const depths = page.getByTestId("depths");
  await expect(depths).toHaveAttribute("aria-pressed", "false");
  await depths.click();
  await expect(depths).toHaveAttribute("aria-pressed", "true");
  const isOn = () =>
    page.evaluate(() => window.__floodgate!.engine()!.isDepths);
  expect(await isOn()).toBe(true);
  // The tools work there as they do anywhere.
  const was = await dug(page);
  for (const down of [0.35, 0.5, 0.65]) await swipe(page, down);
  await expect.poll(() => dug(page), SLOW).toBeGreaterThan(was);
  await page.keyboard.press("d");
  await expect(depths).toHaveAttribute("aria-pressed", "false");
  expect(await isOn()).toBe(false);
  expect(errors).toEqual([]);
});

test("on a phone: the open hand moves the land, and tools are one tap", async ({
  page,
}) => {
  await open(page, { width: 390, height: 844 });
  await play(page);
  const where = () =>
    page.evaluate(() => {
      const engine = window.__floodgate!.engine() as unknown as {
        eye: { camera: { position: { x: number; z: number } } };
      };
      const { x, z } = engine.eye.camera.position;
      return [Math.round(x), Math.round(z)];
    });
  const pressed = (tool: string) =>
    expect(page.getByTestId(`tool-${tool}`)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  await page.getByTestId("tool-hand").click();
  await pressed("hand");
  const was = await where();
  await swipe(page, 0.5);
  await expect.poll(where, SLOW).not.toEqual(was);
  expect(await dug(page)).toBeLessThan(1);

  await page.getByTestId("tool-toy").click();
  await pressed("toy");
  await page.getByTestId("toy-piano").click();
  await expect(page.getByTestId("toys")).toBeHidden();
  await page.getByTestId("tool-dig").click();
  await pressed("dig");
  await swipe(page, 0.5);
  await expect.poll(() => dug(page), SLOW).toBeGreaterThan(1);

  // A tap on the gate's handle opens it, and the next one shuts it.
  const gate = () =>
    page.evaluate(() => window.__floodgate!.engine()!.session.gate);
  const box = (await page.getByTestId("lever").boundingBox())!;
  const x = box.x + box.width / 2;
  await page.mouse.click(x, box.y + 18);
  await expect.poll(gate, SLOW).toBe(1);
  await page.waitForTimeout(500);
  await page.mouse.click(x, box.y + box.height / 2);
  await expect.poll(gate, SLOW).toBe(0);
});

test("the title: arrows and a swipe change the valley", async ({ page }) => {
  await open(page);
  await toValleys(page);
  const valley = main(page);
  await expect(valley).toHaveAttribute("data-valley", "creek");
  await page.getByTestId("valley-next").click();
  await expect(valley).toHaveAttribute("data-valley", "canyon");
  await expect(page.getByTestId("title-valley")).toContainText("Red Canyon");
  await page.getByTestId("valley-before").click();
  await expect(valley).toHaveAttribute("data-valley", "creek");

  await page.mouse.move(700, 360);
  await page.mouse.down();
  await page.mouse.move(420, 370, { steps: 6 });
  await page.mouse.up();
  await expect(valley).toHaveAttribute("data-valley", "canyon");

  // What is on the title is what Play opens.
  await play(page);
  await expect(valley).toHaveAttribute("data-valley", "canyon");
  await expect
    .poll(
      () =>
        page.evaluate(() => window.__floodgate!.engine()!.session.valley.id),
      SLOW
    )
    .toBe("canyon");
});

test("a river, a ditch, undo, and the land as it was left", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  await play(page);

  // Two swipes, while no water can dig too; the second is taken back.
  expect(await water(page)).toBeLessThan(1);
  await page.getByTestId("tool-dig").click();
  await swipe(page, 0.42);
  await expect.poll(() => dug(page), SLOW).toBeGreaterThan(2);
  const one = await dug(page);
  await swipe(page, 0.62);
  await expect.poll(() => dug(page), SLOW).toBeGreaterThan(one * 1.2);
  await page.getByTestId("undo").click();
  await expect.poll(() => dug(page), SLOW).toBeLessThan(one * 1.05);
  expect(await dug(page)).toBeGreaterThan(one * 0.95);

  // The gate goes down and there is a river.
  await pullDown(page);
  await expect(page.getByTestId("lever")).toHaveAttribute("data-gate", "2");
  await skip(page, 5);
  expect(await water(page)).toBeGreaterThan(5);

  // Back to the title; tomorrow the ditch is there, and so is what was found.
  await page.getByTestId("valley-sheet-open").click();
  await page.getByTestId("change-valley").click();
  await isOn(page, "title");
  await page.evaluate(() => {
    const key = "floodgate:v1";
    const save = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...save, finds: ["trex"] }));
  });
  await open(page);
  await play(page);
  expect(await dug(page)).toBeGreaterThan(1);
  await page.getByTestId("valley-sheet-open").click();
  await expect(page.getByTestId("find-trex")).toHaveAttribute(
    "data-found",
    "true"
  );

  // Put back: the ditch has gone, the find hasn't.
  await page.getByTestId("put-back").click();
  await page.getByTestId("put-back-yes").click();
  await expect.poll(() => dug(page), SLOW).toBeLessThan(1);
  expect(
    await page.evaluate(() => window.__floodgate!.progress().finds)
  ).toEqual(["trex"]);
  expect(errors).toEqual([]);
});

test("the mill wakes, folk move in, and they stay", async ({ page }) => {
  await open(page);
  await play(page);
  const count = page.getByTestId("count");
  await expect(count).toHaveAttribute("data-folk", "0");

  // The river reaches the mill by itself: no digging.
  await pullDown(page);
  await expect
    .poll(async () => {
      await skip(page, 5);
      return Number(await count.getAttribute("data-folk"));
    }, SLOW)
    .toBeGreaterThanOrEqual(8);
  await expect(page.getByTestId("news")).toContainText("mill");
  await expect(page.getByTestId("news-folk")).toContainText("+8");
  await expect(page.getByTestId("town-folk")).toHaveText(/^[1-9]/, SLOW);
  const folk = Number(await count.getAttribute("data-folk"));

  // The land is as it was left, and so is the town.
  await open(page);
  await play(page);
  await expect
    .poll(async () => Number(await count.getAttribute("data-folk")), SLOW)
    .toBeGreaterThanOrEqual(folk);

  // Even when every ditch goes, nobody moves out.
  await page.getByTestId("valley-sheet-open").click();
  await expect(page.getByTestId("town-road")).toBeVisible();
  await page.getByTestId("put-back").click();
  await page.getByTestId("put-back-yes").click();
  await expect
    .poll(async () => Number(await count.getAttribute("data-folk")), SLOW)
    .toBeGreaterThanOrEqual(8);
});

test("a dare: won, once more, and on to the next", async ({ page }) => {
  await open(page);
  await page.getByTestId("dares").click();
  await expect(page.getByTestId("dares-page")).toBeVisible();
  // The third needs no finger on the land: let the tank fill, then pull.
  await page.getByTestId("dare-creek-3").click();
  await isOn(page, "dare");
  await expect(page.getByTestId("dare-ask")).toBeVisible();

  const win = async () => {
    await skip(page, 16);
    await pullDown(page);
    await expect(page.getByTestId("lever")).toHaveAttribute("data-gate", "2");
    await expect
      .poll(async () => {
        await skip(page, 5);
        return page.getByTestId("dare-won").isVisible();
      }, SLOW)
      .toBe(true);
  };
  await win();
  const best = () =>
    page.evaluate(() => window.__floodgate!.progress().dares["creek-3"]);
  expect(await best()).toBe(0);

  await page.getByTestId("dare-again").click();
  await expect(page.getByTestId("dare-won")).toBeHidden();
  await win();
  expect(await best()).toBe(0);

  await page.getByTestId("dare-next").click();
  await expect
    .poll(
      () =>
        page.evaluate(
          () => window.__floodgate!.engine()!.session.dare?.dare.id
        ),
      SLOW
    )
    .toBe("creek-4");

  // The drops are on the list, and still there after a reload.
  await open(page);
  await page.getByTestId("dares").click();
  await expect(page.getByTestId("dare-creek-3")).toHaveAttribute(
    "data-drops",
    "3"
  );
});

test("flood years: wet, back, dry, and the town grows", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  await page.getByTestId("play").click();
  await isOn(page, "years");
  const town = () =>
    page.evaluate(() => {
      const { stage, year, tries, homes, past } =
        window.__floodgate!.engine()!.session.years!;
      return { stage, year, tries, homes: homes.length, past: past.length };
    });
  const ground = () =>
    page.evaluate(() =>
      window
        .__floodgate!.engine()!
        .session.field.ground.reduce((sum, high) => sum + high, 0)
    );

  // Something is built, and the flood gets everybody wet.
  await swipe(page, 0.5);
  const built = await ground();
  await pullDown(page);
  await expect.poll(async () => (await town()).stage, SLOW).toBe("flood");
  await expect(page.getByTestId("rewind")).toBeVisible();
  await sitOut(page, 3);
  await expect(page.getByTestId("year-seen")).toBeVisible(SLOW);
  await expect(page.getByTestId("next-year")).toBeHidden();

  // One tap, and the land is as it was.
  await page.getByTestId("rewind").click();
  await expect.poll(async () => (await town()).stage, SLOW).toBe("build");
  expect(await ground()).toBeCloseTo(built, 0);

  await pullDown(page);
  await expect.poll(async () => (await town()).stage, SLOW).toBe("flood");
  await sitOut(page, 0);
  await page.getByTestId("next-year").click(SLOW);

  // Three of them: somebody wants the river, somebody only dry feet.
  const places = page.getByTestId("places");
  await expect(places).toBeVisible(SLOW);
  await expect(places.locator("[data-want]")).toHaveCount(3);
  await expect(
    places.locator('[data-want]:not([data-want="dry"])').first()
  ).toBeVisible();
  const { homes } = await town();
  await places.locator('[data-want="dry"]').first().click();
  await page.getByTestId("build-here").click();
  const second = { stage: "build", year: 2, tries: 0, past: 1 };
  await expect.poll(town, SLOW).toEqual({ ...second, homes: homes + 1 });

  // And it is all there after a reload.
  await open(page);
  await expect(page.getByTestId("title")).toContainText("ear 2");
  await page.getByTestId("play").click();
  await isOn(page, "years");
  expect(await town()).toEqual({ ...second, homes: homes + 1 });
  expect(errors).toEqual([]);
});

const SCREENS = [
  { width: 1133, height: 744 },
  { width: 744, height: 1133 },
  { width: 844, height: 390 },
  { width: 390, height: 844 },
  { width: 667, height: 375 },
  { width: 375, height: 667 },
  { width: 320, height: 568 },
];

/** Buttons too small for a thumb, or not wholly on the screen. */
const badButtons = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("button, [role=slider]")]
      .filter((b) => getComputedStyle(b).visibility !== "hidden")
      // A list that scrolls may have more of itself out of sight.
      .filter((b) => !b.closest(".overflow-y-auto"))
      .map((b) => ({ name: b.dataset.testid, box: b.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0)
      .filter(
        ({ box }) =>
          box.width < 43.5 ||
          box.height < 43.5 ||
          box.left < -1 ||
          box.top < -1 ||
          box.right > window.innerWidth + 1 ||
          box.bottom > window.innerHeight + 1
      )
      .map(
        ({ name, box }) =>
          `${name} ${Math.round(box.width)}x${Math.round(box.height)} at ${Math.round(box.left)},${Math.round(box.top)}`
      )
  );

test(
  "fits every screen, with every button big enough for a thumb",
  { tag: "@smoke" },
  async ({ page }) => {
    await open(page);
    const fits = async (what: string) => {
      for (const size of SCREENS) {
        await page.setViewportSize(size);
        const at = `${what} at ${size.width}x${size.height}`;
        await expect.poll(() => badButtons(page), { message: at }).toEqual([]);
        const sideways = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        expect(sideways, at).toBeLessThanOrEqual(0);
      }
      await page.setViewportSize(IPAD);
    };
    await fits("title");
    await page.getByTestId("dares").click();
    await fits("dares");
    // The dares are about the four valleys: back to the town.
    await open(page);
    await page.getByTestId("play").click();
    await isOn(page, "years");
    await fits("years");
    await pullDown(page);
    await expect(page.getByTestId("rewind")).toBeVisible(SLOW);
    await fits("flood");
    await sitOut(page, 0);
    await expect(page.getByTestId("next-year")).toBeVisible(SLOW);
    await fits("seen");
    await page.getByTestId("next-year").click();
    await page.getByTestId("place-1").click(SLOW);
    await fits("places");
    await open(page);
    await toValleys(page);
    await fits("valleys");
    await play(page);
    await fits("play");
    await page.getByTestId("valley-sheet-open").click();
    await fits("valley");
  }
);
