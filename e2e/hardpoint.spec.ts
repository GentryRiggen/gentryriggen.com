import { test, expect, type Page } from "@playwright/test";

/**
 * Hardpoint's core loop, local only (untagged, so Chromium alone runs it):
 * pick a faction, train in the Proving Grounds (a drill's title card, a
 * real move, a loss with Again and What hit you, Graduation), then win a
 * ranked battle, and the star survives a reload. A second test skips
 * training.
 */

interface Ranked {
  [key: string]: unknown;
  rank: number;
  stars: number;
}

interface HardpointHooks {
  getSave: () => {
    career: { first: string | null; ladders: Record<string, Ranked> };
    drills: { cleared: number; skipped: boolean };
    match: { mode: string; drill?: number } | null;
  };
  getState: () => {
    active: "player" | "enemy";
    winner: string | null;
    sides: {
      player: {
        power: number;
        hand: { uid: number; unit: string }[];
        board: (unknown | null)[];
      };
    };
  } | null;
  winBattle: () => void;
  startDrill: (index?: number, seed?: number, isCard?: boolean) => boolean;
  setDrills: (patch: { cleared?: number; skipped?: boolean }) => void;
  skipDrills: () => void;
  pickFaction: (faction: string) => void;
}

type Win = { __hardpoint: HardpointHooks };

/** The cheap mechs that go in any empty slot, by cost. */
const MECH_COST: Record<string, number> = {
  militia: 1,
  scout: 1,
  picket: 1,
  bulwark: 2,
  strider: 2,
  spotter: 2,
  lancer: 3,
  brawler: 3,
};

const hasHooks = (page: Page) =>
  page.evaluate(() => Boolean((window as unknown as Partial<Win>).__hardpoint));

const save = (page: Page) =>
  page.evaluate(() => (window as unknown as Win).__hardpoint.getSave());

const battleState = (page: Page) =>
  page.evaluate(() => (window as unknown as Win).__hardpoint.getState());

/** Your turn again: END TURN is back. */
async function waitForPlayerTurn(page: Page) {
  await expect(page.getByTestId("hp-end-turn")).toBeEnabled({
    timeout: 20_000,
  });
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return errors;
}

test("pick a faction, train, graduate, and win a ranked star", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await page.goto("/hardpoint");
  await expect.poll(() => hasHooks(page)).toBe(true);

  // The pick: Brass, then straight to training.
  await expect(page.getByTestId("hp-faction-pick")).toBeVisible();
  await expect(page.getByTestId("hp-pick-home")).toBeVisible();
  await page.getByTestId("hp-pick-brass").click();
  await page.getByTestId("hp-pick-confirm").click();
  await expect(page.getByTestId("hp-drills")).toHaveAttribute("data-next", "0");

  // Drill 1's title card, then the first battle's How to play.
  await page.getByTestId("hp-drills-start").click();
  await expect(page.getByTestId("hp-drill-title")).toHaveText("Drill 1: Teeth");
  await expect(page.getByTestId("hp-entrance-back")).toBeVisible();
  await page.getByTestId("hp-entrance-go").click();
  await page.getByTestId("hp-howto-close").click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  expect((await save(page)).match).toMatchObject({ mode: "drill", drill: 0 });

  // Deploy a mech: your Walker says YOU on a phone-wide board too.
  await waitForPlayerTurn(page);
  const state = await battleState(page);
  const card = state?.sides.player.hand.find(
    (c) => (MECH_COST[c.unit] ?? 99) <= state.sides.player.power
  );
  expect(card).toBeTruthy();
  await page.getByTestId(`hp-hand-${card!.unit}`).first().click();
  await page.getByTestId("hp-slot-player-0").click();
  await expect
    .poll(async () => (await battleState(page))?.sides.player.board[0])
    .not.toBeNull();
  await page.getByTestId("hp-end-turn").click();
  await waitForPlayerTurn(page);

  // Win through the hooks: drill 2 opens.
  await page.evaluate(() => (window as unknown as Win).__hardpoint.winBattle());
  await expect(page.getByTestId("hp-drills")).toHaveAttribute("data-next", "1");
  await expect(page.getByTestId("hp-drill-0")).toHaveAttribute(
    "data-state",
    "won"
  );

  // The Wall, doing nothing: their guns win. Again, and What hit you.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.startDrill(2, 1, false)
  );
  for (let turn = 0; turn < 10; turn += 1) {
    if (await page.getByTestId("hp-end").isVisible()) break;
    const now = await battleState(page);
    if (now?.winner) break;
    if (
      now?.active === "player" &&
      (await page.getByTestId("hp-end-turn").isEnabled())
    ) {
      await page.getByTestId("hp-end-turn").click();
    }
    await page.waitForTimeout(1500);
  }
  await expect(page.getByTestId("hp-end")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("hp-end-back")).toBeVisible();
  await page.getByTestId("hp-hits-toggle").click();
  await expect(page.getByTestId("hp-hits")).toContainText(/Their \w+ hit your/);
  await page.getByTestId("hp-end-again").click();
  await expect(page.getByTestId("hp-end")).toHaveCount(0);
  expect((await save(page)).match).toMatchObject({ mode: "drill", drill: 2 });

  // Graduation: the nemesis's lieutenant, then the scene and the ladder.
  await page.evaluate(() => {
    const hooks = (window as unknown as Win).__hardpoint;
    hooks.setDrills({ cleared: 5 });
    hooks.startDrill(5, 1, false);
    hooks.winBattle();
  });
  await expect(page.getByTestId("hp-graduated")).toBeVisible();
  await expect(page.getByTestId("hp-graduated-scrap")).toContainText("+3");
  await page.getByTestId("hp-graduated-done").click();
  await expect(page.getByTestId("hp-rank")).toBeVisible();

  // A ranked win: a star, kept across a reload.
  await page.getByTestId("hp-rank-fight").click();
  await page.getByTestId("hp-entrance").click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await page.evaluate(() => (window as unknown as Win).__hardpoint.winBattle());
  await expect(page.getByTestId("hp-rank-result")).toBeVisible();
  const after = (await save(page)).career.ladders.brass;
  expect(after.stars).toBeGreaterThan(0);
  await page.getByTestId("hp-rank-result-done").click();
  await page.reload();
  await expect.poll(() => hasHooks(page)).toBe(true);
  const reloaded = await save(page);
  expect(reloaded.career.ladders.brass).toMatchObject(after);
  expect(reloaded.drills.cleared).toBe(6);
  await expect(page.getByTestId("hp-ranked-open")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a player who knows the game skips training", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/hardpoint");
  await expect.poll(() => hasHooks(page)).toBe(true);
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.pickFaction("quiet")
  );
  await page.getByTestId("hp-drills-skip").click();
  await page.getByTestId("hp-confirm").click();
  await expect(page.getByTestId("hp-ranked-open")).toContainText("Quiet");
  expect((await save(page)).drills).toEqual({ cleared: 0, skipped: true });
  expect(errors).toEqual([]);
});
