import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { AccountServer } from "./support/accountMock";

/**
 * The site's one account, against a stand-in for Firebase: sign in from a
 * game, play, and find the game on a second device (a fresh browser).
 */

const EMAIL = "kid@example.com";

async function signInFrom(page: Page, server: AccountServer) {
  await page.getByTestId("account-email").fill(EMAIL);
  await page.getByTestId("account-send").click();
  await expect(page.getByTestId("account-waiting")).toBeVisible();
  // The emailed link, opened in the same browser.
  await page.goto(server.lastLink());
}

async function device(
  browser: import("@playwright/test").Browser,
  server: AccountServer
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext();
  await server.attach(context);
  return { context, page: await context.newPage() };
}

test("signs in on the account page and lists every game", async ({
  browser,
}) => {
  const server = new AccountServer();
  const { context, page } = await device(browser, server);
  await page.goto("/account");
  await signInFrom(page, server);
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByTestId("account-email-shown")).toHaveText(EMAIL);
  await expect(page.getByTestId("account-game-flamelings")).toContainText(
    "Not saved yet"
  );
  await page.getByTestId("account-sign-out").click();
  await expect(page.getByTestId("account-sign-in")).toBeVisible();
  await context.close();
});

test("a link opened elsewhere asks for the game's number, and the game picks it up", async ({
  browser,
}) => {
  const server = new AccountServer();
  const game = await device(browser, server);
  await game.page.goto("/account");
  await game.page.getByTestId("account-email").fill(EMAIL);
  await game.page.getByTestId("account-send").click();
  const number = await game.page.getByTestId("account-number").textContent();

  // Safari, beside a home-screen app: nothing of the game's is here.
  const safari = await device(browser, server);
  await safari.page.goto(server.lastLink());
  await expect(safari.page.getByTestId("link-number")).toBeVisible();
  // The hand-over goes through hpLinks: let the stand-in keep it.
  const links = new Map<string, string>();
  for (const page of [safari.page, game.page]) {
    await page.route("https://firestore.googleapis.com/**/hpLinks/**", (r) => {
      const id = r.request().url().split("/hpLinks/")[1].split("?")[0];
      const code = links.get(id);
      return code
        ? r.fulfill({
            headers: { "access-control-allow-origin": "*" },
            json: { fields: { code: { stringValue: code } } },
          })
        : r.fulfill({
            status: 404,
            headers: { "access-control-allow-origin": "*" },
            json: {},
          });
    });
  }
  await safari.page.route(
    "https://firestore.googleapis.com/**/documents:commit**",
    (r) => {
      const body = JSON.parse(r.request().postData() ?? "{}");
      const write = body.writes[0].update;
      links.set(
        write.name.split("/hpLinks/")[1],
        write.fields.code.stringValue
      );
      return r.fulfill({
        headers: { "access-control-allow-origin": "*" },
        json: {},
      });
    }
  );
  await safari.page.getByTestId("link-number").fill(number ?? "");
  await safari.page.getByTestId("link-match").click();
  await expect(safari.page.getByText("You're signed in")).toBeVisible();

  await expect(game.page.getByTestId("account-email-shown")).toHaveText(EMAIL, {
    timeout: 15_000,
  });
  await game.context.close();
  await safari.context.close();
});

/** Flamelings with its clock on a fixed day (as e2e/flamelings.spec.ts). */
async function openFlamelings(page: Page) {
  await page.clock.setSystemTime(new Date(2026, 10, 17, 12));
  await page.goto("/flamelings");
  await page.waitForFunction(() => Boolean(window.__flamelings));
}

test("a pet made on one device is there on the next @smoke", async ({
  browser,
}) => {
  const server = new AccountServer();

  // The tablet: hatch Pip, then sign in from the shelf.
  const tablet = await device(browser, server);
  await openFlamelings(tablet.page);
  await tablet.page.getByTestId("hatch-new").click();
  for (let i = 0; i < 5; i++) await tablet.page.getByTestId("egg").click();
  await tablet.page
    .getByRole("button", { name: "Hello, little flame!" })
    .click();
  await tablet.page.getByLabel("Name your flameling").fill("Pip");
  await tablet.page.getByRole("button", { name: "Welcome home!" }).click();
  await openFlamelings(tablet.page);
  await tablet.page.getByTestId("game-menu-open").click();
  await tablet.page.getByTestId("account-button").click();
  await signInFrom(tablet.page, server);
  // Back in the game it was asked from, signed in, and the pet goes up.
  await expect(tablet.page).toHaveURL(/\/flamelings$/);
  await tablet.page.getByTestId("game-menu-open").click();
  await expect(tablet.page.getByTestId("account-button")).toHaveAttribute(
    "data-signed-in",
    "yes"
  );
  await expect
    .poll(() => server.keysOf(EMAIL, "flamelings")?.["flamelings:v1"] ?? "")
    .toContain('"Pip"');

  // A new phone: nothing here, sign in, and Pip arrives.
  const phone = await device(browser, server);
  await openFlamelings(phone.page);
  await expect(phone.page.getByTestId("hatch-new")).toBeVisible();
  await phone.page.getByTestId("game-menu-open").click();
  await phone.page.getByTestId("account-button").click();
  await signInFrom(phone.page, server);
  await expect(phone.page).toHaveURL(/\/flamelings$/);
  await phone.page.waitForFunction(
    () => window.__flamelings?.state().save.pets[0]?.name === "Pip",
    undefined,
    { timeout: 15_000 }
  );
  await tablet.context.close();
  await phone.context.close();
});

test("gets back an earlier copy on the account page", async ({ browser }) => {
  const server = new AccountServer();
  const { context, page } = await device(browser, server);
  const uid = server.uidOf(EMAIL);
  const copy = JSON.stringify({
    v: 1,
    keys: { "planet-smasher:progress:v1": '{"copy":true}' },
  });
  await context.addInitScript(
    ([key, at, data]) => {
      if (window.localStorage.getItem(key) === null)
        window.localStorage.setItem(key, JSON.stringify([{ at, data }]));
    },
    [`gr:backup:${uid}:planet-smasher`, Date.now() - 86_400_000, copy] as const
  );
  await page.goto("/account");
  await signInFrom(page, server);
  await expect(page.getByTestId("account-email-shown")).toHaveText(EMAIL);
  await page.getByTestId("account-copies-planet-smasher").click();
  await page.getByRole("button", { name: "Use this copy" }).click();
  await page.getByTestId("account-copy-confirm-planet-smasher").click();
  await expect(
    page.getByTestId("account-copy-done-planet-smasher")
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      window.localStorage.getItem("planet-smasher:progress:v1")
    )
  ).toBe('{"copy":true}');
  await context.close();
});
