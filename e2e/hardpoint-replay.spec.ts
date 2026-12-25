import { test, expect, type Page } from "@playwright/test";

/**
 * Watch it back (0.98.0), local only: a ranked battle that ended, opened
 * from its result, stepped by move and by turn both ways, played on from
 * one of your turns for nothing, and the result still there after. Then a
 * battle with a turn you had (0.99.0): the line on its result, that turn
 * played by Show me, and back.
 */

interface ReplayHooks {
  getSave: () => {
    match: unknown;
    stats: { wins: number; losses: number };
  };
  pickFaction: (faction: string) => void;
  setPilot: (pilot: "her" | "him") => void;
  skipDrills: () => void;
  setUnlocksSeen: (ids?: string[]) => void;
  setRanked: (patch: { rank?: number; bestRank?: number }) => void;
  startRanked: (seed?: number) => boolean;
  startBattle: (seed: number, commander?: string) => boolean;
  finishBattle: () => void;
  hadIt: () => { at: number; round: number; line: unknown[] } | null;
}
type Win = { __hardpoint: ReplayHooks };

const saved = (page: Page) =>
  page.evaluate(() => localStorage.getItem("hardpoint:v1"));

test("a finished battle is watched back and played on from, for nothing", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript(() =>
    localStorage.setItem("hardpoint:invites:v1", "3")
  );
  await page.goto("/hardpoint");
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean((window as unknown as Partial<Win>).__hardpoint)
      )
    )
    .toBe(true);
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.pickFaction("brass");
    h.setPilot("her");
    h.skipDrills();
    h.setRanked({ rank: 1, bestRank: 1 });
    h.setUnlocksSeen();
    h.startRanked(5);
    h.finishBattle();
  });
  const open = page.getByTestId("hp-watch-back");
  // Through the end scene to its card, won or lost.
  await expect(async () => {
    const skip = page.getByTestId("hp-defeat-skip");
    if (await skip.isVisible()) await skip.click();
    await open.click({ timeout: 1000 });
  }).toPass({ timeout: 40_000 });
  const before = await saved(page);
  const replay = page.getByTestId("hp-watch");
  const place = replay.getByTestId("hp-watch-place");
  await expect(place).toContainText("Round 1, your turn");
  await replay.getByTestId("hp-watch-next").click();
  await expect(place).toContainText("After move 1");
  await replay.getByTestId("hp-watch-previous").click();
  await expect(place).toContainText("Start of the turn");
  await replay.getByTestId("hp-watch-next-turn").click();
  await expect(place).toContainText("Round 1, their turn");
  await expect(replay.getByTestId("hp-watch-play-on")).toBeDisabled();
  await replay.getByTestId("hp-watch-next-turn").click();
  await expect(place).toContainText("Round 2, your turn");

  // Played on: their turn is theirs, then it is yours again.
  await replay.getByTestId("hp-watch-play-on").click();
  await expect(place).toContainText("Nothing here counts");
  const end = replay.getByTestId("hp-end-turn");
  await end.click();
  await expect(replay.getByTestId("hp-speed-up")).toBeVisible();
  await expect(end).toBeEnabled({ timeout: 40_000 });
  await replay.getByTestId("hp-sandbox-back").click();
  await expect(place).toContainText("Round 2, your turn");
  await replay.getByTestId("hp-watch-exit").click();
  await expect(replay).toHaveCount(0);

  // Nothing was written, and the result still does what it did.
  expect(await saved(page)).toBe(before);
  await page.getByTestId("hp-end-done").click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { match, stats } = (
          window as unknown as Win
        ).__hardpoint.getSave();
        return [match, stats.wins + stats.losses];
      })
    )
    .toEqual([null, 1]);
  expect(errors).toEqual([]);
});

test("a turn you had is offered on the result and can be played", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript(() =>
    localStorage.setItem("hardpoint:invites:v1", "3")
  );
  await page.goto("/hardpoint");
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean((window as unknown as Partial<Win>).__hardpoint)
      )
    )
    .toBe(true);
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.pickFaction("brass");
    h.setPilot("her");
    h.skipDrills();
    h.setRanked({ rank: 1, bestRank: 1 });
    h.setUnlocksSeen();
  });
  const had = await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    for (let seed = 1; seed < 400; seed += 1) {
      // Never the Quiet: it hardly ever speaks of a battle against them.
      h.startBattle(seed, "brix");
      h.finishBattle();
      const found = h.hadIt();
      if (found && found.line.length > 1) return found;
    }
    return null;
  });
  if (!had) throw new Error("no battle with one");
  const offer = page.getByTestId("hp-had-it");
  await expect(async () => {
    const skip = page.getByTestId("hp-defeat-skip");
    if (await skip.isVisible()) await skip.click();
    await expect(offer).toBeVisible({ timeout: 2500 });
  }).toPass({ timeout: 40_000 });
  await expect(offer).toContainText(`You had it in round ${had.round}`);
  const before = await saved(page);
  await offer.click();
  const replay = page.getByTestId("hp-watch");
  const place = replay.getByTestId("hp-watch-place");
  await expect(place).toContainText("One turn to win");
  await replay.getByTestId("hp-end-turn").click();
  await expect(place).toContainText("Turn over");
  await replay.getByTestId("hp-try-reset").click();
  for (let i = 1; i <= had.line.length; i += 1) {
    await replay.getByTestId("hp-try-show").click();
    if (i < had.line.length) {
      await expect(place).toContainText(`Move ${i} of ${had.line.length}`);
    }
  }
  await expect(place).toContainText("Walker down", { timeout: 15_000 });
  await replay.getByTestId("hp-watch-exit").click();
  await expect(place).toContainText(`Round ${had.round}, your turn`);
  await replay.getByTestId("hp-watch-exit").click();
  await expect(replay).toHaveCount(0);
  expect(await saved(page)).toBe(before);
  expect(errors).toEqual([]);
});
