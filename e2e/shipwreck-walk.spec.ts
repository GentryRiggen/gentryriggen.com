import { test, expect } from "@playwright/test";
import { CARPATHIA_WALK } from "@/lib/shipwreck/walk/carpathiaDecks";
import { insideBlocker, pointInPolygon } from "@/lib/shipwreck/walk/types";

/** 2:18 AM on the Titanic: 2 h 38 min of real time after 11:40 PM. */
const TWO_EIGHTEEN_S = 2 * 3600 + 38 * 60;

test(
  "walk the Titanic's deck: the stick walks, the water, Look under, Fly",
  { tag: "@smoke" },
  async ({ page }) => {
    // The whole night is computed before 2:18 AM (slow in software WebGL).
    test.setTimeout(180_000);
    await page.goto("/shipwreck");
    await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
    await page.evaluate(() => window.__shipwreck!.setShip!("titanic"));
    await page.getByTestId("shipwreck-real-night").click();
    await expect(page.getByTestId("shipwreck-hud")).toBeVisible();

    // The Walk button is offered on the Titanic, and works once she has a
    // frame.
    const walk = page.getByTestId("shipwreck-walk");
    await expect(walk).toBeVisible();
    await expect(walk).toBeEnabled({ timeout: 60_000 });
    await page.evaluate(() => window.__shipwreck!.pause!());
    await walk.click();

    // The stick shows; the rail buttons (X-ray, places, cameras) are gone.
    const stick = page.getByTestId("shipwreck-walk-stick");
    await expect(stick).toBeVisible();
    for (const id of [
      "shipwreck-xray",
      "shipwreck-places-button",
      "shipwreck-cameras-button",
    ])
      await expect(page.getByTestId(id), id).toHaveCount(0);
    expect(
      await page.evaluate(() => window.__shipwreck!.getState!().camera)
    ).toBe("walk");

    // Drag the stick up for a second: the walker moves along the deck.
    await page.waitForFunction(() => window.__shipwreck!.getWalk!() !== null);
    const x0 = await page.evaluate(() => window.__shipwreck!.getWalk!()!.x);
    const box = (await stick.boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - box.height / 2, { steps: 4 });
    await page.waitForTimeout(1000);
    await page.mouse.up();
    await expect
      .poll(() => page.evaluate(() => window.__shipwreck!.getWalk!()!.x))
      .not.toBeCloseTo(x0, 1);

    // 2:18 AM: she is going under; the walker is in the water soon. The
    // game computes the night 6 ms a frame and software WebGL draws few
    // frames, so compute it here in bigger steps.
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const h = window.__shipwreck!;
            const end = performance.now() + 2000;
            while (!h.getState!().done && performance.now() < end) h.pump!(200);
            return h.getState!().done;
          }),
        { timeout: 150_000, intervals: [100] }
      )
      .toBe(true);
    // The clock reads real time, which runs ahead of `t` once both halves
    // are under: find the `t` that shows 2:18 AM.
    await page.evaluate((real) => {
      const h = window.__shipwreck!;
      let lo = 0;
      let hi = h.getState!().computedT;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        h.seek!(mid);
        if (h.getState!().realT < real) lo = mid;
        else hi = mid;
      }
      h.seek!(hi);
    }, TWO_EIGHTEEN_S);
    await page.waitForFunction(
      () => window.__shipwreck!.getWalk!()?.phase === "water",
      null,
      { timeout: 20_000 }
    );

    // Look under: the eyes go under the surface.
    await page.getByRole("button", { name: "Look under the water" }).click();
    await page.waitForFunction(
      () => (window.__shipwreck!.getRenderInfo!()?.camera[1] ?? 0) < 0,
      null,
      { timeout: 10_000 }
    );

    // Fly: back to the free camera.
    await page.getByRole("button", { name: "Fly" }).click();
    await expect
      .poll(() => page.evaluate(() => window.__shipwreck!.getState!().camera))
      .toBe("orbit");
    await expect(stick).toHaveCount(0);
  }
);

test("the Poseidon has a Walk button, and it puts you on her deck", async ({
  page,
}) => {
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-poseidon").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "poseidon"
  );
  // Once she has frames the Walk button works (her first frames are
  // computed here: a busy machine draws few frames).
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pump!(100);
          return h.getState!().computedT;
        }),
      { timeout: 60_000 }
    )
    .toBeGreaterThan(0);
  const walk = page.getByTestId("shipwreck-walk");
  await expect(walk).toBeEnabled();
  await page.evaluate(() => window.__shipwreck!.pause!());
  await walk.click();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getState!().camera))
    .toBe("walk");
  await page.waitForFunction(() => window.__shipwreck!.getWalk!() !== null);
  expect(
    (await page.evaluate(() => window.__shipwreck!.getWalk!()))!.area
  ).toBe("deck-12");
});

test("walk the HMHS Britannic's decks: the stick walks, then she lies down and the walker floats", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-britannic").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "britannic"
  );

  // She has a walk map now: the Walk button is offered once she has frames.
  const walk = page.getByTestId("shipwreck-walk");
  await expect(walk).toBeVisible();
  await expect(walk).toBeEnabled({ timeout: 60_000 });
  await page.evaluate(() => window.__shipwreck!.pause!());
  await walk.click();
  const stick = page.getByTestId("shipwreck-walk-stick");
  await expect(stick).toBeVisible();
  expect(
    await page.evaluate(() => window.__shipwreck!.getState!().camera)
  ).toBe("walk");

  // Drag the stick up for a second: the walker moves along her boat deck.
  await page.waitForFunction(() => window.__shipwreck!.getWalk!() !== null);
  const w0 = await page.evaluate(() => window.__shipwreck!.getWalk!()!);
  expect(w0.phase).toBe("deck");
  const box = (await stick.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx, cy - box.height / 2, { steps: 4 });
  await page.waitForTimeout(1000);
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getWalk!()!.x))
    .not.toBeCloseTo(w0.x, 1);
  expect(await page.evaluate(() => window.__shipwreck!.getWalk!()!.phase)).toBe(
    "deck"
  );

  // Late in the morning she lies on her side on the floor: the walker is
  // in the water, floating (as on the Titanic and the Lusitania).
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          const end = performance.now() + 2000;
          while (!h.getState!().done && performance.now() < end) h.pump!(200);
          return h.getState!().done;
        }),
      { timeout: 200_000, intervals: [100] }
    )
    .toBe(true);
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(h.getState!().computedT);
  });
  await page.waitForFunction(
    () => window.__shipwreck!.getWalk!()?.phase === "water",
    null,
    { timeout: 20_000 }
  );
});

test("walk the Carpathia's decks: the stick walks, and she stays on deck", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.evaluate(() => window.__shipwreck!.setShip!("carpathia"));
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();

  // She has a walk map: the Walk button is offered once she has a frame.
  const walk = page.getByTestId("shipwreck-walk");
  await expect(walk).toBeVisible();
  await expect(walk).toBeEnabled({ timeout: 60_000 });
  await page.evaluate(() => window.__shipwreck!.pause!());
  await walk.click();
  const stick = page.getByTestId("shipwreck-walk-stick");
  await expect(stick).toBeVisible();
  expect(
    await page.evaluate(() => window.__shipwreck!.getState!().camera)
  ).toBe("walk");

  // Drag the stick up for a second: the walker moves along her boat deck.
  await page.waitForFunction(() => window.__shipwreck!.getWalk!() !== null);
  const w0 = await page.evaluate(() => window.__shipwreck!.getWalk!()!);
  expect(w0.phase).toBe("deck");
  const box = (await stick.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx, cy - box.height / 2, { steps: 4 });
  await page.waitForTimeout(1500);
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => window.__shipwreck!.getWalk!()!.x))
    .not.toBeCloseTo(w0.x, 1);

  // Keep running forward: her decks hold (the boat deck's front is a wall,
  // never the sea).
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(1, 0));
  await page.waitForTimeout(4000);
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 0));
  const w1 = await page.evaluate(() => window.__shipwreck!.getWalk!()!);
  expect(w1.phase).toBe("deck");
  // On one of her walked decks (inside its outline, inside the rails) and
  // not inside a house, mast or fitting there.
  const at: [number, number] = [w1.x, w1.y];
  const onArea = CARPATHIA_WALK.areas.find((a) =>
    pointInPolygon(at, a.outline)
  );
  expect(onArea?.id).toBeDefined();
  expect(insideBlocker(CARPATHIA_WALK, onArea!.id, at, 0)).toBe(false);
});

test("ride a Titanic lifeboat: it lowers at once and rows away", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.evaluate(() => window.__shipwreck!.setShip!("titanic"));
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await page.evaluate(() => window.__shipwreck!.pause!());
  // Compute the night ahead (software WebGL draws few frames).
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          const end = performance.now() + 2000;
          while (!h.getState!().done && performance.now() < end) h.pump!(200);
          return h.getState!().done;
        }),
      { timeout: 150_000, intervals: [100] }
    )
    .toBe(true);
  await page.evaluate(() => window.__shipwreck!.seek!(600));

  // The top bar's boat button: in the next boat, high on her boat deck.
  await page.getByTestId("shipwreck-ride-boat").click();
  await page.waitForFunction(
    () => window.__shipwreck!.getWalk!()?.phase === "boat",
    null,
    { timeout: 20_000 }
  );
  await expect(page.getByTestId("shipwreck-walk-stick")).toHaveCount(0);
  await page.waitForFunction(
    () => (window.__shipwreck!.getRenderInfo!()?.camera[1] ?? 0) > 10,
    null,
    { timeout: 20_000 }
  );

  // Seven minutes on: the boat is down on the sea and still ridden.
  await page.evaluate(() => window.__shipwreck!.seek!(1020));
  await page.waitForFunction(
    () => {
      const y = window.__shipwreck!.getRenderInfo!()?.camera[1] ?? 99;
      return y > 0 && y < 3;
    },
    null,
    { timeout: 20_000 }
  );
  expect(await page.evaluate(() => window.__shipwreck!.getWalk!()?.phase)).toBe(
    "boat"
  );

  // Back on deck: walking her deck again.
  await page.getByTestId("shipwreck-leave-boat").click();
  await page.waitForFunction(
    () => window.__shipwreck!.getWalk!()?.phase === "deck",
    null,
    { timeout: 20_000 }
  );

  // Walk to the starboard rail, then aft: beside boat 9's davit the
  // get-in button shows, and boards that boat.
  await page.evaluate(() => window.__shipwreck!.seek!(600));
  // Abreast the funnels, facing the bow (the spawn faces a door, 1.16).
  await page.evaluate(() =>
    window.__shipwreck!.placeWalk!("boat-deck", 10, -10, 0)
  );
  await page.waitForFunction(
    () => Math.abs((window.__shipwreck!.getWalk!()?.x ?? 0) - 10) < 0.01
  );
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 1));
  await page.waitForFunction(
    () => (window.__shipwreck!.getWalk!()?.y ?? 0) < -13,
    null,
    { timeout: 30_000 }
  );
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(-1, 0));
  const board = page.getByTestId("shipwreck-board-boat");
  await expect(board).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 0));
  await board.click();
  await page.waitForFunction(
    () => window.__shipwreck!.getWalk!()?.phase === "boat",
    null,
    { timeout: 20_000 }
  );
});

test("jump on the Titanic's deck, then a running jump over the rail into the sea", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.evaluate(() => window.__shipwreck!.setShip!("titanic"));
  await page.getByTestId("shipwreck-real-night").click();
  const walk = page.getByTestId("shipwreck-walk");
  await expect(walk).toBeEnabled({ timeout: 60_000 });
  await page.evaluate(() => window.__shipwreck!.pause!());
  await walk.click();
  await page.waitForFunction(() => window.__shipwreck!.getWalk!() !== null);
  // Abreast the funnels, facing the bow (the spawn faces a door, 1.16).
  await page.evaluate(() =>
    window.__shipwreck!.placeWalk!("boat-deck", 10, -10, 0)
  );
  await page.waitForFunction(
    () => Math.abs((window.__shipwreck!.getWalk!()?.x ?? 0) - 10) < 0.01
  );

  // A hop: the eyes rise and come back down.
  const y0 = await page.evaluate(
    () => window.__shipwreck!.getRenderInfo!()!.camera[1]
  );
  await page.getByTestId("shipwreck-walk-jump").dispatchEvent("pointerdown");
  await page.waitForFunction(
    (y) => window.__shipwreck!.getRenderInfo!()!.camera[1] > y + 0.2,
    y0,
    { timeout: 10_000 }
  );
  expect(await page.evaluate(() => window.__shipwreck!.getWalk!()!.phase)).toBe(
    "deck"
  );

  // Over to the starboard rail; a running jump at it goes over the side,
  // down to the sea.
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 1));
  await page.waitForFunction(
    () => (window.__shipwreck!.getWalk!()?.y ?? 0) < -13,
    null,
    { timeout: 30_000 }
  );
  // Pressed against the rail, a jump only hops: no run-up.
  await page.waitForFunction(
    () => (window.__shipwreck!.getWalk!()?.y ?? 0) < -13.6,
    null,
    { timeout: 30_000 }
  );
  await page.evaluate(() => window.__shipwreck!.jumpWalk!());
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__shipwreck!.getWalk!()?.phase)).toBe(
    "deck"
  );
  // Back a couple of metres, then run at it and jump.
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, -1));
  await page.waitForFunction(
    () => (window.__shipwreck!.getWalk!()?.y ?? -99) > -11.5,
    null,
    { timeout: 30_000 }
  );
  // Run at it pressing jump (a jump only starts on the floor): one that
  // takes off a run-up from the rail goes over.
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 1));
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          const w = h.getWalk!();
          if (w?.phase === "deck") h.jumpWalk!();
          // Null while falling (off her deck, not yet in the sea).
          return w?.phase ?? "falling";
        }),
      { timeout: 30_000, intervals: [150] }
    )
    .toBe("water");
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 0));
  await page.waitForFunction(
    () => (window.__shipwreck!.getRenderInfo!()?.camera[1] ?? 99) < 2,
    null,
    { timeout: 10_000 }
  );
});

test("walk the Poseidon's ballroom upside down in her real night, until the water reaches the waist", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-poseidon").click();
  // Her real night: the dome holds, the ballroom keeps its air a while.
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pump!(200);
          return h.getState!().done;
        }),
      { timeout: 150_000, intervals: [100] }
    )
    .toBe(true);

  // She has settled keel up and the ballroom is dry: Walk stands you in it.
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.pause!();
    h.seek!(150);
  });
  await page.getByTestId("shipwreck-walk").click();
  await page.waitForFunction(() => window.__shipwreck!.getWalk!() !== null);
  const walk = () => page.evaluate(() => window.__shipwreck!.getWalk!());
  const start = (await walk())!;
  expect(start.area).toBe("ballroom");
  expect(start.heelDeg).toBeGreaterThan(160);
  await expect(page.getByTestId("shipwreck-walk-turned")).toBeVisible();

  // The stick walks on the glass floor.
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(1, 0));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 0));
  expect((await walk())!.x).not.toBeCloseTo(start.x, 1);
  expect((await walk())!.area).toBe("ballroom");

  // The sea comes up in the room; at the waist they swim out.
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.setSpeed!(10);
    h.play!();
  });
  await expect
    .poll(async () => (await walk())?.phase, { timeout: 60_000 })
    .toBe("water");
});

test("walk the Olympic: her boat deck, then into the Grand Staircase (her sister's rooms)", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-olympic").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  expect(await page.evaluate(() => window.__shipwreck!.getState!().ship)).toBe(
    "olympic"
  );
  // Once she has frames the Walk button works.
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pump!(100);
          return h.getState!().computedT;
        }),
      { timeout: 60_000 }
    )
    .toBeGreaterThan(0);
  const walk = page.getByTestId("shipwreck-walk");
  await expect(walk).toBeEnabled();
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.seek!(60);
    h.pause!();
  });
  await walk.click();
  await page.waitForFunction(() => window.__shipwreck!.getWalk!() !== null);
  const at = () => page.evaluate(() => window.__shipwreck!.getWalk!()!);
  expect((await at()).inside).toBe(false);
  // The stick walks on her deck.
  const x0 = (await at()).x;
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(1, 0));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 0));
  expect((await at()).x).not.toBeCloseTo(x0, 1);
  // Her boat deck, starboard side, looking forward past her funnels.
  await page.evaluate(() =>
    window.__shipwreck!.placeWalk!("boat-deck", -2, -9.5, 0.12)
  );
  await page.waitForFunction(
    () => window.__shipwreck!.getWalk!()?.area === "boat-deck"
  );
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "test-results/olympic-walk-deck.png" });

  // Places: her Grand Staircase, the Titanic's rooms by reference.
  await page.getByTestId("shipwreck-walk-places").click();
  await page.getByTestId("shipwreck-place-grand-staircase").click();
  await page.waitForFunction(
    () => window.__shipwreck!.getWalk!()?.area === "gs-boat"
  );
  expect(await at()).toMatchObject({ inside: true, area: "gs-boat" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "test-results/olympic-grand-staircase.png" });
});

test("walk the Icon of the Seas: on the pool deck's roof, then down the stairs into the water park", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-icon").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  // Once she has frames the Walk button works.
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pump!(100);
          return h.getState!().computedT;
        }),
      { timeout: 60_000 }
    )
    .toBeGreaterThan(0);
  const walk = page.getByTestId("shipwreck-walk");
  await expect(walk).toBeEnabled();
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.pause!();
    h.setQuality!("high");
  });
  await walk.click();
  await page.waitForFunction(() => window.__shipwreck!.getWalk!() !== null);
  const at = () => page.evaluate(() => window.__shipwreck!.getWalk!()!);
  // She starts you on the pool deck's roof, by the big pool.
  expect((await at()).area).toBe("sun-deck");
  // Walking her at the top tier stays within her ceiling.
  await page.waitForTimeout(1000);
  const info = await page.evaluate(() => window.__shipwreck!.getRenderInfo!());
  expect(info!.calls).toBeLessThanOrEqual(48);
  expect(info!.triangles).toBeLessThanOrEqual(429_751);
  // The stick walks.
  const x0 = (await at()).x;
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(1, 0));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 0));
  expect((await at()).x).not.toBeCloseTo(x0, 1);
  // Aft along the roof, down the stairs at its end, into the water park.
  await page.evaluate(() =>
    window.__shipwreck!.placeWalk!("sun-deck", -101, 0, Math.PI)
  );
  await page.waitForFunction(
    () => window.__shipwreck!.getWalk!()?.area === "sun-deck"
  );
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(1, 0));
  await page.waitForFunction(
    () => {
      const w = window.__shipwreck!.getWalk!();
      return w?.area === "deck-16" && w.x < -108;
    },
    null,
    { timeout: 20_000 }
  );
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 0));
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "test-results/icon-walk-water-park.png" });
  expect(errors).toEqual([]);
});

test("walk the Wonder of the Seas: in Central Park, then down the steps under the arch to the Boardwalk", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1133, height: 744 });
  await page.goto("/shipwreck");
  await page.waitForFunction(() => Boolean(window.__shipwreck?.setShip));
  await page.getByTestId("shipwreck-ship-wonder").click();
  await page.getByTestId("shipwreck-real-night").click();
  await expect(page.getByTestId("shipwreck-hud")).toBeVisible();
  // Once she has frames the Walk button works.
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const h = window.__shipwreck!;
          h.pump!(100);
          return h.getState!().computedT;
        }),
      { timeout: 60_000 }
    )
    .toBeGreaterThan(0);
  const walk = page.getByTestId("shipwreck-walk");
  await expect(walk).toBeEnabled();
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.pause!();
    h.setQuality!("high");
  });
  await walk.click();
  await page.waitForFunction(() => window.__shipwreck!.getWalk!() !== null);
  const at = () => page.evaluate(() => window.__shipwreck!.getWalk!()!);
  // She starts you in Central Park, on the path.
  expect((await at()).area).toBe("central-park");
  // Walking her at the top tier stays within the Icon's ceiling.
  await page.waitForTimeout(1000);
  const info = await page.evaluate(() => window.__shipwreck!.getRenderInfo!());
  expect(info!.calls).toBeLessThanOrEqual(48);
  expect(info!.triangles).toBeLessThanOrEqual(429_751);
  // Aft down the path, down the steps under the arch, onto the Boardwalk.
  await page.evaluate(() => {
    const h = window.__shipwreck!;
    h.turnWalk!(Math.PI);
    h.setWalkInput!(1, 0);
  });
  await page.waitForFunction(
    () => {
      const w = window.__shipwreck!.getWalk!();
      return w?.area === "boardwalk" && w.x < -41;
    },
    null,
    { timeout: 20_000 }
  );
  await page.evaluate(() => window.__shipwreck!.setWalkInput!(0, 0));
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "test-results/wonder-walk-boardwalk.png" });
  expect(errors).toEqual([]);
});
