import { type ChildProcess, spawn } from "node:child_process";
import { expect, test, type Browser, type Page } from "@playwright/test";
import type { Together } from "../lib/tattletale/net/together";
import type { MeetDeps } from "../lib/tattletale/net/meet";
import type { InsideState } from "../lib/tattletale/net/inside";
import type { Input, Seen } from "../lib/tattletale/inside/types";
import type { Stage } from "../components/tattletale/inside/engine/Stage";

/**
 * Two browsers that share nothing, finding each other for real: the real
 * rules in the Firestore emulator, and a real WebRTC wire. Runs on a Mac with
 * Java 21, never in CI:
 *
 *   npx next dev -p 3475
 *   TOGETHER=1 PLAYWRIGHT_TEST_BASE_URL=http://localhost:3475 \
 *     PLAYWRIGHT_PORT=3475 npx playwright test e2e/tattletale-together \
 *     --project=chromium --workers=1
 */
test.skip(!process.env.TOGETHER, "needs the Firestore emulator");
test.use({
  channel: "chrome",
  launchOptions: { args: ["--mute-audio", "--use-angle=metal"] },
});
test.describe.configure({ mode: "serial" });
test.setTimeout(120_000);

const PORT = 8475;
const PROJECT = "demo-gentryriggen";
const SHOTS = process.env.TOGETHER_SHOTS;

declare global {
  interface Window {
    __together?: {
      table: Together<InsideState, Input, Seen>;
      setMeetingServer(deps: MeetDeps | null): void;
      resume(): void;
    };
    __inside?: { stage: Stage };
  }
}

let emulator: ChildProcess;
test.beforeAll(async () => {
  const config = `${test.info().outputDir}-firebase.json`;
  const { writeFileSync, mkdirSync, copyFileSync } = await import("node:fs");
  const { dirname } = await import("node:path");
  mkdirSync(dirname(config), { recursive: true });
  copyFileSync("firestore.rules", `${dirname(config)}/firestore.rules`);
  writeFileSync(
    config,
    JSON.stringify({
      firestore: { rules: "firestore.rules" },
      emulators: {
        firestore: { port: PORT },
        ui: { enabled: false },
        hub: { port: 4475 },
        logging: { port: 4575 },
      },
    })
  );
  emulator = spawn(
    "npx",
    `firebase emulators:start --only firestore --project ${PROJECT} --config ${config}`.split(
      " "
    ),
    { stdio: "ignore", detached: true }
  );
  await expect
    .poll(
      () =>
        fetch(`http://127.0.0.1:${PORT}/`)
          .then((r) => r.ok)
          .catch(() => false),
      { timeout: 60_000 }
    )
    .toBe(true);
});
test.afterAll(() => {
  // And the Java under it.
  if (emulator.pid) process.kill(-emulator.pid, "SIGINT");
});

/** An iPad of its own, with the emulator for the site's database. */
async function ipad(
  browser: Browser,
  size = { width: 1133, height: 744 }
): Promise<Page> {
  const context = await browser.newContext({
    viewport: size,
    deviceScaleFactor: 2,
    hasTouch: true,
  });
  await context.addInitScript(
    ({ port, project }) => {
      // Every wire this page makes, for a test to cut.
      const pcs: RTCPeerConnection[] = [];
      Object.assign(window, { pcs });
      // And every line that was said out loud.
      Object.assign(window, { spoken: 0 });
      const begin = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        (window as unknown as { spoken: number }).spoken += 1;
        return begin.apply(this, args);
      };
      const Real = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Real {
        constructor(config?: RTCConfiguration) {
          super(config);
          pcs.push(this);
        }
      };
      const part = (v: object) =>
        btoa(JSON.stringify(v)).replace(/=+$/, "").replace(/\//g, "_");
      let uid = "";
      const renew = () => {
        uid = `p${Math.random().toString(36).slice(2)}`;
      };
      renew();
      const timer = setInterval(() => {
        if (!window.__together) return;
        clearInterval(timer);
        window.__together.setMeetingServer({
          baseUrl: `http://127.0.0.1:${port}`,
          config: {
            apiKey: "none",
            projectId: project,
            authDomain: "",
            appId: "",
          },
          fetchImpl: (...args) => fetch(...args),
          getAppCheckHeaders: () => Promise.resolve({}),
          renew,
          // The emulator takes a token that nobody signed.
          getSession: () => {
            const s = Math.floor(Date.now() / 1000);
            const idToken = `${part({ alg: "none", typ: "JWT" })}.${part({
              sub: uid,
              user_id: uid,
              aud: project,
              iss: `https://securetoken.google.com/${project}`,
              iat: s,
              exp: s + 3600,
              auth_time: s,
              firebase: { sign_in_provider: "anonymous", identities: {} },
            })}.`;
            return Promise.resolve({ uid, idToken });
          },
        });
        window.__together.resume();
      }, 5);
    },
    { port: PORT, project: PROJECT }
  );
  const page = await context.newPage();
  // Nothing of ours ever reaches the live service.
  await page.route(/googleapis\.com|google\.com/, (route) => {
    throw new Error(`reached for ${route.request().url()}`);
  });
  await page.goto("/tattletale/together");
  await page.waitForFunction(() => window.__together !== undefined);
  await page.addStyleTag({ content: "nextjs-portal{display:none}" });
  await page.waitForTimeout(150);
  return page;
}

/** Both screens, side by side, as they are at this moment. */
async function shoot(name: string, ...pages: Page[]): Promise<void> {
  if (!SHOTS) return;
  const all = await Promise.all(
    pages.map(async (p) => (await p.screenshot()).toString("base64"))
  );
  const sheet = await pages[0]
    .context()
    .browser()!
    .newPage({
      viewport: {
        width: pages.reduce((w, p) => w + p.viewportSize()!.width + 24, 24),
        height: Math.max(...pages.map((p) => p.viewportSize()!.height)) + 48,
      },
      deviceScaleFactor: 1.5,
    });
  await sheet.setContent(
    `<body style="margin:24px 0 0 24px;background:#05070f;display:flex;gap:24px;align-items:flex-start">${all
      .map(
        (d, i) =>
          `<img src="data:image/png;base64,${d}" style="width:${pages[i].viewportSize()!.width}px;border-radius:18px">`
      )
      .join("")}</body>`
  );
  await sheet.screenshot({ path: `${SHOTS}/${name}.png` });
  await sheet.context().close();
}

/** The number, once it is up. */
async function up(page: Page): Promise<string> {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { where } = window.__together!.table.now;
        return where.at === "making" && where.isUp;
      })
    )
    .toBe(true);
  return (await page.getByTestId("number").getAttribute("data-number"))!;
}

async function make(page: Page): Promise<string> {
  await page.getByTestId("make").click();
  return up(page);
}

async function type(page: Page, number: string): Promise<void> {
  for (const d of number) await page.getByTestId(`key-${d}`).tap();
}

async function together(a: Page, b: Page): Promise<void> {
  const number = await make(a);
  await b.getByTestId("join").click();
  await type(b, number);
  await expect(b.getByTestId("lobby-words")).toHaveText("You're in!");
  await expect(a.getByTestId("hat-1")).toBeVisible();
}

/** Out of a round: it asks first, as a thumb may have slipped. */
async function goHome(page: Page): Promise<void> {
  await page.getByTestId("leave").click();
  await page.getByTestId("leave-yes").click();
}

const room = (page: Page) =>
  page.evaluate(() => window.__together!.table.now.room);
const view = (page: Page) => page.evaluate(() => window.__together!.table.view);

/** The room is up on both, whoever does what in it. */
const looks = (page: Page) =>
  expect(page.getByTestId("shut")).toBeVisible({ timeout: 40_000 });
const hides = (page: Page) =>
  expect(page.getByTestId("click")).toBeVisible({ timeout: 40_000 });
const begun = (page: Page) =>
  expect(page.getByTestId("loading")).toBeHidden({ timeout: 40_000 });

test("two find each other by a number, play, swap and go home", async ({
  browser,
}) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await shoot("01-front", a, b);
  const from = Date.now();
  await a.getByTestId("make").click();
  // No digits before it can be found.
  expect(await a.getByTestId("number").getAttribute("data-number")).toBe("");
  const number = await up(a);
  expect(number).toMatch(/^[1-9]{6}$/);
  const took = Date.now() - from;
  await b.getByTestId("join").click();
  await type(b, number.slice(0, 3));
  await shoot("02-the-number", a, b);
  await type(b, number.slice(3));
  const last = Date.now();
  await expect(b.getByTestId("lobby-words")).toHaveText("You're in!");
  await expect(a.getByTestId("hat-1")).toBeVisible();
  console.log(
    `number up after ${took} ms; in ${Date.now() - last} ms after the last digit`
  );
  await a.waitForTimeout(700);
  await expect(a.getByTestId("finger")).toBeVisible();
  await shoot("03-in", a, b);

  // Blue looks first; the maker hides.
  await a.getByTestId("hat-1").click();
  await expect(a.getByTestId("finger")).toBeHidden();
  await a.getByTestId("start").click();
  await looks(b);
  await hides(a);
  await begun(a);
  // While they hide, the one who looks isn't even told there are things.
  const shut = (await view(b))!;
  expect([shut.things, shut.hand, shut.hiders]).toEqual([[], [], []]);
  const kind = (await view(a))!.hand[3];
  await a.evaluate((kind) => {
    const { stage } = window.__inside!;
    stage.stand(kind, { x: 1.2, z: 2.3, y: 0, on: "floor", turn: 0.4 });
  }, kind);
  await a.waitForTimeout(500);
  await shoot("21-real-hide", a, b);
  await a.getByTestId("click").click();
  await expect(a.getByTestId("ready")).toBeVisible({ timeout: 10_000 });
  await a.getByTestId("ready").click();
  await expect(b.getByTestId("shut")).toBeHidden({ timeout: 15_000 });
  await b.waitForTimeout(1500);
  await shoot("22-real-seek", a, b);

  // What blue has is what those eyes have seen, and all of it looks alike.
  const seen = (await view(b))!;
  expect(seen.phase).toBe("seek");
  expect(seen.hiders).toEqual([]);
  expect(new Set(seen.things.map((t) => t.out)).size).toBe(1);
  expect(seen.things.length).toBeLessThan((await view(a))!.things.length);
  expect(
    await b.evaluate(() => {
      const { stage } = window.__inside!;
      return stage.things.all.size === stage.play.seen.things.length;
    })
  ).toBe(true);

  // Straight to them, and poke: the test knows what the player can't.
  const me = (await view(a))!.player as { key: number };
  await b.evaluate(
    (at) =>
      new Promise<void>((done) => {
        const { stage } = window.__inside!;
        const timer = setInterval(() => {
          const { eye } = stage.walker;
          const [dx, dz] = [at.x - eye.x, at.z - eye.z];
          const gap = Math.hypot(dx, dz);
          const turn = Math.atan2(dx, dz) - eye.turn;
          const tilt = Math.atan2(0.15 - eye.y, gap) - eye.tilt;
          stage.walker.look(Math.atan2(Math.sin(turn), Math.cos(turn)), tilt);
          const isThere = gap < 0.95;
          stage.steer.y = isThere ? 0 : -1;
          if (!isThere && stage.play.seen.phase === "seek") return;
          clearInterval(timer);
          done();
        }, 30);
      }),
    { x: 1.2, z: 2.3 }
  );
  await expect
    .poll(() => b.evaluate(() => window.__inside!.stage.aimed?.key))
    .toBe(me.key);
  // Both agree where the seeker is.
  await b.waitForTimeout(500);
  const [there, here] = [(await view(a))!, (await view(b))!];
  expect(
    Math.hypot(
      there.seekers[0].eye.x - here.seekers[0].eye.x,
      there.seekers[0].eye.z - here.seekers[0].eye.z
    )
  ).toBeLessThan(0.02);
  await shoot("23-real-so-near", a, b);
  await b.getByTestId("poke").click();
  for (const p of [a, b])
    await expect(p.getByTestId("tale")).toBeVisible({ timeout: 8_000 });
  await expect(b.getByTestId("tale")).toHaveAttribute("data-won", "true");
  await expect(a.getByTestId("tale")).toHaveAttribute("data-won", "false");
  await expect(a.getByTestId("looks-next")).toHaveText("You look next.");
  await expect(b.getByTestId("looks-next")).toHaveText("Red looks next.");
  await a.waitForTimeout(1200);
  await shoot("24-real-found", a, b);
  await b.getByTestId("next").click();
  await looks(a);
  await hides(b);
  await expect
    .poll(() => room(b), { timeout: 20_000 })
    .toMatchObject({ seeker: 0, round: 2, loading: [] });
  // The house has told both what to do, in words they needn't read.
  for (const p of [a, b])
    expect(
      await p.evaluate(() => (window as unknown as { spoken: number }).spoken)
    ).toBeGreaterThan(2);
  await goHome(b);
  await expect(b.getByTestId("make")).toBeVisible();
  await expect(a.getByTestId("lobby-words")).toHaveText("Blue went home");
  await a.context().close();
  await b.context().close();
});

/** Blue is in the middle of a round that red made. */
async function underWay(a: Page, b: Page): Promise<void> {
  await together(a, b);
  await a.getByTestId("start").click();
  await looks(a);
  await hides(b);
  await begun(a);
}

test("a guest whose page is loaded again is back in the same round", async ({
  browser,
}) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await underWay(a, b);
  const before = (await view(b))!;
  await b.reload();
  await expect(a.getByTestId("waiting")).toContainText("Waiting for Blue");
  await a.waitForTimeout(400);
  await shoot("08-dropped-out", a, b);
  const from = Date.now();
  await hides(b);
  await expect(a.getByTestId("waiting")).toBeHidden({ timeout: 20_000 });
  console.log(`back in the round ${Date.now() - from} ms after the page`);
  const after = (await view(b))!;
  expect(after.phase).toBe(before.phase);
  expect(await room(b)).toMatchObject({ round: 1, missing: [] });
  await shoot("09-back-again", a, b);
  await a.context().close();
  await b.context().close();
});

test("a wire that breaks mends itself", async ({ browser }) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await underWay(a, b);
  const [was] = [(await view(a))!];
  await b.evaluate(() => {
    for (const pc of (window as unknown as { pcs: RTCPeerConnection[] }).pcs)
      pc.close();
  });
  await expect(a.getByTestId("waiting")).toBeVisible({ timeout: 8_000 });
  const from = Date.now();
  await expect(a.getByTestId("waiting")).toBeHidden({ timeout: 25_000 });
  await expect(b.getByTestId("waiting")).toBeHidden();
  console.log(`mended ${Date.now() - from} ms after it was missed`);
  expect((await view(a))!.phase).toBe(was.phase);
  expect(await room(b)).toMatchObject({ round: 1, missing: [] });
  await a.context().close();
  await b.context().close();
});

test("when the one who made it goes home, everybody is told kindly", async ({
  browser,
}) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await underWay(a, b);
  await goHome(a);
  await expect(b.getByText("Red hat went home. That was fun!")).toBeVisible();
  await expect(b.getByTestId("make")).toBeVisible();
  await shoot("10-red-went-home", a, b);
  // And the two can begin again at once.
  await together(b, a);
  await a.context().close();
  await b.context().close();
});

test("a number with nobody at it, and then the right one", async ({
  browser,
}) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  const number = await make(a);
  await b.getByTestId("join").click();
  // Another last digit, and not the one before it twice.
  const last = [..."123"].find((d) => d !== number[5] && d !== number[4]);
  await type(b, number.slice(0, 5) + last);
  await expect(b.getByTestId("join-words")).toContainText("Nobody is there.");
  await shoot("11-wrong-number", a, b);
  await type(b, number);
  await expect(b.getByTestId("lobby-words")).toHaveText("You're in!");
  // Nothing is left behind for anybody to read once they are in.
  await a.getByTestId("start").click();
  await looks(a);
  const kept = async (path: string) => {
    const r = await fetch(
      `http://127.0.0.1:${PORT}/v1/projects/${PROJECT}/databases/(default)/documents/ttMeet/${number}${path}`,
      { headers: { Authorization: "Bearer owner" } }
    );
    if (r.status === 404) return "gone";
    const { fields } = (await r.json()) as {
      fields: { expireAt: { timestampValue: string } };
    };
    return Date.parse(fields.expireAt.timestampValue) <= Date.now()
      ? "shut"
      : "there";
  };
  // The number stays, shut: nobody else may have it for a while.
  await expect
    .poll(() => Promise.all(["", "/seats/1", "/seats/2"].map(kept)))
    .toEqual(["shut", "gone", "gone"]);
  await a.context().close();
  await b.context().close();
});

test("three of them, an iPad on its end and a phone", async ({ browser }) => {
  const a = await ipad(browser, { width: 744, height: 1133 });
  const b = await ipad(browser, { width: 844, height: 390 });
  const c = await ipad(browser, { width: 390, height: 844 });
  await shoot("12-front-sizes", a, b, c);
  const number = await make(a);
  for (const p of [b, c]) {
    await p.getByTestId("join").click();
    await type(p, number.slice(0, 4));
  }
  await shoot("13-number-sizes", a, b, c);
  await type(b, number.slice(4));
  await expect(b.getByTestId("lobby-words")).toHaveText("You're in!");
  await type(c, number.slice(4));
  await expect(c.getByTestId("lobby-words")).toHaveText("You're in!");
  await expect(a.getByTestId("hat-2")).toBeVisible();
  await a.waitForTimeout(600);
  await shoot("14-three-in", a, b, c);
  await a.getByTestId("start").click();
  await looks(a);
  for (const p of [b, c]) await hides(p);
  await begun(a);
  await a.waitForTimeout(900);
  await shoot("15-three-play", a, b, c);
  // One goes home: the other two go on.
  await goHome(c);
  await expect.poll(async () => (await room(a))!.players).toEqual([0, 1]);
  await hides(b);
  for (const p of [a, b, c]) await p.context().close();
});

test("the maker left alone hangs up another number", async ({ browser }) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await underWay(a, b);
  await goHome(b);
  await expect(a.getByTestId("lobby-words")).toHaveText("Blue went home");
  await a.waitForTimeout(700);
  await shoot("16-alone-again", a, b);
  await a.getByTestId("new-number").click();
  const number = await up(a);
  await b.getByTestId("join").click();
  await type(b, number);
  await expect(b.getByTestId("lobby-words")).toHaveText("You're in!");
  await a.getByTestId("start").click();
  await hides(b);
  await a.context().close();
  await b.context().close();
});

test("a hat that is lost before Start goes at once, and comes back", async ({
  browser,
}) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await together(a, b);
  const from = Date.now();
  await b.reload();
  await expect.poll(async () => (await room(a))!.players).toEqual([0]);
  await expect.poll(async () => (await room(a))!.players).toEqual([0, 1]);
  console.log(`a new page in the lobby: back in ${Date.now() - from} ms`);
  await expect(a.getByTestId("start")).toBeEnabled();
  await expect(b.getByTestId("lobby-words")).toHaveText("You're in!");
  await a.context().close();
  await b.context().close();
});

test("two releases of the game say so to both", async ({ browser }) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await b.evaluate(() => {
    const { send } = RTCDataChannel.prototype;
    RTCDataChannel.prototype.send = function (text: unknown) {
      const old = String(text).replace(/"v":"[^"]*"/, '"v":"0.1.0"');
      send.call(this, old as never);
    };
  });
  const number = await make(a);
  await b.getByTestId("join").click();
  await type(b, number);
  await expect(b.getByText("One of you has an older game.")).toBeVisible();
  await expect(a.getByText("One of you has an older game.")).toBeVisible();
  await a.waitForTimeout(500);
  await shoot("17-older-game", a, b);
  await a.context().close();
  await b.context().close();
});

test("the clock waits for an iPad that is still getting the room", async ({
  browser,
}) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await together(a, b);
  await b.evaluate(() => {
    const { table } = window.__together!;
    const drawn = table.drawn.bind(table);
    table.drawn = () => void setTimeout(drawn, 4000);
  });
  await a.getByTestId("start").click();
  await expect(a.getByTestId("loading")).toBeVisible();
  await a.waitForTimeout(1500);
  await shoot("18-getting-the-room", a, b);
  const { left } = (await view(a))!;
  await a.waitForTimeout(1000);
  expect((await view(a))!.left).toBe(left);
  await expect(a.getByTestId("loading")).toBeHidden({ timeout: 8_000 });
  await expect.poll(async () => (await view(a))!.left!).toBeLessThan(left!);
  await a.context().close();
  await b.context().close();
});

test("what came between them is told apart", async ({ browser }) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  const number = await make(a);
  // Red's page is there, and hears nobody.
  await a.evaluate(() => {
    const { place } = window.__together!.table as unknown as {
      place: { knocks: () => Promise<[]> };
    };
    place.knocks = () => Promise.resolve([]);
  });
  await b.getByTestId("join").click();
  await type(b, number);
  await expect(b.getByTestId("join-words")).toContainText(
    "They didn't answer.",
    { timeout: 30_000 }
  );
  await shoot("19-no-answer", a, b);
  await b.route(/127\.0\.0\.1/, (route) => route.abort());
  await type(b, number);
  await expect(b.getByTestId("join-words")).toContainText("No internet");
  await b.unroute(/127\.0\.0\.1/);
  await b.route(/127\.0\.0\.1/, (route) =>
    route.fulfill({ status: 403, json: {} })
  );
  await type(b, number);
  await expect(b.getByTestId("join-words")).toContainText("Our side");
  await a.context().close();
  await b.context().close();
});

test("the maker needn't wait for ever for an iPad with no room", async ({
  browser,
}) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await together(a, b);
  await b.evaluate(() => {
    window.__together!.table.drawn = () => {};
  });
  await a.getByTestId("start").click();
  await expect(a.getByTestId("loading")).toBeVisible();
  await expect(a.getByTestId("stop-waiting")).toBeHidden();
  await expect(a.getByTestId("stop-waiting")).toBeVisible({ timeout: 9_000 });
  await expect(b.getByTestId("stop-waiting")).toBeHidden();
  await shoot("20-stop-waiting", a, b);
  await a.getByTestId("stop-waiting").click();
  await expect(a.getByTestId("lobby-words")).toHaveText("Blue went home");
  await a.context().close();
  await b.context().close();
});

test("another app in front for a moment ends it for nobody", async ({
  browser,
}) => {
  const [a, b] = [await ipad(browser), await ipad(browser)];
  await underWay(a, b);
  const away = (page: Page) =>
    page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent("pagehide"));
    });
  for (const page of [a, b]) {
    await away(page);
    await page.waitForTimeout(600);
    await expect(a.getByTestId("waiting")).toBeHidden({ timeout: 20_000 });
    await expect(b.getByTestId("waiting")).toBeHidden({ timeout: 20_000 });
    for (const p of [a, b])
      expect(await room(p)).toMatchObject({
        players: [0, 1],
        round: 1,
        stage: "round",
        missing: [],
      });
  }
  await a.context().close();
  await b.context().close();
});

test("the first screen has the game's own way out", async ({ browser }) => {
  const a = await ipad(browser);
  await a.getByTestId("leave").click();
  await a.waitForURL(/\/tattletale$/);
  await a.context().close();
});

test("one that can't do it says so in a line, and has the way out", async ({
  browser,
}) => {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    Object.assign(window, { RTCPeerConnection: undefined });
  });
  const page = await context.newPage();
  await page.goto("/tattletale/together");
  await expect(page.getByTestId("cannot")).toBeVisible();
  await expect(page.getByTestId("make")).toBeHidden();
  await page.getByTestId("leave").click();
  await page.waitForURL(/\/tattletale$/);
  await context.close();
});
