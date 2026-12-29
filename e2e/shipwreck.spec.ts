import { test, expect } from "@playwright/test";
import { ENDURANCE_TIMES } from "@/lib/shipwreck/ships/endurance";
import { FELICITY_TIMES } from "@/lib/shipwreck/ships/felicity";

test("the title screen loads with no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-title")).toHaveText("Shipwreck");
  await page.getByTestId("game-menu-open").click();
  const link = page.getByRole("link", { name: /What's new/ });
  await expect(link).toHaveAttribute("href", "/shipwreck/versions");
  await page.getByTestId("game-menu-close").click();
  await page.getByTestId("shipwreck-ship-titanic").click();
  // The facts for grown-ups wait behind the "i".
  await expect(page.getByText(/More than 1,500 people died/)).toBeHidden();
  await page.getByTestId("shipwreck-about").click();
  await expect(page.getByText(/More than 1,500 people died/)).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "title"
  );
  expect(errors).toEqual([]);
});

test("the versions page lists the releases", async ({ page }) => {
  await page.goto("/shipwreck/versions");
  await expect(
    page.getByRole("heading", { name: "The Lusitania" }).first()
  ).toBeVisible();
  await expect(page.getByText("The Titanic's last night")).toBeVisible();
});

for (const [width, height] of [
  [744, 1133],
  [1133, 744],
  [390, 844],
]) {
  test(`the title screen fits ${width}x${height} without scrolling sideways @smoke`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/shipwreck");
    await expect(page.getByTestId("shipwreck-title")).toBeVisible();
    await page.getByTestId("shipwreck-ship-titanic").click();
    await expect(page.getByTestId("shipwreck-real-night")).toBeVisible();
    await expect(page.getByTestId("shipwreck-what-if")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test(`the night's HUD fits ${width}x${height} with every control on screen @smoke`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/shipwreck");
    await page.getByTestId("shipwreck-ship-titanic").click();
    await page.getByTestId("shipwreck-real-night").click();
    await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
    // Open the side panels too: the HUD at its fullest.
    await page.getByTestId("shipwreck-cameras-button").click();
    await expect(page.getByTestId("shipwreck-cameras")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
    // One read for every box: software WebGL makes each round trip to the
    // page wait behind a slow frame.
    const ids = [
      "shipwreck-back",
      "shipwreck-clock",
      "shipwreck-help-button",
      "shipwreck-play",
      "shipwreck-speed-1",
      "shipwreck-speed-100",
      "shipwreck-timeline",
      "shipwreck-xray",
      // An upright phone keeps the less used ones under More (1.73).
      width < 640 ? "shipwreck-more" : "shipwreck-places-button",
      "shipwreck-cameras-button",
      "shipwreck-camera-cinematic",
      "shipwreck-panel-button",
    ];
    const boxes = await page.evaluate(
      (list) =>
        list.map((id) => {
          const el = document.querySelector(`[data-testid="${id}"]`);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        }),
      ids
    );
    ids.forEach((id, i) => {
      const box = boxes[i];
      expect(box, id).not.toBeNull();
      expect(box!.x, id).toBeGreaterThanOrEqual(0);
      expect(box!.y, id).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, id).toBeLessThanOrEqual(width);
      expect(box!.y + box!.height, id).toBeLessThanOrEqual(height);
    });
    // Main controls are big enough for small fingers.
    expect(boxes[ids.indexOf("shipwreck-play")]!.height).toBeGreaterThanOrEqual(
      64
    );
  });
}

// A pinned iPhone (home-screen insets): the right rail goes into columns
// rather than under the speed buttons, and the picker fits in the band.
for (const [width, height, insets] of [
  [390, 844, { top: 47, bottom: 34, left: 0, right: 0 }],
  [844, 390, { top: 0, bottom: 21, left: 47, right: 47 }],
] as const) {
  test(`the night's HUD at ${width}x${height} with a phone's insets: nothing overlaps, the cameras open and fit`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "safe-area insets need CDP");
    await page.setViewportSize({ width, height });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });
    await page.goto("/shipwreck");
    await page.getByTestId("shipwreck-ship-titanic").click();
    await page.getByTestId("shipwreck-real-night").click();
    await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
    await page.waitForTimeout(500);
    const clash = () =>
      page.evaluate((ins) => {
        const els = [
          ...document.querySelectorAll<HTMLElement>(
            '[data-testid="shipwreck-hud"] button, [data-testid="shipwreck-timeline"]'
          ),
        ].filter((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.height > 0 &&
            !el.closest('[data-testid="shipwreck-cameras"]')
          );
        });
        const out: string[] = [];
        const rs = els.map((el) => ({
          id: el.dataset.testid ?? el.getAttribute("aria-label") ?? "?",
          r: el.getBoundingClientRect(),
        }));
        for (let i = 0; i < rs.length; i += 1)
          for (let j = i + 1; j < rs.length; j += 1) {
            const a = rs[i].r;
            const b = rs[j].r;
            const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (w > 1 && h > 1) out.push(`${rs[i].id} x ${rs[j].id}`);
          }
        for (const { id, r } of rs)
          if (
            r.top < ins.top - 0.5 ||
            r.bottom > innerHeight - ins.bottom + 0.5 ||
            r.left < ins.left - 0.5 ||
            r.right > innerWidth - ins.right + 0.5
          )
            out.push(`${id} under an inset`);
        return out;
      }, insets);
    expect(await clash()).toEqual([]);
    // A real tap (not covered by the speed buttons) opens the picker.
    const more = page.getByTestId("shipwreck-more");
    if (await more.isVisible()) await more.click();
    expect(await clash()).toEqual([]);
    await page.getByTestId("shipwreck-cameras-button").click({ timeout: 5000 });
    const panel = page.getByTestId("shipwreck-cameras");
    await expect(panel).toBeVisible();
    await expect(page.getByTestId("shipwreck-camera-orbit")).toBeInViewport();
    const fit = await panel.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return {
        top: r.top,
        bottom: r.bottom,
        scroll: el.scrollHeight - el.clientHeight,
      };
    });
    expect(fit.top).toBeGreaterThanOrEqual(insets.top);
    expect(fit.bottom).toBeLessThanOrEqual(height - insets.bottom);
    expect(fit.scroll).toBeLessThanOrEqual(1);
    expect(await clash()).toEqual([]);
  });
}

test("the real night plays to the end card", async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "night"
  );
  await expect(page.getByTestId("shipwreck-caption")).toContainText("11:40 PM");
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible();
  await expect(end).toHaveAttribute("data-outcome", "broke-in-two");
  // The sim's own sinking time, not a fixed one.
  const sankAt = await page.evaluate(() => {
    const e = window.__shipwreck!.getEvents!().find(
      (x) => x.kind === "stern-under"
    )!;
    const s = (23 * 3600 + 40 * 60 + Math.floor(e.realT)) % 86400;
    const h = Math.floor(s / 3600) % 12 || 12;
    return `${h}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")} AM`;
  });
  await expect(end).toContainText(`Titanic sank at ${sankAt}`);
  await expect(end).toContainText("Carpathia");
  await expect(page.getByTestId("shipwreck-new-ending")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "end"
  );
  expect(await page.evaluate(() => window.__shipwreck!.getOutcome!())).toBe(
    "broke-in-two"
  );
  // Look at the wreck: back to the HUD on the free camera.
  await page.getByTestId("shipwreck-look").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(
    await page.evaluate(() => window.__shipwreck!.getState!().camera)
  ).toBe("orbit");
  expect(errors).toEqual([]);
});

test("What if? with the first four compartments open stays afloat", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toBeVisible();
  await page.getByTestId("shipwreck-preset-clear").click();
  await expect(page.getByTestId("shipwreck-go")).toBeDisabled();
  for (const id of ["fore-peak", "hold1", "hold2", "hold3"])
    await page.getByTestId(`shipwreck-chip-${id}`).click();
  await expect(page.getByTestId("shipwreck-hole-count")).toHaveText("4 holes");
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("With 4 holes, her bulkheads held");
  // The choice is remembered for next time.
  await page.getByTestId("shipwreck-try-what-if").click();
  await expect(page.getByTestId("shipwreck-hole-count")).toHaveText("4 holes");
});

test("the HUD's X-ray, place, camera and help buttons work", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-real-night").click();
  await page.waitForFunction(
    () => (window.__shipwreck?.getState?.().computedT ?? 0) > 4500,
    null,
    { timeout: 180_000 }
  );
  const state = () => page.evaluate(() => window.__shipwreck!.getState!());
  await page.getByTestId("shipwreck-play").click();
  expect((await state()).playing).toBe(false);
  await page.getByTestId("shipwreck-speed-100").click();
  expect((await state()).speed).toBe(100);

  await page.getByTestId("shipwreck-xray").click();
  expect((await state()).xray).toBe(true);
  await page.getByTestId("shipwreck-xray").click();
  expect((await state()).xray).toBe(false);

  await page.getByTestId("shipwreck-places-button").click();
  await page.getByTestId("shipwreck-place-boiler-room-6").click();
  let s = await state();
  expect(s.place).toBe("boiler-room-6");
  expect(s.xray).toBe(true);

  await page.getByTestId("shipwreck-cameras-button").click();
  await page.getByTestId("shipwreck-camera-lifeboat").click();
  s = await state();
  expect(s.camera).toBe("lifeboat");
  expect(s.place).toBeNull();

  // A timeline icon jumps to its event.
  await page.getByTestId("shipwreck-mark-boat").click();
  const firstBoat = await page.evaluate(
    () =>
      window.__shipwreck!.getEvents!().find((e) => e.kind === "boat-lowered")!.t
  );
  expect((await state()).t).toBeCloseTo(firstBoat, 0);

  // A stat chip explains itself (the water panel starts closed).
  await page.getByTestId("shipwreck-panel-button").click();
  await page.getByTestId("shipwreck-stat-bow").click();
  await expect(page.getByTestId("shipwreck-help")).toContainText("about 15°");
  await page.getByRole("button", { name: "Got it" }).click();
  await page.getByTestId("shipwreck-help-button").click();
  await expect(page.getByTestId("shipwreck-help")).toContainText(
    "How to watch"
  );
});

for (const ship of [
  { id: "titanic", name: "Titanic", query: "", breakX: -27.1 },
  { id: "lusitania", name: "Lusitania", query: "&ship=lusitania", breakX: 4 },
]) {
  test(`the model viewer draws the ${ship.name} within its budget`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width: 1133, height: 744 });
    await page.goto(`/shipwreck?model${ship.query}`);
    const ready = () =>
      page.waitForFunction(
        () => window.__shipwreck?.getModelInfo?.()?.ready === true,
        null,
        { timeout: 180_000 }
      );
    await ready();
    expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
      "model"
    );
    // Whole, then broken in two: draw calls and triangles at the top tier.
    for (const breakX of [null, ship.breakX]) {
      await page.evaluate(
        (b) =>
          window.__shipwreck!.setModelView!({
            breakX: b,
            camera: "side",
            quality: "high",
          }),
        breakX
      );
      await ready();
      const info = await page.evaluate(() =>
        window.__shipwreck!.getModelInfo!()
      );
      expect(info!.calls).toBeGreaterThan(10);
      expect(info!.calls).toBeLessThanOrEqual(90);
      expect(info!.modelTriangles).toBeLessThanOrEqual(300_000);
      expect(info!.ship).toBe(ship.id);
    }
    expect(errors).toEqual([]);
  });
}

test("the night scene plays the real night to the break and the wreck", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck?scene&quality=medium");
  await page.waitForFunction(
    () => window.__shipwreck?.getState?.().done === true,
    null,
    { timeout: 240_000 }
  );
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "scene"
  );
  // Seek to the break (from the sim's own event), X-ray on, then the wreck.
  const breakT = await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.pause!();
    const e = h.getEvents!().find((x) => x.kind === "breakup");
    h.seek!(e!.t + 2);
    h.setCamera!("cinematic");
    return e!.t;
  });
  await page.waitForTimeout(1500);
  let state = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(state.t).toBeCloseTo(breakT + 2, 0);
  expect(state.phase).toBe("breakup");
  expect(state.eventsSeen).toContain("breakup");
  await page.evaluate(() => window.__shipwreck!.setXray!(true));
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => window.__shipwreck!.getRenderInfo!());
  expect(info!.calls).toBeGreaterThan(10);
  expect(info!.calls).toBeLessThanOrEqual(160);
  expect(info!.triangles).toBeLessThanOrEqual(450_000);

  // A place pin flies there and reports the water.
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(3 * 3600 - 20 * 60); // 1:20 AM
    h.flyToPlace!("boiler-room-6");
  });
  await page.waitForTimeout(1500);
  state = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(state.place).toBe("boiler-room-6");
  expect(state.xray).toBe(true);
  expect(state.camera).toBe("orbit");

  // Double-tap the ship on the free camera to fly in close.
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.flyToPlace!(null);
    h.setXray!(false);
    h.flyToView!([0, 0, 15], [60, -260, 60], true);
  });
  await page.waitForTimeout(1200);
  const camAt = async () =>
    (await page.evaluate(() => window.__shipwreck!.getRenderInfo!()))!.camera;
  const before = await camAt();
  await page.mouse.dblclick(566, 372);
  await page.waitForTimeout(3000);
  const after = await camAt();
  // It flew in: the camera moved a long way toward the ship.
  expect(Math.hypot(...after.map((v, i) => v - before[i]))).toBeGreaterThan(
    100
  );

  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
    h.setCamera!("underwater");
  });
  await page.waitForTimeout(1000);
  state = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(state.phase).toBe("wreck");
  expect(errors).toEqual([]);
});

test("the Lusitania's real afternoon reaches the end card at ×100, then the Titanic's iceberg is back @smoke", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-lusitania").click();
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText("Lusitania");
  await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
    "1,190"
  );
  expect(await page.evaluate(() => window.__shipwreck!.ship!())).toBe(
    "lusitania"
  );
  await expect(page.getByTestId("shipwreck-story-card")).toContainText(
    /The real afternoon/
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "lusitania"
  );
  await expect(page.getByTestId("shipwreck-clock")).toContainText("PM");
  // Her afternoon: the Irish coast, no iceberg.
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("coast")))
    .toBe(true);
  expect(
    await page.evaluate(() => window.__shipwreck!.isShown!("iceberg"))
  ).toBe(false);

  // Played (not seeked) to the end at ×100.
  await page.getByTestId("shipwreck-speed-100").click();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().speed)).toBe(
    100
  );
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 360_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(end).toContainText(/Lusitania sank at 2:\d\d PM/);
  await expect(end).toContainText("18 minutes after the torpedo");
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "end"
  );

  // Back to the title, the Titanic again: her iceberg, and no coast.
  await page.getByTestId("shipwreck-look").click();
  await page.getByTestId("shipwreck-back").click();
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.getByTestId("shipwreck-ship-titanic").click();
  await expect(page.getByTestId("shipwreck-story-card")).toContainText(
    /The real night/
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect(page.getByTestId("shipwreck-caption")).toContainText("11:40 PM");
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "titanic"
  );
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("iceberg")))
    .toBe(true);
  expect(await page.evaluate(() => window.__shipwreck!.isShown!("coast"))).toBe(
    false
  );
  expect(errors).toEqual([]);
});

test("What if? on the Lusitania with her portholes shut runs to an end", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-lusitania").click();
  await page.getByTestId("shipwreck-what-if").click();
  const editor = page.getByTestId("shipwreck-editor");
  await expect(editor).toHaveAttribute("data-ship", "lusitania");
  await page.getByTestId("shipwreck-preset-real").click();
  const portholes = page.getByTestId("shipwreck-portholes");
  await expect(portholes).toHaveAttribute("aria-pressed", "true");
  await portholes.click();
  await expect(portholes).toHaveAttribute("aria-pressed", "false");
  await expect(portholes).toHaveText(/Portholes shut/);
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("With her portholes shut");
  expect(await page.evaluate(() => window.__shipwreck!.getOutcome!())).toBe(
    "floated"
  );
  // The choice is remembered for next time.
  await page.getByTestId("shipwreck-try-what-if").click();
  await expect(page.getByTestId("shipwreck-portholes")).toHaveAttribute(
    "aria-pressed",
    "false"
  );
});

/**
 * Computes the run ahead in big steps (software WebGL draws few frames, and
 * the game computes 6 ms a frame), until done.
 */
async function computeAll(page: import("@playwright/test").Page) {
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

test("the Edmund Fitzgerald's real storm reaches the end card at ×100, then the Lusitania's and the Titanic's scenes are back @smoke", async ({
  page,
}) => {
  test.setTimeout(540_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-fitzgerald").click();
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText(
    "Edmund Fitzgerald"
  );
  await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
    "Lake Superior"
  );
  expect(await page.evaluate(() => window.__shipwreck!.ship!())).toBe(
    "fitzgerald"
  );
  await expect(page.getByTestId("shipwreck-story-card")).toContainText(
    /The real storm/
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "fitzgerald"
  );
  await expect(page.getByTestId("shipwreck-clock")).toContainText("PM");
  // Her storm: the storm sky, no iceberg and no coast.
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("storm-sky")))
    .toBe(true);
  for (const name of ["iceberg", "coast"])
    expect(
      await page.evaluate((n) => window.__shipwreck!.isShown!(n), name)
    ).toBe(false);

  // Played to the end at the top speed, on the free camera
  // (the cinematic one holds her big seas at ×1).
  await computeAll(page);
  // The last quarter hour of her run: hours of storm at ×100 is far more
  // frames than software WebGL draws in a test.
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT - 900);
  });
  await page.getByTestId("shipwreck-cameras-button").click();
  await page.getByTestId("shipwreck-camera-orbit").click();
  await page.getByTestId("shipwreck-speed-100").click();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().speed)).toBe(
    100
  );
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 300_000 });
  await expect(end).toHaveAttribute("data-outcome", /sank|broke-in-two/);
  await expect(end).toContainText(/Edmund Fitzgerald sank at 7:\d\d PM/);
  await expect(end).toContainText("Whitefish Bay");
  // Her real run earns no "New ending found!" badge.
  await expect(page.getByTestId("shipwreck-new-ending")).toHaveCount(0);

  // Back to the title: the Lusitania's coast, then the Titanic's iceberg.
  await page.getByTestId("shipwreck-look").click();
  for (const ship of [
    { id: "lusitania", label: /The real afternoon/, shown: "coast" },
    { id: "titanic", label: /The real night/, shown: "iceberg" },
  ]) {
    await page.getByTestId("shipwreck-back").click();
    await expect(page.getByTestId("shipwreck-title")).toBeVisible();
    await page.getByTestId(`shipwreck-ship-${ship.id}`).click();
    await expect(page.getByTestId("shipwreck-story-card")).toContainText(
      ship.label
    );
    await page.getByTestId("shipwreck-real-night").click();
    await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
    expect(
      await page.evaluate(() => window.__shipwreck!.getState!().ship)
    ).toBe(ship.id);
    await expect
      .poll(() =>
        page.evaluate((n) => window.__shipwreck!.isShown!(n), ship.shown)
      )
      .toBe(true);
    expect(
      await page.evaluate(() => window.__shipwreck!.isShown!("storm-sky"))
    ).toBe(false);
  }
  expect(errors).toEqual([]);
});

test("What if? on the Edmund Fitzgerald with tight hatches, no damage and a calmer storm makes Whitefish Bay", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-fitzgerald").click();
  await page.getByTestId("shipwreck-what-if").click();
  const editor = page.getByTestId("shipwreck-editor");
  await expect(editor).toHaveAttribute("data-ship", "fitzgerald");
  await page.getByTestId("shipwreck-preset-clear").click();
  await expect(page.getByTestId("shipwreck-hole-count")).toHaveText(
    "No damage"
  );
  await page.getByTestId("shipwreck-storm-calmer").click();
  await expect(page.getByTestId("shipwreck-storm-calmer")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("She made it to Whitefish Bay.");
  await expect(end).toContainText("In a calmer storm");
  expect(await page.evaluate(() => window.__shipwreck!.getOutcome!())).toBe(
    "floated"
  );
  // The choice is remembered for next time.
  await page.getByTestId("shipwreck-try-what-if").click();
  await expect(page.getByTestId("shipwreck-hole-count")).toHaveText(
    "No damage"
  );
  await expect(page.getByTestId("shipwreck-storm-calmer")).toHaveAttribute(
    "aria-checked",
    "true"
  );
});

test("What if? on the Lusitania with two torpedoes runs to an end", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-lusitania").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toHaveAttribute(
    "data-ship",
    "lusitania"
  );
  await page.getByTestId("shipwreck-preset-clear").click();
  for (const id of ["br1", "br3"])
    await page.getByTestId(`shipwreck-chip-${id}`).click();
  await expect(page.getByTestId("shipwreck-hole-count")).toHaveText(
    "2 torpedoes"
  );
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible();
  await expect(end).toHaveAttribute(
    "data-outcome",
    /sank|broke-in-two|floated/
  );
  expect(await page.evaluate(() => window.__shipwreck!.getOutcome!())).not.toBe(
    null
  );
});

test("the HMHS Britannic's real morning reaches the end card at ×100, then the Titanic's iceberg is back @smoke", async ({
  page,
}) => {
  test.setTimeout(540_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-britannic").click();
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText("Britannic");
  expect(await page.evaluate(() => window.__shipwreck!.ship!())).toBe(
    "britannic"
  );
  await expect(page.getByTestId("shipwreck-story-card")).toContainText(
    /The real morning/
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "britannic"
  );
  await expect(page.getByTestId("shipwreck-clock")).toContainText("AM");
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("coast")))
    .toBe(true);
  expect(
    await page.evaluate(() => window.__shipwreck!.isShown!("iceberg"))
  ).toBe(false);
  // Her decks are walkable (1.6.0): the Walk button shows.
  await expect(page.getByTestId("shipwreck-walk")).toBeVisible();

  // The last quarter hour of her run at ×100 (a full hour is far more
  // frames than software WebGL draws in a test).
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT - 900);
  });
  await page.getByTestId("shipwreck-cameras-button").click();
  await page.getByTestId("shipwreck-camera-orbit").click();
  await page.getByTestId("shipwreck-speed-100").click();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().speed)).toBe(
    100
  );
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 300_000 });
  await expect(end).toHaveAttribute("data-outcome", /sank|broke-in-two/);
  await expect(end).toContainText("HMHS Britannic sank at 9:06 AM");

  // Back to the title, the Titanic again: her iceberg, and no coast.
  await page.getByTestId("shipwreck-look").click();
  await page.getByTestId("shipwreck-back").click();
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "titanic"
  );
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("iceberg")))
    .toBe(true);
  expect(await page.evaluate(() => window.__shipwreck!.isShown!("coast"))).toBe(
    false
  );
  expect(errors).toEqual([]);
});

test("What if? on the HMHS Britannic with portholes shut, doors closed and engines stopped keeps her afloat", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-britannic").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toHaveAttribute(
    "data-ship",
    "britannic"
  );
  await page.getByTestId("shipwreck-preset-real").click();
  for (const id of ["portholes", "doors", "engines"]) {
    const toggle = page.getByTestId(`whatif-${id}`);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
  }
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("She stayed afloat.");
  expect(await page.evaluate(() => window.__shipwreck!.getOutcome!())).toBe(
    "floated"
  );
});

for (const [width, height] of [
  [744, 1133],
  [1133, 744],
  [390, 844],
  [844, 390],
]) {
  test(`one screen at ${width}x${height}: the live ship, Play and a swap in place (1.64) @smoke`, async ({
    page,
  }) => {
    // Software WebGL draws a few frames a second behind it.
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    await page.goto("/shipwreck");
    await page.waitForFunction(() => Boolean(window.__shipwreck));
    const inView = async (testId: string, min = 48) => {
      const box = (await page.getByTestId(testId).boundingBox())!;
      expect([testId, box.x >= 0, box.y >= 0]).toEqual([testId, true, true]);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
      expect(box.y + box.height).toBeLessThanOrEqual(height + 0.5);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(min - 0.5);
    };
    const area = page.getByTestId("shipwreck-ship-area");
    for (const [id, name] of [
      ["lusitania", "Lusitania"],
      ["wonder", "Wonder of the Seas"],
    ]) {
      await page.getByTestId(`shipwreck-ship-${id}`).click();
      await expect(page.getByTestId("shipwreck-ship-name")).toHaveText(name);
      await expect(page.getByTestId(`shipwreck-ship-${id}`)).toHaveAttribute(
        "aria-checked",
        "true"
      );
      // Her model takes the picture's place.
      await expect(area).toHaveAttribute("data-drawn", "true", {
        timeout: 60_000,
      });
      expect(
        await page.evaluate(() => window.__shipwreck!.getState!().ship)
      ).toBe(id);
      for (const t of [
        "shipwreck-real-night",
        "shipwreck-what-if",
        "shipwreck-movie",
        "shipwreck-ship-prev",
        "shipwreck-ship-next",
        "shipwreck-story-card",
        "shipwreck-crash-open",
        "shipwreck-tab-ships",
        "shipwreck-tab-games",
        "shipwreck-tab-things",
        "shipwreck-all-open",
        `shipwreck-ship-${id}`,
      ])
        await inView(t);
    }
    // The stage is drawn over the ship's area, no bigger.
    const stage = (await page.getByTestId("shipwreck-stage").boundingBox())!;
    const box = (await area.boundingBox())!;
    expect(Math.abs(stage.width - box.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(stage.height - box.height)).toBeLessThanOrEqual(1);
    // Every other game, and what the player has, one tap away; the ship
    // chosen is still chosen on the way back.
    await page.getByTestId("shipwreck-tab-games").click();
    for (const t of ["unplug", "bath", "challenges", "film", "lineup"])
      await expect(page.getByTestId(`shipwreck-${t}-open`)).toBeVisible();
    await page.getByTestId("shipwreck-tab-things").click();
    await inView("shipwreck-stickers-open-book");
    await inView("shipwreck-photos-open");
    await page.getByTestId("shipwreck-tab-ships").click();
    await expect(page.getByTestId("shipwreck-ship-name")).toHaveText(
      "Wonder of the Seas"
    );
  });
}

test("See all opens every ship, and picking one shows her (1.64)", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-all-open").click();
  const all = page.getByRole("dialog", { name: "All ships" });
  await expect(all).toBeVisible();
  // A jump goes to the group and changes nothing.
  await page.getByTestId("shipwreck-group-war").click();
  await expect(page.getByTestId("shipwreck-ship-lusitania")).toBeInViewport();
  await page.getByTestId("shipwreck-ship-lexington").click();
  await expect(all).toBeHidden();
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText("Lexington");
  await expect(page.getByTestId("shipwreck-ship-lexington")).toBeInViewport();
});

test("Ship crash's page takes focus, and Play plays it (1.101)", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 744, height: 1133 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  // From the keyboard, so the focus ring shows (a tap shows none).
  await page.getByTestId("shipwreck-crash-open").focus();
  await page.keyboard.press("Enter");
  const tray = page.getByRole("dialog", { name: /^Ship crash: pick a ship/ });
  await expect(tray).toBeVisible({ timeout: 20_000 });
  const chosen = page.locator(
    '[data-testid="shipwreck-rammers"] [role="radio"][aria-checked="true"]'
  );
  await expect(chosen).toBeFocused();
  // The ring is not the choice's own colour (both show).
  const look = await chosen.evaluate((el) => {
    const s = getComputedStyle(el);
    return { ring: s.boxShadow, border: s.borderColor };
  });
  expect(look.ring).not.toBe("none");
  expect(look.ring).not.toContain(look.border);
  await page.keyboard.press("Escape");
  await expect(tray).toBeHidden();
  await expect(page.getByTestId("shipwreck-crash-open")).toBeFocused();
  // Closing keeps the crash, and Play plays it.
  await page.keyboard.press("Enter");
  await expect(tray).toBeVisible();
  await page.getByTestId("shipwreck-wreck-close").click();
  await expect(tray).toBeHidden();
  await expect(page.getByTestId("shipwreck-crash-open")).toHaveAttribute(
    "data-chosen",
    "true"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
});

test("the Carpathia's real morning reaches the end card at ×100 @smoke", async ({
  page,
}) => {
  test.setTimeout(540_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-carpathia").click();
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText("Carpathia");
  expect(await page.evaluate(() => window.__shipwreck!.ship!())).toBe(
    "carpathia"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "carpathia"
  );
  // Her morning: open sea, no coast, no iceberg, no storm sky.
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("day-sky")))
    .toBe(true);
  for (const name of ["coast", "iceberg", "storm-sky"])
    expect(
      await page.evaluate((n) => window.__shipwreck!.isShown!(n), name),
      name
    ).toBe(false);

  // Her runs start 40 s early (the wakes run in); played to the end.
  await page.getByTestId("shipwreck-speed-100").click();
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 480_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  expect(errors).toEqual([]);
});

test("the Carpathia's paint tray swaps her livery without restarting the run", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-carpathia").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  // Let the run get going, then freeze it and read the clock.
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getState!().t))
    .toBeGreaterThan(-39);
  await page.evaluate(() => window.__shipwreck!.pause!());
  const before = await page.evaluate(() => window.__shipwreck!.livery!());
  const brush = page.getByTestId("shipwreck-livery");
  await expect(brush).toBeVisible();
  await brush.click();
  await expect(page.getByTestId("shipwreck-paint-tray")).toBeVisible();
  // A fun paint (1.7): the tray stays open to compare.
  const next = "fun-blue-funnel";
  expect(next).not.toBe(before);
  const t0 = await page.evaluate(() => window.__shipwreck!.getState!().t);
  await page
    .locator(`[data-testid="shipwreck-paint"][data-livery="${next}"]`)
    .click();
  await expect(page.getByTestId("shipwreck-paint-tray")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe(next);
  // Straight after the swap: no restart (the clock is where it was), still
  // paused, still on the night.
  const after = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(after.t).toBeGreaterThanOrEqual(t0);
  expect(after.playing).toBe(false);
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "night"
  );
  // Then it keeps going.
  await page.evaluate(() => window.__shipwreck!.play!());
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getState!().t))
    .toBeGreaterThan(t0);
});

test("switching Carpathia, Lusitania, Carpathia shows the right scenes each time", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-carpathia").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("day-sky")))
    .toBe(true);
  await page.evaluate(() => window.__shipwreck!.setShip!("lusitania"));
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "lusitania"
  );
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("coast")))
    .toBe(true);
  await page.evaluate(() => window.__shipwreck!.setShip!("carpathia"));
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "carpathia"
  );
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("day-sky")))
    .toBe(true);
  expect(await page.evaluate(() => window.__shipwreck!.isShown!("coast"))).toBe(
    false
  );
});

test("What if? on the Carpathia with one forward hole and no finisher floats to an end", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-carpathia").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toHaveAttribute(
    "data-ship",
    "carpathia"
  );
  await page.getByTestId("shipwreck-preset-clear").click();
  const hold1 = page.getByTestId("shipwreck-chip-hold1");
  await hold1.click();
  await expect(hold1).toHaveAttribute("aria-checked", "true");
  // The finishing torpedo is off (it is on in her real morning).
  const finisher = page.getByTestId("shipwreck-finisher");
  if ((await finisher.getAttribute("aria-checked")) === "true")
    await finisher.click();
  await expect(finisher).toHaveAttribute("aria-checked", "false");
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible();
  await expect(end).toHaveAttribute("data-outcome", "floated");
  expect(await page.evaluate(() => window.__shipwreck!.getOutcome!())).toBe(
    "floated"
  );
});

test("the What if? Go button keeps its full size on screen at 1133x744", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toBeVisible();
  const box = await page.getByTestId("shipwreck-go").boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.y + box!.height).toBeLessThanOrEqual(744);
});

test("the Costa Concordia's real night reaches her rest by the harbour at ×100, then the Titanic's iceberg is back @smoke", async ({
  page,
}) => {
  test.setTimeout(540_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-concordia").click();
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText(
    "Costa Concordia"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "concordia"
  );
  // Giglio's coast and harbour lights, no iceberg; her decks walkable (1.17).
  // (The island is built a little each frame, so no frame is blocked: in
  // software WebGL's few frames a second that takes a while.)
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("coast")), {
      timeout: 120_000,
    })
    .toBe(true);
  expect(
    await page.evaluate(() => window.__shipwreck!.isShown!("giglio-lights"))
  ).toBe(true);
  expect(
    await page.evaluate(() => window.__shipwreck!.isShown!("iceberg"))
  ).toBe(false);
  await expect(page.getByTestId("shipwreck-walk")).toBeVisible();

  // The last ten minutes of her run at ×100.
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT - 600);
  });
  await page.getByTestId("shipwreck-cameras-button").click();
  await page.getByTestId("shipwreck-camera-orbit").click();
  await page.getByTestId("shipwreck-speed-100").click();
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 300_000 });
  await expect(end).toHaveAttribute("data-outcome", "aground");
  await expect(end).toContainText("She lies on her side by the harbour.");
  await expect(end).toContainText("12:41 AM");

  // Back to the title, the Titanic again: her iceberg, and no Giglio.
  await page.getByTestId("shipwreck-look").click();
  await page.getByTestId("shipwreck-back").click();
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("iceberg")))
    .toBe(true);
  expect(
    await page.evaluate(() => window.__shipwreck!.isShown!("giglio-lights"))
  ).toBe(false);
  expect(errors).toEqual([]);
});

test("What if? on the Costa Concordia with only her fifth and sixth rooms open stays afloat", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-concordia").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toHaveAttribute(
    "data-ship",
    "concordia"
  );
  await page.getByTestId("shipwreck-preset-clear").click();
  for (const id of ["wtc5", "wtc6"])
    await page.getByTestId(`shipwreck-chip-${id}`).click();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("She stayed afloat.");
});

test("What if? on the Costa Concordia blown out to sea sinks", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-concordia").click();
  await page.getByTestId("shipwreck-what-if").click();
  await page.getByTestId("shipwreck-preset-real").click();
  const toSea = page.getByTestId("whatif-to-sea");
  await toSea.click();
  await expect(toSea).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(end).toContainText("Blown out to sea, she sank.");
});

test("the Costa Concordia's paint tray repaints her and puts her own colours back", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-concordia").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await page.evaluate(() => window.__shipwreck!.pause!());
  const hers = await page.evaluate(() => window.__shipwreck!.livery!());
  expect(hers).toBe("costa-2012");
  await page.getByTestId("shipwreck-livery").click();
  await expect(page.getByTestId("shipwreck-paint-tray")).toBeVisible();
  const paint = (id: string) =>
    page.locator(`[data-testid="shipwreck-paint"][data-livery="${id}"]`);
  await paint("fun-navy-hull").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe("fun-navy-hull");
  await paint("costa-2012").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe("costa-2012");
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "night"
  );
});

/** Starts a Poseidon What if? from the editor: spots chosen, then a wave. */
async function poseidonWhatIf(
  page: import("@playwright/test").Page,
  wave: "real" | "smaller" | "ahead",
  spots: "all" | "none"
) {
  await page.getByTestId("shipwreck-ship-poseidon").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toHaveAttribute(
    "data-ship",
    "poseidon"
  );
  await page
    .getByTestId(
      spots === "all" ? "shipwreck-preset-real" : "shipwreck-preset-clear"
    )
    .click();
  const chip = page.getByTestId(`whatif-wave-${wave}`);
  await chip.click();
  await expect(chip).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "poseidon"
  );
}

async function seekToEnd(page: import("@playwright/test").Page) {
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
}

test("the Poseidon's real night turns her keel up, then ends floated-then-sank at ×100, then the Fitzgerald and the Concordia are back @smoke", async ({
  page,
}) => {
  test.setTimeout(540_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-poseidon").click();
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText("Poseidon");
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "poseidon"
  );
  // No Giglio, no iceberg; her deck is walkable (1.27).
  expect(
    await page.evaluate(() => window.__shipwreck!.isShown!("giglio-lights"))
  ).toBe(false);
  await expect(page.getByTestId("shipwreck-walk")).toBeVisible();

  // Upright before the wave; keel up (|roll| > 150) after she capsizes.
  await computeAll(page);
  expect(
    Math.abs(await page.evaluate(() => window.__shipwreck!.getState!().listDeg))
  ).toBeLessThan(10);
  const upAt = await page.evaluate(
    () => window.__shipwreck!.getEvents!().find((e) => e.kind === "capsized")!.t
  );
  await page.evaluate((t) => window.__shipwreck!.seek!(t + 20), upAt);
  await expect
    .poll(() =>
      page.evaluate(() => Math.abs(window.__shipwreck!.getState!().listDeg))
    )
    .toBeGreaterThan(150);
  expect(
    await page.evaluate(() => window.__shipwreck!.getState!().eventsSeen)
  ).toContain("capsized");

  // The last ten minutes at ×100.
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT - 600);
  });
  await page.getByTestId("shipwreck-cameras-button").click();
  await page.getByTestId("shipwreck-camera-orbit").click();
  await page.getByTestId("shipwreck-speed-100").click();
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 300_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(end).toContainText(/Upside down, she floated for \d+ minutes/);
  await expect(end).toContainText(/then sank at 12:\d\d AM/);

  // The Fitzgerald, then the Concordia (Giglio only for her).
  await page.getByTestId("shipwreck-look").click();
  await page.getByTestId("shipwreck-back").click();
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.getByTestId("shipwreck-ship-fitzgerald").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "fitzgerald"
  );
  expect(
    await page.evaluate(() => window.__shipwreck!.isShown!("giglio-lights"))
  ).toBe(false);
  await page.getByTestId("shipwreck-back").click();
  await expect(page.getByTestId("shipwreck-title")).toBeVisible();
  await page.getByTestId("shipwreck-ship-concordia").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(
      () => page.evaluate(() => window.__shipwreck!.isShown!("giglio-lights")),
      { timeout: 120_000 }
    )
    .toBe(true);
  expect(errors).toEqual([]);
});

test("What if? on the Poseidon's real wave with no spots open leaves her floating upside down", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await poseidonWhatIf(page, "real", "none");
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toHaveAttribute("data-outcome", "capsized");
  await expect(end).toContainText("Upside down, she was still floating.");
  expect(
    Math.abs(await page.evaluate(() => window.__shipwreck!.getState!().listDeg))
  ).toBeGreaterThan(150);
});

test("What if? on the Poseidon's smaller wave leans her far over, then she stands up again", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await poseidonWhatIf(page, "smaller", "none");
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("She leaned far over, then stood up again.");
});

test("What if? on the Poseidon with the wave from ahead has her ride over it", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await poseidonWhatIf(page, "ahead", "none");
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("She rode over the wave.");
});

test("the Poseidon's paint tray repaints her and puts her own colours back", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-poseidon").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await page.evaluate(() => window.__shipwreck!.pause!());
  expect(await page.evaluate(() => window.__shipwreck!.livery!())).toBe(
    "poseidon"
  );
  await page.getByTestId("shipwreck-livery").click();
  await expect(page.getByTestId("shipwreck-paint-tray")).toBeVisible();
  const paint = (id: string) =>
    page.locator(`[data-testid="shipwreck-paint"][data-livery="${id}"]`);
  await paint("fun-navy-hull").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe("fun-navy-hull");
  await paint("poseidon").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe("poseidon");
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "night"
  );
});

test("just like the real wreck: the Poseidon breaks in two like the Titanic (1.29)", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-ship-poseidon").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-titanic").click();
  // The tray stays open on how she sinks: "Like the Titanic" is the default.
  await expect(page.getByTestId("shipwreck-sink-like")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await page.screenshot({ path: "test-results/sink-choice.png" });
  await page.getByTestId("shipwreck-sink-like").click();
  await expect(page.getByTestId("shipwreck-sink-choice")).toBeHidden();
  await page.getByTestId("shipwreck-real-night").click();
  await computeAll(page);
  const breakT = await page.evaluate(
    () => window.__shipwreck!.getEvents!().find((x) => x.kind === "breakup")?.t
  );
  expect(breakT).toBeDefined();
  await page.evaluate((t) => window.__shipwreck!.seek!(t + 20), breakT!);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "test-results/sink-like-break.png" });
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  await expect(page.getByTestId("shipwreck-end")).toHaveAttribute(
    "data-outcome",
    "broke-in-two"
  );
  // Surprise is kept after a reload.
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-sink-surprise").click();
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-wreck-button")).toHaveAttribute(
    "data-like-story",
    "false"
  );
  expect(errors).toEqual([]);
});

test("any ship in any wreck: the Lusitania in the Carpathia's torpedoes plays to the end card", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await page.getByTestId("shipwreck-ship-lusitania").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await expect(
    page.getByTestId("shipwreck-wreck-real-lusitania")
  ).toBeVisible();
  await page.getByTestId("shipwreck-wreck-carpathia").click();
  await expect(page.getByTestId("shipwreck-wreck-button")).toHaveAttribute(
    "data-wreck",
    "carpathia"
  );
  await expect(page.getByTestId("shipwreck-real-night")).toHaveText("Play");
  // Kept after a reload.
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-wreck-button")).toHaveAttribute(
    "data-wreck",
    "carpathia"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getState!().wreck))
    .toBe("carpathia");
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "lusitania"
  );
  await computeAll(page);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  await expect(page.getByTestId("shipwreck-end")).toBeVisible();
  await expect(page.getByTestId("shipwreck-end")).toHaveAttribute(
    "data-outcome",
    /^(sank|broke-in-two)$/
  );
  await expect(page.getByTestId("shipwreck-end")).toContainText(
    "Lusitania sank"
  );
  // Picking a ship again goes back to her own wreck.
  await page.evaluate(() => window.__shipwreck!.setShip!("titanic"));
  await expect(page.getByTestId("shipwreck-wreck-button")).toHaveAttribute(
    "data-wreck",
    "titanic"
  );
  expect(errors).toEqual([]);
});

test('the Olympic\'s real afternoon: HMS Hawke strikes, and she ends "She made it home!" @smoke', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  // Her chip, straight after her sister's.
  const chip = page.getByTestId("shipwreck-ship-olympic");
  await expect(chip).toBeVisible();
  await chip.click();
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText("Olympic");
  await expect(page.getByTestId("shipwreck-what-if")).toHaveAccessibleName(
    "What if? Choose where HMS Hawke's bow hits"
  );
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "test-results/olympic-title.png" });
  // Her wreck picker: the Hawke crash, starred.
  await page.getByTestId("shipwreck-wreck-button").click();
  await expect(page.getByTestId("shipwreck-wreck-real-olympic")).toBeVisible();
  await expect(page.getByTestId("shipwreck-wreck-olympic")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await page.screenshot({ path: "test-results/olympic-wreck-picker.png" });
  await page.getByTestId("shipwreck-wreck-olympic").click();
  // Her own story closes the tray (a ship crash is its own card, 1.34.1).
  await expect(page.getByTestId("shipwreck-wreck-tray")).toBeHidden();

  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "olympic"
  );
  // Her afternoon: HMS Hawke on the water, no iceberg; her decks walkable.
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.isShown!("rammer")), {
      timeout: 60_000,
    })
    .toBe(true);
  expect(
    await page.evaluate(() => window.__shipwreck!.isShown!("iceberg"))
  ).toBe(false);
  await expect(page.getByTestId("shipwreck-walk")).toBeVisible();

  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "She made it home!" })
  ).toBeVisible();
  await expect(end).toContainText("tugs pulled her home to Southampton");
  await expect(end).toContainText("What really happened: nobody was hurt.");
  await expect(end).not.toContainText(/sank|broke/);
  await page.waitForTimeout(800);
  await page.screenshot({ path: "test-results/olympic-end-card.png" });
  expect(errors).toEqual([]);
});

test("What if? on the Olympic offers HMS Hawke's bow chips from the real afternoon", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-olympic").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toHaveAttribute(
    "data-ship",
    "olympic"
  );
  await expect(
    page.getByTestId("shipwreck-chip-tunnel-2")
  ).toHaveAccessibleName("Back shaft tunnel: HMS Hawke's bow hits here");
  await expect(page.getByTestId("shipwreck-preset-real")).toHaveAccessibleName(
    "Like the real afternoon: two compartments open at her back end"
  );
  await expect(page.getByTestId("shipwreck-hole-count")).toHaveText("2 holes");
  // Go keeps its full size on an iPad mini's landscape screen.
  const go = (await page.getByTestId("shipwreck-go").boundingBox())!;
  expect(go.y + go.height).toBeLessThanOrEqual(744);
  await page.screenshot({ path: "test-results/olympic-what-if.png" });
});

test("any ship in the Hawke crash: the Titanic stays afloat like the Olympic, to the end card", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-olympic").click();
  // Just like the Olympic (the default): she stays afloat.
  const like = page.getByTestId("shipwreck-sink-like");
  await expect(like).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("shipwreck-sink-help")).toHaveText(
    "She stays afloat, just like the Olympic."
  );
  await like.click();
  await expect(page.getByTestId("shipwreck-wreck-button")).toHaveAttribute(
    "data-wreck",
    "olympic"
  );
  await page.getByTestId("shipwreck-real-night").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getState!().wreck))
    .toBe("olympic");
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "titanic"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "The Titanic stayed afloat!" })
  ).toBeVisible();
  await expect(end).toContainText(
    "Just like the real Olympic, she stayed afloat."
  );
  await expect(end).not.toContainText(/did not|afloat too/);
  await page.waitForTimeout(800);
  await page.screenshot({ path: "test-results/olympic-crossover-end.png" });
  expect(errors).toEqual([]);
});

test("the Olympic's paint tray has her White Star 1911 and her dazzle 1918", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-olympic").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await page.evaluate(() => window.__shipwreck!.pause!());
  expect(await page.evaluate(() => window.__shipwreck!.livery!())).toBe(
    "white-star-1911"
  );
  await page.getByTestId("shipwreck-livery").click();
  await expect(page.getByTestId("shipwreck-paint-tray")).toBeVisible();
  const paint = (id: string) =>
    page.locator(`[data-testid="shipwreck-paint"][data-livery="${id}"]`);
  await expect(paint("white-star-1911")).toBeVisible();
  await expect(paint("dazzle-1918")).toBeVisible();
  await paint("dazzle-1918").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe("dazzle-1918");
  await paint("white-star-1911").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe("white-star-1911");
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "night"
  );
});

test("the Icon of the Seas: sailing today, she plays the Titanic's iceberg, with no star of her own (1.35)", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-sailing-today-icon")).toBeVisible();
  await page.getByTestId("shipwreck-ship-icon").click();
  const button = page.getByTestId("shipwreck-wreck-button");
  await expect(button).toHaveAttribute("data-wreck", "titanic");
  await expect(button).toHaveAttribute("data-like-story", "true");
  await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
    "never sunk"
  );
  await expect(page.getByTestId("shipwreck-real-night")).toHaveText("Play");
  // Her wreck tray: every other ship's wreck, none of them hers or starred.
  await button.click();
  await expect(page.getByTestId("shipwreck-wrecks")).toBeVisible();
  await expect(
    page.locator('[data-testid^="shipwreck-wreck-real-"]')
  ).toHaveCount(0);
  await expect(page.getByTestId("shipwreck-wreck-icon")).toHaveCount(0);
  await expect(page.getByTestId("shipwreck-sink-like")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await page.screenshot({ path: "test-results/icon-wreck-tray.png" });
  // Choosing how she goes closes the tray.
  await page.getByTestId("shipwreck-sink-like").click();
  await expect(page.getByTestId("shipwreck-wrecks")).toHaveCount(0);
  // Kept after a reload, still on the Titanic's iceberg.
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__shipwreck));
  await expect(page.getByTestId("shipwreck-ship-name")).toHaveText(
    "Icon of the Seas"
  );
  await expect(button).toHaveAttribute("data-wreck", "titanic");
  await page.screenshot({ path: "test-results/icon-title.png" });
  // Play: a few seconds of her run on the Titanic's night.
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getState!().wreck))
    .toBe("titanic");
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "icon"
  );
  await page.waitForTimeout(4000);
  expect(
    await page.evaluate(() => window.__shipwreck!.getState!().t)
  ).toBeGreaterThan(0);
  await page.screenshot({ path: "test-results/icon-playing.png" });
  expect(errors).toEqual([]);
});

test("the Legend and the Wonder of the Seas: sailing today, each plays her default story, with no star of her own (1.40)", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  const SHIPS = [
    { ship: "legend", wreck: "poseidon", like: "Poseidon" },
    { ship: "wonder", wreck: "titanic", like: "Titanic" },
  ] as const;
  for (const { ship, wreck, like } of SHIPS) {
    await page.goto("/shipwreck");
    await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
    await expect(
      page.getByTestId(`shipwreck-sailing-today-${ship}`)
    ).toBeVisible();
    await page.getByTestId(`shipwreck-ship-${ship}`).click();
    await expect(page.getByTestId("shipwreck-parent-line")).toContainText(
      "never sunk"
    );
    const button = page.getByTestId("shipwreck-wreck-button");
    await expect(button).toHaveAttribute("data-wreck", wreck);
    await expect(button).toHaveAttribute("data-like-story", "true");
    await expect(button).toHaveAttribute(
      "aria-label",
      new RegExp(`just like the ${like}`)
    );
    // Her wreck tray: no wreck of her own and nothing starred, and the
    // sink choice reads Like the <her default story's ship>.
    await button.click();
    await expect(page.getByTestId("shipwreck-wrecks")).toBeVisible();
    await expect(
      page.locator('[data-testid^="shipwreck-wreck-real-"]')
    ).toHaveCount(0);
    await expect(page.getByTestId(`shipwreck-wreck-${ship}`)).toHaveCount(0);
    const sinkLike = page.getByTestId("shipwreck-sink-like");
    await expect(sinkLike).toHaveAttribute("aria-checked", "true");
    await expect(sinkLike).toContainText(`Like the ${like}`);
    await sinkLike.click();
    await expect(page.getByTestId("shipwreck-wrecks")).toHaveCount(0);
    // Play: her run starts on her default story.
    await page.getByTestId("shipwreck-real-night").click();
    await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.__shipwreck!.getState!().wreck))
      .toBe(wreck);
    expect(
      await page.evaluate(() => window.__shipwreck!.getState!().ship)
    ).toBe(ship);
    await expect
      .poll(() => page.evaluate(() => window.__shipwreck!.getState!().t), {
        timeout: 30_000,
      })
      .toBeGreaterThan(0);
  }
  expect(errors).toEqual([]);
});

test('?scene honours "Like the …" for a giant: like=0 is her own physics, like=1 and no like replay the story (1.41)', async ({
  page,
}) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  // The Icon in the Britannic's morning. Her own physics (Surprise!): the
  // mine fills one room and she floats level (sim README, Seas upgrades
  // R5). "Like the Britannic": she sinks as the Britannic did.
  const endOf = async (like: string) => {
    await page.goto(
      `/shipwreck?scene&ship=icon&wreck=britannic${like}&quality=low`
    );
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 240_000 }
    );
    return page.evaluate(() => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(h.getState!().computedT);
      const s = h.getState!();
      return {
        ship: s.ship,
        wreck: s.wreck,
        phase: s.phase,
        landed: h.getEvents!().some(
          (e) => e.kind === "bow-lands" || e.kind === "stern-lands"
        ),
      };
    });
  };
  const SUNK = ["descent", "wreck"];
  const physics = await endOf("&like=0");
  expect(physics).toMatchObject({ ship: "icon", wreck: "britannic" });
  expect(SUNK).not.toContain(physics.phase);
  expect(physics.landed).toBe(false);
  for (const like of ["&like=1", ""]) {
    const replay = await endOf(like);
    expect(replay, like || "no like").toMatchObject({
      ship: "icon",
      wreck: "britannic",
    });
    expect(SUNK, like || "no like").toContain(replay.phase);
  }
  expect(errors).toEqual([]);
});

test('the Normandie\'s real night: the fire at Pier 88, and she ends "She rolled over at the pier" (1.36)', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-normandie").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "normandie"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "aground");
  await expect(
    end.getByRole("heading", { name: "She rolled over at the pier" })
  ).toBeVisible();
  await expect(end).not.toContainText(/sank/);
  expect(errors).toEqual([]);
});

test("the Normandie's What if: a little water ends upright, not rolled over (1.36)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-normandie").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-fire-water")).toBeVisible();
  await page.getByTestId("whatif-water-little").click();
  await expect(page.getByTestId("whatif-sea-cocks")).toHaveAttribute(
    "aria-checked",
    "false"
  );
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(
    end.getByRole("heading", { name: "She stayed upright at the pier!" })
  ).toBeVisible();
  await expect(end).not.toContainText("She rolled over at the pier");
  expect(errors).toEqual([]);
});

test("any ship in the Normandie's fire: the Titanic plays it to an end card (1.36)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-normandie").click();
  await page.getByTestId("shipwreck-sink-like").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().wreck)).toBe(
    "normandie"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toContainText("rolled over at the pier");
  expect(errors).toEqual([]);
});

test('the Arizona\'s real morning: the planes, the big bomb, "She settled on the harbour bottom", and the What if miss floats (1.37)', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-arizona").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "arizona"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "aground");
  await expect(
    end.getByRole("heading", { name: "She settled on the harbour bottom" })
  ).toBeVisible();
  // Planes and bombs, never people (spec R9).
  await expect(end).not.toContainText(/sailors|killed|died|lost/);
  // What if: clear the big bomb so it misses.
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-arizona").click();
  await page.getByTestId("shipwreck-what-if").click();
  await page.getByTestId("shipwreck-preset-clear").click();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("The big bomb missed");
  expect(errors).toEqual([]);
});

test("the Empress's real night: the Storstad in the fog, she sinks onto her side, and the What if with the bow kept in lasts longer (1.38)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-empress").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "empress"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(end).toContainText(/Empress of Ireland sank at 2:\d\d AM/);
  await expect(end).toContainText("after the Storstad hit her");
  await expect(end).toContainText("on her side on the river bed");
  // An accident, nobody hurt, no numbers of people (spec R14).
  await expect(end).not.toContainText(/people|passengers|died|lost|killed/);
  // What if: the Storstad keeps her bow in the hole.
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-empress").click();
  await page.getByTestId("shipwreck-what-if").click();
  const backsOut = page.getByTestId("whatif-backs-out");
  await expect(backsOut).toHaveAttribute("aria-pressed", "true");
  await backsOut.click();
  await expect(backsOut).toHaveText("Storstad stays in");
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toContainText("With the Storstad's bow kept in the hole");
  expect(errors).toEqual([]);
});

test("the Storstad crash with other ships: the Titanic in the Empress's night plays to an end card, and the Storstad struck by the Empress starts (1.38)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-empress").click();
  await page.getByTestId("shipwreck-sink-like").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().wreck)).toBe(
    "empress"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toContainText("Storstad");
  // The Storstad, struck by the Empress instead (her only story).
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-storstad").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  const state = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(state.ship).toBe("storstad");
  expect(state.wreck).toBe("empress");
  expect(errors).toEqual([]);
});

test("the American Heritage's real afternoon: the Atlantic Asphalt hits her and she lies down on her side at the wharf, and with Steering works she stays safe (1.39)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-heritage").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "heritage"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "aground");
  await expect(end).toContainText(/lay down on her side at 12:\d\d/);
  await expect(end).toContainText("after the Atlantic Asphalt hit her");
  await expect(end).toContainText("at the wharf");
  // An accident, nobody died, no numbers of people, no harm words (R13).
  await expect(end).toContainText("nobody died");
  await expect(end).not.toContainText(
    /\d[\d,]*\s*(people|passengers|crew)|killed|hurt|injur|hospital/
  );
  // She ends on her side (R5: past 60°, at rest 70–100° to port).
  const last = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(Math.abs(last.listDeg)).toBeGreaterThan(60);
  expect(last.eventsSeen).toContain("collision");

  // What if: the tanker's steering works, and she steams safely past.
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-heritage").click();
  await page.getByTestId("shipwreck-what-if").click();
  const steering = page.getByTestId("whatif-steering");
  await expect(steering).toHaveAttribute("aria-pressed", "true");
  await expect(steering).toHaveText("Steering breaks");
  await steering.click();
  await expect(steering).toHaveText("Steering works");
  await expect(page.getByTestId("whatif-doors")).toBeDisabled();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toContainText("She stayed safe at the wharf!");
  await expect(end).toContainText("steering worked");
  // Nothing of the blow: no collision event, and she stays upright.
  const safe = await page.evaluate(() => ({
    kinds: window.__shipwreck!.getEvents!().map((e) => e.kind),
    listDeg: window.__shipwreck!.getState!().listDeg,
  }));
  expect(safe.kinds).not.toContain("collision");
  expect(Math.abs(safe.listDeg)).toBeLessThan(1);
  expect(errors).toEqual([]);
});

test("the Atlantic Asphalt crash with another ship: the Titanic at the wharf plays to an end card, and the Atlantic Asphalt struck by the American Heritage starts (1.39)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-heritage").click();
  // Surprise: the tanker really strikes the Titanic, physics decides.
  await page.getByTestId("shipwreck-sink-surprise").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  const state = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(state.ship).toBe("titanic");
  expect(state.wreck).toBe("heritage");
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toContainText("Atlantic Asphalt");
  await expect(end).toContainText("American Heritage");
  // The Atlantic Asphalt, struck by the American Heritage instead (R8).
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-asphalt").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  const swap = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(swap.ship).toBe("asphalt");
  expect(swap.wreck).toBe("heritage");
  expect(errors).toEqual([]);
});

test("the Andrea Doria's real night: the Stockholm out of the fog, about 1,660 saved, and she rolls over the next morning (1.46)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-doria").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "doria"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(end).toContainText("About 1,660 people were saved!");
  await expect(end).toContainText("after the Stockholm hit her");
  // The next morning, on her clock (eleven hours by lapse physics, R5/R6).
  await expect(end).toContainText(/At 1\d:\d\d\sAM she rolled over and sank/);
  await expect(end).toContainText("on her right side");
  // An accident: the rescue, never numbers of people lost (R11).
  await expect(end).not.toContainText(/died|killed|lost/);
  const real = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(real.eventsSeen).toContain("collision");
  expect(errors).toEqual([]);
});

test('the Andrea Doria\'s What if: "They pass the right way" and she makes New York (1.46)', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  const end = page.getByTestId("shipwreck-end");
  // Both ships turn right and pass port to port.
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-doria").click();
  await page.getByTestId("shipwreck-what-if").click();
  const steering = page.getByTestId("whatif-steering");
  await expect(steering).toHaveAttribute("aria-pressed", "true");
  await expect(steering).toHaveText("They turn the wrong way");
  await steering.click();
  await expect(steering).toHaveText("They pass the right way");
  await expect(page.getByTestId("whatif-tanks")).toBeDisabled();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toContainText("She made it to New York!");
  const safe = await page.evaluate(() => ({
    kinds: window.__shipwreck!.getEvents!().map((e) => e.kind),
    listDeg: window.__shipwreck!.getState!().listDeg,
  }));
  expect(safe.kinds).not.toContain("collision");
  expect(Math.abs(safe.listDeg)).toBeLessThan(1);
  expect(errors).toEqual([]);
});

test("the Andrea Doria's What if: her tanks filled with sea water, she leans less and stays afloat (1.46)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  const end = page.getByTestId("shipwreck-end");
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-doria").click();
  await page.getByTestId("shipwreck-what-if").click();
  const tanks = page.getByTestId("whatif-tanks");
  await expect(tanks).toHaveText("Tanks empty");
  await tanks.click();
  await expect(tanks).toHaveText("Tanks filled with sea water");
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("With her fuel tanks full of sea water");
  expect(errors).toEqual([]);
});

test("the Stockholm crash with other ships: the Titanic in the Andrea Doria's night plays to an end card, and the Stockholm struck by the Andrea Doria starts (1.46)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-doria").click();
  await page.getByTestId("shipwreck-sink-like").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().wreck)).toBe(
    "doria"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toContainText("Stockholm");
  // The Stockholm, struck by the Andrea Doria instead (her only story).
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-stockholm").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  const state = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(state.ship).toBe("stockholm");
  expect(state.wreck).toBe("doria");
  await seekToEnd(page);
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toContainText("Andrea Doria");
  expect(errors).toEqual([]);
});

test("the Queen Elizabeth's real day: the fires in Hong Kong harbour, and she rolls onto her side early on Monday (1.47)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-elizabeth").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "elizabeth"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "aground");
  await expect(
    end.getByRole("heading", { name: "She rolled over in the harbour" })
  ).toBeVisible();
  // On her clock, early on Monday (lapse physics).
  await expect(end).toContainText(/at \d:\d\d\sAM on Monday she rolled/);
  await expect(end).toContainText("Nobody died");
  await expect(end).not.toContainText(/sank/);
  expect(errors).toEqual([]);
});

test("the Queen Elizabeth's What if: a little water and she stays upright (1.47)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-elizabeth").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-fire-water")).toBeVisible();
  await page.getByTestId("whatif-water-little").click();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(
    end.getByRole("heading", { name: "She stayed upright in the harbour!" })
  ).toBeVisible();
  expect(errors).toEqual([]);
});

/** Her lean on the end card ("leaned her 41°"), in degrees. */
async function endCardLean(
  end: import("@playwright/test").Locator
): Promise<number> {
  const m = /leaned her (?:only )?(\d+)°/.exec(await end.innerText());
  expect(m).not.toBeNull();
  return Number(m![1]);
}

test('the Queen Mary\'s real afternoon: the giant wave leans her far over, and she ends "She made it!" (1.52)', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-mary").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "mary"
  );
  // Her run-in: the war, the gale, then the wave coming.
  await expect(page.getByTestId("shipwreck-caption")).toContainText(
    "December 1942"
  );

  // The wave strikes at 0: just after it, its caption.
  await computeAll(page);
  await page.evaluate(() => window.__shipwreck!.seek!(0.5));
  await expect(page.getByTestId("shipwreck-caption")).toContainText(
    "CRASH! The giant wave slams into her right side!"
  );

  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "She made it!" })
  ).toBeVisible();
  // The sim's own lean (never a rule), beside the reported 52°.
  await expect(end).toContainText(
    /The giant wave leaned her \d+° over to her left side, and then she rolled slowly back upright\./
  );
  expect(await endCardLean(end)).toBeGreaterThanOrEqual(20);
  await expect(end).toContainText("said she leaned about 52°");
  await expect(end).toContainText("Gourock, on the River Clyde in Scotland");
  // Her epilogue: she never sank, a hotel at Long Beach today.
  await expect(end).toContainText("hotel and museum at Long Beach, California");
  await expect(end).not.toContainText(/capsized|upside down/i);
  expect(errors).toEqual([]);
});

test("the Queen Mary's What if: a smaller wave leans her less, and she makes it (1.52)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-mary").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toHaveAttribute(
    "data-ship",
    "mary"
  );
  const chip = page.getByTestId("whatif-wave-smaller");
  await chip.click();
  await expect(chip).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "She made it!" })
  ).toBeVisible();
  await expect(end).toContainText(
    /A wave half as tall leaned her only \d+°, and she rocked back upright\./
  );
  // Less than the real wave's far-over lean (her story's end card says 20+).
  expect(await endCardLean(end)).toBeLessThan(20);
  await expect(end).toContainText("about 52°, said those aboard");
  expect(errors).toEqual([]);
});

test("the Vasa's real afternoon: the gusts, the sea through her gunports, and she sinks in her harbour (1.57)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-vasa").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "vasa"
  );
  // Her run-in: the salute, Sunday 10 August 1628.
  await expect(page.getByTestId("shipwreck-caption")).toContainText(
    "10 August 1628"
  );

  // The first gust begins at 3:45:00 PM (t 30): just after it, its words.
  await computeAll(page);
  await page.evaluate(() => window.__shipwreck!.seek!(30.5));
  await expect(page.getByTestId("shipwreck-caption")).toContainText(
    "Whoosh! A gust of wind fills her sails."
  );

  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(
    end.getByRole("heading", { name: /^Vasa sank at 3:4\d PM$/ })
  ).toBeVisible();
  // The run's own lean and time, the people once, and her raising.
  await expect(end).toContainText(
    /The first gust leaned her \d+°, and she came back up\./
  );
  await expect(end).toContainText("open gunports");
  await expect(end).toContainText("about 30 did not");
  await expect(end).toContainText("On 24 April 1961");
  await expect(end).toContainText("Vasa Museum in Stockholm");
  expect(errors).toEqual([]);
});

test("the Vasa's What if: with her gunports shut she leans far but sails on (1.57)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-vasa").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toHaveAttribute(
    "data-ship",
    "vasa"
  );
  const ports = page.getByTestId("whatif-gust-gunports");
  await ports.click();
  await expect(ports).toHaveAttribute("aria-pressed", "false");
  await expect(ports).toHaveText("Gunports shut");
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "She sailed on!" })
  ).toBeVisible();
  await expect(end).toContainText(
    /With her gunports shut, the gusts leaned her as far as \d+°, but no water could get in/
  );
  await expect(end).toContainText("In real life the second gust");
  expect(errors).toEqual([]);
});

test("the Lexington's real day: the torpedoes, level again, the blasts, and the Phelps sinks her at 7:52 PM (1.61)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-lexington").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "lexington"
  );
  // Her run-in: Friday 8 May 1942, and the date on her clock.
  await expect(page.getByTestId("shipwreck-caption")).toContainText(
    "8 May 1942"
  );
  await expect(page.getByTestId("shipwreck-clock-day")).toHaveText("Fri 8 May");

  // The first bomb (t 75): its words; then her lean, the run's own.
  await computeAll(page);
  await page.evaluate(() => window.__shipwreck!.seek!(76));
  await expect(page.getByTestId("shipwreck-caption")).toContainText(
    "A bomb hits her!"
  );
  await page.evaluate(() => window.__shipwreck!.seek!(131));
  await expect(page.getByTestId("shipwreck-caption")).toContainText(
    /She leans [67]° to the left/
  );

  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(
    end.getByRole("heading", {
      name: /^Lexington sank at 7:5\d\sPM$/,
    })
  ).toBeVisible();
  await expect(end).toContainText("the Phelps's torpedoes");
  await expect(end).toContainText("research ship Petrel");
  await expect(end).toContainText("What really happened");
  expect(errors).toEqual([]);
});

test("the Lexington's What if: with her fuel lines emptied she is back with the fleet (1.61)", async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-lexington").click();
  await page.getByTestId("shipwreck-what-if").click();
  await expect(page.getByTestId("shipwreck-editor")).toHaveAttribute(
    "data-ship",
    "lexington"
  );
  const fuel = page.getByTestId("whatif-strike-fuel");
  await fuel.click();
  await expect(fuel).toHaveAttribute("aria-pressed", "false");
  await expect(fuel).toHaveText("Fuel lines emptied");
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "Back with the fleet!" })
  ).toBeVisible();
  await expect(end).toContainText("there were no fumes to blow up");
  await expect(end).toContainText("On the real day");
  expect(errors).toEqual([]);
});

test("the Normandie's paint tray has her French Line paint and her USS Lafayette grey (1.36)", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-normandie").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await page.evaluate(() => window.__shipwreck!.pause!());
  await page.getByTestId("shipwreck-livery").click();
  await expect(page.getByTestId("shipwreck-paint-tray")).toBeVisible();
  const paint = (id: string) =>
    page.locator(`[data-testid="shipwreck-paint"][data-livery="${id}"]`);
  await expect(paint("french-line-1935")).toBeVisible();
  await expect(paint("lafayette-1942")).toBeVisible();
  await paint("french-line-1935").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe("french-line-1935");
});

test('the Carnival Triumph\'s real days: the fire, adrift, towed to Mobile, and "Everyone got home!" (1.43)', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-triumph").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  const state = await page.evaluate(() => window.__shipwreck!.getState!());
  expect(state.ship).toBe("triumph");
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "Everyone got home!" })
  ).toBeVisible();
  await expect(end).toContainText("nobody was hurt");
  await expect(end).toContainText("Mobile, Alabama");
  await expect(end).toContainText("Valentine");
  // Her real run never sinks, and nothing struck her (R1, R12).
  await expect(end).not.toContainText(/sank|sink|iceberg|torpedo|Titanic/);
  const kinds = await page.evaluate(() =>
    window.__shipwreck!.getEvents!().map((e) => e.kind)
  );
  expect(kinds).toContain("lights-out");
  expect(kinds).toContain("sheltered");
  expect(errors).toEqual([]);
});

test('the Carnival Triumph\'s What if: "The fire never starts" and "She got home on time!" (1.43)', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-triumph").click();
  await page.getByTestId("shipwreck-what-if").click();
  const fire = page.getByTestId("whatif-fire-starts");
  await expect(fire).toHaveAttribute("aria-pressed", "true");
  await expect(fire).toHaveText("The fire starts");
  await fire.click();
  await expect(fire).toHaveText("The fire never starts");
  await expect(page.getByTestId("shipwreck-hole-count")).toHaveText(
    "No fire: home on time"
  );
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "She got home on time!" })
  ).toBeVisible();
  await expect(end).toContainText("Galveston, Texas");
  await expect(end).toContainText("fuel pipe leaked");
  await expect(end).not.toContainText(/sank|sink|iceberg|Mobile/);
  // No fire: her lights never go out; she docks at 7 on Monday morning.
  const run = await page.evaluate(() => ({
    kinds: window.__shipwreck!.getEvents!().map((e) => e.kind),
    listDeg: window.__shipwreck!.getState!().listDeg,
  }));
  expect(run.kinds).not.toContain("lights-out");
  expect(run.kinds).toContain("sheltered");
  expect(Math.abs(run.listDeg)).toBeLessThan(0.5);
  expect(errors).toEqual([]);
});

test('the Felicity Ace\'s real story: every car toasted, and she sinks on Day 14; with "The fire never starts", not one (1.65)', async ({
  page,
}) => {
  test.setTimeout(400_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-felicity").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  const cars = page.getByTestId("shipwreck-cars-toasted");
  await expect(cars).toBeVisible();
  await computeAll(page);
  await page.evaluate((t) => {
    window.__shipwreck!.pause!();
    window.__shipwreck!.seek!(t);
  }, FELICITY_TIMES.towStarts);
  await expect(page.getByTestId("shipwreck-cars-total")).toHaveText("3,965");
  await cars.click();
  await expect(page.getByTestId("shipwreck-cars-makes")).toContainText(
    "Lamborghini"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(
    end.getByRole("heading", { name: /She sank on Tue 1 Mar/ })
  ).toBeVisible();
  await expect(end).toContainText("nobody was hurt");
  await expect(end).toContainText("nobody has proved what started the fire");

  // What if the fire never starts: no counter, and she gets to America.
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-felicity").click();
  await page.getByTestId("shipwreck-what-if").click();
  await page.getByTestId("whatif-carfire-fire").click();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect(cars).toHaveCount(0);
  await seekToEnd(page);
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  expect(errors).toEqual([]);
});

test("the $1 Yacht's real story: everyone jumps off safe and she costs $1.00; with the leaks plugged she drives away (1.67)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-winterhaven").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(end).toContainText("Total damage: $1.00");

  // What if every leak is plugged: she stays up, and nobody loses a cent.
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-winterhaven").click();
  await page.getByTestId("shipwreck-what-if").click();
  await page.getByTestId("whatif-leaks-plug").click();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(end).toContainText("Total damage: $0.00");
  expect(errors).toEqual([]);
});

test("any ship sinks in the $1 Yacht's lake: the Titanic, by the game's physics (1.67.1)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-winterhaven").click();
  await page.getByTestId("shipwreck-sink-surprise").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toContainText("Glug! The Titanic sank");
  expect(errors).toEqual([]);
});

test("any ship in the Poop Cruise: the Titanic drifts, is towed home and stays afloat (1.43)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-triumph").click();
  // Just like the real Carnival Triumph (the default): towed home.
  const like = page.getByTestId("shipwreck-sink-like");
  await expect(like).toHaveAttribute("aria-checked", "true");
  await like.click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getState!().wreck))
    .toBe("triumph");
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "titanic"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "The Titanic got home!" })
  ).toBeVisible();
  await expect(end).toContainText(
    "Just like the real Carnival Triumph, she stayed afloat."
  );
  await expect(end).not.toContainText(/iceberg/);
  expect(errors).toEqual([]);
});

test("the Carnival Triumph's paint tray has her 2013 Carnival colours and her 2019 Carnival Sunrise colours (1.43)", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-triumph").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await page.evaluate(() => window.__shipwreck!.pause!());
  expect(await page.evaluate(() => window.__shipwreck!.livery!())).toBe(
    "carnival-2013"
  );
  await page.getByTestId("shipwreck-livery").click();
  await expect(page.getByTestId("shipwreck-paint-tray")).toBeVisible();
  const paint = (id: string) =>
    page.locator(`[data-testid="shipwreck-paint"][data-livery="${id}"]`);
  await expect(paint("carnival-2013")).toBeVisible();
  await expect(paint("sunrise-2019")).toBeVisible();
  await paint("sunrise-2019").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe("sunrise-2019");
  await paint("carnival-2013").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
    .toBe("carnival-2013");
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "night"
  );
});

/** Words a story must never put on screen (the Endurance's dogs and cat
 *  are left out of her story, her spec's R2). */
const NO_PETS = /\b(dogs?|puppy|puppies|cats?|Mrs\.? Chippy)\b/i;

test("the Endurance's real month in the ice: the clock's dates, crushed, and \"Everyone survived!\" (1.44)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-endurance").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "endurance"
  );
  // Her clock opens on 18 October 1915 (a Monday).
  await expect(page.getByTestId("shipwreck-clock-day")).toHaveText(
    "Mon 18 Oct"
  );
  await seekToEnd(page);
  // The day Shackleton ordered all hands onto the ice.
  await page.evaluate(
    (t) => window.__shipwreck!.seek!(t),
    ENDURANCE_TIMES.abandon
  );
  await expect(page.getByTestId("shipwreck-clock-day")).toHaveText(
    "Wed 27 Oct"
  );
  expect(await page.locator("body").innerText()).not.toMatch(NO_PETS);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(
    end.getByRole("heading", { name: "Everyone survived!" })
  ).toBeVisible();
  await expect(end).toContainText("every one of the 28 came home");
  await expect(end).toContainText("Elephant Island");
  // Her card fits an iPad held sideways, "New ending found!" and all.
  const box = (await end.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(744);
  await expect(end).not.toContainText(/iceberg|torpedo|Titanic/);
  expect(await page.locator("body").innerText()).not.toMatch(NO_PETS);
  expect(await page.getByTestId("shipwreck-clock-day").textContent()).toMatch(
    /^\w{3} \d{1,2} Nov$/
  );
  expect(errors).toEqual([]);
});

test('the Endurance\'s What if: "The ice lets go" and "She sailed out of the ice!" (1.44)', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-endurance").click();
  await page.getByTestId("shipwreck-what-if").click();
  const ice = page.getByTestId("whatif-ice-holds");
  await expect(ice).toHaveAttribute("aria-pressed", "true");
  await expect(ice).toHaveText("The ice holds her");
  await expect(page.getByTestId("shipwreck-hole-count")).toHaveText(
    "The real days in the ice"
  );
  await ice.click();
  await expect(ice).toHaveAttribute("aria-pressed", "false");
  await expect(ice).toHaveText("The ice lets go");
  await expect(page.getByTestId("shipwreck-hole-count")).toHaveText(
    "The ice lets go"
  );
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  await expect(
    end.getByRole("heading", { name: "She sailed out of the ice!" })
  ).toBeVisible();
  await expect(end).toContainText("South Georgia");
  await expect(end).toContainText("In real life no lane ever opened");
  await expect(end).not.toContainText(/sank|iceberg/);
  expect(await page.locator("body").innerText()).not.toMatch(NO_PETS);
  // The ice never squeezes her: no water comes in.
  const kinds = await page.evaluate(() =>
    window.__shipwreck!.getEvents!().map((e) => e.kind)
  );
  expect(kinds).not.toContain("leak");
  expect(errors).toEqual([]);
});

test("any ship in the Endurance's ice: the Titanic is crushed, sinks, and everyone survived (1.44)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-titanic").click();
  await page.getByTestId("shipwreck-wreck-button").click();
  await page.getByTestId("shipwreck-wreck-endurance").click();
  // Just like the real Endurance (the default): crushed, then sinks.
  const like = page.getByTestId("shipwreck-sink-like");
  await expect(like).toHaveAttribute("aria-checked", "true");
  await like.click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getState!().wreck))
    .toBe("endurance");
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "titanic"
  );
  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  // The sim's outcome (enduranceCrossovers.test.ts: titanic "sank").
  await expect(end).toHaveAttribute("data-outcome", "sank");
  await expect(
    end.getByRole("heading", { name: "Everyone survived!" })
  ).toBeVisible();
  await expect(end).toContainText(
    "Just like the real Endurance, she sank, and everyone was safe."
  );
  await expect(end).not.toContainText(/iceberg/);
  expect(errors).toEqual([]);
});

test("the Endurance's paint tray has her 1915 colours, her Polaris colours and a fun paint (1.44)", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.getByTestId("shipwreck-ship-endurance").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await page.evaluate(() => window.__shipwreck!.pause!());
  expect(await page.evaluate(() => window.__shipwreck!.livery!())).toBe(
    "endurance-1915"
  );
  await page.getByTestId("shipwreck-livery").click();
  await expect(page.getByTestId("shipwreck-paint-tray")).toBeVisible();
  const paint = (id: string) =>
    page.locator(`[data-testid="shipwreck-paint"][data-livery="${id}"]`);
  await expect(paint("endurance-1915")).toBeVisible();
  await expect(paint("polaris-1912")).toBeVisible();
  for (const id of ["polaris-1912", "fun-sealer-red", "endurance-1915"]) {
    await paint(id).click();
    await expect
      .poll(() => page.evaluate(() => window.__shipwreck!.livery!()))
      .toBe(id);
  }
  expect(await page.evaluate(() => window.__shipwreck!.getScreen())).toBe(
    "night"
  );
});

test("the Queen Anne's Revenge's real evening: the cannons fire, she strands, the pretend chest is only pretend; at high tide she floats (1.88)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-revenge").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();

  // The cannons: one tap, a rolling broadside, and the button comes back.
  const cannons = page.getByTestId("shipwreck-cannons");
  await cannons.click();
  await expect(cannons).toHaveAttribute("aria-disabled", "true");
  await expect(cannons).toHaveAttribute("aria-disabled", "false", {
    timeout: 60_000,
  });

  await seekToEnd(page);
  const end = page.getByTestId("shipwreck-end");
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "aground");
  await expect(end).toContainText("Everybody got off");

  // The dive: the chest opens, says it is pretend, and is never saved.
  await page.evaluate(() => {
    window.__shipwreck!.startDive!();
    window.__shipwreck!.skipDiveDown!();
  });
  await expect(page.getByTestId("shipwreck-dive-hud")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => window.__shipwreck!.getDive!()?.targets.length ?? 0)
    )
    .toBeGreaterThan(6);
  await page.evaluate(() => {
    const w = window.__shipwreck!;
    const t = w.getDive!()!.targets.find((x) => x.id === "pretend-treasure")!;
    w.placeDive!(
      t.x + 2.6,
      t.y + 2.2,
      t.z + 1.7,
      Math.atan2(-2.2, -2.6),
      -0.36
    );
  });
  await expect(page.getByTestId("shipwreck-find-card")).toContainText(
    "Just pretend!",
    { timeout: 30_000 }
  );
  expect(
    await page.evaluate(() => localStorage.getItem("shipwreck:v1") ?? "")
  ).not.toContain("pretend-treasure");

  // What if the tide is high: she sails over the bar.
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-revenge").click();
  await page.getByTestId("shipwreck-what-if").click();
  await page.getByTestId("whatif-bar-tide").click();
  await page.getByTestId("shipwreck-go").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await seekToEnd(page);
  await expect(end).toBeVisible({ timeout: 60_000 });
  await expect(end).toHaveAttribute("data-outcome", "floated");
  expect(errors).toEqual([]);
});
