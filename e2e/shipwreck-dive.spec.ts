import { test, expect, type Page } from "@playwright/test";
import { SAVE_VERSION } from "../lib/shipwreck/save";

/**
 * Dive the wreck (spec 2026-12-05): a finished run that rests on the floor
 * offers the dive; the sub goes down to her real depth, finds stick in the
 * save, Back up returns to where the dive began, and a ship that floats
 * offers no dive at all. Local only (CI runs `smoke.spec.ts`).
 */

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "WebGL is only reliable in headless Chromium"
);

/** The Titanic's find ids (lib/shipwreck/dive/finds.ts). */
const TITANIC_FINDS = [
  "anchors",
  "telemotor",
  "foremast",
  "boilers",
  "china",
  "propellers",
];

/** Opens the game on `ship`, in `wreck`'s story when given. */
async function openShip(page: Page, ship: string, wreck?: string) {
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.evaluate(
    ([s, w]) => {
      const h = window.__shipwreck!;
      h.setShip!(s);
      if (w) h.setWreck!(w);
    },
    [ship, wreck ?? ""] as const
  );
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
  await expect(page.getByTestId("shipwreck-end")).toBeVisible({
    timeout: 30_000,
  });
}

/** Her real run, from the title to the end card. */
async function realToEnd(page: Page, ship: string, wreck?: string) {
  await openShip(page, ship, wreck);
  await page.evaluate(() => window.__shipwreck!.startReal!());
  await toEndCard(page);
}

/** Taps Dive on the end card and skips the way down. */
async function diveAndArrive(page: Page) {
  await page.getByTestId("shipwreck-dive").click();
  await page.waitForFunction(() => window.__shipwreck!.getDive!() !== null);
  await page.evaluate(() => window.__shipwreck!.skipDiveDown!());
  await page.waitForFunction(
    () => window.__shipwreck!.getDive!()?.phase === "on"
  );
}

const getDive = (page: Page) =>
  page.evaluate(() => window.__shipwreck!.getDive!()!);

/** Shader programs the renderer holds, after `frames` more frames. */
async function programsAfter(page: Page, frames: number): Promise<number> {
  return page.evaluate(async (n) => {
    for (let i = 0; i < n; i++)
      await new Promise((r) => requestAnimationFrame(r));
    return window.__shipwreck!.getRenderInfo!()!.programs;
  }, frames);
}

/**
 * Puts the sub `d` m from `at` along the level earth direction `from`
 * (x along her first heading, y to port), `h` m above it, looking at it.
 */
async function placeFacing(
  page: Page,
  at: { x: number; y: number; z: number },
  from: readonly [number, number],
  d: number,
  h: number
) {
  const len = Math.hypot(from[0], from[1]) || 1;
  const ux = from[0] / len;
  const uy = from[1] / len;
  const pose = [
    at.x + ux * d,
    at.y + uy * d,
    at.z + h,
    Math.atan2(-uy, -ux),
    -Math.atan2(h, d),
  ] as const;
  await page.evaluate(
    ([x, y, z, yaw, pitch]) =>
      window.__shipwreck!.placeDive!(x, y, z, yaw, pitch),
    pose
  );
  // Placed next frame (her hull may nudge the sub a little off it).
  await expect
    .poll(async () => {
      const s = await getDive(page);
      return Math.hypot(s.x - at.x, s.y - at.y, s.z - at.z);
    })
    .toBeLessThan(d + h + 2);
}

test.describe.configure({ mode: "parallel" });

test("the Titanic: dive to 3,800 m with no new shader, find her anchors, keep them, Back up, Go on the way down", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 744, height: 1133 });
  await realToEnd(page, "titanic");

  // The way in compiles nothing new (useWarmProgram warmed every piece).
  const before = await programsAfter(page, 10);
  await diveAndArrive(page);
  expect(await programsAfter(page, 30)).toBeLessThanOrEqual(before);

  const d = await getDive(page);
  expect(d.site).toBe("titanic");
  expect(Math.abs(d.floorM - 3800) / 3800).toBeLessThan(0.05);
  expect(Math.abs(d.depthM - 3800) / 3800).toBeLessThan(0.05);
  expect(d.targets.map((t) => t.id)).toEqual(
    expect.arrayContaining(["anchors", "telemotor", "propellers"])
  );

  // Off her port anchor (her first find), facing it: found within 2 s.
  // She lies along her heading, so port is +y.
  const first = d.targets[0];
  expect(first.id).toBe("anchors");
  await placeFacing(page, first, [0, 1], 3, 0.5);
  await expect(page.getByTestId("shipwreck-find-card")).toBeVisible({
    timeout: 2_000,
  });
  expect((await getDive(page)).found).toContain(first.id);

  // Back up: the end card again.
  await page.getByTestId("shipwreck-dive-leave").click();
  await expect(page.getByTestId("shipwreck-end")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getDive!())).toBeNull();

  // Go on the way down: there at once, the way down over, at her stern.
  await page.getByTestId("shipwreck-dive").click();
  await expect(page.getByTestId("shipwreck-dive-hud")).toHaveAttribute(
    "data-phase",
    "down"
  );
  await page.getByTestId("shipwreck-dive-found").click();
  await page.getByTestId("shipwreck-dive-go-stern").click();
  await expect(page.getByTestId("shipwreck-dive-hud")).toHaveAttribute(
    "data-phase",
    "on"
  );
  await expect(page.getByTestId("shipwreck-dive-trip")).toBeVisible();
  const props = (await getDive(page)).targets.find(
    (t) => t.id === "propellers"
  )!;
  await expect
    .poll(async () => {
      const s = await getDive(page);
      return Math.hypot(s.x - props.x, s.y - props.y);
    })
    .toBeLessThan(60);

  // The find is kept: the save after a reload.
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  const save = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("shipwreck:v1") ?? "null")
  );
  expect(save.v).toBe(SAVE_VERSION);
  expect(save.found.titanic).toContain(first.id);
  expect(errors).toEqual([]);
});

test("the Lusitania dives to her 93 m", async ({ page }) => {
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await realToEnd(page, "lusitania");
  await diveAndArrive(page);
  const d = await getDive(page);
  expect(d.site).toBe("lusitania");
  expect(Math.abs(d.floorM - 93) / 93).toBeLessThan(0.05);
  expect(d.depthM).toBeGreaterThan(0);
  expect(d.depthM).toBeLessThan(d.floorM);
});

test("the Titanic in the Lusitania's story dives at 93 m with the Titanic's finds", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 744, height: 1133 });
  await realToEnd(page, "titanic", "lusitania");
  await diveAndArrive(page);
  const d = await getDive(page);
  expect(d.site).toBe("lusitania");
  expect(Math.abs(d.floorM - 93) / 93).toBeLessThan(0.05);
  const ids = d.targets.map((t) => t.id);
  expect(ids.length).toBeGreaterThan(0);
  for (const id of ids) expect(TITANIC_FINDS).toContain(id);
});

test("the Fitzgerald's storm: no new shader on the way in, her white bow not blown out at 3 m", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 744, height: 1133 });
  await realToEnd(page, "fitzgerald");
  const before = await programsAfter(page, 10);
  await diveAndArrive(page);
  expect(await programsAfter(page, 30)).toBeLessThanOrEqual(before);

  const name = (await getDive(page)).targets.find((t) => t.id === "name")!;
  // Her port bow's name board, from abeam to port.
  await placeFacing(page, name, [0, 1], 3, 0.5);
  await page.waitForTimeout(1000);
  const png = await page.locator("canvas").first().screenshot();
  const white = await page.evaluate(async (b64) => {
    const blob = await (await fetch(`data:image/png;base64,${b64}`)).blob();
    const bmp = await createImageBitmap(blob);
    const c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    const g = c.getContext("2d")!;
    g.drawImage(bmp, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let clipped = 0;
    for (let i = 0; i < px.length; i += 4)
      if (px[i] === 255 && px[i + 1] === 255 && px[i + 2] === 255) clipped++;
    return clipped / (px.length / 4);
  }, png.toString("base64"));
  expect(white).toBeLessThan(0.01);
});

test("a ship that floats offers no dive: a floating What if and the Olympic's own story", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  // The Titanic with nothing open stays afloat.
  await openShip(page, "titanic");
  await page.evaluate(() => window.__shipwreck!.startWhatIf!([]));
  await toEndCard(page);
  expect(await page.evaluate(() => window.__shipwreck!.getOutcome!())).toBe(
    "floated"
  );
  await expect(page.getByTestId("shipwreck-dive")).toHaveCount(0);
  await page.getByTestId("shipwreck-look").click();
  await expect(page.getByTestId("shipwreck-end")).toHaveCount(0);
  await expect(page.getByTestId("shipwreck-dive-rail")).toHaveCount(0);

  // The Olympic's own story (the Hawke) never sinks her.
  await realToEnd(page, "olympic");
  expect(await page.evaluate(() => window.__shipwreck!.getOutcome!())).toBe(
    "floated"
  );
  await expect(page.getByTestId("shipwreck-dive")).toHaveCount(0);
  await page.getByTestId("shipwreck-look").click();
  await expect(page.getByTestId("shipwreck-dive-rail")).toHaveCount(0);
});

test(
  "the dive HUD fits 744, 1133 and 390 wide without scrolling sideways",
  { tag: "@smoke" },
  async ({ page }) => {
    test.setTimeout(420_000);
    await page.setViewportSize({ width: 744, height: 1133 });
    // The Lusitania's 18 minutes compute quickest of the deep wrecks.
    await realToEnd(page, "lusitania");
    await diveAndArrive(page);
    for (const [width, height] of [
      [744, 1133],
      [1133, 744],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(page.getByTestId("shipwreck-dive-hud")).toBeVisible();
      for (const id of [
        "shipwreck-dive-depth",
        "shipwreck-dive-found",
        "shipwreck-dive-leave",
        "shipwreck-dive-sonar",
      ])
        await expect(page.getByTestId(id)).toBeInViewport();
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(over, `${width}x${height}`).toBeLessThanOrEqual(0);
    }
  }
);

test("the Normandie: dive to her from the end card, at the slip beside Pier 88 (1.36)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await realToEnd(page, "normandie");
  await diveAndArrive(page);
  const d = await getDive(page);
  expect(d.site).toBe("normandie");
  expect(d.targets.length).toBe(4);
});

test("a giant's dive lists her own finds: the Icon of the Seas in the Carpathia's story", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  // She has no wreck of her own: the Carpathia's torpedoes sink her.
  await realToEnd(page, "icon", "carpathia");
  await diveAndArrive(page);
  const d = await getDive(page);
  expect(d.site).toBe("carpathia");
  // Her own finds (lib/shipwreck/dive/finds.ts ICON), never the Carpathia's.
  expect(d.targets.map((t) => t.id).sort()).toEqual(
    ["aquadome", "name", "pod", "slides"].sort()
  );

  // Off her port bow's name, facing it: found, and its card says the real
  // ship is sailing today.
  const name = d.targets.find((t) => t.id === "name")!;
  await placeFacing(page, name, [0, 1], 3, 0.5);
  const card = page.getByTestId("shipwreck-find-card");
  await expect(card).toBeVisible({ timeout: 5_000 });
  await expect(card).toContainText("sailing today");
  expect(errors).toEqual([]);
});

test("the Wonder of the Seas, just like the Titanic: her own finds at 3,800 m, the Ultimate Abyss found from above and the diving towers from astern", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  // Her default: the Titanic's night, "Like the Titanic" (a replay that
  // breaks her in two and sets both halves upright on the floor).
  await realToEnd(page, "wonder");
  await diveAndArrive(page);
  const d = await getDive(page);
  expect(d.site).toBe("titanic");
  // All four of her own finds place (lib/shipwreck/dive/finds.ts WONDER).
  expect(d.targets.map((t) => t.id).sort()).toEqual(
    ["aquatheater", "name", "pod", "ultimate-abyss"].sort()
  );

  const card = page.getByTestId("shipwreck-find-card");
  // Over the top of the Ultimate Abyss's tube, looking down at it.
  const abyss = d.targets.find((t) => t.id === "ultimate-abyss")!;
  await placeFacing(page, abyss, [0, 1], 2, 5);
  await expect(card).toBeVisible({ timeout: 5_000 });
  await expect(card).toContainText("tallest slide");

  // The tall diving tower's top platform, from astern (the line from the
  // Abyss aft to the towers, carried on): the theatre's roof is over it.
  const towers = d.targets.find((t) => t.id === "aquatheater")!;
  await placeFacing(
    page,
    towers,
    [towers.x - abyss.x, towers.y - abyss.y],
    4,
    1
  );
  await expect(card).toContainText("AquaTheater", { timeout: 5_000 });
  expect(errors).toEqual([]);
});

test("the Endurance: dive 3,008 m to her six finds and read her name and star (1.44)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await realToEnd(page, "endurance");
  await diveAndArrive(page);
  const d = await getDive(page);
  expect(d.site).toBe("endurance");
  expect(Math.abs(d.floorM - 3008) / 3008).toBeLessThan(0.05);
  // Her own finds (lib/shipwreck/dive/finds.ts ENDURANCE).
  expect(d.targets.map((t) => t.id).sort()).toEqual(
    ["anchor", "foremast", "name", "porthole", "sea-lily", "wheel"].sort()
  );

  // From astern, facing her counter: her name and the star over it.
  const name = d.targets.find((t) => t.id === "name")!;
  await placeFacing(page, name, [-1, 0], 3, 0.5);
  const card = page.getByTestId("shipwreck-find-card");
  await expect(card).toBeVisible({ timeout: 5_000 });
  await expect(card).toContainText("North Star");
  expect(errors).toEqual([]);
});
