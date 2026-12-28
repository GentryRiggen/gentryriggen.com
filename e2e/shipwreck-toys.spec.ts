import { test, expect, type Page } from "@playwright/test";

/**
 * The great toy spill (1.87, the Tokio Express): her counter reaches the
 * real number, another wave and the pretend ducks go in, and a toy found on
 * the beach is kept. Local only (CI runs `smoke.spec.ts`).
 */

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "WebGL is only reliable in headless Chromium"
);

async function open(page: Page) {
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.evaluate(() => window.__shipwreck!.setShip!("tokio"));
}

test("spills the toys, sends another wave and goes to the beach", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await open(page);
  await page.evaluate(() => window.__shipwreck!.startReal!());
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pause!();
          h.pump!(200);
          return h.getState!().computedT > 199;
        }),
      { timeout: 60_000, intervals: [50] }
    )
    .toBe(true);
  const at = (t: number) =>
    page.evaluate((to) => {
      window.__shipwreck!.seek!(to);
      window.__shipwreck!.pause!();
    }, t);

  await at(40);
  const counter = page.getByTestId("shipwreck-toy-counter");
  await expect(counter).toHaveAttribute("data-toys", "4756940");
  await page.getByTestId("shipwreck-ducks").click();
  await expect(page.getByTestId("shipwreck-duck-note")).toContainText(
    "different ship"
  );
  // Tapped, a toy plays and the camera stays; dragged, the camera is taken.
  const spot = async (kind?: string) => {
    let found: { x: number; y: number } | null = null;
    await expect
      .poll(async () => {
        found = await page.evaluate(
          (k) =>
            window.__shipwreck!.toySpots!().find(
              (s) =>
                (!k || s.kind === k) &&
                document.elementFromPoint(s.x, s.y)?.tagName === "CANVAS"
            ) ?? null,
          kind
        );
        return found !== null;
      })
      .toBe(true);
    return found! as { x: number; y: number };
  };
  const camera = () =>
    page.evaluate(() => window.__shipwreck!.getState!().camera);
  const giant = await spot("giant");
  await page.mouse.click(giant.x, giant.y);
  expect(await camera()).toBe("cinematic");
  const toy = await spot();
  await page.mouse.move(toy.x, toy.y);
  await page.mouse.down();
  await page.mouse.move(toy.x + 60, toy.y + 6, { steps: 5 });
  await page.mouse.up();
  expect(await camera()).toBe("orbit");
  await page.getByTestId("shipwreck-send-wave").click();
  await at(40);
  await expect(counter).toHaveAttribute("data-toys", "9513880");

  await at(1e6);
  await page.getByTestId("shipwreck-beach-open").click();
  await page.waitForFunction(
    () => window.__shipwreckBeach?.info().isReady === true
  );
  // The pretend duck came too, as the ducks were out: it is never kept.
  const pick = (id: string) =>
    page.evaluate((i) => window.__shipwreckBeach!.pick(i), id);
  await pick("duck");
  await expect(page.getByTestId("shipwreck-beach-find")).toContainText(
    "pretend"
  );
  await page.getByTestId("shipwreck-beach-next").click();
  // A buried toy: three strokes of sand, then it can be picked up.
  const buried = await page.evaluate(
    () =>
      window
        .__shipwreckBeach!.info()
        .things.find((t) => t.hide === "sand" && !t.id.startsWith("decoy"))!.id
  );
  for (let i = 0; i < 3; i += 1) {
    await pick(buried);
    await expect(page.getByTestId("shipwreck-beach-find")).toHaveCount(0);
  }
  await pick(buried);
  await expect(page.getByTestId("shipwreck-beach-find")).toBeVisible();
  await page.getByTestId("shipwreck-beach-next").click();
  await page.getByTestId("shipwreck-beach-bucket").click();
  await page.getByTestId(`shipwreck-beach-shelf-${buried}`).click();
  await expect(page.getByTestId("shipwreck-beach-shelf-words")).toBeVisible();
  await expect(page.getByTestId("shipwreck-beach-shelf-duck")).toHaveCount(0);
  await page.getByTestId("shipwreck-beach-shelf-close").click();
  await page.getByTestId("shipwreck-beach-back").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();

  // Kept: a found toy counts on the next visit.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("shipwreck:v1")))
    .toContain(`"${buried}"`);
});

test("no toy gets out past the extra-strong chains", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  await page.getByTestId("shipwreck-what-if").click();
  await page.getByText("Extra-strong chains").click();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pause!();
          h.pump!(200);
          h.seek!(1e6);
          return h.getState!().t > 199;
        }),
      { timeout: 60_000, intervals: [50] }
    )
    .toBe(true);
  await expect(page.getByText("Every container held!")).toBeVisible();
});
