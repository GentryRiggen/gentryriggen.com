import { expect, test, type Page } from "@playwright/test";
import type { Game } from "../components/tattletale/engine/Game";
import type { Save } from "../lib/tattletale/save";
import { AccountServer } from "./support/accountMock";

declare global {
  interface Window {
    __tattletale?: {
      game: Game;
      save: () => Save;
      at: (key: number) => { x: number; y: number };
      spot: (id: string) => { x: number; y: number };
      place: (f: number, x: number) => { x: number; y: number };
    };
  }
}

// Headless Chromium has no GPU and no longer falls back to software WebGL on
// its own, so ask for SwiftShader (Chromium only; WebKit refuses these flags).
test.use({
  launchOptions: [
    async ({ browserName }, use) =>
      use(
        browserName === "chromium"
          ? {
              args: [
                "--enable-unsafe-swiftshader",
                "--use-angle=swiftshader",
                "--mute-audio",
              ],
            }
          : {}
      ),
    { scope: "worker" },
  ],
});
// Software WebGL renders slowly.
test.setTimeout(180_000);

const SLOW = { timeout: 90_000 };
const main = (page: Page) => page.getByTestId("tattletale");
const isOn = (page: Page, screen: string) =>
  expect(main(page)).toHaveAttribute("data-screen", screen, SLOW);

/** One of her houses, and its six nights. */
async function toNights(page: Page, house = "house") {
  await page.getByTestId(`place-${house}`).click(SLOW);
  await page.getByTestId("side-hide").click();
  await isOn(page, "nights");
  await expect(main(page)).toHaveAttribute("data-ready", "true", SLOW);
}

async function open(
  page: Page,
  size = { width: 1133, height: 744 },
  house?: string
) {
  await page.setViewportSize(size);
  await page.goto("/tattletale");
  await toNights(page, house);
}

async function play(page: Page, night = 1) {
  await page.getByTestId(`night-${night}`).click();
  await page.getByTestId("play-things").click();
  await isOn(page, "play");
}

/** Done looking: she counts. */
async function ready(page: Page) {
  await page.getByTestId("ready").click();
  await expect.poll(async () => (await round(page)).mode, SLOW).toBe("play");
}

/** What is so in the round just now. */
const round = (page: Page) =>
  page.evaluate(() => {
    const { round: r, mode } = window.__tattletale!.game;
    return {
      mode,
      phase: r.phase,
      as: r.kid.as,
      ending: r.ending,
      x: r.kid.at.x,
    };
  });

/** That many seconds of it, without waiting for them to be drawn. */
const skip = (page: Page, seconds: number) =>
  page.evaluate((s) => window.__tattletale!.game.skip(s), seconds);

/** Past the telling, to how it went. */
async function toResult(page: Page) {
  await expect(
    page.getByTestId("tell").or(page.getByTestId("done"))
  ).toBeVisible(SLOW);
  if (await page.getByTestId("tell").isVisible())
    await page.getByTestId("tell-skip").click();
  await expect(page.getByTestId("result")).toBeVisible(SLOW);
}

/** Small things for the kitchen table; and boots, for beside the coats. */
const TABLE = ["teapot", "vase", "can", "clock", "duck", "bin"];

/** Drags one of the ten to where it looks right, and says which. */
async function plan(page: Page) {
  const to = await page.evaluate((table) => {
    const { game } = window.__tattletale!;
    const has = game.round.pocket.map((o) => o.kind as string);
    const kind = table.find((k) => has.includes(k)) ?? "boots";
    const [x, y] = kind === "boots" ? [11.5, 0.1] : [5.2, 0.95];
    return { kind, ...game.eye.toScreen(x, y, 0.56) };
  }, TABLE);
  const own = (await page.getByTestId(`own-${to.kind}`).boundingBox())!;
  await page.mouse.move(own.x + own.width / 2, own.y + own.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y + 50, { steps: 6 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
  return to.kind;
}

test("one of the ten, dragged to a good place, and she walks past", async ({
  page,
}) => {
  await open(page);
  // The same house and the same ten every time.
  await page.evaluate(() => {
    const real = Math.random;
    Math.random = () => 0.45;
    setTimeout(() => (Math.random = real), 1500);
  });
  await play(page);
  await expect(page.locator('[data-testid^="own-"]')).toHaveCount(11);
  const kind = await plan(page);
  expect((await round(page)).as).toBeNull();
  await ready(page);
  await expect.poll(async () => (await round(page)).as, SLOW).toBe(kind);

  // Night 1 is kind to somebody who stays put and holds the giggle in.
  for (let i = 0; i < 300; i += 1) {
    if ((await round(page)).mode !== "play") break;
    await page.evaluate(() => {
      const { game } = window.__tattletale!;
      for (let n = 0; n < 10; n += 1) {
        const q = game.round.kid.quiet;
        if (q?.id === "balance")
          game.hands.lean(
            -q.waves.reduce((a, w) => a + w.size * Math.sin(w.speed * q.t), 0)
          );
        const isOn =
          (q?.id === "breathe" &&
            q.turns.filter((t) => t <= q.t).length % 2 === 1) ||
          (q?.id === "sneeze" && q.t > q.secs - 0.5) ||
          (q?.id === "titters" && n % 2 === 0);
        if (isOn !== game.round.kid.touch.isDown) game.hands.key("Space", isOn);
        game.skip(0.1);
      }
    });
  }
  expect((await round(page)).ending).toBe("kettle");
  await toResult(page);

  // One photo of it, and a tap on that is the round again.
  await page.getByTestId("photo").click();
  await isOn(page, "tell");
  await toResult(page);
  await expect(page.getByTestId("next")).toBeVisible();

  // It is kept.
  await page.reload();
  await toNights(page);
  const save = await page.evaluate(() => window.__tattletale!.save());
  expect(save.rounds).toBe(1);
  expect(save.houses.gran.reached).toBe(2);

  // And it is in the album, after a reload too.
  await page.reload();
  await page.getByTestId("album-open").click(SLOW);
  await expect(page.locator("[data-dark]").first()).toBeVisible();
  await page.getByTestId(`page-${kind}`).click();
  await expect(
    page.getByTestId("album-big").getByTestId("stars")
  ).toHaveAttribute("data-lit", /[345]/);
  await page.getByTestId("album-close").click();
  await page.getByTestId("album-close").click();
  await expect(page.getByTestId("album")).toHaveCount(0);
});

test("a keep-quiet game is shown first: whole twice, then until you play", async ({
  page,
}) => {
  // Shown once already: all of it is slow to draw here.
  await page.addInitScript(() =>
    localStorage.setItem("tattletale:ui:lessons", "breathe:1:0")
  );
  await open(page);
  await play(page);
  await ready(page);
  /** Behind something, with her beside you, and it tickles. */
  const tickle = () =>
    page.evaluate(() => {
      const { round: r } = window.__tattletale!.game;
      const spot = r.house.spots.find((s) => s.f === 1)!;
      Object.assign(r.kid.at, { f: 1, x: spot.x, link: null });
      Object.assign(r.kid, { spot: spot.id, legs: [] });
      Object.assign(r.gran.at, { f: 1, x: spot.x - 2, link: null });
      r.phase = "hunt";
      r.kid.quiet = {
        id: "breathe",
        t: 0,
        secs: 5.2,
        hard: 0,
        strain: 0,
        turns: [0.55, 1.8, 2.8, 4.1],
      };
    });
  const waits = () => page.evaluate(() => window.__tattletale!.game.waits);
  const tick = () => page.evaluate(() => window.__tattletale!.game.round.tick);
  const dial = page.getByTestId("quiet");

  await tickle();
  await expect.poll(waits, SLOW).toBe("watch");
  const was = await tick();
  // Playing does nothing yet, and nobody moves.
  await dial.dispatchEvent("pointerdown", { pointerId: 1 });
  expect(await waits()).toBe("watch");
  expect(await tick()).toBe(was);
  await expect.poll(waits, SLOW).toBeNull();
  await page.evaluate(
    () => void (window.__tattletale!.game.round.kid.quiet = null)
  );
  await tickle();
  await expect.poll(waits, SLOW).toBe("press");
  const box = (await dial.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect.poll(waits, SLOW).toBeNull();
  await expect
    .poll(
      () =>
        page.evaluate(() => window.__tattletale!.game.round.kid.touch.isDown),
      SLOW
    )
    .toBe(true);
  await page.mouse.up();
});

test("the boat is another house: its own nights, kept apart, and a sea", async ({
  page,
}) => {
  await open(page, undefined, "boat");
  await play(page, 2);
  const r = await page.evaluate(() => {
    const { game } = window.__tattletale!;
    return { id: game.round.house.id, night: game.round.night.n };
  });
  expect(r).toEqual({ id: "boat", night: 2 });
  await page.getByTestId("ready").click();
  // A long roll comes, whatever you do.
  await page.evaluate(() => window.__tattletale!.game.skip(12));
  expect(
    await page.evaluate(() => window.__tattletale!.game.round.sea!.rolls.length)
  ).toBeGreaterThan(0);

  // And where you were last is where you are next time.
  await page.reload();
  await expect(page.getByTestId("place-boat")).toHaveAttribute(
    "aria-pressed",
    "true",
    SLOW
  );
  await toNights(page);
  await play(page);
  expect(
    await page.evaluate(() => window.__tattletale!.game.round.house.id)
  ).toBe("gran");
});

test("a way out of a round: asked once, then back where you chose", async ({
  page,
}) => {
  await open(page, undefined, "boat");
  await play(page, 4);
  // Before she counts there is nothing to lose: one tap.
  await page.getByTestId("leave").click();
  await isOn(page, "nights");

  await page.getByTestId("play-things").click();
  await ready(page);
  const tick = () => page.evaluate(() => window.__tattletale!.game.round.tick);
  await page.getByTestId("leave").click();
  await expect(page.getByTestId("ask-leave")).toBeVisible();
  const was = await tick();
  await page.waitForTimeout(600);
  expect(await tick()).toBe(was);
  // A slip of the thumb: on it goes.
  await page.getByTestId("leave-no").click();
  await expect(page.getByTestId("ask-leave")).toHaveCount(0);
  await expect.poll(tick, SLOW).toBeGreaterThan(was);
  await page.getByTestId("leave").click();
  await page.getByTestId("leave-yes").click();
  await isOn(page, "nights");
  await expect(page.getByTestId("night-4")).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  // And it is the first thing in the menu.
  await page.getByTestId("play-things").click();
  await ready(page);
  await page.getByTestId("game-menu-open").click();
  await page.getByTestId("menu-leave").click();
  await isOn(page, "nights");
  // Once more, and it is the title, still on the boat.
  await page.getByTestId("leave").click();
  await isOn(page, "title");
  await expect(page.getByTestId("leave")).toHaveCount(0);
  await expect(page.getByTestId("place-boat")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await page.getByTestId("game-menu-open").click();
  await expect(page.getByTestId("menu-notebook")).toBeVisible();
  await expect(page.getByTestId("menu-leave")).toHaveCount(0);
});

test("one tap each: Seek is you who looks, and a friend is the way in", async ({
  page,
}) => {
  await page.goto("/tattletale");
  // In her house there is only hiding, so these two go to her living room.
  await page.getByTestId("place-house").click(SLOW);
  await page.getByTestId("side-seek").click();
  await expect(page).toHaveURL(/inside\?place=gran&side=seek$/, SLOW);
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            (
              window as unknown as {
                __inside?: { play: { seen: { player: { role: string } } } };
              }
            ).__inside?.play.seen.player.role
        ),
      SLOW
    )
    .toBe("seek");
  // Played somewhere else, and her house is still the one that is picked.
  await page.goto("/tattletale");
  await expect(page.getByTestId("place-house")).toHaveAttribute(
    "aria-pressed",
    "true",
    SLOW
  );
  await page.getByTestId("side-friend").click();
  await expect(page).toHaveURL(/together\?place=gran$/, SLOW);
});

test("looking moves the picture and never you, and nobody counts", async ({
  page,
}) => {
  await open(page);
  await play(page);
  const was = await round(page);
  expect(was.mode).toBe("plan");
  const shot = () =>
    page.evaluate(() => ({ ...window.__tattletale!.game.eye.shot }));
  const from = await shot();
  await page.mouse.move(800, 300);
  await page.mouse.down();
  await page.mouse.move(450, 300, { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(async () => (await shot()).x, SLOW)
    .toBeGreaterThan(from.x + 0.5);
  // It glides on a little by itself, and then a tap says what it is.
  let at = NaN;
  await expect
    .poll(async () => {
      const was = at;
      at = (await shot()).x;
      return Math.abs(at - was);
    }, SLOW)
    .toBeLessThan(0.001);
  const key = await page.evaluate(() => {
    const t = window.__tattletale!;
    const isSeen = (p: { x: number; y: number }) =>
      p.x > 80 && p.x < innerWidth - 80 && p.y > 120 && p.y < innerHeight - 160;
    return t.game.round.things.find((o) => isSeen(t.at(o.key)))!.key;
  });
  const p = await page.evaluate((k) => window.__tattletale!.at(k), key);
  await page.mouse.click(p.x, p.y);
  await expect(page.getByTestId("look-at").locator("svg")).toBeVisible(SLOW);
  const now = await round(page);
  expect([now.mode, now.x, now.as]).toEqual(["plan", was.x, null]);
  // By key: in dev, Next's own badge lies over that corner.
  await expect(page.getByTestId("find-me")).toBeVisible();
  await page.keyboard.press("f");
  await expect(page.getByTestId("find-me")).toBeHidden(SLOW);
});

test("a tap on yourself goes into the room, and the sign goes out", async ({
  page,
}) => {
  await open(page);
  await play(page);
  await ready(page);
  const isIn = () => page.evaluate(() => window.__tattletale!.game.isIn);
  const settled = (into: number) =>
    expect
      .poll(
        () => page.evaluate(() => window.__tattletale!.game.eye.depth),
        SLOW
      )
      .toBe(into);
  const you = () =>
    page.evaluate(() => {
      const { f, x } = window.__tattletale!.game.round.kid.at;
      return window.__tattletale!.place(f, x);
    });
  await expect(page.getByTestId("go-out")).toBeHidden();
  // The picture glides to you first.
  let at = await you();
  await expect
    .poll(async () => {
      const was = at;
      at = await you();
      return Math.hypot(at.x - was.x, at.y - was.y);
    }, SLOW)
    .toBeLessThan(0.5);
  await page.mouse.click(at.x, at.y);
  await expect.poll(isIn, SLOW).toBe(true);
  await settled(1);
  await expect(page.getByTestId("go-out")).toBeVisible();

  // A drag looks round, and a tap on the floor in there walks you.
  const was = await round(page);
  await page.mouse.move(600, 260);
  await page.mouse.down();
  await page.mouse.move(760, 260, { steps: 6 });
  await page.mouse.up();
  expect((await round(page)).x).toBeCloseTo(was.x, 1);
  const to = await page.evaluate(() => {
    const { f, x } = window.__tattletale!.game.round.kid.at;
    return window.__tattletale!.place(f, x + 0.9);
  });
  await page.mouse.click(to.x, to.y);
  await expect
    .poll(async () => (await round(page)).x - was.x, SLOW)
    .toBeGreaterThan(0.5);
  expect(await isIn()).toBe(true);

  await page.getByTestId("go-out").click();
  await settled(0);
  await expect(page.getByTestId("go-out")).toBeHidden();

  // From outside another room is still only somewhere to go; and when you
  // leave the one you are in, the picture comes out by itself.
  const mine = await you();
  await page.mouse.click(mine.x, mine.y);
  await settled(1);
  await page.evaluate(() =>
    window.__tattletale!.game.hands.be("me", { f: 0, x: 15, y: 0 })
  );
  await settled(0);
});

test("in a room you are put by hand: further back, and turned", async ({
  page,
}) => {
  await open(page);
  await play(page);
  await ready(page);
  // A tap on one of the ten, and you are it, right here.
  await page.evaluate(() => {
    const { game } = window.__tattletale!;
    const { kind } = game.round.pocket[0];
    game.hands.be(kind, { f: 1, x: 5.1, y: 0 });
  });
  await expect.poll(async () => (await round(page)).as, SLOW).not.toBeNull();
  await page.evaluate(() => window.__tattletale!.game.goIn());
  await expect
    .poll(() => page.evaluate(() => window.__tattletale!.game.eye.depth), SLOW)
    .toBe(1);
  await page.waitForTimeout(600);
  const how = () =>
    page.evaluate(() => {
      const { kid } = window.__tattletale!.game.round;
      return { back: kid.back, turn: kid.turn, fit: kid.fit };
    });
  expect(await how()).toEqual({ back: 0, turn: 0, fit: 0 });

  const dial = (await page.getByTestId("dial").boundingBox())!;
  const mid = { x: dial.x + dial.width / 2, y: dial.y + dial.height / 2 };
  await page.mouse.move(mid.x, mid.y);
  await page.mouse.down();
  await page.mouse.move(mid.x + 60, mid.y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await how()).turn, SLOW).toBeGreaterThan(0.4);

  const at = await page.evaluate(() => {
    const { kid } = window.__tattletale!.game.round;
    return window.__tattletale!.game.eye.toScreen(kid.at.x, 2.8, -0.12);
  });
  await page.mouse.move(at.x, at.y - 8);
  await page.mouse.down();
  await page.mouse.move(at.x, at.y - 60, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await how()).back, SLOW).toBeGreaterThan(0.1);

  // From the door, as long as it is held; and nothing is different after it.
  const was = await how();
  const isPeeking = () =>
    page.evaluate(() => window.__tattletale!.game.isPeeking);
  const sign = (await page.getByTestId("from-the-door").boundingBox())!;
  await page.mouse.move(sign.x + 20, sign.y + 20);
  await page.mouse.down();
  await expect.poll(isPeeking, SLOW).toBe(true);
  await page.mouse.up();
  await expect.poll(isPeeking, SLOW).toBe(false);
  expect((await how()).turn).toBeCloseTo(was.turn, 3);

  // And as yourself again there is nothing left of it.
  await page.getByTestId("hop-out").click();
  await expect.poll(how, SLOW).toEqual({ back: 0, turn: 0, fit: 0 });
});

test("a thing can be picked up and carried upstairs", async ({ page }) => {
  await open(page);
  await play(page);
  await ready(page);
  const key = await page.evaluate(() => {
    const { round: r } = window.__tattletale!.game;
    const near = r.things
      .filter((t) => t.f === 0 && t.kind !== "lamp")
      .sort(
        (a, b) => Math.abs(a.x - r.kid.at.x) - Math.abs(b.x - r.kid.at.x)
      )[0];
    window.__tattletale!.game.hands.lift(near.key);
    return near.key;
  });
  const carried = () =>
    page.evaluate(() => window.__tattletale!.game.round.kid.carrying);
  await expect.poll(carried, SLOW).toBe(key);
  await expect(page.getByTestId("put-down")).toBeVisible(SLOW);
  const to = await page.evaluate(() => window.__tattletale!.place(1, 9));
  await page.mouse.click(to.x, to.y);
  await expect.poll(carried, SLOW).toBeNull();
  const f = await page.evaluate(
    (k) => window.__tattletale!.game.round.things.find((t) => t.key === k)!.f,
    key
  );
  expect(f).toBe(1);
});

test("a tap on the coats, and you are behind them as yourself", async ({
  page,
}) => {
  await open(page);
  await play(page);
  await ready(page);
  const spot = () =>
    page.evaluate(() => window.__tattletale!.game.round.kid.spot);
  const to = await page.evaluate(() =>
    window.__tattletale!.game.eye.toScreen(12, 1, -0.9)
  );
  await page.mouse.click(to.x, to.y);
  await expect.poll(spot, SLOW).toBe("coats");
  expect((await round(page)).as).toBeNull();
  await page.getByTestId("hop-out").click();
  await expect.poll(spot, SLOW).toBeNull();
});

test("just hiding: only you in the strip, and again is the same", async ({
  page,
}) => {
  await open(page);
  await page.getByTestId("play-hiding").click();
  await isOn(page, "play");
  await expect(page.locator('[data-testid^="own-"]')).toHaveCount(1);
  await ready(page);
  const to = await page.evaluate(() => window.__tattletale!.spot("coats"));
  await page.mouse.click(to.x, to.y);
  await expect
    .poll(
      () => page.evaluate(() => window.__tattletale!.game.round.kid.spot),
      SLOW
    )
    .toBe("coats");
  // Somebody who giggles out loud is soon found.
  await page.evaluate(() => {
    const { game } = window.__tattletale!;
    for (let n = 0; n < 1500 && game.mode === "play"; n += 1) {
      if (game.round.kid.spot) game.hands.be("me");
      game.skip(0.1);
    }
  });
  await toResult(page);
  await page.getByTestId("again").click();
  await isOn(page, "play");
  expect(await page.evaluate(() => window.__tattletale!.game.round.sort)).toBe(
    "hiding"
  );
});

test("one held over the house stays in hand while you become another", async ({
  page,
}) => {
  await open(page);
  await play(page);
  await ready(page);
  const [first, second] = await page.evaluate(() =>
    window.__tattletale!.game.round.pocket.map((o) => o.kind)
  );
  // On the way to be the first of them, with the second under a finger.
  const own = (await page.getByTestId(`own-${second}`).boundingBox())!;
  await page.mouse.move(own.x + own.width / 2, own.y + own.height / 2);
  await page.mouse.down();
  await page.mouse.move(600, 420, { steps: 6 });
  await page.evaluate((k) => window.__tattletale!.game.hands.be(k), first);
  await skip(page, 2);
  await expect.poll(async () => (await round(page)).as, SLOW).toBe(first);
  await page.mouse.move(560, 420, { steps: 3 });
  await page.mouse.up();
  await expect
    .poll(async () => {
      await skip(page, 1);
      return (await round(page)).as;
    }, SLOW)
    .toBe(second);
});

test("found isn't over: it is used up, and another is a tap away", async ({
  page,
}) => {
  await open(page);
  await play(page, 3);
  await ready(page);
  const own = page.locator('[data-testid^="own-"]');
  const first = (await own.last().getAttribute("data-testid"))!.slice(4);
  await own.last().click();
  await expect.poll(async () => (await round(page)).as, SLOW).toBe(first);
  // As something, only that is shown; a tap has the others back.
  await expect(own).toHaveCount(0);
  await expect(page.getByTestId("pocket-open")).toBeVisible();
  // She has all the time she needs to find it in the middle of the hall.
  const finds = () =>
    page.evaluate(() => window.__tattletale!.game.round.finds);
  for (let i = 0; i < 200 && (await finds()) === 0; i += 1)
    await skip(page, 0.5);
  expect(await finds()).toBe(1);
  await expect(page.getByTestId("chances")).toHaveAttribute(
    "aria-label",
    "Chances left: 2"
  );
  await expect(page.getByTestId(`own-${first}`)).toBeDisabled();
});

test("standing in the open gets you found; once more is one tap", async ({
  page,
}) => {
  await open(page);
  await play(page);
  await ready(page);
  await skip(page, 120);
  expect((await round(page)).ending).toBe("caught");
  await toResult(page);
  await expect(page.getByTestId("result")).toHaveText("She found you!");
  await page.getByTestId("again").click();
  await isOn(page, "play");
  expect((await round(page)).mode).toBe("plan");
  // The round that was told doesn't go on behind the new one.
  const { rounds } = await page.evaluate(() => window.__tattletale!.save());
  expect(rounds).toBe(1);
});

test("the keys walk you about, and the menu stops the clock", async ({
  page,
}) => {
  await open(page);
  await play(page, 2);
  await ready(page);
  const { x } = await round(page);
  await page.keyboard.down("ArrowRight");
  await expect
    .poll(async () => (await round(page)).x, SLOW)
    .toBeGreaterThan(x + 0.3);
  await page.keyboard.up("ArrowRight");
  await page.getByRole("button", { name: /menu/i }).click();
  await expect(page.getByTestId("menu-notebook")).toBeVisible();
  const was = await page.evaluate(() => window.__tattletale!.game.round.tick);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__tattletale!.game.round.tick)).toBe(
    was
  );
  await page.getByTestId("menu-notebook").click();
  await expect(page.getByTestId("notebook")).toContainText("Nothing yet");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("notebook")).toBeHidden();
});

test("marks follow the account, and another player's stay their own", async ({
  browser,
}) => {
  const server = new AccountServer();
  const KEY = "tattletale:v1";
  const mark = { never: true, fooled: false, home: false };
  const device = async (night?: number) => {
    const context = await browser.newContext();
    await server.attach(context);
    const page = await context.newPage();
    await page.goto("/tattletale");
    await expect(page.getByTestId("title")).toBeVisible(SLOW);
    if (night) {
      await page.evaluate(
        ([key, n, m]) =>
          localStorage.setItem(
            key,
            JSON.stringify({ v: 1, reached: n, rounds: 1, marks: { [n]: m } })
          ),
        [KEY, night, mark] as const
      );
      await page.reload();
      await expect(page.getByTestId("title")).toBeVisible(SLOW);
    }
    return page;
  };
  const signIn = async (page: Page, email: string) => {
    await page.getByTestId("game-menu-open").click();
    await page.getByTestId("account-button").click();
    await page.getByTestId("account-email").fill(email);
    await page.getByTestId("account-send").click();
    await expect(page.getByTestId("account-waiting")).toBeVisible();
    await page.goto(server.lastLink());
    await expect(page).toHaveURL(/\/tattletale$/, SLOW);
  };
  const nights = (page: Page) => async () =>
    page.evaluate(
      (key) =>
        Object.keys(
          JSON.parse(localStorage.getItem(key) ?? "{}").houses?.gran.marks ?? {}
        ).join(),
      KEY
    );

  const tablet = await device(1);
  await signIn(tablet, "ann@example.com");
  await expect
    .poll(
      () => server.keysOf("ann@example.com", "tattletale")?.[KEY] ?? "",
      SLOW
    )
    .toContain('"never":true');

  // Two of these drawn in software at once is more than one machine can do.
  await tablet.context().close();

  // Played on a second device before signing in there: joined.
  const phone = await device(4);
  await signIn(phone, "ann@example.com");
  await expect.poll(nights(phone), SLOW).toBe("1,4");
  await expect
    .poll(
      () => server.keysOf("ann@example.com", "tattletale")?.[KEY] ?? "",
      SLOW
    )
    .toContain('"4":');

  // Somebody else on that phone: what is there isn't put in their account.
  await phone.goto("/account");
  await phone.getByTestId("account-sign-out").click();
  await phone.goto("/tattletale");
  await expect(phone.getByTestId("title")).toBeVisible(SLOW);
  await signIn(phone, "bob@example.com");
  await expect(phone.getByTestId("title")).toBeVisible(SLOW);
  await phone.waitForTimeout(3000);
  expect(server.keysOf("bob@example.com", "tattletale")).toBeNull();
  await phone.context().close();
});

for (const [name, size] of [
  ["an iPad", { width: 744, height: 1133 }],
  ["a phone", { width: 390, height: 844 }],
  ["a phone on its side", { width: 844, height: 390 }],
] as const)
  test(`everything fits on ${name}`, { tag: "@smoke" }, async ({ page }) => {
    const fits = async (...ids: string[]) => {
      for (const id of ids)
        await expect(page.getByTestId(id)).toBeInViewport({
          ratio: 1,
          ...SLOW,
        });
    };
    await page.setViewportSize(size);
    await page.goto("/tattletale");
    // The dev server's own button lies over the first lantern.
    await page.addStyleTag({ content: "nextjs-portal { display: none }" });
    await fits("place-house", "place-gran", "place-boat");
    await fits("side-hide", "side-seek", "side-friend");
    await toNights(page);
    await fits("night-1", "night-6", "play-things", "play-hiding");
    await play(page);
    await expect(page.getByTestId("hud")).toBeVisible();
    await expect(page.getByTestId("leave")).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
  });
