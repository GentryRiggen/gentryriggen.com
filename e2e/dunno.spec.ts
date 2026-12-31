import { expect, test, type Page } from "@playwright/test";
import { QUESTIONS } from "@/lib/quiz/curriculum";
import { levelsBoat, monthBoat } from "./support/boats";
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
/** The first step of a question about something to read. */
async function haveRead(page: Page, words = ASKS.dog.passage!) {
  await expect(page.getByTestId("passage")).toContainText(words.slice(0, 12));
  await expect(talk(page)).toHaveCount(0);
  await look(page);
  await page.getByRole("button", { name: /I.ve read it/ }).click();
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
  const stub = await stubDunno(page, {
    isPaired: false,
    hasInk: false,
  });
  await page.goto("/dunno");
  for (const digit of CODE) {
    await page.getByRole("button", { name: digit, exact: true }).click();
  }
  await pickRobin(page);
  // The first time, he is theirs to dress. One tap would do.
  await expect(question(page, "Pick a color")).toBeVisible();
  await look(page);
  await page.getByRole("button", { name: "Grape" }).click();
  await expect(page.locator("[data-testid=dunno] > div")).toHaveAttribute(
    "data-ink",
    "purple"
  );
  await page.getByRole("button", { name: /the one/ }).click();
  await expect(page.getByText(/A computer checks your answers/)).toBeVisible();
  expect(stub.inks).toEqual(["robin purple"]);

  stub.next = [view()];
  await look(page);
  await page.getByRole("button", { name: "Let’s go" }).click();
  await haveRead(page);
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
  // Said, kept, and on by itself.
  await haveRead(page, ASKS.knight.passage);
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
  const kept = await page.evaluate(() => Object.keys(localStorage).sort());
  expect(kept.filter((key) => key !== "theme")).toEqual([
    "quiz:device:v1",
    "quiz:inks:v1",
  ]);
});

test("a tap starts and a tap stops, and the microphone is let go", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view() });
  await page.goto("/dunno");
  await pickRobin(page);
  await haveRead(page);
  await expect(talk(page)).toHaveAttribute("data-mic", "ready");
  // A press as quick as a double tap isn't taken.
  await look(page);
  await talk(page).click();
  await expect(page.getByText("Tap here when you’re done.")).toBeVisible();
  await page.waitForTimeout(800);
  stub.isSlow = true;
  await talk(page).click();
  // The question stays while he works on it, and nothing else can be sent.
  const wait = page.getByTestId("wait");
  await expect(wait).toContainText("Sending your words…");
  await expect(question(page, ASKS.dog.say)).toBeInViewport();
  await expect(dontKnow(page)).toHaveCount(0);
  await expect(wait).toContainText("Dunno is listening…");
  await expect(wait).toContainText(/thinking it over|writing it down/, {
    timeout: 9_000,
  });
  await expect(wait).toContainText("I’ve still got your words.", {
    timeout: 12_000,
  });
  await expect(question(page, ASKS.dog.say)).toBeInViewport();
  expect(await micsOpen(page)).toBe(0);
  stub.isSlow = false;
});

test("typing is always there, and stays from question to question", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view() });
  await page.goto("/dunno");
  await pickRobin(page);
  await haveRead(page);
  await look(page);
  await page.getByRole("button", { name: "Type it" }).click();
  const box = page.getByRole("textbox", { name: "Type your answer" });
  await expect(box).toBeFocused();
  await box.fill("he hid the bone");
  stub.next = [view({ index: 1, turn: 1, ask: ASKS.knight })];
  await page.getByRole("button", { name: "Send" }).click();
  await haveRead(page, ASKS.knight.passage);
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
  const { say } = QUESTIONS.find((q) => !q.passage && !q.choices)!;
  await stubDunno(page, {
    hasClips: true,
    round: view({ ask: { ...ASKS.dog, say, passage: undefined } }),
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
  await haveRead(page);
  await expect(question(page, ASKS.dog.say)).toBeVisible();
  await speakFor(page, 60_000);
  await look(page);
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
  await haveRead(page);
  await expect(talk(page)).toHaveAttribute("data-mic", "warming");
  await look(page);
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
  await haveRead(page);
  for (let go = 1; go <= 2; go += 1) {
    await expect(talk(page)).toHaveAttribute("data-mic", "ready");
    await expect(page.getByRole("textbox")).toHaveCount(0);
    await look(page);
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
  await haveRead(page, ASKS.knight.passage);
  await expect(question(page, ASKS.knight.say)).toBeVisible();
});

test("an answer survives the Wi-Fi going, and is sent once", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view() });
  await page.goto("/dunno");
  await pickRobin(page);
  await haveRead(page);
  await expect(question(page, ASKS.dog.say)).toBeVisible();
  stub.isOffline = true;
  await look(page);
  await dontKnow(page).click();
  await expect(page.getByText("Waiting for the internet")).toBeVisible();
  stub.next = [view({ turn: 1, index: 1, ask: ASKS.knight })];
  stub.isOffline = false;
  await page.getByRole("button", { name: "Try now" }).click();
  await haveRead(page, ASKS.knight.passage);
  await expect(question(page, ASKS.knight.say)).toBeVisible();
  expect(new Set(stub.sent.map(({ clientId }) => clientId)).size).toBe(1);
});

test("a round ends with what they taught him, and a note waits for them", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view({ ask: ASKS.ship }) });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(page.getByRole("button", { name: "shop" })).toBeVisible();
  const over = view({
    status: "waiting",
    ask: null,
    index: 8,
    turn: 1,
    recap: {
      known: [{ page: "7 and 3 more make 10.", doodle: "frame", back: "got" }],
      later: [{ about: "why seeds need water", doodle: "drop" }],
    },
  });
  stub.next = [over];
  await look(page);
  await dontKnow(page).click();
  await expect(question(page, "Today you taught me")).toBeVisible();
  await expect(page.getByText("7 and 3 more make 10.")).toBeVisible();
  await expect(page.getByText("Why seeds need water")).toBeVisible();
  await expect(page.getByText(/Last time, this one got away/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Another round" })
  ).toBeInViewport({ ratio: 1 });
  stub.round = view({ ...over, status: "approved" });
  stub.cheer = "I loved your ten.";
  stub.boat = { ...monthBoat(), fresh: ["Tell how many more make 10"] };
  await look(page);
  await page.getByRole("button", { name: /s enough/ }).click();
  await pickRobin(page);
  await expect(question(page, "A note for you")).toBeVisible();
  await expect
    .poll(async () => (await said(page)).join(" "))
    .toContain("Your grown-up says: I loved your ten. Approved!");
  await expect(page.getByText("Tell how many more make 10")).toBeVisible();
  await expect
    .poll(async () => (await said(page)).join(" "))
    .toContain("Look what you can do now. Tell how many more make 10.");
});

test("a harder one is there for who wants it, and is praised", async ({
  page,
}) => {
  const line = Array.from({ length: 5 }, () => ({
    is: "known" as const,
    doodle: "drop" as const,
  }));
  const six = { total: 6, index: 5, line: [...line, null] };
  const choices = ["Yes, a tricky one", "Not today"].map((label, id) => ({
    id: String(id),
    label,
  }));
  const stub = await stubDunno(page, {
    round: view({
      ...six,
      tricky: "offer",
      ask: { ...ASKS.huge, say: "Want a tricky one?", choices },
    }),
  });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(question(page, "Want a tricky one?")).toBeVisible();
  stub.next = [
    view({
      ...six,
      tricky: "on",
      ask: ASKS.huge,
      turn: 1,
      lead: "Okay! Here comes a tricky one.",
    }),
    view({
      total: 6,
      index: 6,
      turn: 2,
      status: "waiting",
      ask: null,
      feedback: "yes",
      lead: "Yes! That was a tricky one, and you got it!",
      recap: {
        known: [
          { page: "It says ship.", doodle: "boat" },
          { page: "Enormous is very big.", doodle: "drop", isTricky: true },
        ],
        later: [],
      },
    }),
  ];
  await look(page);
  await page.getByRole("button", { name: "Yes, a tricky one" }).click();
  await page.getByRole("button", { name: /my answer/ }).click();
  await expect(page.getByText("A tricky one", { exact: true })).toBeVisible();
  await look(page);
  await page.getByRole("button", { name: "very big" }).click();
  await page.getByRole("button", { name: /my answer/ }).click();
  await expect(question(page, "Today you taught me")).toBeVisible();
  // First of all of them.
  await expect(page.getByText(/That was a tricky one/)).toBeVisible();
  await expect(page.getByText("Enormous is very big.")).toBeVisible();
});

test("Dunno's own work comes last, and they put him right", async ({
  page,
}) => {
  const claim = "A robot has 5 rows of 3 buttons. I got 8.";
  const stub = await stubDunno(page, {
    round: view({ total: 1, ask: ASKS.ship }),
  });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(page.getByRole("button", { name: "shop" })).toBeVisible();
  const check = view({
    total: 2,
    index: 1,
    turn: 1,
    ask: {
      say: `${claim} Am I right?`,
      isReadAloud: false,
      isTap: true,
      choices: [
        { id: "0", label: "Yes" },
        { id: "1", label: "No" },
      ],
    },
    feedback: "yes",
    lead: "Yes! It says ship.",
    check: { claim, says: "Now you check me." },
  });
  const then = view({
    ...check,
    turn: 2,
    canType: true,
    ask: { say: "Where did I go wrong?", isReadAloud: false, isTap: false },
    lead: "Oh no. Show me.",
    check: { claim, says: "Oh no. Show me." },
  });
  stub.next = [
    check,
    then,
    view({
      ...then,
      status: "waiting",
      total: 1,
      turn: 3,
      ask: null,
      lead: "Oh! 15. 5 rows of 3 is 15.",
      recap: { known: [{ page: "It says ship.", doodle: "boat" }], later: [] },
      check: {
        claim,
        says: "Oh! 15.",
        end: { look: "5 rows of 3 is 15.", wasRight: false },
      },
    }),
  ];
  await look(page);
  await dontKnow(page).click();
  await expect(question(page, `${claim} Am I right?`)).toBeVisible();
  await look(page);
  await page.getByRole("button", { name: "No", exact: true }).click();
  await page.getByRole("button", { name: "That’s my answer" }).click();
  await expect(question(page, "Where did I go wrong?")).toBeVisible();
  await expect(page.getByTestId("working")).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("Teach me!")).toBeInViewport({ ratio: 1 });
  await look(page);
  await dontKnow(page).click();
  await expect(page.getByText("5 rows of 3 is 15.")).toBeVisible();
  // The last thing said, and then on to the end by itself.
  await expect(question(page, "Today you taught me")).toBeVisible();
  expect((await said(page)).join(" ")).toContain("Oh! 15. 5 rows of 3 is 15.");
});

test("a grown-up's set hangs on the line, and is played from there", async ({
  page,
}) => {
  const errors = watch(page);
  const own = { id: "round-2", total: 2 };
  const stub = await stubDunno(page, {
    round: view({ status: "approved", ask: null, index: 8 }),
    sets: [
      { id: "lighthouse000001", title: "Lighthouses", left: 2 },
      { id: "sharks0000000001", title: "Hammerhead sharks", left: 0 },
    ],
  });
  await page.goto("/dunno");
  await pickRobin(page);
  const set = page.getByRole("button", { name: "Lighthouses" });
  await expect(set).toBeVisible();
  // The other one is done with, and an ordinary round is still the way on.
  await expect(page.getByText("Hammerhead sharks")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "New questions" })
  ).toBeVisible();
  await expect
    .poll(async () => (await said(page)).join(" "))
    .toContain("From your grown-up: Lighthouses.");

  stub.next = [view({ ...own, ask: ASKS.light })];
  await look(page);
  await set.click();
  // Nothing to read first, and no lesson: straight to the question.
  await expect(question(page, ASKS.light.say)).toBeVisible();
  expect(stub.begun).toEqual(["lighthouse000001"]);
  expect(await said(page)).toContain("Lighthouses");
  await expect(talk(page)).toHaveAttribute("data-mic", "ready");

  // The answer, and the same once more in other words.
  const lead = "That's okay. So ships can see it. Now you tell me.";
  const { otherWay } = ASKS.light;
  const more = { ...ASKS.light, say: otherWay, otherWay: undefined };
  stub.next = [view({ ...own, turn: 1, ask: more, feedback: "answer", lead })];
  await look(page);
  await dontKnow(page).click();
  await expect(question(page, otherWay)).toBeVisible();
  expect(await said(page)).toContain(lead);

  // Right: he says why, and hangs up a plain drawing.
  const reason = "Ships can see a tall light from far away.";
  stub.next = [
    view({
      ...own,
      index: 1,
      turn: 2,
      ask: ASKS.keeper,
      feedback: "yes",
      lead: `Yes! ${reason}`,
      line: [{ is: "known", doodle: "bang" }, null],
    }),
  ];
  await look(page);
  await page.getByRole("button", { name: "Type it" }).click();
  await page.getByRole("textbox").fill("so ships see it");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(question(page, ASKS.keeper.say)).toBeVisible();
  expect(await said(page)).toContain(`Yes! ${reason}`);
  const drawn = page.locator('[data-sheet="0"] svg').first().locator("path");
  await expect(drawn.first()).toBeAttached();

  const recap = {
    known: [{ page: reason, doodle: "bang" as const }],
    later: [{ about: "who kept the light", doodle: "bang" as const }],
  };
  stub.next = [
    view({ ...own, status: "waiting", ask: null, index: 2, turn: 3, recap }),
  ];
  stub.sets = [{ id: "lighthouse000001", title: "Lighthouses", left: 0 }];
  await look(page);
  await page.getByRole("button", { name: "a keeper" }).click();
  await page.getByRole("button", { name: "That’s my answer" }).click();
  await expect(question(page, "Today you taught me")).toBeVisible();
  await expect(page.getByText(reason)).toBeVisible();
  await expect(page.getByText("Who kept the light")).toBeVisible();
  // It is off the line now.
  await look(page);
  await page.getByRole("button", { name: /s enough/ }).click();
  await pickRobin(page);
  await expect(question(page, "Hi, Robin!")).toBeVisible();
  await expect(set).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the rest of a set is there when the first of it is done", async ({
  page,
}) => {
  const set = { id: "lighthouse000001", title: "Lighthouses", left: 5 };
  const setId = set.id;
  const sheet = (n: number) => ({
    page: `Ships can see light number ${n} from far away.`,
    doodle: "boat" as const,
  });
  const recap = {
    known: [1, 2, 3].map(sheet),
    later: ["what ships do in thick fog", "who painted the stripes"].map(
      (about) => ({ about, doodle: "bang" as const })
    ),
  };
  const stub = await stubDunno(page, {
    round: view({ setId, ask: ASKS.keeper }),
    sets: [],
  });
  await page.goto("/dunno");
  await pickRobin(page);
  stub.next = [
    view({ setId, status: "waiting", ask: null, index: 5, turn: 9, recap }),
  ];
  stub.sets = [set];
  await expect(page.getByRole("button", { name: "a keeper" })).toBeVisible();
  await look(page);
  await dontKnow(page).click();
  const rest = page.getByRole("button", { name: "More of Lighthouses" });
  await expect(rest).toBeVisible();
  for (const [width, height] of [
    [390, 664],
    [375, 667],
    [744, 1063],
    [1024, 698],
  ]) {
    await page.setViewportSize({ width, height });
    for (const name of ["More of Lighthouses", "Another round"]) {
      await expect(page.getByRole("button", { name })).toBeInViewport({
        ratio: 1,
      });
    }
  }
  await expect
    .poll(async () => (await said(page)).join(" "))
    .toContain("More of Lighthouses?");
  stub.next = [view({ setId, ask: ASKS.light })];
  await look(page);
  await rest.click();
  await expect(question(page, ASKS.light.say)).toBeVisible();
  expect(stub.begun).toEqual([setId]);
});

const TITLES = ["Lighthouses", "Hammerhead sharks at night", "The planets"];
const HANGING = TITLES.map((title, i) => ({ id: `set${i}`, title, left: 5 }));

/** Every card above the ground, with the way on and the games side by side. */
async function allFits(page: Page, titles: string[], goOn: string) {
  for (const [width, height] of [
    [390, 664],
    [375, 667],
    [744, 1063],
    [1024, 698],
  ]) {
    await page.setViewportSize({ width, height });
    const boxOf = async (name: string) =>
      (await page.getByRole("button", { name, exact: true }).boundingBox())!;
    const [go, games] = [await boxOf(goOn), await boxOf("Play")];
    for (const { x, y, ...box } of [go, games]) {
      expect(x + box.width).toBeLessThanOrEqual(width);
      expect(y + box.height).toBeLessThanOrEqual(height);
    }
    expect(go.x + go.width).toBeLessThan(games.x);
    for (const title of titles) {
      const card = await boxOf(title);
      expect(card.y + card.height).toBeLessThan(go.y);
    }
  }
}

test("three sets, the round and the games are there without scrolling", async ({
  page,
}) => {
  await stubDunno(page, {
    round: view({ status: "waiting", ask: null }),
    sets: HANGING,
  });
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/dunno");
  await pickRobin(page);
  await allFits(page, TITLES, "Let’s go");
});

test("sets wait for another go at some, with everything in sight", async ({
  page,
}) => {
  await stubDunno(page, { round: view({ status: "redo" }), sets: HANGING });
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(page.getByText("Next, from your grown-up")).toBeVisible();
  await allFits(page, TITLES.slice(0, 2), "Let’s go");
});

test("a set waits for the round there is, with Carry on and Play", async ({
  page,
}) => {
  const errors = watch(page);
  const stub = await stubDunno(page, {
    round: view({ index: 2 }),
    sets: HANGING,
  });
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(page.getByTestId("passage")).toBeVisible();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "Stop for now" }).click();
  await expect(page.getByText("Next, from your grown-up")).toBeVisible();
  await allFits(page, TITLES.slice(0, 2), "Carry on");
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "Lighthouses" }).click();
  await expect(page.getByText(/First your questions\./)).toBeVisible();
  expect(stub.begun).toEqual([]);
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.getByTestId("passage")).toBeVisible();
  expect(errors).toEqual([]);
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
    await haveRead(page, ASKS.robot.passage);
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

test("with no microphone, typing is there without looking for it", async ({
  page,
}) => {
  const stub = await stubDunno(page, { round: view(), micOpensIn: null });
  await page.goto("/dunno");
  await pickRobin(page);
  await haveRead(page, ASKS.dog.passage);
  const help = page.getByRole("heading", { name: "I can’t hear you yet" });
  // The first press finds out: one as quick as a double tap isn't taken.
  await expect(async () => {
    if (!(await help.isVisible())) await talk(page).click({ timeout: 500 });
    await expect(help).toBeVisible({ timeout: 500 });
  }).toPass();
  const box = page.getByRole("textbox", { name: "Type your answer" });
  const sheet = page.locator("[data-sheet='1']");
  for (const [width, height] of [
    [1133, 744],
    [1133, 640],
    [744, 1133],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(box).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Send" })).toBeInViewport({
      ratio: 1,
    });
    // Nothing is over the places on the line.
    const [place, below] = await Promise.all([
      sheet.boundingBox(),
      page.locator("main").boundingBox(),
    ]);
    expect(place!.y + place!.height).toBeLessThan(below!.y + 14);
  }
  await box.fill("he smelled the bone");
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => stub.sent.length).toBe(1);
});

test("their boat has a room for everything, and starts a round", async ({
  page,
}) => {
  const errors = watch(page);
  const stub = await stubDunno(page, { boat: monthBoat() });
  await page.goto("/dunno");
  await pickRobin(page);
  const way = page.getByRole("button", { name: "My boat" });
  const go = page.getByRole("button", { name: "Let’s go" });
  const next = page.getByRole("button", { name: /^Main idea/ });
  await expect(way).toBeVisible();
  await look(page);
  await way.click();
  await expect(question(page, "My boat")).toBeVisible();
  await expect
    .poll(async () => (await said(page)).join(" "))
    .toContain("Next up: Main idea.");
  for (const [width, height] of [
    [1133, 744],
    [1133, 640],
    [744, 1133],
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(go).toBeInViewport({ ratio: 1 });
    await next.scrollIntoViewIfNeeded();
    const room = await next.boundingBox();
    expect(Math.min(room!.width, room!.height)).toBeGreaterThanOrEqual(64);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth
      )
    ).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await look(page);
  await page.getByRole("button", { name: /^Multiplying/ }).click();
  const card = page.getByRole("dialog");
  await expect(card).toContainText("3 rows of 4 is 12. Count every row!");
  await expect(card.locator('[data-step="done"]')).toContainText(
    "Count groups of 2"
  );
  await expect(card.locator('[data-step="next"]')).toContainText(
    "Tell if groups are equal"
  );
  await look(page);
  await card.getByRole("button", { name: "Back to my boat" }).click();
  await expect(card).toHaveCount(0);
  await look(page);
  await page.getByRole("button", { name: /rooms mean/ }).click();
  await expect(card).toContainText("You were right on two different days.");
  await look(page);
  await page.keyboard.press("Escape");
  stub.next = [view()];
  await look(page);
  await go.click();
  await expect(page.getByTestId("passage")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a napping room is woken, and one is asked for", async ({ page }) => {
  const errors = watch(page);
  const stub = await stubDunno(page, { boat: levelsBoat() });
  await page.goto("/dunno");
  await pickRobin(page);
  await look(page);
  await page.getByRole("button", { name: "My boat" }).click();
  await expect(question(page, "My boat")).toBeVisible();
  const heard = async () => (await said(page)).join(" ");
  await expect
    .poll(heard)
    .toContain("You’re ready for harder ones: Word meaning!");
  const card = page.getByRole("dialog");
  for (const [room, wish, answer] of [
    ["Place value", "Wake it up", "It’s awake! I’ll ask you about it again."],
    ["Working it out", "Ask me one next time", "I’ll ask you one next time."],
  ]) {
    await look(page);
    await page.getByRole("button", { name: new RegExp(`^${room}`) }).click();
    await look(page);
    await card.getByRole("button", { name: wish }).click();
    await expect(card).toContainText(answer);
    await expect.poll(heard).toContain(answer);
    await look(page);
    await card.getByRole("button", { name: "Back to my boat" }).click();
    await expect(card).toHaveCount(0);
  }
  expect(stub.wishes).toEqual([
    "robin wake place-value",
    "robin ask inference",
  ]);
  expect(errors).toEqual([]);
});

test("an older function has no boat, and the home is as it was", async ({
  page,
}) => {
  const errors = watch(page);
  await stubDunno(page);
  await page.goto("/dunno");
  await pickRobin(page);
  await expect(page.getByRole("button", { name: "Let’s go" })).toBeVisible();
  await look(page);
  await expect(page.getByRole("button", { name: "My boat" })).toHaveCount(0);
  expect(errors).toEqual([]);
});
