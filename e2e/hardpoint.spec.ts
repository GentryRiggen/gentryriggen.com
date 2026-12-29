import { test, expect, type Page } from "@playwright/test";

/**
 * Hardpoint's journeys, local only (untagged, so Chromium alone runs it):
 * pick a faction, play a lesson of training (its title card, a real move, a
 * loss with What hit you, the wreckage, the rematch), graduate, then win a
 * ranked battle, and the star survives a reload. Then the paths a player
 * takes after that, set up through the `window.__hardpoint` hooks: a
 * first ranked battle that pays Scrap, a deck of your own, a special card
 * bought in the deck builder and played in battle, a season ending at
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
    };
    drills: { cleared: number; skipped: boolean; stage: string };
    match: { mode: string; drill?: number; stage?: string } | null;
    decks: DeckSlot[];
    scrap: number;
    selectedDeck: number | string;
    trees: Record<string, { owned: string[] }>;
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
  loseBattle: () => void;
  startDrill: (index?: number, seed?: number, isCard?: boolean) => boolean;
  setDrills: (patch: {
    cleared?: number;
    skipped?: boolean;
    stage?: string;
  }) => void;
  skipDrills: () => void;
  setUnlocksSeen: (ids?: string[]) => void;
  pickFaction: (faction: string) => void;
  setPilot: (pilot: "her" | "him" | null) => void;
  setRanked: (patch: Partial<Ranked> & { bestRank?: number }) => void;
  setScrap: (scrap: number) => void;
  startBattle: (seed: number, commander?: string, slot?: number) => boolean;
  setBattle: (battle: unknown) => void;
  endSeason: () => unknown;
  defeatScene: () => void;
  gloatScene: () => void;
  openTree: (faction?: string) => void;
  openRanked: () => void;
  openFile: () => void;
  editDeck: (slot?: number) => void;
  startRanked: (seed?: number) => boolean;
  grantContracts: () => Contracts;
  getContracts: () => Contracts;
  setContracts: (patch: Partial<Contracts>) => void;
}

interface Contract {
  id: string;
  kind: "daily" | "weekly";
  template: string;
  faction: string | null;
  target: number;
  scrap: number;
  progress: number;
}

interface Contracts {
  daily: Contract[];
  weekly: Contract | null;
  swapDay: number;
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
  // The offer to sign in has been shown: it doesn't wait over the title.
  await page.addInitScript(() =>
    localStorage.setItem("hardpoint:invites:v1", "3")
  );
  await page.goto("/hardpoint");
  await expect.poll(() => hasHooks(page)).toBe(true);
  await page.evaluate((f) => {
    const h = (window as unknown as Win).__hardpoint;
    h.pickFaction(f);
    h.setPilot("him");
    h.skipDrills();
    // Every unlock card seen: none waits over the title.
    h.setUnlocksSeen([
      "rank",
      "scrap",
      "contracts",
      "scrapyard",
      "decks",
      "puzzles",
      "factions",
      "seasons",
    ]);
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

  // Play: who climbs in, the field, the pick (Brass), then lesson 1.
  await page.getByTestId("hp-play").click();
  await page.getByTestId("hp-pilot-pick-her").click();
  // The salt (0.69.0): Skip goes to her, waiting; Climb in lights her eye.
  await page.getByTestId("hp-field-skip").click();
  await page.getByTestId("hp-field-go").click();
  await page.getByTestId("hp-pick-brass").click();
  await page.getByTestId("hp-pick-confirm").click();
  await expect(page.getByTestId("hp-drill-title")).toContainText(
    "Lesson 1: The Rush"
  );
  await expect(page.getByTestId("hp-entrance-back")).toBeVisible();
  await page.getByTestId("hp-entrance-go").click();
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

  // Doing nothing from here, their rush wins: What hit you is open.
  for (let turn = 0; turn < 20; turn += 1) {
    if ((await battleState(page))?.winner) break;
    if (await page.getByTestId("hp-end-turn").isEnabled()) {
      await page.getByTestId("hp-end-turn").click();
    }
    await page.waitForTimeout(1500);
  }
  await page.getByTestId("hp-fall-skip").click({ timeout: 15_000 });
  await expect(page.getByTestId("hp-end")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("hp-hits")).toContainText(/Their \w+ hit your/);
  // Try that turn again: back on the board, then lost all the same.
  await page.getByTestId("hp-end-retry").click();
  await expect(page.getByTestId("hp-end")).toHaveCount(0);
  await waitForPlayerTurn(page);
  expect((await battleState(page))?.winner).toBeNull();

  // The wreckage waits through a reload; a card, then the rematch.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.loseBattle()
  );
  await expect(page.getByTestId("hp-salvage")).toBeVisible();
  await reload(page);
  await page.getByTestId("hp-play").click();
  await page.getByTestId("hp-salvage-mortar").click();
  await page.getByTestId("hp-salvage-take").click();
  await expect(page.getByTestId("hp-drill-title")).toContainText(
    "The Rush: rematch"
  );
  await page.getByTestId("hp-entrance-go").click();
  await waitForPlayerTurn(page);
  await expect(page.getByTestId("hp-hand-mortar").first()).toBeVisible();
  await page.evaluate(() => (window as unknown as Win).__hardpoint.winBattle());
  await expect(page.getByTestId("hp-path")).toHaveAttribute(
    "data-at",
    "drill-0-twist"
  );

  // Graduation: the nemesis's lieutenant, then the scene and the ladder.
  await page.evaluate(() => {
    const hooks = (window as unknown as Win).__hardpoint;
    hooks.setDrills({ cleared: 4, stage: "problem" });
    hooks.startDrill(4, 1, false);
    hooks.winBattle();
  });
  await expect(page.getByTestId("hp-graduated")).toBeVisible();
  await page.getByTestId("hp-graduated-done").click();
  // The path onto the ladder (0.25.0), Ranks' card over it.
  await expect(page.getByTestId("hp-path")).toHaveAttribute(
    "data-at",
    "rank-0"
  );
  // Your Walker stands up: that scene first.
  await page.getByTestId("hp-rebuilt-done").click();
  await page.getByTestId("hp-unlock-done").click();

  // A ranked win: a star, kept across a reload.
  await page.getByTestId("hp-path-next").click();
  await page.getByTestId("hp-entrance-go").click();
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
  expect(reloaded.drills.cleared).toBe(5);
  await expect(page.getByTestId("hp-rank-open")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a player who knows the game skips training", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/hardpoint");
  await expect.poll(() => hasHooks(page)).toBe(true);
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.pickFaction("quiet");
    h.setPilot("him");
  });
  await page.getByTestId("hp-settings-open").click();
  await page.getByTestId("hp-training-open").click();
  await page.getByTestId("hp-drills-skip").click();
  await page.getByTestId("hp-confirm").click();
  await expect(page.getByTestId("hp-rank-open")).toContainText("Recruit");
  expect((await save(page)).drills).toMatchObject({
    cleared: 0,
    skipped: true,
  });
  expect(errors).toEqual([]);
});

test("first ranked battle: deploy, fight to the end, Scrap paid", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await newPlayer(page, "rattlers");

  // Ranked: the opponent's entrance, then the board.
  await page.getByTestId("hp-play").click();
  await page.getByTestId("hp-entrance-go").click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  expect((await save(page)).match).toMatchObject({ mode: "ranked" });

  // A real turn: a mech into an empty slot, then END TURN.
  await deployAndEndTurn(page, 0);

  // Their Walker falls: the defeat scene, the end card, the result.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.defeatScene()
  );
  // The fall plays first (0.53.0), then their face (0.64.0). A tap ends
  // the fall or the face; their words take two (0.65.3): one shows them
  // whole, the next moves on.
  await expect(page.getByTestId("hp-fall")).toBeVisible({ timeout: 15_000 });
  // Painted (0.72.0): it plays once its pictures are in; a tap past the
  // guard ends it.
  await expect(page.getByTestId("hp-fall")).toHaveAttribute(
    "data-live",
    "true"
  );
  await page.waitForTimeout(400);
  await page.getByTestId("hp-fall").click({ position: { x: 40, y: 300 } });
  const defeat = page.getByTestId("hp-defeat");
  await expect(defeat).toBeVisible();
  // Tapped through: far sooner than the face, the words and the stamp
  // would get there by themselves.
  const tappedAt = Date.now();
  await expect(async () => {
    await page.waitForTimeout(260);
    await defeat.click({ position: { x: 40, y: 200 } });
    await expect(defeat).toHaveAttribute("data-beat-at", "stamp", {
      timeout: 100,
    });
  }).toPass({ timeout: 5_000 });
  expect(Date.now() - tappedAt).toBeLessThan(1_800);
  await expect(page.getByTestId("hp-defeat-stamp")).toBeVisible();
  await page.getByTestId("hp-end-done").click();
  // The first win over them brings a trophy, so it gets the path.
  await expect(page.getByTestId("hp-path")).toBeVisible();
  const after = await save(page);
  expect(after.scrap).toBe(3);
  expect(after.career.ladders.rattlers.stars).toBe(1);
  expect(after.match).toBeNull();
  expect(errors).toEqual([]);
});

test("build a deck, use it, and it survives a reload", async ({ page }) => {
  const errors = watchErrors(page);
  await newPlayer(page, "quiet");
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.setRanked({ rank: 2, bestRank: 2, stars: 0 });
  });
  await reload(page);

  await page.getByTestId("hp-decks-open").click();
  await page.getByTestId("hp-deck-slot-0").click();
  await expect(page.getByTestId("hp-deck-editor")).toBeVisible();

  // 20 cards, 2 of each at most.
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
  await expect(page.getByTestId("hp-deck-problems")).toContainText(
    "Ready to battle."
  );
  await page.getByTestId("hp-deck-name").fill("Night Shift");
  await page.getByTestId("hp-deck-save-use").click();
  await expect(page.getByTestId("hp-decks")).toBeVisible();

  // After a reload it's still there, ready, and Ranked offers it.
  await reload(page);
  const deck = (await save(page)).decks[0];
  expect(deck).toMatchObject({ name: "Night Shift", faction: "quiet" });
  expect(deck.cards).toHaveLength(20);
  expect((await save(page)).selectedDeck).toBe(0);
  await page.getByTestId("hp-rank-open").click();
  await expect(page.getByTestId("hp-rank-deck")).toContainText("Night Shift");
  expect(errors).toEqual([]);
});

test("change deck at the ranked matchup (0.82.0)", async ({ page }) => {
  const errors = watchErrors(page);
  await newPlayer(page, "brass");
  // Every faction joined, playing the Brass starter.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("hardpoint:v1") ?? "{}");
    raw.career.unlocked = ["brass", "rattlers", "quiet", "overwatch"];
    raw.selectedDeck = "brass";
    localStorage.setItem("hardpoint:v1", JSON.stringify(raw));
  });
  await reload(page);

  await page.getByTestId("hp-play").click();
  const chip = page.getByTestId("hp-entrance-deck");
  await expect(chip).toHaveAttribute("data-faction", "brass");
  await expect(chip.locator("[data-cover]")).toBeVisible();
  const seed = await page.evaluate(
    () =>
      (
        (window as unknown as Win).__hardpoint.getSave().match as unknown as {
          battle: { seed: number };
        }
      ).battle.seed
  );
  await chip.click();
  const sheet = page.getByTestId("hp-deck-sheet");
  await expect(sheet).toBeVisible();
  await sheet.getByTestId("hp-setup-deck-rattlers").click();
  await expect(sheet).toBeHidden();

  // Still the matchup, with the Rattlers' deck, on their ladder.
  await expect(chip).toHaveAttribute("data-faction", "rattlers");
  const after = await save(page);
  expect(after.selectedDeck).toBe("rattlers");
  expect(after.match).toMatchObject({ mode: "ranked", slot: "rattlers" });
  expect(
    (after.match as unknown as { battle: { seed: number } }).battle.seed
  ).toBe(seed);

  await page.getByTestId("hp-entrance-go").click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await deployAndEndTurn(page, 0);
  expect(errors).toEqual([]);
});

test("see a deck from the matchup's picker (0.84.0)", async ({ page }) => {
  const errors = watchErrors(page);
  await newPlayer(page, "brass");
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("hardpoint:v1") ?? "{}");
    raw.career.unlocked = ["brass", "rattlers", "quiet", "overwatch"];
    raw.selectedDeck = "brass";
    localStorage.setItem("hardpoint:v1", JSON.stringify(raw));
  });
  await reload(page);

  await page.getByTestId("hp-play").click();
  await page.getByTestId("hp-entrance-deck").click();
  const sheet = page.getByTestId("hp-deck-sheet");
  await sheet.getByTestId("hp-setup-deck-view-quiet").click();
  const view = page.getByTestId("hp-deck-view");
  await expect(view).toBeVisible();
  await expect(view).toHaveAttribute("data-faction", "quiet");
  await expect(page.getByTestId("hp-deck-view-size")).toHaveText("20");

  // Back: the sheet again, with the deck you had.
  await page.getByTestId("hp-deck-view-back").click();
  await expect(view).toBeHidden();
  await expect(sheet).toBeVisible();
  await expect(sheet.getByTestId("hp-setup-deck-brass")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  expect((await save(page)).selectedDeck).toBe("brass");
  expect(errors).toEqual([]);
});

test("a special card: bought in the builder, in the deck, in battle", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await newPlayer(page, "brass");
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.setRanked({ rank: 2, bestRank: 2, stars: 0 });
    h.setScrap(70);
  });
  await reload(page);
  await page.evaluate(() => (window as unknown as Win).__hardpoint.editDeck(0));
  await page.getByTestId("hp-pool-holdTheLine").click();
  await page.getByTestId("hp-buy-confirm").click();
  await expect(page.getByTestId("hp-buy-dialog")).toHaveCount(0);
  const bought = await save(page);
  expect(bought.scrap).toBe(10);
  expect(bought.trees.brass.owned).toEqual(["holdTheLine"]);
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
    "flare",
    "breacher",
    "breacher",
    "loader",
    "loader",
  ]);
  await expect(page.getByTestId("hp-deck-problems")).toContainText(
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
    page.getByTestId("hp-rank-open").getByTestId("hp-prestige-mark")
  ).toBeVisible();
  await page.getByTestId("hp-rank-open").click();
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
  await expect(page.getByTestId("hp-rank-open")).toBeVisible();
  await expect(page.getByTestId("hp-season-end")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("give up a battle from inside it: a ranked loss, no Scrap; training counts nowhere", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await newPlayer(page, "rattlers");
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.setRanked({
      rank: 1,
      bestRank: 1,
      stars: 2,
    })
  );
  await reload(page);

  // Ranked: the entrance, then the first battle's guide.
  await page.getByTestId("hp-rank-open").click();
  await page.getByTestId("hp-rank-fight").click();
  await page.getByTestId("hp-entrance-go").click();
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
  expect(after.scrap).toBe(0);

  // Training: a fight given up is a lost one (the wreckage), and nothing
  // is counted on the ladder.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.startDrill(0, 1, false)
  );
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await page.getByTestId("hp-pause").click();
  await page.getByTestId("hp-give-up").click();
  await page.getByTestId("hp-confirm").click();
  await expect(page.getByTestId("hp-salvage")).toBeVisible();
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

    await page.getByTestId("hp-rank-open").click();
    expect(await scrollsSideways(page)).toBe(false);
    await page.getByTestId("hp-rank-fight").click();

    // The matchup has its way back at the top.
    await expect(page.getByTestId("hp-entrance-back")).toBeInViewport();
    await page.getByTestId("hp-entrance-go").click();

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
    // Your Walker's fall is very slow without a graphics card.
    await page.getByTestId("hp-fall-skip").click({ timeout: 15_000 });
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

test.describe("on an iPhone", () => {
  test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

  test("Overdrive notch and countdown: where and how far each Walker's wakes, gone once ready", async ({
    page,
  }, testInfo) => {
    const errors = watchErrors(page);
    await newPlayer(page, "brass");
    await page.evaluate(() =>
      (window as unknown as Win).__hardpoint.startBattle(3)
    );
    await waitForPlayerTurn(page);
    await expect(
      page.getByTestId("hp-walker-player-overdrive-notch")
    ).toBeVisible();
    await expect(
      page.getByTestId("hp-walker-enemy-overdrive-notch")
    ).toBeVisible();
    // And in words: how much more hull damage wakes it (0.80.3).
    await expect(
      page.getByTestId("hp-walker-player-overdrive-count")
    ).toHaveText(/^Overdrive in \d+ dmg$/);
    await expect(
      page.getByTestId("hp-walker-enemy-overdrive-count")
    ).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("notch.png") });

    await page.evaluate(() => {
      const h = (window as unknown as Win).__hardpoint;
      const s = structuredClone(h.getState()) as unknown as {
        sides: { player: { walker: number; walkerMax: number } };
      };
      s.sides.player.walker = Math.floor(s.sides.player.walkerMax / 2);
      h.setBattle(s);
    });
    await expect(page.getByTestId("hp-overdrive")).toBeVisible();
    await expect(
      page.getByTestId("hp-walker-player-overdrive-notch")
    ).toHaveCount(0);
    await expect(
      page.getByTestId("hp-walker-player-overdrive-count")
    ).toHaveCount(0);
    await expect(
      page.getByTestId("hp-walker-enemy-overdrive-notch")
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("Overdrive: its own button by End turn, read first, then a lane", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await newPlayer(page, "brass");
    await page.evaluate(() =>
      (window as unknown as Win).__hardpoint.startBattle(3)
    );
    await waitForPlayerTurn(page);
    await expect(page.getByTestId("hp-overdrive")).toHaveCount(0);

    // Your Walker at half hull: the Overdrive is ready.
    await page.evaluate(() => {
      const h = (window as unknown as Win).__hardpoint;
      const s = structuredClone(h.getState()) as unknown as {
        sides: { player: { walker: number; walkerMax: number } };
      };
      s.sides.player.walker = Math.floor(s.sides.player.walkerMax / 2);
      h.setBattle(s);
    });
    const overdrive = page.getByTestId("hp-overdrive");
    await expect(overdrive).toContainText("Hammerfall");
    await expect(overdrive).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId("hp-end-turn")).toBeInViewport({
      ratio: 1,
    });

    // One tap reads it and lights the lanes; Cancel backs out.
    await overdrive.tap();
    await expect(page.getByTestId("hp-info")).toContainText("Tap a lane.");
    await expect(page.getByTestId("hp-lane-target-enemy-0")).toBeVisible();
    await page.getByTestId("hp-overdrive-cancel").tap();
    await expect(page.getByTestId("hp-end-turn")).toBeVisible();
    await expect(page.getByTestId("hp-lane-target-enemy-0")).toHaveCount(0);

    // Again, and a lane: it comes down.
    await overdrive.tap();
    await page.getByTestId("hp-slot-enemy-0").tap();
    await expect
      .poll(async () => {
        const state = (await battleState(page)) as unknown as {
          sides: { player: { overdriveUsed?: boolean } };
        } | null;
        return state?.sides.player.overdriveUsed;
      })
      .toBe(true);
    await expect(page.getByTestId("hp-overdrive")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

/**
 * A Sergeant of the Brass Legion with contracts dealt (0.80.0), every
 * commander already beaten once (no trophy scene over the result) and no
 * unlock card waiting, on the title.
 */
async function contractor(page: Page) {
  await newPlayer(page, "brass");
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.setRanked({ rank: 3, stars: 0, bestRank: 3 });
    h.setUnlocksSeen();
    h.grantContracts();
  });
  // Every commander beaten once: the save has no hook for it.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("hardpoint:v1") ?? "{}");
    for (const id of Object.keys(raw.vs)) raw.vs[id] = { won: 1, lost: 0 };
    localStorage.setItem("hardpoint:v1", JSON.stringify(raw));
  });
  await reload(page);
}

const contracts = (page: Page) =>
  page.evaluate(() => (window as unknown as Win).__hardpoint.getContracts());

test.describe("contracts", () => {
  test("the screen opens from the title and a daily swaps once", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await contractor(page);
    const before = await contracts(page);
    expect(before.daily).toHaveLength(3);
    expect(before.weekly).not.toBeNull();

    await expect(page.getByTestId("hp-contracts-open")).toHaveAttribute(
      "data-held",
      "4"
    );
    await page.getByTestId("hp-contracts-open").click();
    await expect(page.getByTestId("hp-contracts")).toBeVisible();
    for (const c of [before.weekly!, ...before.daily]) {
      await expect(page.getByTestId(`hp-contract-${c.id}`)).toBeVisible();
    }
    // The weekly never swaps; each untouched daily offers it.
    await expect(
      page.getByTestId(`hp-contract-swap-${before.weekly!.id}`)
    ).toHaveCount(0);
    const first = before.daily[0];
    await page.getByTestId(`hp-contract-swap-${first.id}`).click();

    // A different one in its place, and today's swap is spent.
    await expect(page.getByTestId(`hp-contract-${first.id}`)).toHaveCount(0);
    const after = await contracts(page);
    expect(after.daily).toHaveLength(3);
    expect(after.daily.map((c) => c.id)).not.toContain(first.id);
    const templates = after.daily.map((c) => c.template);
    expect(new Set(templates).size).toBe(templates.length);
    await expect(
      page.locator('[data-testid^="hp-contract-swap-"]')
    ).toHaveCount(0);

    // Still spent after a reload.
    await reload(page);
    await page.getByTestId("hp-contracts-open").click();
    await expect(page.getByTestId("hp-contracts")).toBeVisible();
    await expect(
      page.locator('[data-testid^="hp-contract-swap-"]')
    ).toHaveCount(0);
    await page.getByTestId("hp-contracts-back").click();
    await expect(page.getByTestId("hp-title")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a ranked win that finishes a contract shows it in the debrief", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await contractor(page);
    // One daily is a win away from done.
    const id = await page.evaluate(() => {
      const h = (window as unknown as Win).__hardpoint;
      const [first, ...rest] = h.getContracts().daily;
      h.setContracts({
        daily: [
          {
            ...first,
            template: "win",
            faction: null,
            target: 2,
            scrap: 20,
            progress: 1,
          },
          ...rest.filter((c) => c.template !== "win"),
        ],
      });
      return first.id;
    });
    const scrap = (await save(page)).scrap;

    await page.evaluate(() => {
      const h = (window as unknown as Win).__hardpoint;
      h.startRanked(1);
      h.winBattle();
    });
    await expect(page.getByTestId("hp-path")).toBeVisible();
    const done = page.getByTestId(`hp-debrief-done-${id}`);
    await expect(done).toBeVisible();
    await expect(done).toContainText("Win 2 battles");
    await expect(done).toContainText("20");

    // Paid at once (the win's own 3 Scrap too), and gone from the list.
    const after = await save(page);
    expect(after.scrap).toBeGreaterThanOrEqual(scrap + 23);
    expect((await contracts(page)).daily.map((c) => c.id)).not.toContain(id);
    // Next battle stays on screen with the debrief above it.
    await expect(page.getByTestId("hp-path-next")).toBeInViewport();
    expect(errors).toEqual([]);
  });

  test.describe("on an iPhone SE", () => {
    test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

    test("the debrief never pushes Next battle off the screen", async ({
      page,
    }) => {
      await contractor(page);
      await page.evaluate(() => {
        const h = (window as unknown as Win).__hardpoint;
        const c = h.getContracts();
        h.setContracts({
          daily: c.daily.map((d, i) =>
            i === 0
              ? {
                  ...d,
                  template: "win",
                  faction: null,
                  target: 2,
                  scrap: 20,
                  progress: 1,
                }
              : d
          ),
        });
        h.startRanked(1);
        h.winBattle();
      });
      await expect(page.getByTestId("hp-debrief")).toBeVisible();
      await expect(page.getByTestId("hp-path-next")).toBeInViewport({
        ratio: 1,
      });
      await expect(page.getByTestId("hp-path-back")).toBeInViewport({
        ratio: 1,
      });
      expect(await scrollsSideways(page)).toBe(false);
    });
  });
});

/**
 * The service file and its medals (0.101, 0.102): read from the Hangar, and
 * a medal earned away from a debrief is shown once.
 */
test("a service file from the Hangar, and a medal from Practice", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await newPlayer(page, "brass");
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.setRanked({ rank: 4, stars: 0, bestRank: 6 });
    h.setUnlocksSeen();
  });
  // Three leaders in Practice, then the fourth.
  for (const leader of ["vane", "rattle", "wren", "pell"]) {
    await page.evaluate((id) => {
      const h = (window as unknown as Win).__hardpoint;
      h.startBattle(1, id);
      h.winBattle();
    }, leader);
    const trophy = page.getByTestId("hp-trophy-card");
    await expect(trophy).toBeVisible({ timeout: 20_000 });
    await page.keyboard.press("Escape");
    await page.getByTestId("hp-trophy-done").click();
    await expect(trophy).toBeHidden();
  }
  const earned = page.getByTestId("hp-medal-earned");
  await expect(earned).toContainText("Chain of Command");
  await earned.getByTestId("hp-medal-close").click();
  await expect(earned).toBeHidden();

  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.openFile();
  });
  await expect(page.getByTestId("hp-file-beaten-count")).toHaveText("4/16");
  await page.getByTestId("hp-medal-open-leaders").click();
  await expect(page.getByTestId("hp-medal-card")).toContainText(
    "Beat all four faction leaders."
  );
  await page.keyboard.press("Escape");
  await page.getByTestId("hp-medals-all").click();
  await page.getByTestId("hp-medal-open-sweep").click();
  await expect(page.getByTestId("hp-medal-progress")).toHaveText(
    "You have 4 of 16."
  );
  expect(errors).toEqual([]);
});
