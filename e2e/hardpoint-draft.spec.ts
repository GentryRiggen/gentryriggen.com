import { test, expect, type Page } from "@playwright/test";

/**
 * The Scrapyard (0.90.0), local only: its unlock card, a run started from
 * the title, a pick by hand that survives a reload, the rest drafted by
 * the hooks, a battle won through the matchup, one lost after a reload
 * mid-battle, one given up from the pause menu, and the third loss ending
 * the run with its Scrap paid and the best run kept.
 */

interface Run {
  faction: string;
  picks: string[];
  wins: number;
  losses: number;
}

interface DraftHooks {
  getSave: () => {
    scrap: number;
    vs: Record<string, { won: number; lost: number }>;
    stats: { wins: number; losses: number };
    match: { mode: string } | null;
    draft: {
      run: Run | null;
      best: number;
      runs: number;
      last: { wins: number; scrap: number } | null;
    };
  };
  pickFaction: (faction: string) => void;
  setPilot: (pilot: "her" | "him") => void;
  skipDrills: () => void;
  setUnlocksSeen: (ids?: string[]) => void;
  setRanked: (patch: { rank?: number; bestRank?: number }) => void;
  setScrap: (scrap: number) => void;
  draftCards: (count?: number) => Run | null;
  startDraftBattle: () => boolean;
  winBattle: () => void;
  loseBattle: () => void;
}
type Win = { __hardpoint: DraftHooks };

const hasHooks = (page: Page) =>
  page.evaluate(() => Boolean((window as unknown as Partial<Win>).__hardpoint));

const save = (page: Page) =>
  page.evaluate(() => (window as unknown as Win).__hardpoint.getSave());

async function reload(page: Page) {
  await page.reload();
  await expect.poll(() => hasHooks(page)).toBe(true);
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return errors;
}

test("a Scrapyard run: draft, win, lose, give up, and the run's Scrap", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await page.addInitScript(() =>
    localStorage.setItem("hardpoint:invites:v1", "3")
  );
  await page.goto("/hardpoint");
  await expect.poll(() => hasHooks(page)).toBe(true);
  // A Private of the Brass Legion who has seen every card but this one.
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.pickFaction("brass");
    h.setPilot("him");
    h.skipDrills();
    h.setRanked({ rank: 1, bestRank: 1 });
    h.setScrap(5);
    h.setUnlocksSeen([
      "rank",
      "scrap",
      "contracts",
      "decks",
      "puzzles",
      "factions",
      "seasons",
    ]);
  });
  await reload(page);
  await expect(page.getByTestId("hp-unlock-card")).toHaveAttribute(
    "data-unlock",
    "scrapyard"
  );
  await page.getByTestId("hp-unlock-done").click();
  const before = await save(page);

  // Start a run from the title.
  await page.getByTestId("hp-scrapyard-open").click();
  await expect(page.getByTestId("hp-scrapyard")).toHaveAttribute(
    "data-phase",
    "start"
  );
  await expect(page.getByTestId("hp-draft-best")).toHaveText("No runs yet");
  await page.getByTestId("hp-draft-faction-brass").click();
  await page.getByTestId("hp-draft-start").click();
  await expect(page.getByTestId("hp-draft-pickno")).toHaveAttribute(
    "data-pick",
    "1"
  );

  // The first pick by hand: tap a card, take it.
  const offer = page.locator('[data-testid^="hp-draft-offer-"]');
  await expect(offer).toHaveCount(3);
  await expect(page.getByTestId("hp-draft-take")).toBeDisabled();
  const first = (await offer.first().getAttribute("data-testid"))!.replace(
    "hp-draft-offer-",
    ""
  );
  await offer.first().click();
  await page.getByTestId("hp-draft-take").click();
  await expect(page.getByTestId("hp-draft-pickno")).toHaveAttribute(
    "data-pick",
    "2"
  );
  expect((await save(page)).draft.run?.picks).toEqual([first]);

  // Closing the app mid-draft keeps the run, and the same three cards.
  const shown = await offer.evaluateAll((els) =>
    els.map((el) => el.getAttribute("data-testid"))
  );
  await reload(page);
  await page.getByTestId("hp-scrapyard-open").click();
  await expect(page.getByTestId("hp-draft-pickno")).toHaveAttribute(
    "data-pick",
    "2"
  );
  expect(
    await offer.evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-testid"))
    )
  ).toEqual(shown);

  // The rest of the deck through the hooks.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.draftCards()
  );
  await expect(page.getByTestId("hp-scrapyard")).toHaveAttribute(
    "data-phase",
    "run"
  );
  await expect(page.getByTestId("hp-draft-marks")).toHaveAttribute(
    "data-wins",
    "0"
  );
  await expect(page.getByTestId("hp-draft-foe")).toHaveAttribute(
    "data-rank",
    "0"
  );

  // Fight: the matchup says Scrapyard, then the battle; a win counts.
  await page.getByTestId("hp-draft-fight").click();
  await expect(page.getByTestId("hp-drill-title")).toContainText("Scrapyard");
  await page.getByTestId("hp-entrance-go").click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await expect(page.getByTestId("hp-battle-mode")).toContainText("Scrapyard");
  expect((await save(page)).match?.mode).toBe("draft");
  await page.evaluate(() => (window as unknown as Win).__hardpoint.winBattle());
  await expect(page.getByTestId("hp-draft-marks")).toHaveAttribute(
    "data-wins",
    "1"
  );
  // The next opponent plays a rank sharper.
  await expect(page.getByTestId("hp-draft-foe")).toHaveAttribute(
    "data-rank",
    "1"
  );

  // A battle survives a reload: Continue on the title, then a loss.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.startDraftBattle()
  );
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await reload(page);
  await expect(page.getByTestId("hp-continue")).toContainText("Scrapyard");
  await page.getByTestId("hp-continue").click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.loseBattle()
  );
  await expect(page.getByTestId("hp-draft-marks")).toHaveAttribute(
    "data-losses",
    "1"
  );

  // Give up from the pause menu: a loss on the run.
  await page.getByTestId("hp-draft-fight").click();
  await page.getByTestId("hp-entrance-go").click();
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await page.getByTestId("hp-pause").click();
  await expect(page.getByTestId("hp-pause-note")).toContainText("Scrapyard");
  await page.getByTestId("hp-give-up").click();
  await expect(page.getByRole("alertdialog")).toContainText("Scrapyard run");
  await page.getByTestId("hp-confirm").click();
  await expect(page.getByTestId("hp-draft-marks")).toHaveAttribute(
    "data-losses",
    "2"
  );
  // Nothing counted anywhere else, and no Scrap yet.
  const mid = await save(page);
  expect(mid.scrap).toBe(before.scrap);
  expect(mid.vs).toEqual(before.vs);
  expect(mid.stats).toEqual(before.stats);

  // The third loss ends the run: 1 win pays 1 Scrap.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.startDraftBattle()
  );
  await expect(page.getByTestId("hp-battle")).toBeVisible();
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.loseBattle()
  );
  await expect(page.getByTestId("hp-draft-result")).toHaveAttribute(
    "data-wins",
    "1"
  );
  await expect(page.getByTestId("hp-draft-result")).toHaveAttribute(
    "data-scrap",
    "1"
  );
  await expect(page.getByTestId("hp-draft-result-best")).toBeVisible();
  const ended = await save(page);
  expect(ended.scrap).toBe(before.scrap + 1);
  expect(ended.draft).toMatchObject({ run: null, best: 1, runs: 1 });
  expect(ended.match).toBeNull();

  // The result waits through a reload, then Done.
  await reload(page);
  await page.getByTestId("hp-scrapyard-open").click();
  await expect(page.getByTestId("hp-draft-result")).toBeVisible();
  await page.getByTestId("hp-draft-done").click();
  await expect(page.getByTestId("hp-scrapyard")).toHaveAttribute(
    "data-phase",
    "start"
  );
  await expect(page.getByTestId("hp-draft-best")).toContainText(
    "Best run: 1 win"
  );
  expect((await save(page)).draft.last).toBeNull();
  expect(errors).toEqual([]);
});

test("retire a run between battles: it ends and pays for its wins", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("hardpoint:invites:v1", "3")
  );
  await page.goto("/hardpoint");
  await expect.poll(() => hasHooks(page)).toBe(true);
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.pickFaction("quiet");
    h.setPilot("her");
    h.skipDrills();
    h.setRanked({ rank: 1, bestRank: 1 });
    h.setUnlocksSeen();
  });
  await reload(page);
  await page.getByTestId("hp-scrapyard-open").click();
  await page.getByTestId("hp-draft-start").click();
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.draftCards()
  );
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.startDraftBattle()
  );
  await page.evaluate(() => (window as unknown as Win).__hardpoint.winBattle());
  await page.getByTestId("hp-draft-retire").click();
  await expect(page.getByRole("alertdialog")).toContainText("1 Scrap");
  await page.getByTestId("hp-confirm").click();
  await expect(page.getByTestId("hp-draft-result")).toHaveAttribute(
    "data-scrap",
    "1"
  );
  expect((await save(page)).draft).toMatchObject({ run: null, runs: 1 });
});
