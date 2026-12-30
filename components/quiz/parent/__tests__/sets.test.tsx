import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { item, round } from "@/lib/quiz/client/__tests__/parentFixtures";
import {
  ownCard,
  type ParentSet,
  type SetCard,
  type SetChange,
} from "@/lib/quiz/sets";
import { button, calls, open, press, setUp, world } from "./parentHarness";

jest.mock("@/lib/firebase/client");
jest.mock("@/lib/firebase/config", () => ({
  isFirebaseConfigured: () => true,
}));
jest.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ variable: "font" }),
}));

const WHY = "Why is the light up so high?";
const WHO = "Who kept the light?";
const card = (n: number, say: string, answer: string): SetCard => ({
  ...ownCard(say, answer),
  id: `set-a-${n}`,
  otherWay: `In other words ${n}?`,
});
const made = (change: Partial<ParentSet> = {}): ParentSet => ({
  id: "a",
  title: "Lighthouses",
  topic: "Lighthouses",
  kidIds: ["robin"],
  status: "draft",
  version: 0,
  createdAt: 1,
  questions: [
    card(1, WHY, "So ships far away can see it."),
    card(2, WHO, "A keeper."),
  ],
  isChecked: true,
  isDeleting: false,
  ...change,
});

/** What the function has, and what Claude says next. */
let sets: ParentSet[];
let draft: object;
let checked: () => object;
let another: object;
const SAVE = /^POST \/parent\/sets\/(\w+)$/;

beforeEach(() => {
  setUp();
  sets = [];
  draft = { set: made({ isChecked: false }) };
  checked = () => ({ set: made() });
  another = { question: { ...ownCard("What is a foghorn for?", "Fog.") } };
  world.more = (call, body) => {
    if (call === "GET /parent/sets") return { sets };
    if (call === "GET /parent/notes") return { notes: [] };
    if (call === "POST /parent/try/deal") {
      const isWhole = (body as { set?: string }).set !== undefined;
      return { questionIds: isWhole ? ["set-a-1", "set-a-2"] : [] };
    }
    if (call === "POST /parent/sets/draft") {
      if ("set" in draft) sets = [(draft as { set: ParentSet }).set];
      return draft;
    }
    if (call === "POST /parent/sets/another") return another;
    if (call.endsWith("/check")) return checked();
    if (call.startsWith("GET /parent/sets/")) {
      return { set: sets.find(({ id }) => call.endsWith(`/${id}`)) };
    }
    const id = SAVE.exec(call)?.[1];
    if (id) {
      const change = body as SetChange;
      const set = made({ ...change, id, status: "given" });
      set.version = change.version + 1;
      sets = [set];
      return { set };
    }
    return undefined;
  };
});

const lastSaved = () =>
  world.sent.filter(({ call }) => SAVE.test(call)).pop()?.body as SetChange;
const openSets = async () => {
  await open();
  await press("Sets");
  await screen.findByRole("heading", { name: "Make a set" });
};
const openSet = async (set = made()) => {
  sets = [set];
  await openSets();
  await press(new RegExp(set.title));
  await screen.findByRole("textbox", { name: /The set’s name/ });
};
const typeIn = async (name: string | RegExp, text: string) => {
  const field = screen.getByRole("textbox", { name });
  await userEvent.clear(field);
  if (text) await userEvent.type(field, text);
};
const question = (n: number) =>
  within(screen.getByRole("article", { name: `Question ${n}` }));

describe("asking for a set", () => {
  it("goes from a topic to the child having it", async () => {
    await openSets();
    expect(screen.getByText(/Claude writes the questions/)).toBeVisible();
    expect(button("Write 5 questions")).toBeDisabled();
    await press("Hammerhead sharks");
    expect(screen.queryByRole("button", { name: "Planets" })).toBeNull();
    await typeIn("What should they learn?", "Lighthouses");
    await press("10");
    await press("Write 10 questions");
    expect(
      await screen.findByRole("textbox", { name: /The set’s name/ })
    ).toHaveValue("Lighthouses");
    expect(calls("POST /parent/sets/draft")[0].body).toEqual({
      topic: "Lighthouses",
      kidId: "robin",
      count: 10,
      id: expect.stringMatching(/^[a-f0-9]{32}$/),
    });
    // Looked over without being asked for.
    await waitFor(() =>
      expect(calls("POST /parent/sets/a/check")).toHaveLength(1)
    );
    expect(await screen.findByText(/nothing to say against/)).toBeVisible();
    expect(screen.getByRole("heading", { name: `1. ${WHY}` })).toBeVisible();
    await press("Give it to Robin");
    expect(
      await screen.findByText(/Robin has “Lighthouses” now/)
    ).toBeVisible();
    expect(lastSaved()).toEqual({
      version: 0,
      title: "Lighthouses",
      topic: "Lighthouses",
      kidIds: ["robin"],
      questions: made().questions,
    });
    expect(await screen.findByText("2 questions, for Robin")).toBeVisible();
  });

  it("waits, and can be left alone meanwhile", async () => {
    let finish = () => {};
    const real = globalThis.fetch;
    globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith("/sets/draft")) {
        await new Promise<void>((done) => (finish = done));
      }
      return real(url, init);
    }) as never;
    await openSets();
    await press("Planets");
    await press("Write 5 questions");
    expect(await screen.findByText(/Thinking about/)).toBeVisible();
    await press("Children");
    await screen.findByText("Robin");
    finish();
    expect(await screen.findByText(/Your new set is written/)).toBeVisible();
    await press("Sets");
    expect(await screen.findByText(/Nobody has it yet/)).toBeVisible();
  });

  it("says no in Claude's words, and keeps what was typed", async () => {
    draft = { declined: "Practise that one together, out loud." };
    await openSets();
    await typeIn("What should they learn?", "Our address");
    await press("Write 5 questions");
    expect(await screen.findByText(/Practise that one/)).toBeVisible();
    expect(
      screen.getByRole("textbox", { name: "What should they learn?" })
    ).toHaveValue("Our address");
  });

  it("says why it didn't come", async () => {
    await openSets();
    for (const [error, words] of [
      ["no_draft", /Claude couldn't do that/],
      ["enough_for_today", /more tomorrow/],
      ["too_many_sets", /Delete one first/],
    ] as const) {
      world.refuse["POST /parent/sets/draft"] = {
        status: 409,
        body: { error },
      };
      await typeIn("What should they learn?", "Planets");
      await press("Write 5 questions");
      expect(await screen.findByText(words)).toBeVisible();
    }
  });

  it("says what happened to Claude, and what helps", async () => {
    await openSets();
    for (const [reason, words] of [
      ["late", /took too long.*Five questions are quicker/],
      ["down", /can't be reached.*few minutes/],
      ["no_key", /key from OpenRouter.*until it has a new one/],
      ["no_credit", /money for Claude.*openrouter\.ai/],
      ["unusable", /nothing that Dunno can ask.*say a little more/],
      ["refused", /won't write about that.*another way/],
      ["setup", /has to be fixed.*won't help/],
    ] as const) {
      world.refuse["POST /parent/sets/draft"] = {
        status: 503,
        body: { error: "no_draft", reason },
      };
      await typeIn("What should they learn?", "Planets");
      await press("Write 5 questions");
      expect(await screen.findByText(words)).toBeVisible();
      expect(
        screen.getByRole("textbox", { name: "What should they learn?" })
      ).toHaveValue("Planets");
    }
  });

  it("isn't there yet while the function is an older one", async () => {
    world.refuse["GET /parent/sets"] = {
      status: 404,
      body: { error: "not_found" },
    };
    await open();
    await press("Sets");
    expect(await screen.findByText(/still being updated/)).toBeVisible();
    // And practice goes on as it did.
    await press("Practice");
    expect(
      await screen.findByRole("heading", { name: "What they’d get next" })
    ).toBeVisible();
    expect(screen.queryByRole("group", { name: "Questions from" })).toBeNull();
  });
});

describe("going through a set", () => {
  it("has the marked ones looked at first", async () => {
    const [first, second] = made().questions;
    await openSet(
      made({
        questions: [first, { ...second, doubt: "Claude said: “A baker”" }],
      })
    );
    expect(screen.getByText(/one is marked for you/)).toBeVisible();
    expect(question(2).getByText("Check this one")).toBeVisible();
    expect(question(2).getByText(/A baker/)).toBeVisible();
    await press("Give it to Robin");
    expect(screen.getByRole("alert")).toHaveTextContent(/1 question to check/);
    expect(lastSaved()).toBeUndefined();
    await press("It’s right as it is");
    expect(screen.queryByText("Check this one")).toBeNull();
    await press("Give it to Robin");
    await screen.findByText(/Robin has/);
    // The mark is only for the grown-up.
    expect(lastSaved().questions[1]).toEqual(second);
  });

  it("says when nobody could look it over, and tries again", async () => {
    checked = () => {
      throw new Error("lost");
    };
    await openSet(made({ isChecked: false }));
    expect(await screen.findByText(/check didn’t work/)).toBeVisible();
    expect(button("Give it to Robin")).toBeEnabled();
    checked = () => ({
      set: made({
        questions: made().questions.map((one) => ({ ...one, doubt: "Hm." })),
      }),
    });
    await press("Check again");
    expect(await screen.findAllByText("Check this one")).toHaveLength(2);
  });

  it("says why nobody could look it over", async () => {
    for (const [body, words] of [
      [{ error: "no_draft", reason: "no_credit" }, /money for Claude/],
      [{ error: "enough_for_today" }, /as many sets as it may in one day/],
    ] as const) {
      world.refuse["POST /parent/sets/a/check"] = { status: 503, body };
      if (!screen.queryByText(/check didn’t work/)) {
        await openSet(made({ isChecked: false }));
      } else await press("Check again");
      expect(await screen.findByText(words)).toBeVisible();
    }
  });

  it("changes one in place, and what hangs on it", async () => {
    await openSet();
    await press("Change question 2");
    // One thing at a time.
    expect(screen.queryByRole("button", { name: /^Give/ })).toBeNull();
    await typeIn("Question", "How many keepers were there?");
    await typeIn("What Dunno says is the answer", "");
    await press("Done");
    expect(screen.getByText("Write something here.")).toBeVisible();
    await typeIn("What Dunno says is the answer", "2");
    await press("Done");
    expect(question(2).getByText("2")).toBeVisible();
    await press("Give it to Robin");
    await screen.findByText(/Robin has/);
    expect(lastSaved().questions[1]).toMatchObject({
      id: "set-a-2",
      say: "How many keepers were there?",
      otherWay: "How many keepers were there?",
      answer: "2",
      expected: { kind: "number", value: 2 },
    });
  });

  it("says that the hint is still the old one", async () => {
    const legs: SetCard = {
      ...card(1, "How many legs do two spiders have?", "16"),
      hint: "One spider has eight.",
    };
    await openSet(made({ questions: [legs] }));
    await press("Change question 1");
    await typeIn("Question", "How many legs do three spiders have?");
    expect(
      screen.getByText(/^The hint and the other wording haven’t changed/)
    ).toBeVisible();
    await typeIn("What Dunno says is the answer", "24");
    expect(
      screen.getByText(
        /^The other wording and what counts as right now follow.* The hint hasn’t changed/
      )
    ).toBeVisible();
    await press("Done");
    await press("Give it to Robin");
    await screen.findByText(/Robin has/);
    expect(lastSaved().questions[0]).toMatchObject({
      otherWay: "How many legs do three spiders have?",
      expected: { value: 24 },
    });
  });

  it("waits for a check that another phone began", async () => {
    jest.useFakeTimers({ advanceTimers: true });
    try {
      let isBusy = true;
      const real = globalThis.fetch;
      globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
        if (!url.endsWith("/check") || !isBusy) return real(url, init);
        const json = async () => ({ error: "busy" });
        return { ok: false, status: 409, json };
      }) as never;
      await openSet(made({ isChecked: false }));
      expect(await screen.findByText(/answering them itself/)).toBeVisible();
      isBusy = false;
      await act(() => jest.advanceTimersByTimeAsync(6_000));
      expect(await screen.findByText(/nothing to say against/)).toBeVisible();
    } finally {
      jest.useRealTimers();
    }
  });

  it("changes the hint and what counts, and the choices", async () => {
    const pick: SetCard = {
      ...card(3, "Who lived there?", "A keeper."),
      expected: { kind: "tap", answer: "a keeper" },
      choices: ["a keeper", "a baker", "a pilot"].map((label) => ({ label })),
    };
    await openSet(made({ questions: [...made().questions, pick] }));
    await press("Change question 1");
    await press(/Hint, other wording/);
    await typeIn("Hint", "Think of the sea.");
    await typeIn("Right answers, for example", "to be seen{enter}for ships");
    await press("Done");
    await press("Change question 3");
    await typeIn("Choice 1", "a guard");
    await userEvent.click(
      screen.getByRole("radio", { name: "a baker is right" })
    );
    await press("Done");
    await press("Give it to Robin");
    await screen.findByText(/Robin has/);
    const [why, , who] = lastSaved().questions;
    expect(why).toMatchObject({
      hint: "Think of the sea.",
      expected: { accept: ["to be seen", "for ships"] },
    });
    expect(who.expected).toEqual({ kind: "tap", answer: "a baker" });
    expect(who.choices![0].label).toBe("a guard");
  });

  it("leaves one out, puts it back, and gets another instead", async () => {
    await openSet();
    await press("Leave out question 1");
    expect(question(1).getByText(/Who kept/)).toBeVisible();
    await press("Put it back");
    await press("Leave out question 2");
    await userEvent.click(
      question(1).getByRole("button", { name: "Another one instead" })
    );
    expect(await question(1).findByText(/foghorn/)).toBeVisible();
    expect(calls("POST /parent/sets/another")[0].body).toEqual({
      topic: "Lighthouses",
      kidId: "robin",
      // Also the one that was left out.
      asked: [WHY, WHO],
    });
    // Nobody could look that one over, so it is marked.
    expect(question(1).getByText(/second check of this one/)).toBeVisible();
    await press("It’s right as it is");
    another = { declined: "That’s all there is to ask." };
    await press("One more from Claude");
    expect(await screen.findByText(/all there is to ask/)).toBeVisible();
    await press("Give it to Robin");
    await screen.findByText(/Robin has/);
    expect(lastSaved().questions.map(({ say }) => say)).toEqual([
      "What is a foghorn for?",
    ]);
  });

  it("keeps what they changed while they look at something else", async () => {
    await openSet();
    await press("Leave out question 2");
    await press("All sets");
    await press("Children");
    await press("Sets");
    await press(/Lighthouses/);
    expect(await screen.findByText("Left out")).toBeVisible();
  });
});

describe("a set of their own", () => {
  it("takes a name, a question and an answer", async () => {
    await openSets();
    await press("Write my own");
    await press("Give it to Robin");
    expect(screen.getByRole("alert")).toHaveTextContent(/a name first/);
    await typeIn(/The set’s name/, "Our street");
    await press("Give it to Robin");
    expect(screen.getByRole("alert")).toHaveTextContent(/Add a question/);
    await press("Add a question");
    await typeIn("Question", "Why do we wait at the curb?");
    await typeIn("Answer", "Because cars come fast.");
    await press("Add it");
    // There is no topic, so nothing for Claude to go by.
    expect(screen.queryByRole("button", { name: /Claude|instead/ })).toBeNull();
    await press("Give it to Robin");
    await screen.findByText(/Robin has “Our street”/);
    expect(lastSaved()).toMatchObject({
      version: 0,
      topic: "",
      questions: [
        ownCard("Why do we wait at the curb?", "Because cars come fast."),
      ],
    });
  });
});

describe("a set they have", () => {
  const given = made({ status: "given", version: 3 });

  it("is saved for whoever it is for, when anything changed", async () => {
    world.kids = [
      ...world.kids,
      { ...(world.kids[0] as object), id: "sky", name: "Sky" },
    ];
    await openSet(given);
    expect(screen.getByText("Robin has this set")).toBeVisible();
    expect(screen.getByText(/in the iPad’s own voice for now/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    await press("Sky");
    await press("Save changes");
    expect(await screen.findByText(/Robin and Sky will have it/)).toBeVisible();
    expect(lastSaved()).toMatchObject({ version: 3, kidIds: ["robin", "sky"] });
  });

  it("is given again, to whoever has done all of it", async () => {
    world.kids = [
      ...world.kids,
      { ...(world.kids[0] as object), id: "sky", name: "Sky" },
    ];
    const kidIds = ["robin", "sky"];
    await openSet({ ...given, kidIds, left: { robin: 0, sky: 2 } });
    expect(screen.getByText("Robin has done all of it")).toBeVisible();
    await press("Give it to Robin again");
    expect(
      await screen.findByText(/Robin has “Lighthouses” again/)
    ).toBeVisible();
    expect(calls("POST /parent/sets/a/again")[0].body).toEqual({
      kidIds: ["robin"],
    });
  });

  it.each([{ robin: 1 }, undefined])(
    "isn't given again while there is some left, or nobody knows: %j",
    async (left) => {
      await openSet({ ...given, left });
      expect(screen.getByText("Robin has this set")).toBeVisible();
      expect(screen.queryByRole("button", { name: /again/ })).toBeNull();
    }
  );

  it("isn't written over when it changed somewhere else", async () => {
    await openSet(given);
    await press("Leave out question 1");
    world.refuse["POST /parent/sets/a"] = {
      status: 409,
      body: { error: "set_changed" },
    };
    sets = [{ ...given, version: 4, title: "The light" }];
    await press("Save changes");
    expect(await screen.findByRole("alert")).toHaveTextContent(/somewhere/);
    await press(/Show me the newest/);
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: /The set’s name/ })
      ).toHaveValue("The light")
    );
  });

  it("is saved though the answer got lost", async () => {
    await openSet(given);
    await press("Leave out question 1");
    const real = globalThis.fetch;
    globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
      const reply = await real(url, init);
      if (init.method === "POST" && url.endsWith("/sets/a")) {
        throw new TypeError("Load failed");
      }
      return reply;
    }) as never;
    await press("Save changes");
    expect(await screen.findByText(/is saved/)).toBeVisible();
  });

  it("isn't said to be saved when somebody else's was", async () => {
    await openSet(given);
    await typeIn(/The set’s name/, "Our light");
    world.refuse["POST /parent/sets/a"] = {
      status: 409,
      body: { error: "set_changed" },
    };
    // The same questions, one version on, and another name.
    sets = [{ ...given, version: 4, title: "The light" }];
    await press("Save changes");
    expect(await screen.findByRole("alert")).toHaveTextContent(/somewhere/);
  });

  it("is saved without a child who is gone", async () => {
    world.kids = [
      ...world.kids,
      { ...(world.kids[0] as object), id: "sky", name: "Sky" },
    ];
    await openSet({ ...given, kidIds: ["robin", "wren"] });
    // Nothing they changed, so there is nothing to save.
    expect(screen.getByText("Robin has this set")).toBeVisible();
    await press("Sky");
    await press("Save changes");
    await screen.findByText(/is saved/);
    expect(lastSaved().kidIds).toEqual(["robin", "sky"]);
  });

  it("asks nobody what a name was taken out of, until it is read", async () => {
    const [first, second] = given.questions;
    const doubt = "This had the name of a child who was deleted.";
    sets = [{ ...given, questions: [{ ...first, doubt }, second] }];
    await openSets();
    expect(screen.getByText(/1 question to check. Not asked/)).toBeVisible();
    await press(/Lighthouses/);
    expect(await screen.findByText(doubt)).toBeVisible();
    await press("It’s right as it is");
    await press("Save changes");
    expect(await screen.findByText(/is saved/)).toBeVisible();
  });

  it("is deleted, asked twice", async () => {
    await openSet(given);
    await press("Delete this set");
    expect(screen.getByText(/Robin won’t get it any more/)).toBeVisible();
    await press("Delete it");
    expect(await screen.findByText("The set is deleted.")).toBeVisible();
    expect(calls("DELETE /parent/sets/a")).toHaveLength(1);
  });

  it("can be finished deleting", async () => {
    sets = [{ ...given, isDeleting: true }];
    await openSets();
    await press("Finish deleting it");
    expect(calls("DELETE /parent/sets/a")).toHaveLength(1);
  });

  it("is tried before anybody has it", async () => {
    await openSet();
    await press("Try it yourself first");
    expect(
      await screen.findByRole("heading", { name: "From your set" })
    ).toBeVisible();
    expect(await screen.findByText(WHY)).toBeVisible();
    expect(calls("POST /parent/try/deal")[0].body).toEqual({
      kidId: "robin",
      not: [],
      set: "a",
    });
    expect(window.location.hash).toBe("#try/set-a/robin");
    await press("An ordinary round");
    await waitFor(() =>
      expect(calls("POST /parent/try/deal")[1].body).toEqual({
        kidId: "robin",
        not: ["set-a-1", "set-a-2"],
      })
    );
  });
});

it("goes by its title in a round, and has its marks on the child's card", async () => {
  const set = { id: "a", title: "Lighthouses" };
  world.stored = round({
    status: "approved",
    items: [item({ skill: null, set })],
  });
  await open();
  await press("Children");
  const sets = await screen.findByRole("heading", { name: "Your sets" });
  expect(sets.parentElement).toHaveTextContent("LighthousesKnew it");
  await press("Today");
  await press(/^Robin/);
  expect(await screen.findByText("1. Lighthouses")).toBeVisible();
});
