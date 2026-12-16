import { test, expect, type Page } from "@playwright/test";

/**
 * Hardpoint's journeys, local only (untagged, so Chromium alone runs it):
 * pick a faction, train in the Proving Grounds (a drill's title card, a
 * real move, a loss with Again and What hit you, Graduation), then win a
 * ranked battle, and the star survives a reload. Then the paths a player
 * takes after that, set up through the `window.__hardpoint` hooks: a
 * first ranked battle that pays Scrap, the Workshop and a deck of your
 * own, Clearance and an Arsenal card played in battle, a season ending at
 * Warlord, and a battle on an iPad in landscape.
 */

interface Ranked {
  [key: string]: unknown;
  rank: number;
  stars: number;
}

interface DeckSlot {
  name: string;
  faction: string;
  cards: string[];
}

interface HardpointHooks {
  getSave: () => {
    career: {
      first: string | null;
      ladders: Record<string, Ranked>;
      workshop: string[];
    };
    drills: { cleared: number; skipped: boolean };
    match: { mode: string; drill?: number } | null;
    decks: DeckSlot[];
    trees: Record<string, { scrap: number; owned: string[] }>;
    seasons: {
      current: number;
      seen: number;
      marks: Record<string, number>;
    };
  };
  getState: () => {
    active: "player" | "enemy";
    winner: string | null;
    sides: {
      player: {
        power: number;
        hand: { uid: number; unit: string }[];
        board: ({ unit: string; shielded?: boolean } | null)[];
        discard: { unit: string }[];
      };
    };
  } | null;
  winBattle: () => void;
  startDrill: (index?: number, seed?: number, isCard?: boolean) => boolean;
  setDrills: (patch: { cleared?: number; skipped?: boolean }) => void;
  skipDrills: () => void;
  pickFaction: (faction: string) => void;
  setRanked: (patch: Partial<Ranked> & { bestRank?: number }) => void;
  setScrap: (faction: string, scrap: number) => void;
  startBattle: (seed: number, commander?: string, slot?: number) => boolean;
  endSeason: () => unknown;
  defeatScene: () => void;
  gloatScene: () => void;
  openTree: (faction?: string) => void;
  openRanked: () => void;
  editDeck: (slot?: number) => void;
}

type Win = { __hardpoint: HardpointHooks };

/**
 * The mechs that go in a front slot (0..2), by cost. The Mortar deploys
 * only to the back row, so it isn't here.
 */
const MECH_COST: Record<string, number> = {
  militia: 1,
  scout: 1,
  picket: 1,
  decoy: 1,
  bulwark: 2,
  strider: 2,
  spotter: 2,
  stalker: 2,
  lancer: 3,
  brawler: 3,
  shade: 3,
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

/** A new player who picked `faction` and skipped training, on the title. */
async function newPlayer(page: Page, faction: string) {
  await page.goto("/hardpoint");
  await expect.poll(() => hasHooks(page)).toBe(true);
  await page.evaluate((f) => {
    const h = (window as unknown as Win).__hardpoint;
    h.pickFaction(f);
    h.skipDrills();
  }, faction);
}

/** Reloads and waits for the hooks: the title screen, from the save. */
async function reload(page: Page) {
  await page.reload();
  await expect.poll(() => hasHooks(page)).toBe(true);
}

/** Taps each card into the open deck editor, in order. */
async function addCards(page: Page, cards: readonly string[]) {
  for (const id of cards) await page.getByTestId(`hp-pool-${id}`).click();
}

/** No sideways scroll on the page. */
const scrollsSideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );

/**
 * Your turn, by tapping (or clicking): a mech you can pay for into an
 * empty `slot`, then END TURN. A hand with none just ends the turn and
 * tries again next turn (power grows by one a turn).
 */
async function deployAndEndTurn(page: Page, slot: number, isTap = false) {
  const press = (id: string) =>
    isTap
      ? page.getByTestId(id).first().tap()
      : page.getByTestId(id).first().click();
  for (let turn = 0; turn < 4; turn += 1) {
    await waitForPlayerTurn(page);
    const state = await battleState(page);
    const card = state?.sides.player.hand.find(
      (c) => (MECH_COST[c.unit] ?? 99) <= state.sides.player.power
    );
    if (card) {
      await press(`hp-hand-${card.unit}`);
      await press(`hp-slot-player-${slot}`);
      await expect
        .poll(async () => (await battleState(page))?.sides.player.board[slot])
        .not.toBeNull();
      await press("hp-end-turn");
      await waitForPlayerTurn(page);
      return;
    }
    await press("hp-end-turn");
  }
  throw new Error("No mech to deploy in four turns");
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
  // The path onto the ladder (0.25.0), Ranks' card over it.
  await expect(page.getByTestId("hp-path")).toHaveAttribute(
    "data-at",
    "rank-0"
  );
  await page.getByTestId("hp-unlock-done").click();

  // A ranked win: a star, kept across a reload.
  await page.getByTestId("hp-path-next").click();
  await page.getByTestId("hp-entrance").click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await page.evaluate(() => (window as unknown as Win).__hardpoint.winBattle());
  await expect(page.getByTestId("hp-path")).toBeVisible();
  const after = (await save(page)).career.ladders.brass;
  expect(after.stars).toBeGreaterThan(0);
  await page.getByTestId("hp-path-back").click();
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

test("first ranked battle: deploy, fight to the end, Scrap paid", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/hardpoint");
  await expect.poll(() => hasHooks(page)).toBe(true);

  // The pick and Skip training, tapped as a player would.
  await page.getByTestId("hp-pick-rattlers").click();
  await page.getByTestId("hp-pick-confirm").click();
  await page.getByTestId("hp-drills-skip").click();
  await page.getByTestId("hp-confirm").click();
  await page.getByTestId("hp-quick").click();

  // Ranked: the opponent's entrance, then the first battle's How to play.
  await page.getByTestId("hp-ranked-open").click();
  await page.getByTestId("hp-rank-fight").click();
  await page.getByTestId("hp-entrance-go").click();
  await page.getByTestId("hp-howto-close").click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  expect((await save(page)).match).toMatchObject({ mode: "ranked" });

  // A real turn: a mech into an empty slot, then END TURN.
  await deployAndEndTurn(page, 0);

  // Their Walker falls: the defeat scene, the end card, the result.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.defeatScene()
  );
  await expect(page.getByTestId("hp-defeat")).toBeVisible();
  await expect(page.getByTestId("hp-end-done")).toBeVisible({
    timeout: 15_000,
  });
  await page.getByTestId("hp-end-done").click();
  await expect(page.getByTestId("hp-path")).toBeVisible();
  await expect(page.getByTestId("hp-scrap-tally")).toContainText("+3 Scrap");
  const after = await save(page);
  expect(after.trees.rattlers.scrap).toBe(3);
  expect(after.career.ladders.rattlers.stars).toBe(1);
  expect(after.match).toBeNull();
  await page.getByTestId("hp-path-back").click();
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.openRanked()
  );
  await expect(page.getByTestId("hp-rank-tree")).toContainText("3");
  expect(errors).toEqual([]);
});

test("buy the Workshop, build a deck, and it survives a reload", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await newPlayer(page, "quiet");
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.setScrap("quiet", 3)
  );
  await reload(page);

  // Ranked, its faction tree, the Workshop.
  await page.getByTestId("hp-ranked-open").click();
  await page.getByTestId("hp-rank-tree").click();
  await page.getByTestId("hp-tree-buy-workshop").click();
  await expect(page.getByTestId("hp-buy-dialog")).toBeVisible();
  await page.getByTestId("hp-buy-confirm").click();
  await expect(page.getByTestId("hp-tree-workshop")).toHaveAttribute(
    "data-owned",
    "true"
  );
  expect((await save(page)).trees.quiet.scrap).toBe(0);

  // Back out to the title, then Decks and the first slot.
  await page.getByTestId("hp-back").click();
  await page.getByTestId("hp-back").click();
  await page.getByTestId("hp-decks-open").click();
  await page.getByTestId("hp-deck-slot-0").click();
  await expect(page.getByTestId("hp-deck-editor")).toBeVisible();

  // 20 cards, 2 of each at most, at most 6 tier 2 (Clearance 1's cap).
  await addCards(page, [
    "emp",
    "emp",
    "decoy",
    "decoy",
    "stalker",
    "stalker",
    "shade",
    "shade",
    "flare",
    "flare",
    "militia",
    "militia",
    "fieldRepair",
    "fieldRepair",
    "brawler",
    "brawler",
    "knife",
    "knife",
    "sleeper",
    "sleeper",
  ]);
  await expect(page.getByTestId("hp-deck-count")).toHaveText("20/20");
  await expect(page.getByTestId("hp-deck-problems")).toHaveText(
    "Ready to battle."
  );
  await page.getByTestId("hp-deck-name").fill("Night Shift");
  await page.getByTestId("hp-deck-save").click();
  await expect(page.getByTestId("hp-decks")).toBeVisible();

  // After a reload it's still there, ready, and Ranked offers it.
  await reload(page);
  const deck = (await save(page)).decks[0];
  expect(deck).toMatchObject({ name: "Night Shift", faction: "quiet" });
  expect(deck.cards).toHaveLength(15);
  await page.getByTestId("hp-ranked-open").click();
  await expect(page.getByTestId("hp-setup-deck-0")).toContainText(
    "Night Shift"
  );
  await expect(page.getByTestId("hp-setup-deck-0")).toBeEnabled();
  expect(errors).toEqual([]);
});

test("Clearance 2 and an Arsenal card: in the pool, in a deck, in battle", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await newPlayer(page, "brass");
  // A Sergeant (the first Arsenal card's rank) with Scrap to spend.
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.setRanked({ rank: 3, bestRank: 3, stars: 0 });
    h.setScrap("brass", 73);
  });
  await reload(page);
  await page.getByTestId("hp-ranked-open").click();
  await page.getByTestId("hp-rank-tree").click();
  for (const buy of [
    "hp-tree-buy-workshop",
    "hp-tree-buy-clearance",
    "hp-buy-holdTheLine",
  ]) {
    await page.getByTestId(buy).click();
    await page.getByTestId("hp-buy-confirm").click();
    await expect(page.getByTestId("hp-buy-dialog")).toHaveCount(0);
  }
  const tree = (await save(page)).trees.brass;
  expect(tree.owned).toEqual(
    expect.arrayContaining(["clearance-2", "holdTheLine"])
  );
  expect(tree.scrap).toBe(0);

  // The deck builder: Hold the Line in the pool, and 4 tier 2 cards fit.
  await page.evaluate(() => (window as unknown as Win).__hardpoint.editDeck(0));
  await expect(page.getByTestId("hp-pool-holdTheLine")).toBeEnabled();
  await addCards(page, [
    "holdTheLine",
    "holdTheLine",
    "bulwark",
    "bulwark",
    "mortar",
    "mortar",
    "artillery",
    "artillery",
    "brawler",
    "brawler",
    "militia",
    "militia",
    "fieldRepair",
    "fieldRepair",
    "flare",
  ]);
  await expect(page.getByTestId("hp-deck-problems")).toHaveText(
    "Ready to battle."
  );
  await page.getByTestId("hp-deck-save").click();
  expect((await save(page)).decks[0].cards).toContain("holdTheLine");

  // A battle with that deck where it's in the opening hand, beside a mech.
  const seed = await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    for (let s = 1; s < 200; s += 1) {
      h.startBattle(s, "brix", 0);
      const now = h.getState();
      const hand = now?.sides.player.hand.map((c) => c.unit) ?? [];
      if (
        now?.active === "player" &&
        hand.includes("holdTheLine") &&
        hand.includes("militia")
      ) {
        return s;
      }
    }
    return 0;
  });
  expect(seed).toBeGreaterThan(0);
  const howTo = page.getByTestId("hp-howto-close");
  if (await howTo.isVisible()) await howTo.click();

  // A Militia up front, then Hold the Line on it: it is shielded.
  await page.getByTestId("hp-hand-militia").first().click();
  await page.getByTestId("hp-slot-player-0").click();
  await page.getByTestId("hp-hand-holdTheLine").first().click();
  await expect(page.getByTestId("hp-info")).toContainText("Hold the Line");
  await page.getByTestId("hp-slot-player-0").click();
  await expect
    .poll(async () => (await battleState(page))?.sides.player.discard)
    .toEqual([expect.objectContaining({ unit: "holdTheLine" })]);
  const board = (await battleState(page))?.sides.player.board;
  expect(board?.[0]).toMatchObject({ unit: "militia", shielded: true });
  expect(errors).toEqual([]);
});

test("a season ends at Warlord: the scene once, the mark, the Hall", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await newPlayer(page, "overwatch");
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.setRanked({
      rank: 9,
      bestRank: 9,
      stars: 0,
    })
  );
  await reload(page);
  await page.evaluate(() => (window as unknown as Win).__hardpoint.endSeason());

  // The season-end scene, with the mark earned.
  await expect(page.getByTestId("hp-season-end")).toBeVisible();
  await expect(page.getByTestId("hp-season-end-mark-overwatch")).toBeVisible();
  await page.getByTestId("hp-season-end-continue").click();
  await expect(page.getByTestId("hp-season-end")).toHaveCount(0);
  expect((await save(page)).seasons).toMatchObject({
    current: 2,
    seen: 1,
    marks: { overwatch: 1 },
  });

  // The mark rides on the Ranked button and the rank card.
  await expect(
    page.getByTestId("hp-ranked-open").getByTestId("hp-prestige-mark")
  ).toBeVisible();
  await page.getByTestId("hp-ranked-open").click();
  await expect(
    page.getByTestId("hp-rank-card").getByTestId("hp-prestige-mark")
  ).toBeVisible();

  // The Hall lists season 1 at Warlord, and the mark.
  await page.getByTestId("hp-rank-season").click();
  await expect(page.getByTestId("hp-hall-season-1")).toContainText("Warlord");
  await expect(page.getByTestId("hp-hall-marks-overwatch")).toContainText(
    "Overwatch"
  );
  await page.getByTestId("hp-hall-back").click();

  // Seen once: a reload doesn't show it again.
  await reload(page);
  await expect(page.getByTestId("hp-ranked-open")).toBeVisible();
  await expect(page.getByTestId("hp-season-end")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("give up a battle from inside it: a ranked loss, no Scrap; a drill counts nowhere", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await newPlayer(page, "rattlers");
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.setRanked({ stars: 2 })
  );
  await reload(page);

  // Ranked: the entrance, then the first battle's guide.
  await page.getByTestId("hp-ranked-open").click();
  await page.getByTestId("hp-rank-fight").click();
  await page.getByTestId("hp-entrance-go").click();
  await page.getByTestId("hp-howto-close").click();
  await waitForPlayerTurn(page);

  // Pause holds Give up; Keep fighting goes back to the board.
  await page.getByTestId("hp-pause").click();
  await page.getByTestId("hp-give-up").click();
  await expect(page.getByRole("alertdialog")).toContainText("pays no Scrap");
  await page.getByRole("button", { name: "Keep fighting" }).click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  expect((await save(page)).match).toMatchObject({ mode: "ranked" });

  // Give up for real: a loss on the ladder, 0 Scrap, the battle cleared.
  await page.getByTestId("hp-pause").click();
  await page.getByTestId("hp-give-up").click();
  await page.getByTestId("hp-confirm").click();
  await expect(page.getByTestId("hp-path")).toBeVisible();
  await expect(page.getByTestId("hp-scrap-tally")).toHaveAttribute(
    "data-gained",
    "0"
  );
  const after = await save(page);
  expect(after.match).toBeNull();
  expect(after.career.ladders.rattlers.stars).toBe(1);
  expect(after.trees.rattlers.scrap).toBe(0);

  // A drill: back to training, nothing counted.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.startDrill(0, 1, false)
  );
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await page.getByTestId("hp-pause").click();
  await page.getByTestId("hp-give-up").click();
  await page.getByTestId("hp-confirm").click();
  await expect(page.getByTestId("hp-drills")).toBeVisible();
  const drilled = await save(page);
  expect(drilled.match).toBeNull();
  expect(drilled.career.ladders.rattlers.stars).toBe(1);
  expect(errors).toEqual([]);
});

test.describe("on an iPad in landscape", () => {
  test.use({ viewport: { width: 1366, height: 1024 }, hasTouch: true });

  test("a battle: no sideways scroll, END TURN in reach, a way out of every overlay", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await newPlayer(page, "brass");
    await reload(page);
    expect(await scrollsSideways(page)).toBe(false);

    await page.getByTestId("hp-ranked-open").click();
    expect(await scrollsSideways(page)).toBe(false);
    await page.getByTestId("hp-rank-fight").click();

    // The entrance can be skipped from the top; How to play closes.
    await expect(page.getByTestId("hp-entrance-skip")).toBeInViewport();
    await page.getByTestId("hp-entrance-go").click();
    await expect(page.getByTestId("hp-howto-close")).toBeInViewport();
    await page.getByTestId("hp-howto-close").click();

    // The board: no sideways scroll, END TURN on screen and tappable.
    await waitForPlayerTurn(page);
    expect(await scrollsSideways(page)).toBe(false);
    await expect(page.getByTestId("hp-end-turn")).toBeInViewport({
      ratio: 1,
    });

    // Pause opens How to play over the battle; it closes again.
    await page.getByTestId("hp-pause").click();
    await page.getByTestId("hp-howto-open").click();
    await expect(page.getByTestId("hp-howto-close")).toBeInViewport();
    await page.getByTestId("hp-howto-close").click();
    await expect(page.getByTestId("hp-howto")).toHaveCount(0);
    await page.getByTestId("hp-resume").click();

    // A turn by tapping, then END TURN.
    await deployAndEndTurn(page, 1, true);

    // A loss: the end card has Back at the top, and What hit you.
    await page.evaluate(() =>
      (window as unknown as Win).__hardpoint.gloatScene()
    );
    await expect(page.getByTestId("hp-end-back")).toBeInViewport({
      timeout: 15_000,
    });
    expect(await scrollsSideways(page)).toBe(false);
    await page.getByTestId("hp-end-back").click();

    // The path has Main menu under Next battle, and leads to the title.
    await expect(page.getByTestId("hp-path-back")).toBeInViewport();
    expect(await scrollsSideways(page)).toBe(false);
    await page.getByTestId("hp-path-back").click();
    await expect(page.getByTestId("hp-title")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
