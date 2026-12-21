import fs from "node:fs";
import path from "node:path";
import { test, expect, type Page } from "@playwright/test";
import type { Progress } from "@/lib/plane-builder/economy/progress";
import { MAX_TIER } from "@/lib/plane-builder/plane/catalog";
import { FELICITY_TIMES } from "@/lib/shipwreck/ships/felicity";
import { TRIUMPH_TIMES } from "@/lib/shipwreck/ships/triumph";
import { ENDURANCE_TIMES } from "@/lib/shipwreck/ships/endurance";

/**
 * Performance budget. Each fixed scene is rendered in software WebGL and its
 * draw calls and triangles (shadow passes included) are compared with
 * `e2e/perf-budget.json`; more than 5% over budget fails. Both counts are
 * deterministic, so they gate. Frame times on SwiftShader are noisy, so the
 * median and p95 of requestAnimationFrame deltas are only reported.
 *
 * After an intended change, run `PERF_UPDATE=1 npx playwright test
 * e2e/perf.spec.ts --project=chromium` to rewrite the budget from the measured
 * numbers. Each run writes `perf-results.json` (a CI artifact) and prints a
 * table of every scene.
 */

/** How far over budget a count may go before the run fails. */
const TOLERANCE = 0.05;
/** Frames whose requestAnimationFrame gaps make up the frame-time sample. */
const FRAME_SAMPLE = 20;
const BUDGET_PATH = path.join(__dirname, "perf-budget.json");
const RESULTS_DIR = path.join(__dirname, "..", "test-results", "perf");
const RESULTS_PATH = path.join(__dirname, "..", "perf-results.json");
const UPDATE = Boolean(process.env.PERF_UPDATE);
const FROZEN_SECONDS = 3;
/** Sim seconds into an iceberg trial that catch the Titanic mid-sinking. */
const SINKING_SECONDS = 4.5;
const HOLD_FLIGHT_SECONDS = 1.5;

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "WebGL is only reliable in headless Chromium"
);

test.setTimeout(150_000);

test.use({
  viewport: { width: 1024, height: 768 },
  launchOptions: {
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  },
});

interface Counts {
  calls: number;
  triangles: number;
}

interface Measurement extends Counts {
  /** Reported only: SwiftShader frame times are too noisy to gate on. */
  frameMedianMs: number;
  frameP95Ms: number;
}

type Budget = Record<string, Counts>;

function readBudget(): Budget {
  return JSON.parse(fs.readFileSync(BUDGET_PATH, "utf8")) as Budget;
}

type RenderInfoWindow = {
  __shipBuilderRenderInfo?: () => Counts;
  __planeBuilderRenderInfo?: () => Counts;
  __planetSmasherRenderInfo?: () => Counts;
  /** Wingworks: defined by `openWingworks` over `window.__wingworks`. */
  __wingworksRenderInfo?: () => Counts;
  /** Shipwreck's is the last frame's numbers, not a function. */
  __shipwreckRenderInfo?: Counts;
};

type Probe = keyof RenderInfoWindow;

/** Waits for the probe to report a drawn frame, then samples frame times. */
async function measure(page: Page, probe: Probe): Promise<Measurement> {
  await page.waitForFunction(
    (name) => {
      const v = (window as unknown as RenderInfoWindow)[name];
      const info = typeof v === "function" ? v() : v;
      return Boolean(info && info.calls > 0);
    },
    probe,
    { timeout: 60_000 }
  );
  return page.evaluate(
    async ({ name, frames }) => {
      const times: number[] = [];
      let previous = await new Promise<number>((r) => requestAnimationFrame(r));
      for (let i = 0; i < frames; i++) {
        const now = await new Promise<number>((r) => requestAnimationFrame(r));
        times.push(now - previous);
        previous = now;
      }
      times.sort((a, b) => a - b);
      const at = (q: number) =>
        times[Math.min(times.length - 1, Math.floor(q * times.length))];
      const v = (window as unknown as RenderInfoWindow)[name]!;
      const info = typeof v === "function" ? v() : v;
      return {
        calls: info.calls,
        triangles: info.triangles,
        frameMedianMs: Math.round(at(0.5) * 10) / 10,
        frameP95Ms: Math.round(at(0.95) * 10) / 10,
      };
    },
    { name: probe, frames: FRAME_SAMPLE }
  );
}

/** Records a scene's numbers for the report and fails it if over budget. */
function record(scene: string, measured: Measurement) {
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(RESULTS_DIR, `${scene}.json`),
    JSON.stringify(measured)
  );
  if (UPDATE) return;
  const budget = readBudget()[scene];
  expect(
    budget,
    `no budget for "${scene}"; run with PERF_UPDATE=1`
  ).toBeTruthy();
  expect(
    measured.calls,
    `${scene}: draw calls over budget (${budget.calls})`
  ).toBeLessThanOrEqual(Math.floor(budget.calls * (1 + TOLERANCE)));
  expect(
    measured.triangles,
    `${scene}: triangles over budget (${budget.triangles})`
  ).toBeLessThanOrEqual(Math.floor(budget.triangles * (1 + TOLERANCE)));
}

const SCENES = [
  "ship-titanic-build",
  "ship-titanic-sailing",
  "ship-titanic-iceberg-sinking",
  "ship-cruise-build",
  "plane-hangar",
  "plane-meadow-flight",
  "plane-jungle-flight",
  "plane-city-flight",
  "planet-earth-idle",
  "planet-earth-shatter",
  "shipwreck-1145pm-cinematic",
  "shipwreck-breakup-cinematic",
  "shipwreck-xray-staircase",
  "shipwreck-underwater",
  "shipwreck-walk-boat-deck",
  "shipwreck-walk-look-under",
  "shipwreck-walk-staircase",
  "shipwreck-walk-scotland-road",
  "shipwreck-lusitania-hit",
  "shipwreck-lusitania-list",
  "shipwreck-lusitania-grounded",
  "shipwreck-lusitania-wreck",
  "shipwreck-fitzgerald-storm",
  "shipwreck-fitzgerald-dive",
  "shipwreck-fitzgerald-wreck",
  "shipwreck-carpathia-hit",
  "shipwreck-carpathia-settled",
  "shipwreck-carpathia-wreck",
  "shipwreck-britannic-blast",
  "shipwreck-britannic-boats",
  "shipwreck-britannic-grounded",
  "shipwreck-concordia-salute",
  "shipwreck-concordia-drift",
  "shipwreck-concordia-aground",
  "shipwreck-walk-concordia-pool",
  "shipwreck-walk-concordia-atrium",
  "shipwreck-walk-concordia-cabin",
  "shipwreck-poseidon-party",
  "shipwreck-poseidon-wave",
  "shipwreck-poseidon-keelup",
  "shipwreck-icon",
  "shipwreck-icon-party",
  "shipwreck-wonder",
  "shipwreck-legend",
  "shipwreck-normandie-fire",
  "shipwreck-arizona-raid",
  "shipwreck-ram-hit",
  "shipwreck-empress-hit",
  "shipwreck-heritage-hit",
  "shipwreck-asphalt-hit",
  "shipwreck-doria-hit",
  "shipwreck-stockholm-hit",
  "shipwreck-doria-ile",
  "shipwreck-elizabeth-day",
  "shipwreck-elizabeth-night",
  "shipwreck-mary-gale",
  "shipwreck-mary-wave",
  "shipwreck-vasa-harbour",
  "shipwreck-vasa-gust",
  "shipwreck-winterhaven-ledge",
  "shipwreck-winterhaven-tip",
  "shipwreck-lexington-attack",
  "shipwreck-lexington-fire",
  "shipwreck-triumph",
  "shipwreck-triumph-tow",
  "shipwreck-felicity-fire",
  "shipwreck-felicity-xray",
  "shipwreck-endurance",
  "shipwreck-endurance-ice",
  "shipwreck-dive-titanic-bow",
  "shipwreck-dive-lusitania",
  "shipwreck-dive-fitzgerald",
  "wingworks-hangar",
  "wingworks-flight-island",
  "wingworks-flight-sea",
  "wingworks-flight-archipelago",
] as const;

test.afterAll(() => {
  const results: Record<string, Measurement> = {};
  for (const scene of SCENES) {
    const file = path.join(RESULTS_DIR, `${scene}.json`);
    if (fs.existsSync(file)) {
      results[scene] = JSON.parse(fs.readFileSync(file, "utf8"));
    }
  }
  if (Object.keys(results).length === 0) return;
  fs.writeFileSync(RESULTS_PATH, `${JSON.stringify(results, null, 2)}\n`);
  const rows = Object.entries(results).map(
    ([scene, m]) =>
      `${scene.padEnd(30)}${String(m.calls).padStart(8)}${String(
        m.triangles
      ).padStart(12)}${String(m.frameMedianMs).padStart(12)}${String(
        m.frameP95Ms
      ).padStart(10)}`
  );
  console.log(
    [
      `${"scene".padEnd(30)}${"calls".padStart(8)}${"triangles".padStart(12)}${"median ms".padStart(12)}${"p95 ms".padStart(10)}`,
      ...rows,
    ].join("\n")
  );
  if (UPDATE) {
    const next: Budget = {};
    for (const [scene, m] of Object.entries(results)) {
      next[scene] = { calls: m.calls, triangles: m.triangles };
    }
    fs.writeFileSync(
      BUDGET_PATH,
      `${JSON.stringify({ ...(fs.existsSync(BUDGET_PATH) ? readBudget() : {}), ...next }, null, 2)}\n`
    );
  }
});

// ── Ship Builder ──

async function openShip(
  page: Page,
  config: {
    time?: "Day" | "Night";
    template: [string, string];
    trialSeconds?: number;
  }
) {
  await page.addInitScript(
    ({ freezeTime, trialSeconds }) => {
      window.__SHIP_BUILDER_TEST__ = {
        freezeTime,
        trialSeconds,
        ao: true,
        driveObstacles: [
          { kind: "iceberg", x: 90, z: -30, radius: 8 },
          { kind: "rock", x: 70, z: 25, radius: 5 },
          { kind: "buoy", x: 55, z: -10, radius: 2 },
          { kind: "ship", x: 120, z: 10, radius: 12 },
        ],
      };
      window.localStorage.setItem(
        "ship-builder:ui:collapsed",
        JSON.stringify({ left: true, right: true })
      );
    },
    { freezeTime: FROZEN_SECONDS, trialSeconds: config.trialSeconds }
  );
  await page.goto("/ship-builder");
  await expect(page.getByRole("heading", { name: "Ship Builder" })).toBeVisible(
    { timeout: 60_000 }
  );
  await expect(page.getByTestId("ship-canvas").locator("canvas")).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole("button", { name: "New", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "New ship" });
  await dialog
    .getByRole("button", { name: new RegExp(config.template[0]) })
    .click();
  await dialog
    .getByRole("button", { name: new RegExp(config.template[1]) })
    .click();
  await expect(dialog).toHaveCount(0);
  await page
    .getByRole("button", { name: config.time ?? "Day", exact: true })
    .click();
  await page.getByRole("button", { name: "Calm sea" }).click();
  await modelsLoaded(page);
  await batchSettled(page);
}

/**
 * Waits for the ship's static batch to be built: it follows the last model
 * load by a quiet period, so the draw calls fall and then hold still.
 */
async function batchSettled(page: Page) {
  let previous = -1;
  await expect
    .poll(
      async () => {
        await page.waitForTimeout(900);
        const calls = await page.evaluate(
          () => window.__shipBuilderRenderInfo?.().calls ?? -1
        );
        const steady = calls > 0 && calls === previous;
        previous = calls;
        return steady;
      },
      { timeout: 60_000 }
    )
    .toBe(true);
}

/** Waits until no glb is still drawing its stand-in. */
async function modelsLoaded(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          await new Promise((r) => requestAnimationFrame(() => r(null)));
          await new Promise((r) => requestAnimationFrame(() => r(null)));
          const status = window.__shipBuilderModels?.();
          return status
            ? { pending: status.pending, failed: status.failed }
            : null;
        }),
      { timeout: 60_000 }
    )
    .toEqual({ pending: 0, failed: 0 });
}

const TITANIC: [string, string] = ["Ocean liner", "RMS Titanic"];

test.describe("Ship Builder budget", () => {
  test("Titanic in build view", async ({ page }) => {
    await openShip(page, { template: TITANIC });
    const measured = await measure(page, "__shipBuilderRenderInfo");
    // A hard ceiling, apart from the budget: it fails if the static batch
    // silently stops merging (the ship was about 1,700 calls unbatched).
    expect(
      measured.calls,
      "Titanic build view should stay batched"
    ).toBeLessThan(400);
    record("ship-titanic-build", measured);
  });

  test("Titanic sailing, chase camera", async ({ page }) => {
    await openShip(page, { template: TITANIC });
    await page.getByRole("button", { name: "Drive" }).click();
    const picker = page.getByRole("dialog", { name: "Set sail" });
    await picker.getByRole("button", { name: "Set sail" }).click();
    await expect(picker).toHaveCount(0);
    await page
      .getByRole("group", { name: "Camera view" })
      .getByRole("button", { name: "Chase" })
      .click();
    await modelsLoaded(page);
    await batchSettled(page);
    record(
      "ship-titanic-sailing",
      await measure(page, "__shipBuilderRenderInfo")
    );
  });

  test("Titanic mid-sinking in the iceberg trial", async ({ page }) => {
    await openShip(page, {
      time: "Night",
      template: TITANIC,
      trialSeconds: SINKING_SECONDS,
    });
    await page.getByRole("button", { name: "Boom!" }).click();
    await page.getByRole("menuitem", { name: "Iceberg" }).click();
    await expect(page.getByText("Tap where the iceberg hits")).toBeVisible();
    const box = await page.getByTestId("ship-canvas").boundingBox();
    if (!box) throw new Error("no canvas box");
    // The camera glides to the side view first, so keep tapping until it takes.
    await expect(async () => {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.58);
      const status = await page.evaluate(
        () => window.__shipBuilderStore!.getState().trial.status
      );
      expect(status).toBe("running");
    }).toPass({ timeout: 30_000 });
    await modelsLoaded(page);
    await batchSettled(page);
    record(
      "ship-titanic-iceberg-sinking",
      await measure(page, "__shipBuilderRenderInfo")
    );
  });

  test("cruise ship in build view", async ({ page }) => {
    await openShip(page, { template: ["Cruise ship", "Wonder of the Seas"] });
    record("ship-cruise-build", await measure(page, "__shipBuilderRenderInfo"));
  });
});

// ── Plane Builder ──

async function openPlane(page: Page, holdFlightSeconds?: number) {
  if (holdFlightSeconds !== undefined) {
    await page.addInitScript((seconds) => {
      window.__PLANE_BUILDER_TEST__ = { holdFlightSeconds: seconds };
    }, holdFlightSeconds);
  }
  await page.goto("/plane-builder");
  await expect(
    page.getByRole("heading", { name: "Plane Builder" })
  ).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => Boolean(window.__planeBuilderStore));
}

/** Unlocks every world and maxes the plane there, so the scene is the fullest. */
async function seedMaxed(page: Page, tier: number) {
  await page.evaluate((maxTier) => {
    const store = window.__planeBuilderStore!.getState();
    const progress: Progress = store.progress;
    const levels = Object.fromEntries(
      Object.entries(progress.levels).map(([id, level]) => [
        id,
        {
          ...level,
          tiers: Object.fromEntries(
            Object.keys(level.tiers).map((track) => [track, maxTier])
          ),
        },
      ])
    ) as Progress["levels"];
    store.hydrate({
      ...progress,
      levels,
      unlocked: Object.keys(levels) as Progress["unlocked"],
    });
  }, tier);
}

async function planeModelsLoaded(page: Page) {
  await page.waitForFunction(() => {
    const status = window.__shipBuilderModels?.();
    return !status || status.pending === 0;
  });
}

test.describe("Plane Builder budget", () => {
  // Stops the hangar turntable, so the hangar frame is the same every run.
  test.use({ reducedMotion: "reduce" });

  test("hangar with a maxed plane", async ({ page }) => {
    await openPlane(page);
    await seedMaxed(page, MAX_TIER);
    await page.getByRole("button", { name: "Play Backyard Meadow" }).click();
    await expect(page.getByRole("region", { name: "Hangar" })).toBeVisible();
    // The turntable's models mount a beat after the screen does.
    await page.waitForTimeout(3000);
    await planeModelsLoaded(page);
    record("plane-hangar", await measure(page, "__planeBuilderRenderInfo"));
  });

  for (const [scene, level] of [
    ["plane-meadow-flight", "meadow"],
    ["plane-jungle-flight", "jungle"],
    ["plane-city-flight", "city"],
  ] as const) {
    test(`${level} mid-flight`, async ({ page }) => {
      await openPlane(page, HOLD_FLIGHT_SECONDS);
      await seedMaxed(page, 2);
      await page.evaluate((id) => {
        const store = window.__planeBuilderStore!.getState();
        store.openLevel(id);
        store.beginFlight({ pitch: 0.35, yaw: 0, power: 0.9 });
      }, level);
      await expect(
        page.getByRole("progressbar", { name: "Fuel" })
      ).toBeVisible();
      // The chase camera eases toward the held plane; give it time to settle.
      await page.waitForTimeout(4000);
      await planeModelsLoaded(page);
      record(scene, await measure(page, "__planeBuilderRenderInfo"));
    });
  }
});

// ── Wingworks ──

async function openWingworks(page: Page) {
  await page.goto("/wingworks");
  await page.waitForFunction(() => Boolean(window.__wingworks), null, {
    timeout: 120_000,
  });
  await page.getByRole("button", { name: "Fly" }).waitFor({ timeout: 60_000 });
  await page.evaluate(() => {
    (window as unknown as RenderInfoWindow).__wingworksRenderInfo = () => {
      const w = window.__wingworks!;
      return (w.flight ?? w).renderInfo() ?? { calls: 0, triangles: 0 };
    };
  });
}

/** Opens the flight and holds the plane at a point (see scripts/wingworks-shots.mjs). */
async function holdWingworks(
  page: Page,
  at: { x: number; y: number; z: number; heading: number }
) {
  await page.evaluate(() => window.__wingworks!.fly());
  await page.waitForFunction(() => Boolean(window.__wingworks?.flight), null, {
    timeout: 60_000,
  });
  await page.evaluate(
    (a) => window.__wingworks!.flight!.place({ ...a, hold: true }),
    at
  );
  // The chase camera eases toward the held plane; give it time to settle.
  await page.waitForTimeout(4500);
}

test.describe("Wingworks budget", () => {
  test.use({ reducedMotion: "reduce" });

  test("hangar with the starter plane", async ({ page }) => {
    await openWingworks(page);
    await page.waitForTimeout(3000);
    record("wingworks-hangar", await measure(page, "__wingworksRenderInfo"));
  });

  test("flight over the island", async ({ page }) => {
    await openWingworks(page);
    await holdWingworks(page, { x: 0, y: 250, z: 900, heading: -Math.PI / 2 });
    record(
      "wingworks-flight-island",
      await measure(page, "__wingworksRenderInfo")
    );
  });

  test("flight over the sea toward the sun", async ({ page }) => {
    await openWingworks(page);
    await holdWingworks(page, {
      // North of the island, heading toward the sun (SUN in
      // components/wingworks/look/goldenHour.ts): open sea ahead.
      x: 300,
      y: 120,
      z: -1300,
      heading: Math.atan2(-0.82, 0.45),
    });
    record(
      "wingworks-flight-sea",
      await measure(page, "__wingworksRenderInfo")
    );
  });

  test("flight high over home toward Palm Key and Ridge Island", async ({
    page,
  }) => {
    await openWingworks(page);
    // Over home's south shore, high, heading north: Ridge Island ahead
    // left, Palm Key ahead right, home below (lib/wingworks/world).
    await holdWingworks(page, { x: 0, y: 600, z: 700, heading: -1.42 });
    record(
      "wingworks-flight-archipelago",
      await measure(page, "__wingworksRenderInfo")
    );
  });
});

// ── Planet Smasher ──

async function openPlanet(page: Page) {
  await page.goto("/planet-smasher");
  await expect(page.getByTestId("planet-canvas")).toBeVisible({
    timeout: 60_000,
  });
  await page.waitForFunction(() => Boolean(window.__planetSmasher), null, {
    timeout: 60_000,
  });
}

test.describe("Planet Smasher budget", () => {
  // Stops the auto-rotate and the fades, so the frame is the same every run.
  test.use({ reducedMotion: "reduce" });

  test("earth at rest", async ({ page }) => {
    await openPlanet(page);
    await page.waitForTimeout(3000);
    record(
      "planet-earth-idle",
      await measure(page, "__planetSmasherRenderInfo")
    );
  });

  test("earth shattering", async ({ page }) => {
    await openPlanet(page);
    await page.evaluate(() => window.__planetSmasher!.forceEnding("shatter"));
    await page.waitForTimeout(1200);
    record(
      "planet-earth-shatter",
      await measure(page, "__planetSmasherRenderInfo")
    );
  });
});

// ── Shipwreck ──

test.describe("Shipwreck budget", () => {
  // The whole night is computed first (software WebGL runs slowly).
  test.setTimeout(420_000);

  test("the night at the top tier: 11:45 PM, the breakup, X-ray, under water, walking", async ({
    page,
  }) => {
    // The night scene alone at the high tier (frame-rate monitor off).
    await page.goto("/shipwreck?scene&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (setup: () => void, settleMs = 2500) => {
      await page.evaluate(setup);
      await page.waitForTimeout(settleMs);
      return measure(page, "__shipwreckRenderInfo");
    };

    record(
      "shipwreck-1145pm-cinematic",
      await at(() => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(5 * 60); // 11:45 PM
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-breakup-cinematic",
      await at(() => {
        const h = window.__shipwreck!;
        const e = h.getEvents!().find((x) => x.kind === "breakup")!;
        h.seek!(e.t + 2);
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-xray-staircase",
      await at(() => {
        const h = window.__shipwreck!;
        h.seek!(3 * 3600 - 25 * 60); // 2:15 AM (2 h 35 min after 11:40 PM)
        h.setXray!(true);
        h.flyToPlace!("grand-staircase");
      }, 3500)
    );
    record(
      "shipwreck-underwater",
      await at(() => {
        const h = window.__shipwreck!;
        h.flyToPlace!(null);
        h.setXray!(false);
        const e = h.getEvents!().find((x) => x.kind === "stern-under")!;
        h.seek!(e.t + 90);
        h.setCamera!("underwater");
      })
    );
    record(
      "shipwreck-walk-boat-deck",
      await at(() => {
        const h = window.__shipwreck!;
        h.seek!(2 * 3600 - 10 * 60); // 1:30 AM (1 h 50 min after 11:40 PM)
        h.startWalk!();
        // Abreast the funnels, looking aft (the spawn faces a door, 1.16).
        h.placeWalk!("boat-deck", 10, -10, Math.PI);
      })
    );
    // Inside (1.15): the Grand Staircase's top foyer under its dome, and
    // Scotland Road, both at 1:30 AM.
    record(
      "shipwreck-walk-staircase",
      await at(() => {
        const h = window.__shipwreck!;
        h.seek!(2 * 3600 - 10 * 60);
        h.startWalk!();
        h.placeWalk!("gs-boat", 34, 4, 0);
      })
    );
    record(
      "shipwreck-walk-scotland-road",
      await at(() => {
        const h = window.__shipwreck!;
        h.placeWalk!("scotland-road", 20, 4.3, 0);
      })
    );
    // In the water 10 s before her stern goes under, looking under: she is
    // in view, going down. (After it the way down is shown 6x faster: 20 s
    // later she is 1.6 km down and out of sight.)
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      const e = h.getEvents!().find((x) => x.kind === "stern-under")!;
      h.seek!(e.t - 10);
    });
    await page.waitForFunction(
      () => window.__shipwreck?.getWalk?.()?.phase === "water",
      null,
      { timeout: 20_000 }
    );
    record(
      "shipwreck-walk-look-under",
      await at(() => window.__shipwreck!.setLookUnder!(true))
    );
    // The spec's ceiling at the top tier, apart from the budget.
    for (const scene of SCENES.filter(
      (s) =>
        s.startsWith("shipwreck-") &&
        !s.startsWith("shipwreck-lusitania") &&
        !s.startsWith("shipwreck-fitzgerald") &&
        !s.startsWith("shipwreck-carpathia") &&
        !s.startsWith("shipwreck-britannic") &&
        !s.startsWith("shipwreck-concordia") &&
        !s.startsWith("shipwreck-walk-concordia") &&
        !s.startsWith("shipwreck-poseidon") &&
        !s.startsWith("shipwreck-icon") &&
        !s.startsWith("shipwreck-wonder") &&
        !s.startsWith("shipwreck-legend") &&
        !s.startsWith("shipwreck-normandie") &&
        !s.startsWith("shipwreck-arizona") &&
        !s.startsWith("shipwreck-ram") &&
        !s.startsWith("shipwreck-empress") &&
        !s.startsWith("shipwreck-heritage") &&
        !s.startsWith("shipwreck-asphalt") &&
        !s.startsWith("shipwreck-doria") &&
        !s.startsWith("shipwreck-stockholm") &&
        !s.startsWith("shipwreck-elizabeth") &&
        !s.startsWith("shipwreck-mary") &&
        !s.startsWith("shipwreck-vasa") &&
        !s.startsWith("shipwreck-winterhaven") &&
        !s.startsWith("shipwreck-lexington") &&
        !s.startsWith("shipwreck-triumph") &&
        !s.startsWith("shipwreck-felicity") &&
        !s.startsWith("shipwreck-endurance") &&
        !s.startsWith("shipwreck-dive")
    )) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the Lusitania", () => {
  test.setTimeout(420_000);

  test("her afternoon at the top tier: the hit, the list, the bow on the floor, the wreck", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=lusitania&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (setup: () => void, settleMs = 2500) => {
      await page.evaluate(setup);
      await page.waitForTimeout(settleMs);
      return measure(page, "__shipwreckRenderInfo");
    };
    record(
      "shipwreck-lusitania-hit",
      await at(() => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(2); // the column of water at 2:10 PM
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-lusitania-list",
      await at(() => {
        const h = window.__shipwreck!;
        h.seek!(10 * 60); // 2:20 PM: the list, the boats
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-lusitania-grounded",
      await at(() => {
        const h = window.__shipwreck!;
        const e = h.getEvents!().find((x) => x.kind === "bow-lands")!;
        h.seek!(e.t + 10); // the bow on the floor, the stern in the air
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-lusitania-wreck",
      await at(() => {
        const h = window.__shipwreck!;
        const e = h.getEvents!().find((x) => x.kind === "stern-under")!;
        h.seek!(e.t + 90); // on her starboard side, 93 m down
        h.setCamera!("underwater");
      })
    );
    for (const scene of SCENES.filter((s) =>
      s.startsWith("shipwreck-lusitania")
    )) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the Fitzgerald", () => {
  test.setTimeout(420_000);

  test("her storm at the top tier: 5:30 PM on deck, the dive, the wreck", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=fitzgerald&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (setup: () => void, settleMs = 2500) => {
      await page.evaluate(setup);
      await page.waitForTimeout(settleMs);
      return measure(page, "__shipwreckRenderInfo");
    };
    record(
      "shipwreck-fitzgerald-storm",
      await at(() => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(2 * 3600); // 5:30 PM: night, on her deck in the storm
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-fitzgerald-dive",
      await at(() => {
        const h = window.__shipwreck!;
        const e = h.getEvents!().find((x) => x.kind === "bow-under")!;
        h.seek!(e.t + 20); // about 7:13 PM: her bow going down
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-fitzgerald-wreck",
      await at(() => {
        const h = window.__shipwreck!;
        const e = h.getEvents!().find((x) => x.kind === "stern-lands")!;
        h.seek!(e.t + 30); // both parts on the floor, 162 m down
        h.setCamera!("underwater");
      })
    );
    for (const scene of SCENES.filter((s) =>
      s.startsWith("shipwreck-fitzgerald")
    )) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the Carpathia", () => {
  test.setTimeout(420_000);

  test("her morning at the top tier: the first hit, 10:00 AM settled, the wreck", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=carpathia&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (setup: () => void, settleMs = 2500) => {
      await page.evaluate(setup);
      await page.waitForTimeout(settleMs);
      return measure(page, "__shipwreckRenderInfo");
    };
    record(
      "shipwreck-carpathia-hit",
      await at(() => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(2); // the first column of water at 9:15 AM
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-carpathia-settled",
      await at(() => {
        const h = window.__shipwreck!;
        h.seek!(45 * 60); // 10:00 AM: settled by the head, her boats away
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-carpathia-wreck",
      await at(() => {
        const h = window.__shipwreck!;
        const e = h.getEvents!().find((x) => x.kind === "stern-lands")!;
        h.seek!(e.t + 30); // upright on the floor, 150 m down
        h.setCamera!("underwater");
      })
    );
    for (const scene of SCENES.filter((s) =>
      s.startsWith("shipwreck-carpathia")
    )) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the Britannic", () => {
  test.setTimeout(420_000);

  test("her morning at the top tier: the mine, 8:40 with her boats out, the bow on the floor", async ({
    page,
  }) => {
    // Her hospital paint (the default livery).
    await page.goto("/shipwreck?scene&ship=britannic&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (setup: () => void, settleMs = 2500) => {
      await page.evaluate(setup);
      await page.waitForTimeout(settleMs);
      return measure(page, "__shipwreckRenderInfo");
    };
    record(
      "shipwreck-britannic-blast",
      await at(() => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(2); // the mine's column at 8:12 AM
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-britannic-boats",
      await at(() => {
        const h = window.__shipwreck!;
        h.seek!(28 * 60); // 8:40 AM: down by the head, her boats away
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-britannic-grounded",
      await at(() => {
        const h = window.__shipwreck!;
        const e = h.getEvents!().find((x) => x.kind === "bow-lands")!;
        h.seek!(e.t + 10); // the bow on the floor, the stern in the air
        h.setCamera!("cinematic");
      })
    );
    for (const scene of SCENES.filter((s) =>
      s.startsWith("shipwreck-britannic")
    )) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the Costa Concordia", () => {
  test.setTimeout(420_000);

  test("walking her pool hall at the top tier, 22:00", async ({ page }) => {
    await page.goto("/shipwreck?scene&ship=concordia&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(14 * 60 + 53); // 22:00
      h.startWalk!(); // spawns in the pool hall, facing forward
    });
    await page.waitForFunction(
      () => window.__shipwreck!.getWalk!()?.area === "pool-hall"
    );
    await page.waitForTimeout(2500);
    const m = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-walk-concordia-pool", m);
    // The walk scene's target: 62 draw calls, 430k triangles.
    expect(m.calls, "draw calls").toBeLessThanOrEqual(62);
    expect(m.triangles, "triangles").toBeLessThanOrEqual(430_000);
  });

  test("inside her at the top tier: riding the glass lift through the atrium (22:00), the low lobby flooding (23:05)", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=concordia&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(14 * 60 + 53); // 22:00
      h.startWalk!();
      // In lift-a's car at deck 3, facing the atrium.
      h.placeWalk!("lift-a@3", 63.1, 2.6, 0);
    });
    await page.waitForFunction(
      () => window.__shipwreck!.getWalk!()?.area === "lift-a@3"
    );
    await page.waitForTimeout(2500);
    // Up to deck 4: counted while the car rides up through the atrium (the
    // ride is over before the frame-time sample is, so the counts are the
    // frame a moment into it).
    await page.evaluate(() => window.__shipwreck!.rideLift!("up"));
    await page.waitForFunction(
      () => window.__shipwreck!.getWalk!()?.ride === "lift-a"
    );
    const mid = await page.evaluate(async () => {
      for (let i = 0; i < 3; i += 1)
        await new Promise((r) => requestAnimationFrame(r));
      const info = (window as unknown as RenderInfoWindow)
        .__shipwreckRenderInfo!;
      return {
        calls: info.calls,
        triangles: info.triangles,
        ride: window.__shipwreck!.getWalk!()?.ride ?? null,
      };
    });
    expect(mid.ride, "counted mid-ride").toBe("lift-a");
    const atrium = {
      ...(await measure(page, "__shipwreckRenderInfo")),
      calls: mid.calls,
      triangles: mid.triangles,
    };
    record("shipwreck-walk-concordia-atrium", atrium);
    // The spec's target: 70 draw calls, 470k triangles.
    expect(atrium.calls, "atrium: draw calls").toBeLessThanOrEqual(70);
    expect(atrium.triangles, "atrium: triangles").toBeLessThanOrEqual(470_000);
    await page.waitForFunction(
      () => window.__shipwreck!.getWalk!()?.ride === null,
      null,
      { timeout: 60_000 }
    );

    // 23:05 on the real night: ten real minutes after the first boat goes
    // down (22:55), her clock running fast once she is aground.
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      const boats = h.getEvents!().filter((x) => x.kind === "boat-lowered");
      const [a, b] = boats;
      const fast = (b.realT - a.realT) / (b.t - a.t);
      h.seek!(a.t + (10 * 60) / fast);
      // The deck 1 lift lobby (the Low cabin picture), facing aft.
      h.placeWalk!("lobby-1", 59.5, -9.9, Math.PI);
    });
    await page.waitForFunction(
      () => window.__shipwreck!.getWalk!()?.area === "lobby-1"
    );
    await page.waitForTimeout(2500);
    const w = await page.evaluate(() => window.__shipwreck!.getWalk!()!);
    expect(w.inside, "still inside before the 30° close").toBe(true);
    const cabin = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-walk-concordia-cabin", cabin);
    // The spec's target: 66 draw calls, 440k triangles.
    expect(cabin.calls, "cabin: draw calls").toBeLessThanOrEqual(66);
    expect(cabin.triangles, "cabin: triangles").toBeLessThanOrEqual(440_000);
  });

  test("her night by Giglio at the top tier: lit past the island, the drift, on her side", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=concordia&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (setup: () => void, settleMs = 2500) => {
      await page.evaluate(setup);
      await page.waitForTimeout(settleMs);
      return measure(page, "__shipwreckRenderInfo");
    };
    record(
      "shipwreck-concordia-salute",
      await at(() => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(-20); // lit from end to end, passing the island
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-concordia-drift",
      await at(() => {
        const h = window.__shipwreck!;
        h.seek!(2900); // 22:33: the blackout, listing about 10°, the harbour behind
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-concordia-aground",
      await at(() => {
        const h = window.__shipwreck!;
        const e = h.getEvents!().find((x) => x.kind === "floating-steady")!;
        h.seek!(e.t + 5); // on her side at 65°, Giglio Porto's lights
        h.setCamera!("cinematic");
      })
    );
    for (const scene of SCENES.filter((s) =>
      s.startsWith("shipwreck-concordia")
    )) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the Poseidon", () => {
  test.setTimeout(420_000);

  test("her wave night at the top tier: lit on the swell, the hit and the roll, keel up", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=poseidon&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (setup: () => void, settleMs = 2500) => {
      await page.evaluate(setup);
      await page.waitForTimeout(settleMs);
      return measure(page, "__shipwreckRenderInfo");
    };
    record(
      "shipwreck-poseidon-party",
      await at(() => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(-35); // lit end to end on the swell, the wave rising behind
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-poseidon-wave",
      await at(() => {
        const h = window.__shipwreck!;
        h.seek!(2); // the crest at her, the spray sheet, the roll starting
        h.setCamera!("cinematic");
      })
    );
    record(
      "shipwreck-poseidon-keelup",
      await at(() => {
        const h = window.__shipwreck!;
        const e = h.getEvents!().find((x) => x.kind === "capsized")!;
        h.seek!(e.t + 30); // keel up, propellers in the air, air bubbling
        h.setCamera!("cinematic");
      })
    );
    for (const scene of SCENES.filter((s) =>
      s.startsWith("shipwreck-poseidon")
    )) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the Icon", () => {
  test.setTimeout(600_000);

  test("the Icon of the Seas at the top tier: the Titanic's calm night, the Poseidon's party", async ({
    page,
  }) => {
    const at = async (url: string, t: number) => {
      await page.goto(url);
      await page.waitForFunction(
        () => window.__shipwreck?.getState?.().done === true,
        null,
        { timeout: 300_000 }
      );
      await page.evaluate((t) => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(t);
        h.setCamera!("cinematic");
      }, t);
      await page.waitForTimeout(2500);
      return measure(page, "__shipwreckRenderInfo");
    };
    // Her default story: the Titanic's calm night, whose mirror draws her
    // twice, "Like the Titanic" (`&like=1`, as players see it, not her own
    // physics). The establishing shot: all of her, lit, on the sea.
    const night = await at(
      "/shipwreck?scene&ship=icon&like=1&quality=high",
      30
    );
    record("shipwreck-icon", night);
    expect(night.calls, "shipwreck-icon: draw calls").toBeLessThanOrEqual(160);
    expect(night.triangles, "shipwreck-icon: triangles").toBeLessThanOrEqual(
      450_000
    );
    // Like for like with the Poseidon's party scene (the same night, the
    // same moment and camera): within its 34 draw calls and a quarter.
    // "Like the Poseidon" (`&like=1`), as players see it.
    const party = await at(
      "/shipwreck?scene&ship=icon&wreck=poseidon&like=1&quality=high",
      -35
    );
    record("shipwreck-icon-party", party);
    expect(
      party.calls,
      "shipwreck-icon-party: within the Poseidon's party + 25%"
    ).toBeLessThanOrEqual(42);
    expect(
      party.triangles,
      "shipwreck-icon-party: triangles"
    ).toBeLessThanOrEqual(450_000);
  });
});

test.describe("Shipwreck budget: the Wonder and the Legend", () => {
  test.setTimeout(600_000);

  test("the Wonder and the Legend of the Seas at the top tier: the Titanic's calm night, like the Icon", async ({
    page,
  }) => {
    const at = async (url: string, t: number) => {
      await page.goto(url);
      await page.waitForFunction(
        () => window.__shipwreck?.getState?.().done === true,
        null,
        { timeout: 300_000 }
      );
      await page.evaluate((t) => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(t);
        h.setCamera!("cinematic");
      }, t);
      await page.waitForTimeout(2500);
      return measure(page, "__shipwreckRenderInfo");
    };
    // Each on the Titanic's calm night at the Icon's moment and camera,
    // like for like with the Icon (the Wonder's default story; the
    // Legend's is the Poseidon's party, cheaper still), "Like the
    // Titanic" (`&like=1`) as players see it: held to the Icon's own
    // budget (48 calls, 429,751 triangles), plus 2 since 1.50 for the
    // damage effects live at that moment (the holes' water and the berg's
    // spray in one points draw, and the plunge's floating wreckage).
    const SHIPS = [
      { ship: "wonder", calls: 50, triangles: 429_751 },
      { ship: "legend", calls: 50, triangles: 429_751 },
    ] as const;
    for (const { ship, calls, triangles } of SHIPS) {
      const scene = `shipwreck-${ship}`;
      const night = await at(
        `/shipwreck?scene&ship=${ship}&wreck=titanic&like=1&quality=high`,
        30
      );
      record(scene, night);
      expect(night.calls, `${scene}: draw calls`).toBeLessThanOrEqual(calls);
      expect(night.triangles, `${scene}: triangles`).toBeLessThanOrEqual(
        triangles
      );
    }
  });
});

test.describe("Shipwreck budget: the Normandie", () => {
  test.setTimeout(420_000);

  test("the fire at Pier 88 at the top tier: the fire at its height, the hoses on", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=normandie&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      h.pause!();
      // 3:53 PM: every deck forward of midships burning, the fireboats'
      // and the pier's hoses on, Manhattan behind her bow.
      h.seek!(5000);
      h.setCamera!("cinematic");
    });
    await page.waitForTimeout(2500);
    const fire = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-normandie-fire", fire);
    expect(
      fire.calls,
      "shipwreck-normandie-fire: draw calls"
    ).toBeLessThanOrEqual(160);
    expect(
      fire.triangles,
      "shipwreck-normandie-fire: triangles"
    ).toBeLessThanOrEqual(450_000);
  });
});

test.describe("Shipwreck budget: the Arizona", () => {
  test.setTimeout(420_000);

  test("the air raid at the top tier: the magazine's fireball", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=arizona&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      h.pause!();
      // 8:06:10 AM: the fireball over turret 2, the smoke tower rising,
      // the planes' last pass leaving, Ford Island behind her.
      h.seek!(670);
      h.setCamera!("orbit");
      h.flyToView!([30, 0, 50], [-190, 260, 70], true);
    });
    await page.waitForTimeout(2500);
    const raid = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-arizona-raid", raid);
    expect(
      raid.calls,
      "shipwreck-arizona-raid: draw calls"
    ).toBeLessThanOrEqual(160);
    expect(
      raid.triangles,
      "shipwreck-arizona-raid: triangles"
    ).toBeLessThanOrEqual(450_000);
  });
});

test.describe("Shipwreck budget: ram mode", () => {
  test.setTimeout(420_000);

  test("the Fitzgerald bumping into the Titanic at the top tier: the blow", async ({
    page,
  }) => {
    // Both ships on the stage: her full model (medium detail, 1.54) and
    // both sims.
    await page.goto(
      "/shipwreck?scene&ship=titanic&wreck=olympic&rammer=fitzgerald&quality=high"
    );
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(1.5); // the bow against her side, the spray
      h.setCamera!("cinematic");
    });
    await page.waitForTimeout(2500);
    const m = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-ram-hit", m);
    expect(m.calls, "shipwreck-ram-hit: draw calls").toBeLessThanOrEqual(160);
    expect(m.triangles, "shipwreck-ram-hit: triangles").toBeLessThanOrEqual(
      450_000
    );
  });
});

test.describe("Shipwreck budget: the Empress", () => {
  test.setTimeout(420_000);

  test("the Storstad's bow in her side in the fog at the top tier: the blow", async ({
    page,
  }) => {
    // Her foggy night (no sky drawn) with the Storstad's model (medium
    // detail, 1.54) at her side: the budget grows only by the Storstad
    // over a liner's scene.
    await page.goto("/shipwreck?scene&ship=empress&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(1.5); // the bow in her side, the spray
      h.setCamera!("cinematic");
    });
    await page.waitForTimeout(2500);
    const m = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-empress-hit", m);
    expect(m.calls, "shipwreck-empress-hit: draw calls").toBeLessThanOrEqual(
      160
    );
    expect(m.triangles, "shipwreck-empress-hit: triangles").toBeLessThanOrEqual(
      450_000
    );
  });
});

test.describe("Shipwreck budget: the American Heritage", () => {
  test.setTimeout(420_000);

  test("the Atlantic Asphalt's bow in her side at the wharf at the top tier: the blow", async ({
    page,
  }) => {
    // Her midday on the river: two detailed ships (the tanker as her full
    // model), the wharf, the riverfront and the bridge, the sea's
    // reflection of all of it.
    await page.goto("/shipwreck?scene&ship=heritage&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(1.5); // the tanker's bow in her side, the spray
      h.setCamera!("cinematic");
    });
    await page.waitForTimeout(2500);
    const m = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-heritage-hit", m);
    expect(m.calls, "shipwreck-heritage-hit: draw calls").toBeLessThanOrEqual(
      160
    );
    expect(
      m.triangles,
      "shipwreck-heritage-hit: triangles"
    ).toBeLessThanOrEqual(600_000);
  });

  test("the American Heritage's bow in the Atlantic Asphalt's side at the wharf at the top tier: the tanker's own story", async ({
    page,
  }) => {
    // The blow swapped (her default story): the same two detailed ships,
    // the riverboat now the rammer as her full model.
    await page.goto("/shipwreck?scene&ship=asphalt&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate(() => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(1.5); // the riverboat's bow at her side, the spray
      h.setCamera!("cinematic");
    });
    await page.waitForTimeout(2500);
    const m = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-asphalt-hit", m);
    expect(m.calls, "shipwreck-asphalt-hit: draw calls").toBeLessThanOrEqual(
      160
    );
    expect(m.triangles, "shipwreck-asphalt-hit: triangles").toBeLessThanOrEqual(
      600_000
    );
  });
});

test.describe("Shipwreck budget: the Andrea Doria", () => {
  test.setTimeout(600_000);

  const at = async (page: Page, url: string, t: number) => {
    await page.goto(url);
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate((t) => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(t);
      h.setCamera!("cinematic");
    }, t);
    await page.waitForTimeout(2500);
    return measure(page, "__shipwreckRenderInfo");
  };

  test("the Stockholm's bow in her side in the fog at the top tier: the blow, both ships in full", async ({
    page,
  }) => {
    // Her foggy night (the sky drawn, the fog over it) with the Stockholm
    // as her full model, her bow crushed in the vertex shader: like the
    // Heritage's blow, two detailed ships and the sea's reflection.
    const m = await at(page, "/shipwreck?scene&ship=doria&quality=high", 1.5);
    record("shipwreck-doria-hit", m);
    expect(m.calls, "shipwreck-doria-hit: draw calls").toBeLessThanOrEqual(160);
    expect(m.triangles, "shipwreck-doria-hit: triangles").toBeLessThanOrEqual(
      600_000
    );
  });

  test("the Doria's bow in the Stockholm's side at the top tier: the Stockholm's own story", async ({
    page,
  }) => {
    // The blow swapped (the Stockholm's default story): the Doria the
    // rammer as her full model, her own bow crushed.
    const m = await at(
      page,
      "/shipwreck?scene&ship=stockholm&quality=high",
      1.5
    );
    record("shipwreck-stockholm-hit", m);
    expect(m.calls, "shipwreck-stockholm-hit: draw calls").toBeLessThanOrEqual(
      160
    );
    expect(
      m.triangles,
      "shipwreck-stockholm-hit: triangles"
    ).toBeLessThanOrEqual(600_000);
  });

  test("the Île de France lit up off her at 2:20 AM at the top tier", async ({
    page,
  }) => {
    // Her list at 2:20 AM (shown 2000 s): her starboard boats down and
    // rowing, the Île de France standing off lit up (one mesh and one
    // points draw), the fog thinning.
    const m = await at(page, "/shipwreck?scene&ship=doria&quality=high", 2000);
    record("shipwreck-doria-ile", m);
    expect(m.calls, "shipwreck-doria-ile: draw calls").toBeLessThanOrEqual(160);
    expect(m.triangles, "shipwreck-doria-ile: triangles").toBeLessThanOrEqual(
      450_000
    );
  });
});

test.describe("Shipwreck budget: the Carnival Triumph", () => {
  test.setTimeout(600_000);

  test("the Carnival Triumph at the top tier: the Titanic's calm night like the Icon, and under tow in her own story", async ({
    page,
  }) => {
    const at = async (url: string, t: number) => {
      await page.goto(url);
      await page.waitForFunction(
        () => window.__shipwreck?.getState?.().done === true,
        null,
        { timeout: 300_000 }
      );
      await page.evaluate((t) => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(t);
        h.setCamera!("cinematic");
      }, t);
      await page.waitForTimeout(2500);
      return measure(page, "__shipwreckRenderInfo");
    };
    // Like for like with the Icon (the Titanic's calm night, the same
    // moment and camera, "Like the Titanic" as players see it): a smaller
    // ship, well under the Icon's 48 calls and 430k triangles.
    const night = await at(
      "/shipwreck?scene&ship=triumph&wreck=titanic&like=1&quality=high",
      30
    );
    record("shipwreck-triumph", night);
    // (+2 since 1.50: the damage effects, as the Wonder and the Legend.)
    expect(night.calls, "shipwreck-triumph: draw calls").toBeLessThanOrEqual(
      50
    );
    expect(night.triangles, "shipwreck-triumph: triangles").toBeLessThanOrEqual(
      430_000
    );
    // Her own story under tow: the tugs on their lines, her lights out.
    const tow = await at(
      "/shipwreck?scene&ship=triumph&quality=high",
      TRIUMPH_TIMES.towStarts + 120
    );
    record("shipwreck-triumph-tow", tow);
    expect(tow.calls, "shipwreck-triumph-tow: draw calls").toBeLessThanOrEqual(
      160
    );
    expect(
      tow.triangles,
      "shipwreck-triumph-tow: triangles"
    ).toBeLessThanOrEqual(450_000);
  });
});

test.describe("Shipwreck budget: the Felicity Ace", () => {
  test.setTimeout(600_000);

  test("the Felicity Ace at the top tier: burning end to end, and her cars in the X-ray", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=felicity&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    // The middle of her burning days: flames, smoke, hazards, words.
    await page.evaluate((t) => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(t);
      h.setCamera!("cinematic");
    }, FELICITY_TIMES.tugsArrive - 350);
    await page.waitForTimeout(2500);
    const fire = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-felicity-fire", fire);
    await page.evaluate(() => window.__shipwreck!.setXray!(true));
    await page.waitForTimeout(2500);
    const xray = await measure(page, "__shipwreckRenderInfo");
    record("shipwreck-felicity-xray", xray);
    for (const [name, m] of [
      ["shipwreck-felicity-fire", fire],
      ["shipwreck-felicity-xray", xray],
    ] as const) {
      expect(m.calls, `${name}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${name}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the Endurance", () => {
  test.setTimeout(600_000);

  test("the Endurance at the top tier: the Titanic's calm night like the Triumph, and her own month in the ice", async ({
    page,
  }) => {
    const at = async (url: string, t: number) => {
      await page.goto(url);
      await page.waitForFunction(
        () => window.__shipwreck?.getState?.().done === true,
        null,
        { timeout: 300_000 }
      );
      await page.evaluate((t) => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(t);
        h.setCamera!("cinematic");
      }, t);
      await page.waitForTimeout(2500);
      return measure(page, "__shipwreckRenderInfo");
    };
    // Like for like with the Triumph (the Titanic's calm night, the same
    // moment and camera): a small wooden ship, a fifth of the Triumph's
    // triangles; her rig is drawn in her paint and line meshes (moved on
    // the CPU), so her calls are near the Triumph's 48 (55; was 83).
    const night = await at(
      "/shipwreck?scene&ship=endurance&wreck=titanic&like=1&quality=high",
      30
    );
    record("shipwreck-endurance", night);
    expect(night.calls, "shipwreck-endurance: draw calls").toBeLessThanOrEqual(
      58
    );
    expect(
      night.triangles,
      "shipwreck-endurance: triangles"
    ).toBeLessThanOrEqual(70_000);
    // Her own story in November: the pack ice (drawn by the sea, no
    // mirror pass under it), the ridges and the ice over her bows, the
    // camp and the look-out, her ensign; the camera behind the camp (39
    // calls: no mirror pass under the ice).
    const ice = await at(
      "/shipwreck?scene&ship=endurance&quality=high",
      ENDURANCE_TIMES.oceanCamp + 100
    );
    record("shipwreck-endurance-ice", ice);
    expect(
      ice.calls,
      "shipwreck-endurance-ice: draw calls"
    ).toBeLessThanOrEqual(45);
    expect(
      ice.triangles,
      "shipwreck-endurance-ice: triangles"
    ).toBeLessThanOrEqual(100_000);
  });
});

test.describe("Shipwreck budget: the dive", () => {
  test.setTimeout(420_000);

  /**
   * Each dive scene's arrival (her real run's end, dived, the way down
   * skipped) and her own wreck's under-water scene, which the dive may
   * add to (spec "Performance": about 15 draws, under 40k triangles).
   */
  for (const [scene, ship, under] of [
    ["shipwreck-dive-titanic-bow", "titanic", "shipwreck-underwater"],
    ["shipwreck-dive-lusitania", "lusitania", "shipwreck-lusitania-wreck"],
    ["shipwreck-dive-fitzgerald", "fitzgerald", "shipwreck-fitzgerald-wreck"],
  ] as const) {
    test(`${scene}: arriving at her wreck at the top tier`, async ({
      page,
    }) => {
      await page.goto(`/shipwreck?scene&ship=${ship}&quality=high`);
      await page.waitForFunction(
        () => window.__shipwreck?.getState?.().done === true,
        null,
        { timeout: 300_000 }
      );
      await page.evaluate(() => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(h.getState!().computedT);
      });
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => window.__shipwreck!.startDive!())).toBe(
        true
      );
      await page.evaluate(() => window.__shipwreck!.skipDiveDown!());
      await page.waitForFunction(
        () => window.__shipwreck!.getDive!()?.phase === "on"
      );
      // Her rusticles, debris, life and growth are built a frame each.
      await page.waitForTimeout(2500);
      const m = await measure(page, "__shipwreckRenderInfo");
      record(scene, m);
      // The dive's ceiling: her own wreck under water plus at most 20
      // draws and 60k triangles (the Lusitania's model alone is over the
      // Titanic's view + 60k), and the night scenes' ceiling.
      const own = readBudget()[under];
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(
        own.calls + 20
      );
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(
        own.triangles + 60_000
      );
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    });
  }
});

test.describe("Shipwreck budget: the Queen Elizabeth", () => {
  test.setTimeout(420_000);

  const at = async (page: Page, t: number) => {
    await page.goto("/shipwreck?scene&ship=elizabeth&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    await page.evaluate((t) => {
      const h = window.__shipwreck!;
      h.pause!();
      h.seek!(t);
      h.setCamera!("cinematic");
    }, t);
    await page.waitForTimeout(2500);
    return measure(page, "__shipwreckRenderInfo");
  };

  test("the fire in Hong Kong harbour by day at the top tier: the fires, the fireboats both sides, the hills and the city", async ({
    page,
  }) => {
    // 2 PM (shown 1620): the fires in four places, the hoses on from both
    // sides (five fire draws), the harbour in one draw.
    const m = await at(page, 1620);
    record("shipwreck-elizabeth-day", m);
    expect(m.calls, "shipwreck-elizabeth-day: draw calls").toBeLessThanOrEqual(
      160
    );
    expect(
      m.triangles,
      "shipwreck-elizabeth-day: triangles"
    ).toBeLessThanOrEqual(450_000);
  });

  test("her fire at night at the top tier: the glow, the city's lights", async ({
    page,
  }) => {
    // 10 PM (shown 4500): the fire's height in the dark, her lean.
    const m = await at(page, 4500);
    record("shipwreck-elizabeth-night", m);
    expect(
      m.calls,
      "shipwreck-elizabeth-night: draw calls"
    ).toBeLessThanOrEqual(160);
    expect(
      m.triangles,
      "shipwreck-elizabeth-night: triangles"
    ).toBeLessThanOrEqual(450_000);
  });
});

test.describe("Shipwreck budget: the Queen Mary", () => {
  test.setTimeout(420_000);

  test("her winter gale at the top tier: the giant wave coming, then breaking on her", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=mary&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (t: number) => {
      await page.evaluate((t) => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(t);
        h.setCamera!("cinematic");
      }, t);
      await page.waitForTimeout(2500);
      return measure(page, "__shipwreckRenderInfo");
    };
    // The gale, the wall coming at her starboard side (shown -14 s).
    record("shipwreck-mary-gale", await at(-14));
    // Its crest breaking on her (about 4.7 s): the spray sheet over her.
    record("shipwreck-mary-wave", await at(6));
    for (const scene of SCENES.filter((s) => s.startsWith("shipwreck-mary"))) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the Vasa", () => {
  test.setTimeout(420_000);

  test("her afternoon in Stockholm harbour at the top tier: the salute, then the second gust", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=vasa&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (t: number) => {
      await page.evaluate((t) => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(t);
        h.setCamera!("cinematic");
      }, t);
      await page.waitForTimeout(2500);
      return measure(page, "__shipwreckRenderInfo");
    };
    // Under sail, the salute's smoke, the town and the castle behind her.
    record("shipwreck-vasa-harbour", await at(-55));
    // The second gust's dark water on her, Södermalm's bluffs beyond.
    record("shipwreck-vasa-gust", await at(97));
    for (const scene of SCENES.filter((s) => s.startsWith("shipwreck-vasa"))) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});

test.describe("Shipwreck budget: the $1 Yacht", () => {
  test.setTimeout(420_000);

  test("her day in the quarry at the top tier: by the ledge, then tipping with her people jumping", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=winterhaven&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (t: number) => {
      await page.evaluate((t) => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(t);
        h.setCamera!("cinematic");
      }, t);
      await page.waitForTimeout(2500);
      return measure(page, "__shipwreckRenderInfo");
    };
    // Afloat by the ledge: the crane, the shed, the tree line, her people.
    record("shipwreck-winterhaven-ledge", await at(20));
    // Plunging by the stern, swimmers in the water, the motorboat waiting.
    record("shipwreck-winterhaven-tip", await at(137));
    for (const scene of SCENES.filter((s) =>
      s.startsWith("shipwreck-winterhaven")
    )) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      // She's a 17 m yacht: well under the big ships' 160 and 450,000.
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(60);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(150_000);
    }
  });
});

test.describe("Shipwreck budget: the Lexington", () => {
  test.setTimeout(420_000);

  test("her day in the Coral Sea at the top tier: the attack, then the fire", async ({
    page,
  }) => {
    await page.goto("/shipwreck?scene&ship=lexington&quality=high");
    await page.waitForFunction(
      () => window.__shipwreck?.getState?.().done === true,
      null,
      { timeout: 300_000 }
    );
    const at = async (t: number) => {
      await page.evaluate((t) => {
        const h = window.__shipwreck!;
        h.pause!();
        h.seek!(t);
        h.setCamera!("cinematic");
      }, t);
      await page.waitForTimeout(2500);
      return measure(page, "__shipwreckRenderInfo");
    };
    // The attack: the torpedo planes low, a wake running in, her escorts.
    record("shipwreck-lexington-attack", await at(30));
    // The fire at its height after her last blast: the flames along her,
    // the smoke tower and the fire's plume.
    record("shipwreck-lexington-fire", await at(3000));
    for (const scene of SCENES.filter((s) =>
      s.startsWith("shipwreck-lexington")
    )) {
      const m = JSON.parse(
        fs.readFileSync(path.join(RESULTS_DIR, `${scene}.json`), "utf8")
      ) as Measurement;
      expect(m.calls, `${scene}: draw calls`).toBeLessThanOrEqual(160);
      expect(m.triangles, `${scene}: triangles`).toBeLessThanOrEqual(450_000);
    }
  });
});
