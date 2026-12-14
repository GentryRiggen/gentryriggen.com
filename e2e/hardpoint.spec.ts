import { test, expect, type Page } from "@playwright/test";

/**
 * Hardpoint's core loop, local only (untagged, so Chromium alone runs it):
 * pick a deck, fight a ranked battle, deploy a card, end the turn, win
 * (through the test hooks), and the star you earned survives a reload.
 */

interface Ranked {
  rank: number;
  stars: number;
}

interface HardpointHooks {
  getSave: () => { ranked: Ranked; selectedDeck: number; match: unknown };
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
}

/**
 * The starter decks' mechs that go in any empty slot, by cost (a Mortar or
 * a Drone Bay keeps to the back row, so it is left out).
 */
const MECH_COST: Record<string, number> = {
  militia: 1,
  scout: 1,
  picket: 1,
  bulwark: 2,
  strider: 2,
  stalker: 2,
  spotter: 2,
  lancer: 3,
  brawler: 3,
  shade: 3,
};

const hooks = (page: Page) =>
  page.evaluate(() =>
    Boolean((window as unknown as { __hardpoint?: unknown }).__hardpoint)
  );

function ranked(page: Page): Promise<Ranked> {
  return page.evaluate(
    () =>
      (
        window as unknown as { __hardpoint: HardpointHooks }
      ).__hardpoint.getSave().ranked
  );
}

function battleState(page: Page) {
  return page.evaluate(() =>
    (
      window as unknown as { __hardpoint: HardpointHooks }
    ).__hardpoint.getState()
  );
}

/** Your turn again: END TURN is back. */
async function waitForPlayerTurn(page: Page) {
  await expect(page.getByTestId("hp-end-turn")).toBeEnabled({
    timeout: 20_000,
  });
}

test("pick a deck, win a ranked battle, and the star survives a reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });

  await page.goto("/hardpoint");
  await expect.poll(() => hooks(page)).toBe(true);
  const before = await ranked(page);

  // Ranked, with the second starter deck (Brass Legion) picked.
  await page.getByTestId("hp-ranked-open").click();
  await expect(page.getByTestId("hp-rank")).toBeVisible();
  await page.getByTestId("hp-setup-deck-1").click();
  await expect(page.getByTestId("hp-setup-deck-1")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await page.getByTestId("hp-rank-fight").click();

  // The commander's entrance, then the first battle's How to play.
  await page.getByTestId("hp-entrance").click();
  const howTo = page.getByTestId("hp-howto-close");
  await expect(howTo).toBeVisible();
  await howTo.click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        (
          window as unknown as { __hardpoint: HardpointHooks }
        ).__hardpoint.getSave().selectedDeck
    )
  ).toBe(1);

  // Both Walkers wear their trait; your leader stands by yours.
  await expect(page.getByTestId("hp-trait-player")).toHaveText(/Dug In/);
  await expect(page.getByTestId("hp-trait-enemy")).toHaveText(/Hot Start/);
  await expect(page.getByTestId("hp-own-leader")).toBeVisible();
  await page.getByTestId("hp-trait-enemy").click();
  await expect(page.getByTestId("hp-trait-panel-enemy")).toContainText(
    "Red Rattlers"
  );
  await page.getByTestId("hp-trait-enemy").click();
  await expect(page.getByTestId("hp-trait-panel-enemy")).toHaveCount(0);

  // Deploy a mech (ending turns until one is in hand and affordable).
  let deployed = false;
  for (let turn = 0; turn < 6 && !deployed; turn += 1) {
    await waitForPlayerTurn(page);
    const state = await battleState(page);
    const card = state?.sides.player.hand.find(
      (c) => (MECH_COST[c.unit] ?? 99) <= state.sides.player.power
    );
    const empty = state?.sides.player.board.findIndex((m) => m === null);
    if (card && empty !== undefined && empty >= 0) {
      const onBoard = state!.sides.player.board.filter(Boolean).length;
      await page.getByTestId(`hp-hand-${card.unit}`).first().click();
      const slot = page.getByTestId(`hp-slot-player-${empty}`);
      await expect(slot).toHaveClass(/hp-target/);
      await slot.click();
      await expect
        .poll(
          async () =>
            (await battleState(page))?.sides.player.board.filter(Boolean).length
        )
        .toBe(onBoard + 1);
      deployed = true;
    }
    await page.getByTestId("hp-end-turn").click();
    await expect(page.getByTestId("hp-end-turn")).toBeDisabled();
  }
  expect(deployed).toBe(true);
  await waitForPlayerTurn(page);

  // Win through the hooks: the result card shows the star.
  await page.evaluate(() =>
    (
      window as unknown as { __hardpoint: HardpointHooks }
    ).__hardpoint.winBattle()
  );
  await expect(page.getByTestId("hp-rank-result")).toBeVisible();
  const after = await ranked(page);
  expect(after.rank * 10 + after.stars).toBeGreaterThan(
    before.rank * 10 + before.stars
  );
  await page.getByTestId("hp-rank-result-done").click();

  // The save survives a reload: same rank and stars, no battle left over.
  await page.reload();
  await expect.poll(() => hooks(page)).toBe(true);
  expect(await ranked(page)).toEqual(after);
  await page.getByTestId("hp-ranked-open").click();
  await expect(page.getByTestId("hp-stars")).toHaveAccessibleName(
    `${after.stars} of 3 stars`
  );
  expect(errors).toEqual([]);
});
