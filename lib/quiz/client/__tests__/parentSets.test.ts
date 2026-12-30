import type { ParentSet, SetCard } from "../../sets";
import { ownCard } from "../../sets";
import {
  cardsIn,
  cardTroubles,
  changeOf,
  editCard,
  editOf,
  heldBack,
  invitesFor,
  isChanged,
  isNearly,
  isOurs,
  isSaved,
  lineTrouble,
  namesFor,
  questionsOf,
  rewritten,
  setHistory,
  setTrouble,
  titleOf,
  toCheck,
  tryingAll,
  whatFollowed,
  wholeSet,
  withDoubts,
} from "../parentSets";
import { item, round } from "./parentFixtures";

const WHY: SetCard = {
  ...ownCard("Why is the light up so high?", "So ships can see it."),
  id: "set-a-1",
  otherWay: "What good is a tall tower?",
  about: "why the light is so high",
  page: "A light up high is seen from far away.",
};
const COUNT: SetCard = { ...ownCard("How many steps?", "9"), id: "set-a-2" };
const PICK: SetCard = {
  ...ownCard("Who kept it?", "A keeper. He lived there."),
  id: "set-a-3",
  expected: { kind: "tap", answer: "a keeper" },
  choices: [{ label: "a keeper" }, { label: "a baker" }, { label: "a pilot" }],
};
const set = (change: Partial<ParentSet> = {}): ParentSet => ({
  id: "a",
  title: "Lighthouses",
  topic: "Lighthouses",
  kidIds: ["robin"],
  status: "draft",
  version: 0,
  createdAt: 1,
  questions: [WHY, COUNT, PICK],
  isChecked: false,
  isDeleting: false,
  ...change,
});

describe("a set in a round", () => {
  const from = { id: "a", title: "Lighthouses" };

  it("goes by its title, and anything else by its skill", () => {
    expect(titleOf(item({ skill: null, set: from }))).toBe("Lighthouses");
    expect(titleOf(item())).toBe("Working it out");
    expect(titleOf(item({ skill: null }))).toBeNull();
  });

  it("has its own marks for a child, the one played last at the top", () => {
    const rounds = [
      round({
        id: "later",
        createdAt: 5,
        items: [
          item({ skill: null, set: { ...from, title: "The light" } }),
          item({ skill: null, set: from, result: "needs_parent" }),
        ],
      }),
      round({
        id: "first",
        createdAt: 1,
        items: [
          item({ skill: null, set: from, result: "not_yet" }),
          item(),
          item({
            skill: null,
            set: { id: "b", title: "Sharks" },
            result: "needs_parent",
            changedTo: "learned",
          }),
        ],
      }),
      round({ kidId: "sky", items: [item({ skill: null, set: from })] }),
    ];
    expect(setHistory(rounds, "robin")).toEqual([
      { id: "a", title: "The light", results: ["not_yet", "knew"] },
      { id: "b", title: "Sharks", results: ["learned"] },
    ]);
  });
});

describe("changing a set", () => {
  it("sends what is there, without what only the screen knows", () => {
    const edit = editOf(set({ version: 2 }));
    expect(isChanged(edit)).toBe(false);
    const next = {
      ...edit,
      title: " The  light ",
      cards: [
        { ...edit.cards[0], doubt: "Hm." },
        { ...edit.cards[1], isOut: true },
        edit.cards[2],
        editCard(ownCard("Who?", "A keeper.")),
      ],
    };
    expect(isChanged(next)).toBe(true);
    const change = changeOf(next);
    expect(change).toMatchObject({ version: 2, title: "The light" });
    expect(change.questions).toEqual([WHY, PICK, ownCard("Who?", "A keeper.")]);
    // Put back, or a mark seen to, is nothing changed.
    const back = edit.cards.map((card) => ({ ...card, doubt: null }));
    expect(isChanged({ ...edit, cards: back })).toBe(false);
  });

  it("marks what was doubted, but not what was changed since", () => {
    const edit = editOf(set());
    edit.cards[1] = { ...edit.cards[1], answer: "10" };
    const checked = set({
      isChecked: true,
      questions: [
        { ...WHY, doubt: "Is it?" },
        { ...COUNT, doubt: "Eight." },
        { ...PICK, doubt: null },
      ],
    });
    const next = withDoubts(edit, checked);
    expect(next.cards.map(({ doubt }) => doubt)).toEqual([
      "Is it?",
      undefined,
      null,
    ]);
    expect(next.base.isChecked).toBe(true);
    expect(toCheck(next).map(({ id }) => id)).toEqual([WHY.id]);
    next.cards[0].isOut = true;
    expect(toCheck(next)).toEqual([]);
    expect(cardsIn(next)).toHaveLength(2);
  });

  it("leaves alone what another phone has saved since", () => {
    const edit = editOf(set({ version: 1 }));
    const theirs = set({ version: 2, status: "given", isChecked: true });
    // So the version that is sent is refused, and theirs isn't lost.
    expect(withDoubts(edit, theirs)).toBe(edit);
    expect(changeOf(withDoubts(edit, theirs)).version).toBe(1);
  });

  it("knows its own save by all of it", () => {
    const change = changeOf(editOf(set({ version: 1 })));
    const [why, ...rest] = change.questions;
    const { hint, ...others } = { ...why, id: "set-a-9" };
    const there = set({
      version: 2,
      questions: [{ hint, ...others }, ...rest] as SetCard[],
    });
    expect(isSaved(there, change)).toBe(true);
    const other: Partial<ParentSet>[] = [
      { version: 3 },
      { title: "The light" },
      { kidIds: ["robin", "sky"] },
      { questions: [{ ...WHY, hint: "Think." }, COUNT, PICK] },
      { questions: [WHY, COUNT] },
    ];
    for (const one of other) {
      expect(isSaved({ ...there, ...one }, change)).toBe(false);
    }
  });

  it("has what was held back looked at, and saved", () => {
    const held = { ...WHY, doubt: "A name was in it." };
    const given = set({ status: "given", questions: [held, COUNT] });
    expect(heldBack(given)).toEqual([held]);
    expect(heldBack(set({ questions: [held] }))).toEqual([]);
    const edit = editOf(given);
    expect(isChanged(edit)).toBe(false);
    edit.cards[0] = { ...edit.cards[0], doubt: null };
    expect(isChanged(edit)).toBe(true);
    expect(invitesFor([given], "robin")[0].left).toBe(1);
    expect(invitesFor([{ ...given, questions: [held] }], "robin")).toEqual([]);
  });

  it("asks something else when the answer is another, however alike", () => {
    const legs = editCard({
      ...ownCard("How many legs do two spiders have?", "16"),
      otherWay: "Two spiders walk by. How many legs is that?",
      hint: "One spider has eight.",
      about: "the legs of two spiders",
    });
    const say = "How many legs do three spiders have?";
    const now = rewritten(legs, { say, answer: "24. Eight each." });
    expect(now).toMatchObject({
      otherWay: say,
      about: `“${say}”`,
      hint: legs.hint,
      expected: { kind: "number", value: 24 },
    });
    // An answer that doesn't start with a number says nothing about it.
    const words = rewritten(legs, { answer: "Eight and eight." });
    expect(words.expected).toEqual(legs.expected);
    expect(rewritten(legs, { answer: "1,600" }).expected).toEqual(
      legs.expected
    );
    expect(whatFollowed(legs, now, {})).toBe(
      "The other wording and what counts as right now follow what you wrote. The hint hasn’t changed: see if it still fits."
    );
    expect(whatFollowed(legs, now, { hint: "Count again." })).toBe(
      "The other wording and what counts as right now follow what you wrote."
    );
    // Only a word put right: nothing followed, and it says so.
    const typo = rewritten(legs, { say: "How many legs do two spiders got?" });
    expect(whatFollowed(legs, typo, {})).toBe(
      "The hint and the other wording haven’t changed: see if they still fit."
    );
    expect(whatFollowed(legs, legs, {})).toBeNull();
    const own = editCard(ownCard("Who?", "A keeper."));
    expect(whatFollowed(own, rewritten(own, { answer: "He." }), {})).toBe(
      "What counts as right now follows what you wrote."
    );
  });

  it("takes along what went with the old question and answer", () => {
    const card = editCard(WHY);
    const typo = rewritten(card, { say: "Why is the light up so very high?" });
    expect(typo).toMatchObject({
      otherWay: WHY.otherWay,
      about: WHY.about,
      expected: WHY.expected,
    });
    const other = rewritten(card, {
      say: "Who lived in the tower?",
      answer: "A keeper.",
    });
    expect(other).toMatchObject({
      otherWay: "Who lived in the tower?",
      about: "“Who lived in the tower?”",
      page: "A keeper.",
      expected: { kind: "phrase", accept: ["A keeper"] },
    });
    expect(rewritten(card, { answer: "12" }).expected).toEqual({
      kind: "number",
      value: 12,
    });
    // Its choices say what is right, whatever is said about it.
    const tapped = rewritten(editCard(PICK), { answer: "The keeper did." });
    expect(tapped.expected).toEqual(PICK.expected);
    expect(isNearly("Is it a gull?", "Is it a gull")).toBe(true);
    expect(isNearly("Is it a gull?", "Is it a shark or a ray?")).toBe(false);
  });

  it("says what is wrong where it is", () => {
    for (const good of [WHY, COUNT, PICK])
      expect(cardTroubles(good)).toEqual({});
    const blank = ownCard("", "");
    expect(Object.keys(cardTroubles(blank))).toEqual(
      expect.arrayContaining(["say", "answer"])
    );
    expect(cardTroubles({ ...WHY, say: "See www.a.test" }).say).toMatch(
      /web address/
    );
    const accept = { ...WHY.expected, accept: [] } as SetCard["expected"];
    expect(cardTroubles({ ...WHY, expected: accept }).accept).toMatch(/one/);
    const twice = [
      { label: "a keeper" },
      { label: "A keeper" },
      { label: "b" },
    ];
    expect(cardTroubles({ ...PICK, choices: twice }).choices).toMatch(
      /different/
    );
    expect(lineTrouble("Fun 🎉", 40)).toMatch(/emoji/);
    expect(lineTrouble("a < b", 40)).toMatch(/sign/);
  });

  it("says what is missing before it can be given", () => {
    const edit = editOf(set());
    expect(setTrouble(edit)).toBeNull();
    expect(setTrouble({ ...edit, title: " " })).toMatch(/a name/);
    expect(setTrouble({ ...edit, title: "Fun 🎉" })).toMatch(/emoji/);
    expect(setTrouble({ ...edit, cards: [] })).toMatch(/question/);
    expect(setTrouble({ ...edit, kidIds: [] })).toMatch(/who/);
  });

  it("names the children it is for", () => {
    const kids = ["Robin", "Sky", "Wren"].map((name) => ({
      id: name.toLowerCase(),
      name,
    }));
    expect(namesFor(kids, ["sky"])).toBe("Sky");
    expect(namesFor(kids, ["sky", "robin"])).toBe("Robin and Sky");
    expect(namesFor(kids, ["sky", "robin", "wren"])).toBe("3 children");
    expect(namesFor(kids, [])).toBe("nobody");
  });
});

it("is there in practice, and offered as a child would have it", () => {
  const own = editCard(ownCard("Who?", "He."));
  const [first, ...others] = questionsOf([set({ questions: [WHY, own] })]);
  expect(first).toMatchObject({
    id: WHY.id,
    setId: "a",
    setTitle: "Lighthouses",
  });
  expect(others).toEqual([]);
  expect(isOurs(first)).toBe(false);
  const given = set({ id: "b", status: "given" });
  const sets = [set(), given, set({ status: "given", kidIds: ["sky"] })];
  expect(
    invitesFor([...sets, { ...given, isDeleting: true }], "robin")
  ).toEqual([{ id: "b", title: "Lighthouses", left: 3 }]);
  expect(wholeSet(tryingAll("abc123"))).toBe("abc123");
  expect(wholeSet("set-abc123-4")).toBeNull();
  expect(wholeSet(null)).toBeNull();
});
