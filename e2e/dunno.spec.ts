import { expect, test, type Page } from "@playwright/test";
import { QUESTIONS } from "@/lib/quiz/curriculum";
import {
  ASKS,
  CODE,
  micsOpen,
  said,
  speakFor,
  stubDunno,
  view,
} from "./support/dunnoStub";

// The children's page, played against a stand-in for its function, its voice
// and its microphone. The recorder and the WAV it makes are real.

const robin = (page: Page) => page.getByRole("button", { name: "Robin" });
/** Nobody taps a screen they haven't seen, and one that is new ignores it. */
const look = (page: Page) => page.waitForTimeout(600);
async function pickRobin(page: Page) {
  await expect(robin(page)).toBeVisible();
  await look(page);
  await robin(page).click();
}
const dontKnow = (page: Page) =>
  page.getByRole("button", { name: /I don.t know/ });
const talk = (page: Page) => page.locator("button[data-mic]");
const question = (page: Page, words: string) =>
  page.getByRole("heading", { name: words });

/** Every page is watched for errors, and for calls to anywhere else. */
function watch(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // A refused or dropped call is part of some of these.
    if (message.type() === "error" && !/Failed to load/.test(message.text())) {
      errors.push(message.text());
    }
  });
  return errors;
}

test("pairs, plays a round, learns something, and carries on after a reload", async ({
  page,
}) => {
  const errors = watch(page);
  const stub = await stubDunno(page, { isPaired: false });
  await page.goto("/dunno");
  for (const digit of CODE) {
    await page.getByRole("button", { name: digit, exact: true }).click();
  }
  await pickRobin(page);
  await expect(page.getByText(/A computer checks your answers/)).toBeVisible();

  stub.next = [view()];
  await look(page);
  await page.getByRole("button", { name: "Let’s go" }).click();
  await expect(question(page, ASKS.dog.say)).toBeVisible();
  // Ready before anybody presses, and only once the question has been read.
  await expect(talk(page)).toHaveAttribute("data-mic", "ready");
  expect((await said(page)).join(" ")).not.toContain("Sam hid the bone");

  // A right answer, held.
  stub.next = [
    view({
      index: 1,
      turn: 1,
      ask: ASKS.knight,
      feedback: "yes",
      lead: "That's right!",
    }),
  ];
  await talk(page).hover();
  await page.mouse.down();
  // The beeps are heard, and the bars move with them.
  await expect(page.getByText("I can hear you!")).toBeVisible();
  const lastBar = page.locator("[data-wave] > *").last();
  await expect
    .poll(async () => (await lastBar.boundingBox())?.height ?? 0)
    .toBeGreaterThan(20);
  await page.waitForTimeout(600);
  await page.mouse.up();
  await expect(question(page, ASKS.knight.say)).toBeVisible();
  const [clip] = stub.sent;
  expect(clip.type).toBe("audio/wav");
  expect(clip.body?.toString("latin1", 0, 4)).toBe("RIFF");
  expect(clip.body?.readUInt32LE(24)).toBe(16_000);
  expect(clip.body?.length).toBeGreaterThan(16_000);
  expect(Number(clip.thinkMs)).toBeGreaterThan(0);

  // "I don't know" opens its lesson, and the passage is read to them now.
  stub.next = [
    view({
      index: 1,
      turn: 2,
      ask: ASKS.readBack,
      feedback: "lesson",
      lead: "That's okay. Let's read it together.",
      readPassageToThem: true,
    }),
  ];
  await look(page);
  await dontKnow(page).click();
  await expect(question(page, ASKS.readBack.say)).toBeVisible();
  await expect(talk(page)).toHaveAttribute("data-mic", "ready");
  const lines = await said(page);
  expect(lines.slice(-2)).toEqual([ASKS.readBack.say, ASKS.readBack.passage]);

  // Opened again: the same step, and nothing about the last answer.
  await page.reload();
  await pickRobin(page);
  await expect(question(page, ASKS.readBack.say)).toBeVisible();
  expect(await said(page)).not.toContain(
    "That's okay. Let's read it together."
  );

  stub.next = [
    view({
      status: "waiting",
      ask: null,
      index: 8,
      turn: 3,
      feedback: "yes",
      lead: "You got it!",
    }),
  ];
  await look(page);
  await dontKnow(page).click();
  await expect(page.getByText("That’s a round!")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Another round" })
  ).toBeVisible();
  expect(await micsOpen(page)).toBe(0);
  stub.round = view({ status: "approved", ask: null, index: 8, turn: 3 });
  await page.reload();
  await pickRobin(page);
  await expect(page.getByText("Approved!")).toBeVisible();

  expect(errors).toEqual([]);
  expect(stub.others).toEqual([]);
  // "theme" is the site's own light or dark, written on every page.
  const kept = await page.evaluate(() => Object.keys(localStorage));
  expect(kept.filter((key) => key !== "theme")).toEqual(["quiz:device:v1"]);
});

test("a tap starts and a tap stops, and the microphone is let go", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view() });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(talk(page)).toHaveAttribute("data-mic", "ready");
  await talk(page).click();
  await expect(page.getByText("Tap here when you’re done.")).toBeVisible();
  await page.waitForTimeout(800);
  stub.isSlow = true;
  await talk(page).click();
  await expect(page.getByText("Let me think about that.")).toBeVisible();
  expect(await micsOpen(page)).toBe(0);
  stub.isSlow = false;
});

test("typing is always there, and stays from question to question", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view() });
  await page.goto("/dunno");
  await pickRobin(page);
  await look(page);
  await page.getByRole("button", { name: "Type it" }).click();
  const box = page.getByRole("textbox", { name: "Type your answer" });
  await expect(box).toBeFocused();
  await box.fill("he hid the bone");
  stub.next = [view({ index: 1, turn: 1, ask: ASKS.knight })];
  await page.getByRole("button", { name: "Send" }).click();
  await expect(question(page, ASKS.knight.say)).toBeVisible();
  expect(stub.sent[0].body?.toString()).toBe('{"typed":"he hid the bone"}');
  await expect(box).toBeVisible();
  await look(page);
  await page.getByRole("button", { name: "Talk instead" }).click();
  await expect(talk(page)).toBeVisible();
});

test("speaks with its own voice, word by word, and leaves the iPad's alone", async ({
  page,
}) => {
  const { say, passage } = QUESTIONS.find((q) => q.passage && !q.hearFirst)!;
  await stubDunno(page, {
    hasClips: true,
    round: view({ ask: { ...ASKS.dog, say, passage } }),
  });
  await page.goto("/dunno");
  // The browser that comes with Playwright may have no AAC at all.
  const canPlay = await page.evaluate(() =>
    new Audio().canPlayType('audio/mp4; codecs="mp4a.40.5"')
  );
  test.skip(!canPlay, "no AAC in this browser");
  await pickRobin(page);
  const lit = page.locator("[data-lit]");
  const words = new Set<string>();
  // First it says hello and how to answer, at the pace it really speaks.
  await expect
    .poll(
      async () => {
        const [word] = await lit.allTextContents();
        if (word) words.add(word);
        return words.size;
      },
      { timeout: 30_000, intervals: [60] }
    )
    .toBeGreaterThan(3);
  await expect(talk(page)).toHaveAttribute("data-mic", "ready", {
    timeout: 30_000,
  });
  // Woken by the first tap with a line of nothing, in case it is needed.
  expect((await said(page)).join("").trim()).toBe("");
});

test("a press stops the voice and answers at once", async ({ page }) => {
  await stubDunno(page, { round: view(), micOpensIn: 2_500 });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(question(page, ASKS.dog.say)).toBeVisible();
  await speakFor(page, 60_000);
  await page.getByRole("button", { name: "Hear it again" }).click();
  await talk(page).click();
  await expect(page.getByText("Getting ready…")).toBeVisible();
  await expect(page.getByText("Nearly there…")).toBeVisible();
  await expect(page.getByText(/I’m listening!|I can hear you!/)).toBeVisible();
});

test("a microphone that never opens gives the button back", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view(), micOpensIn: 1e9 });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(talk(page)).toHaveAttribute("data-mic", "warming");
  for (let go = 0; go < 2; go += 1) {
    await talk(page).click();
    await expect(talk(page)).toContainText("Try again", { timeout: 7_000 });
  }
  await page.getByRole("textbox").fill("the bone was there");
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => stub.sent.length).toBe(1);
  expect(stub.sent[0].body?.toString()).toBe('{"typed":"the bone was there"}');
});

test("recordings that are always turned down don't go round for ever", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view() });
  stub.refusesClips = "bad_audio";
  await page.goto("/dunno");
  await pickRobin(page);
  for (let go = 1; go <= 2; go += 1) {
    await expect(talk(page)).toHaveAttribute("data-mic", "ready");
    await expect(page.getByRole("textbox")).toHaveCount(0);
    await talk(page).click();
    await expect(talk(page)).toHaveAttribute("data-mic", "listening");
    await page.waitForTimeout(800);
    await talk(page).click();
    await expect(page.getByText(/That one didn.t reach me/)).toBeVisible();
    expect((await said(page)).join()).toContain("Tell me once more.");
  }
  await page.getByRole("textbox").fill("the bone");
  stub.next = [view({ turn: 1, index: 1, ask: ASKS.knight })];
  await page.getByRole("button", { name: "Send" }).click();
  await expect(question(page, ASKS.knight.say)).toBeVisible();
});

test("an answer survives the Wi-Fi going, and is sent once", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view() });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(question(page, ASKS.dog.say)).toBeVisible();
  stub.isOffline = true;
  await look(page);
  await dontKnow(page).click();
  await expect(page.getByText("Waiting for the internet")).toBeVisible();
  stub.next = [view({ turn: 1, index: 1, ask: ASKS.knight })];
  stub.isOffline = false;
  await page.getByRole("button", { name: "Try now" }).click();
  await expect(question(page, ASKS.knight.say)).toBeVisible();
  expect(new Set(stub.sent.map(({ clientId }) => clientId)).size).toBe(1);
});

test("tapping picks, then sends, and never opens the microphone", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view({ ask: ASKS.ship }) });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(page.getByRole("button", { name: "shop" })).toBeVisible();
  await look(page);
  await page.getByRole("button", { name: "shop" }).click();
  await page.getByRole("button", { name: "ship" }).click();
  expect(stub.sent).toHaveLength(0);
  // Heard, never shown: or they would only have to match the letters.
  expect(await said(page)).toContain(ASKS.ship.say);
  await expect(page.getByText(ASKS.ship.say)).toHaveCount(0);
  stub.next = [view({ turn: 1, ask: ASKS.clocks })];
  await page.getByRole("button", { name: "That’s my answer" }).click();
  await expect(page.getByRole("button", { name: "Picture D" })).toBeVisible();
  await look(page);
  await page.getByRole("button", { name: "Picture D" }).click();
  expect(stub.sent[0].body?.toString()).toBe('{"tapped":"1"}');
  expect(await micsOpen(page)).toBe(0);
});

test(
  "fits an iPad and a phone, with the answer always in reach",
  {
    tag: "@smoke",
  },
  async ({ page }) => {
    await stubDunno(page, { round: view({ ask: ASKS.robot }) });
    await page.goto("/dunno");
    await pickRobin(page);
    await expect(question(page, ASKS.robot.say)).toBeVisible();
    for (const [width, height] of [
      [744, 1133],
      [1133, 744],
      [390, 700],
    ]) {
      await page.setViewportSize({ width, height });
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(sideways).toBeLessThanOrEqual(0);
      await expect(dontKnow(page)).toBeInViewport({ ratio: 1 });
    }
  }
);
