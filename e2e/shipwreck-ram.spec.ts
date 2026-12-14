import { test, expect, type Page } from "@playwright/test";

/**
 * Ram mode (spec 2026-12-06, 1.34): any ship bumps into any other in the
 * HMS Hawke crash. The wreck tray's "Who bumps into her?" row picks the
 * rammer, the What if picks the side and whether she is stopped, and the
 * end card says which ship sank. HMS Hawke stays the default. Local only
 * (CI runs `smoke.spec.ts`).
 */

/** An iPad mini on its side, where the tray shows five buttons to a row. */
const IPAD_MINI_LANDSCAPE = { width: 1133, height: 744 };

/** Opens the game and waits for its hooks. */
async function openGame(page: Page) {
  await page.setViewportSize(IPAD_MINI_LANDSCAPE);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
}

/** Picks `ship` and taps the Ship crash card in the wreck tray (1.34.1). */
async function openHawkeCrash(page: Page, ship: string) {
  await page.getByTestId(`shipwreck-ship-${ship}`).click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await expect(page.getByTestId("shipwreck-wreck-crash-new")).toBeVisible();
  await page.getByTestId("shipwreck-wreck-crash").click();
  await expect(page.getByTestId("shipwreck-rammers")).toBeVisible();
}

/** Computes the run ahead in big steps (software WebGL draws few frames). */
async function computeAll(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          const end = performance.now() + 2000;
          while (!h.getState!().done && performance.now() < end) h.pump!(200);
          return h.getState!().done;
        }),
      { timeout: 300_000, intervals: [100] }
    )
    .toBe(true);
}

/** Plays the run already started to its end card. */
async function toEndCard(page: Page) {
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  return end;
}

/** Shows shown time `t` (s, the blow at 0), paused. */
async function showAt(page: Page, t: number) {
  await page.evaluate((at) => {
    const h = window.__shipwreck!;
    h.pause!();
    h.seek!(at);
  }, t);
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("the picker greys her own ship: she can't bump into herself @smoke", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await openGame(page);
  await openHawkeCrash(page, "titanic");
  // The Fitzgerald comes in first (the boys' ask).
  await expect(page.getByTestId("shipwreck-rammer-fitzgerald")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  const self = page.getByTestId("shipwreck-rammer-titanic");
  await expect(self).toBeDisabled();
  await expect(self).toHaveAttribute("aria-checked", "false");
  await expect(self).toContainText("She can't bump into herself!");
  // Every other ship can.
  for (const id of [
    "olympic",
    "lusitania",
    "fitzgerald",
    "poseidon",
    "icon",
    "legend",
    "wonder",
    "normandie",
  ])
    await expect(page.getByTestId(`shipwreck-rammer-${id}`)).toBeEnabled();
  await expect(
    page.getByTestId("shipwreck-rammer-made-up-poseidon")
  ).toBeVisible();
  // The hook can't choose her either: she reads as HMS Hawke.
  await page.evaluate(() => window.__shipwreck!.setRammer!("titanic"));
  expect(await page.evaluate(() => window.__shipwreck!.rammer!())).toBe(
    "hawke"
  );
  // Another ship: the Lusitania greys, the Titanic opens.
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await openHawkeCrash(page, "lusitania");
  await expect(page.getByTestId("shipwreck-rammer-lusitania")).toBeDisabled();
  await expect(page.getByTestId("shipwreck-rammer-titanic")).toBeEnabled();
  // The Icon of the Seas can be bumped too: she greys herself.
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await openHawkeCrash(page, "icon");
  await expect(page.getByTestId("shipwreck-rammer-icon")).toBeDisabled();
  await expect(page.getByTestId("shipwreck-rammer-titanic")).toBeEnabled();
  expect(errors).toEqual([]);
});

test("the Fitzgerald bumps into the Titanic: picked with taps, Play, to an end card naming both", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  test.setTimeout(300_000);
  const errors = collectErrors(page);
  await openGame(page);
  await openHawkeCrash(page, "titanic");
  await page.getByTestId("shipwreck-rammer-fitzgerald").click();
  await expect(page.getByTestId("shipwreck-wreck-tray")).toBeHidden();
  expect(await page.evaluate(() => window.__shipwreck!.rammer!())).toBe(
    "fitzgerald"
  );
  // Kept after a reload, as the wreck is.
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  expect(await page.evaluate(() => window.__shipwreck!.rammer!())).toBe(
    "fitzgerald"
  );
  await page.getByTestId("shipwreck-ship-titanic").click();
  await expect(page.getByTestId("shipwreck-real-night")).toHaveAccessibleName(
    /Fitzgerald bumps into the .*Titanic/
  );

  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().wreck)).toBe(
    "olympic"
  );
  // The run-in: she steams straight at the Titanic's right side.
  await showAt(page, -20);
  await expect(page.getByTestId("shipwreck-caption")).toContainText(
    /Fitzgerald steams straight at .*Titanic's right side/
  );
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("rammer")), {
      timeout: 60_000,
    })
    .toBe(true);

  const end = await toEndCard(page);
  const ram = await page.evaluate(() => window.__shipwreck!.getRamEnd!());
  expect(ram).not.toBeNull();
  expect(ram!.rammer).toBe("fitzgerald");
  expect(ram!.rammerFate).not.toBeNull();
  // The end card's title says which ship sank, and it names both ships.
  const title =
    ram!.targetSank && ram!.rammerSank
      ? "Both ships sank"
      : ram!.targetSank
        ? /Titanic sank/
        : ram!.rammerSank
          ? /Fitzgerald sank, the Titanic stayed afloat/
          : "Both ships stayed afloat!";
  await expect(end.getByRole("heading", { name: title })).toBeVisible();
  await expect(end).toContainText("Titanic");
  await expect(end).toContainText("Fitzgerald");
  await expect(end).toContainText("It was an accident, and nobody was hurt.");
  await page.waitForTimeout(800);
  await page.screenshot({
    path: "test-results/ram-end-fitzgerald-titanic.png",
  });
  expect(errors).toEqual([]);
});

test("a ram What if on her left side with the Titanic stopped plays to an end", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  test.setTimeout(300_000);
  const errors = collectErrors(page);
  await openGame(page);
  await page.getByTestId("shipwreck-ships-open").click();
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.evaluate(() => window.__shipwreck!.setWreck!("olympic"));
  await page.evaluate(() => window.__shipwreck!.setRammer!("fitzgerald"));
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.rammer!()))
    .toBe("fitzgerald");
  // The What if, with taps: her left side, stopped.
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("whatif-ram")).toBeVisible();
  await page.getByTestId("whatif-ram-side-port").click();
  await page.getByTestId("whatif-ram-stopped").click();
  await expect(page.getByTestId("whatif-ram-side-port")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await expect(page.getByTestId("whatif-ram-stopped")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await showAt(page, -20);
  await expect(page.getByTestId("shipwreck-caption")).toContainText(
    /Titanic has stopped\. .*Fitzgerald steams straight at her left side/
  );

  const end = await toEndCard(page);
  const ram = await page.evaluate(() => window.__shipwreck!.getRamEnd!());
  expect(ram!.rammer).toBe("fitzgerald");
  expect(["sank", "floor", "afloat"]).toContain(ram!.target);
  await expect(end).toContainText("It was an accident, and nobody was hurt.");
  await page.waitForTimeout(800);
  await page.screenshot({ path: "test-results/ram-end-port-stopped.png" });
  expect(errors).toEqual([]);
});

/**
 * Drags the aim's twist handle around her hit until the blow's angle reads
 * below `belowDeg` (2.0). The pointer circles the arrow's middle wide
 * enough to take in both ends, so whichever end the arrow turns about, a
 * full sweep points it every way; it stops at the first shallow reading.
 */
async function twistAimBelow(page: Page, belowDeg: number) {
  const aim = page.getByTestId("shipwreck-ram-aim");
  await aim.scrollIntoViewIfNeeded();
  const arrow = await page.getByTestId("shipwreck-ram-aim-arrow").boundingBox();
  const handle = await page
    .getByTestId("shipwreck-ram-aim-twist")
    .boundingBox();
  expect(arrow).not.toBeNull();
  expect(handle).not.toBeNull();
  const cx = arrow!.x + arrow!.width / 2;
  const cy = arrow!.y + arrow!.height / 2;
  const hx = handle!.x + handle!.width / 2;
  const hy = handle!.y + handle!.height / 2;
  const r = Math.max(40, 1.5 * Math.hypot(hx - cx, hy - cy));
  const start = Math.atan2(hy - cy, hx - cx);
  const angleNow = async () => Number(await aim.getAttribute("data-angle"));
  await page.mouse.move(hx, hy);
  await page.mouse.down();
  for (const dir of [1, -1]) {
    for (let step = 1; step <= 36; step++) {
      const a = start + (dir * step * Math.PI) / 18;
      await page.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a), {
        steps: 2,
      });
      if ((await angleNow()) < belowDeg) {
        await page.mouse.up();
        return angleNow();
      }
    }
  }
  await page.mouse.up();
  return angleNow();
}

test("an aimed blow: twisted shallow, at half speed, plays to an end", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  test.setTimeout(300_000);
  const errors = collectErrors(page);
  await openGame(page);
  await page.getByTestId("shipwreck-ships-open").click();
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.evaluate(() => window.__shipwreck!.setWreck!("olympic"));
  await page.evaluate(() => window.__shipwreck!.setRammer!("fitzgerald"));
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.rammer!()))
    .toBe("fitzgerald");
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("whatif-ram")).toBeVisible();
  const aim = page.getByTestId("shipwreck-ram-aim");
  await expect(aim).toBeVisible();
  // Square on until twisted.
  await expect(aim).toHaveAttribute("data-angle", "90");

  // Twist her round to a glancing blow, as the Hawke came in.
  const angleDeg = await twistAimBelow(page, 50);
  expect(angleDeg).toBeGreaterThanOrEqual(20);
  expect(angleDeg).toBeLessThan(50);
  await page.getByTestId("shipwreck-ram-speed-half").click();
  await expect(page.getByTestId("shipwreck-ram-speed-half")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(page.getByTestId("shipwreck-ram-speed-full")).toHaveAttribute(
    "aria-pressed",
    "false"
  );
  // The aim holds once the pointer lets go.
  await expect(aim).toHaveAttribute("data-angle", String(angleDeg));

  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  const blow = await page.evaluate(() => window.__shipwreck!.getRamBlow!());
  expect(blow).not.toBeNull();
  expect(blow).toMatchObject({ angleDeg, speed: "half" });
  expect(blow!.speedKn).toBeGreaterThan(0);

  await toEndCard(page);
  const ram = await page.evaluate(() => window.__shipwreck!.getRamEnd!());
  expect(ram).not.toBeNull();
  expect(ram!.rammer).toBe("fitzgerald");
  expect(errors).toEqual([]);
});

test("on a phone held upright the turn handle never covers a word, and Go is on screen", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.evaluate(() => window.__shipwreck!.setWreck!("olympic"));
  await page.evaluate(() => window.__shipwreck!.setRammer!("fitzgerald"));
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.rammer!()))
    .toBe("fitzgerald");
  await page.getByTestId("shipwreck-what-if").click();
  const aim = page.getByTestId("shipwreck-ram-aim");
  await expect(aim).toBeVisible();
  const arrow = page.getByTestId("shipwreck-ram-aim-arrow");
  const twist = page.getByTestId("shipwreck-ram-aim-twist");

  // Go is on screen without scrolling.
  const go = await page.getByTestId("shipwreck-go").boundingBox();
  expect(go).not.toBeNull();
  expect(go!.y + go!.height).toBeLessThanOrEqual(844);

  // Every corner of the aim: both sides, her two end rooms and the middle,
  // the shallowest, square and steepest angles.
  for (const sideKey of ["ArrowUp", "ArrowDown"]) {
    for (const roomKey of ["Home", "End", null]) {
      await arrow.focus();
      await arrow.press(sideKey);
      if (roomKey) await arrow.press(roomKey);
      for (const angleKeys of [
        ["Home"],
        ["End"],
        ["Home", ...Array(14).fill("ArrowRight")],
      ]) {
        await twist.focus();
        for (const k of angleKeys) await twist.press(k);
        await expect(aim).not.toHaveAttribute("data-stale", "true");
        const where = await aim.getAttribute("data-angle");
        const hit = await page.evaluate(() => {
          const box = (el: Element) => el.getBoundingClientRect();
          const svg = document.querySelector(
            '[data-testid="shipwreck-ram-aim"] svg'
          )!;
          const handle = box(
            document.querySelectorAll(
              '[data-testid="shipwreck-ram-aim-twist"] circle'
            )[1]
          );
          const words = [
            ...svg.querySelectorAll("text"),
            ...document.querySelectorAll(
              '[data-testid="shipwreck-editor"] p, [data-testid="shipwreck-editor"] h1'
            ),
          ].map(box);
          const s = box(svg);
          const overlaps = words.filter(
            (w) =>
              w.width > 0 &&
              handle.left < w.right &&
              w.left < handle.right &&
              handle.top < w.bottom &&
              w.top < handle.bottom
          ).length;
          return {
            size: handle.width,
            inside:
              handle.top >= s.top - 0.5 &&
              handle.bottom <= s.bottom + 0.5 &&
              handle.left + handle.width / 2 >= s.left - 0.5 &&
              handle.right - handle.width / 2 <= s.right + 0.5,
            overlaps,
          };
        });
        expect(hit.size, `handle at ${where}°`).toBeGreaterThanOrEqual(44);
        expect(hit.inside, `handle at ${where}° in the picture`).toBe(true);
        expect(hit.overlaps, `handle at ${where}° over words`).toBe(0);
      }
    }
  }
  expect(errors).toEqual([]);
});

test("the Titanic bumps into the Fitzgerald: she sinks, and her wreck can be dived", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  test.setTimeout(300_000);
  const errors = collectErrors(page);
  await openGame(page);
  // One hook per render: each reads the choice the last one made.
  await page.evaluate(() => window.__shipwreck!.setShip!("fitzgerald"));
  await page.evaluate(() => window.__shipwreck!.setWreck!("olympic"));
  await page.evaluate(() => window.__shipwreck!.setRammer!("titanic"));
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.rammer!()))
    .toBe("titanic");
  await page.evaluate(() => window.__shipwreck!.startRamWhatIf!());
  const end = await toEndCard(page);
  const ram = await page.evaluate(() => window.__shipwreck!.getRamEnd!());
  expect(ram).toMatchObject({ rammer: "titanic", targetSank: true });
  await expect(
    end.getByRole("heading", { name: /Fitzgerald sank/ })
  ).toBeVisible();
  await expect(page.getByTestId("shipwreck-dive")).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({
    path: "test-results/ram-end-titanic-fitzgerald.png",
  });
  expect(errors).toEqual([]);
});

test('HMS Hawke stays the default: the Olympic\'s own afternoon still ends "She made it home!"', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL is only reliable in Chromium");
  test.setTimeout(300_000);
  const errors = collectErrors(page);
  await openGame(page);
  await page.getByTestId("shipwreck-ships-open").click();
  await page.getByTestId("shipwreck-ship-olympic").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  // Her own Hawke card is chosen, with no row of ships.
  await expect(page.getByTestId("shipwreck-wreck-olympic")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await expect(page.getByTestId("shipwreck-rammers")).toBeHidden();
  // A ship crash, then the HMS Hawke card again, is the story as it was.
  await page.getByTestId("shipwreck-wreck-crash").click();
  await page.getByTestId("shipwreck-rammer-carpathia").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-olympic").click();
  expect(await page.evaluate(() => window.__shipwreck!.rammer!())).toBe(
    "hawke"
  );
  await expect(page.getByTestId("shipwreck-wreck-tray")).toBeHidden();
  await page.getByTestId("shipwreck-real-night").click();
  const end = await toEndCard(page);
  expect(
    await page.evaluate(() => window.__shipwreck!.getRamEnd!())
  ).toMatchObject({ rammer: null, rammerFate: null });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "She made it home!" })
  ).toBeVisible();
  await expect(end).toContainText("What really happened: nobody was hurt.");
  expect(errors).toEqual([]);
});
