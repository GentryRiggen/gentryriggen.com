import { test, expect, type Page } from "@playwright/test";

// The worker only runs in a secure context (localhost counts), and the e2e
// build keeps it off unless the page is opened with ?offline.
test.use({ serviceWorkers: "allow" });
test.setTimeout(240_000);

interface OfflineHooks {
  pickFaction: (faction: string) => void;
  setPilot: (pilot: "her" | "him") => void;
  skipDrills: () => void;
  setUnlocksSeen: (ids?: string[]) => void;
  startRanked: (seed?: number) => void;
  openScrapyard: () => void;
  getOffline: () => { kind: string; done?: number; total?: number };
}
type Win = { __hardpoint: OfflineHooks };

const hooks = (page: Page) =>
  page.waitForFunction(() =>
    Boolean((window as unknown as Partial<Win>).__hardpoint)
  );

const offline = (page: Page) =>
  page.evaluate(() => (window as unknown as Win).__hardpoint.getOffline());

/** Every picture on screen has drawn (none came back blank). */
async function picturesDrawn(page: Page): Promise<number> {
  return page.evaluate(async () => {
    const images = [...document.querySelectorAll("img")].filter((img) =>
      img.currentSrc.includes("/hardpoint/")
    );
    await Promise.all(
      images.map((img) =>
        img.decode().catch(() => {
          throw new Error(`Not drawn: ${img.currentSrc}`);
        })
      )
    );
    return images.length;
  });
}

test("one online visit saves everything; then it plays with no network", async ({
  page,
  context,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("hardpoint:invites:v1", "3")
  );
  await page.goto("/hardpoint?offline");
  await hooks(page);
  await page.evaluate(() => {
    const h = (window as unknown as Win).__hardpoint;
    h.pickFaction("overwatch");
    h.setPilot("him");
    h.skipDrills();
    h.setUnlocksSeen();
  });

  // Every picture and voice clip is saved in the background.
  await expect
    .poll(async () => (await offline(page)).kind, { timeout: 180_000 })
    .toBe("ready");
  const { total } = await offline(page);
  expect(total).toBeGreaterThan(2000);

  // Settings says so.
  await page.getByTestId("hp-settings-open").click();
  await expect(page.getByTestId("hp-offline")).toHaveAttribute(
    "data-state",
    "ready"
  );
  await expect(page.getByTestId("hp-offline")).toContainText(
    "Ready to play offline"
  );

  // No network: the game opens from the worker, says it is still ready,
  // and a battle draws every picture.
  await context.setOffline(true);
  await page.reload();
  await hooks(page);
  await expect
    .poll(async () => (await offline(page)).kind, { timeout: 30_000 })
    .toBe("ready");
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.startRanked(1)
  );
  await expect(page.getByTestId("hp-battle")).toBeVisible({
    timeout: 15_000,
  });
  expect(await picturesDrawn(page)).toBeGreaterThan(3);

  // A commander's voice clip and a picture never shown yet still load.
  const loaded = await page.evaluate(async () => {
    const list = (await (await fetch("/hardpoint/offline.json")).json()) as {
      files: string[];
    };
    const clip = list.files.find((f) => f.endsWith(".mp3")) ?? "";
    const art = list.files.filter((f) => f.endsWith(".webp")).pop() ?? "";
    const [a, b] = await Promise.all([fetch(clip), fetch(art)]);
    return { clip: a.ok, art: b.ok, size: (await a.arrayBuffer()).byteLength };
  });
  expect(loaded).toMatchObject({ clip: true, art: true });
  expect(loaded.size).toBeGreaterThan(1000);

  // The Scrapyard (0.90.0) drafts offline, its cards' pictures drawn.
  await page.evaluate(() =>
    (window as unknown as Win).__hardpoint.openScrapyard()
  );
  await page.getByTestId("hp-draft-start").click();
  await expect(page.locator('[data-testid^="hp-draft-offer-"]')).toHaveCount(3);
  expect(await picturesDrawn(page)).toBeGreaterThan(2);
});
