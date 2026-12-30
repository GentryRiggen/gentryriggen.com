import { screen, within } from "@testing-library/react";
import { levelsGrown, monthGrown } from "@/e2e/support/boats";
import { zoneHere } from "@/lib/quiz/client/api";
import { inkOf } from "@/lib/quiz/inks";
import { button, calls, open, press, setUp, world } from "./parentHarness";

jest.mock("@/lib/firebase/client");
jest.mock("@/lib/firebase/config", () => ({
  isFirebaseConfigured: () => true,
}));
jest.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ variable: "font" }),
}));

const levels = () => {
  const { skills } = monthGrown();
  return Object.fromEntries(
    Object.entries(skills).map(([id, { level }]) => [id, level])
  );
};
const ZONE = encodeURIComponent(zoneHere());
const BOAT = `GET /parent/kids/robin/boat?zone=${ZONE}`;

beforeEach(() => {
  setUp();
  world.kids = world.kids.map((kid) => ({
    ...kid,
    levels: levels(),
    focus: [],
  }));
  world.more = (call) => (call === BOAT ? monthGrown() : undefined);
});
afterEach(() => jest.restoreAllMocks());

async function children() {
  await open();
  await press("Children");
  return screen.findByRole("group", { name: "The boat of Robin" });
}

/** The skills under one of the two names. */
const under = (name: string) => {
  const box = screen.getByRole("heading", { name }).parentElement!;
  return within(box)
    .getAllByRole("heading", { level: 5 })
    .map(({ textContent }) => textContent);
};

describe("a child's boat, for their grown-up", () => {
  it("is what the child sees, in their ink, with each level on its door", async () => {
    const boat = await children();
    expect(boat.closest("[data-ink]")).toHaveAttribute(
      "data-ink",
      inkOf("teal")
    );
    expect(
      within(boat).getByRole("img", {
        name: /^Adding and subtracting.*level 2$/,
      })
    ).toBeInTheDocument();
    expect(
      within(boat).getByRole("img", { name: /^Place value.*level 1\+$/ })
    ).toBeInTheDocument();
    // Left out of their rounds.
    expect(
      within(boat).getByRole("img", { name: /^Fractions/ })
    ).not.toHaveAccessibleName(/level/);
    expect(within(boat).queryByRole("button")).toBeNull();
  });

  it("says where help is needed, and one thing to try", async () => {
    await children();
    expect(under("Where help is needed")).toEqual([
      "Main idea",
      "Story problems",
    ]);
    expect(under("Flying")).toEqual(["Adding and subtracting"]);
    const card = screen.getByRole("article");
    expect(card).toHaveTextContent("Didn’t know any of the last 4, and got 1");
    expect(card).toHaveTextContent(
      "Stumped by: what the story of the bats and owls was mostly about."
    );
    expect(card).toHaveTextContent(/At home: After a story or a show/);
  });

  it("works on one from there, and asks again what comes next", async () => {
    await children();
    await press("Work on this: Main idea");
    expect(calls("PATCH /parent/kids/robin").map(({ body }) => body)).toEqual([
      { focus: ["main-idea"] },
    ]);
    expect(button("Work on this: Main idea")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(calls(BOAT)).toHaveLength(2);
  });

  it("offers nothing to work on where there is nothing to ask", async () => {
    const boat = monthGrown();
    boat.skills["main-idea"].isEmpty = true;
    world.more = (call) => (call === BOAT ? boat : undefined);
    world.kids = world.kids.map((kid) => ({ ...kid, focus: ["main-idea"] }));
    await children();
    const card = () => screen.getByRole("article");
    // Pressed before there was nothing: it can be let go of, and that is all.
    expect(card()).toHaveTextContent("No questions yet at this level");
    await press("Work on this: Main idea");
    expect(
      screen.queryByRole("button", { name: "Work on this: Main idea" })
    ).toBeNull();
    expect(card()).toHaveTextContent("No questions yet at this level");
    await press("Every skill");
    const row = screen
      .getAllByRole("listitem")
      .find(({ textContent }) => textContent?.startsWith("Places and people"))!;
    expect(row).toHaveTextContent("No questions yet at this level");
    expect(within(row).queryByRole("button")).toBeNull();
  });

  it("has every skill in a table, and says when a day isn't known", async () => {
    await children();
    await press("Every skill");
    const row = (name: string) =>
      screen
        .getAllByRole("listitem")
        .find(({ textContent }) => textContent?.startsWith(name));
    expect(screen.getAllByRole("listitem")).toHaveLength(14);
    expect(row("Multiplying")).toHaveTextContent(/Right once: Yes/);
    expect(row("Working it out")).toHaveTextContent(/Right once: Not yet/);
    expect(row("Fractions")).toHaveTextContent(/Left out/);
  });

  it("says which rooms are resting, and wakes one or lets it rest", async () => {
    world.more = (call) => (call === BOAT ? levelsGrown() : undefined);
    await children();
    const box = () =>
      screen.getByRole("heading", { name: "Resting" }).parentElement!;
    const rows = () =>
      within(box())
        .getAllByRole("listitem")
        .map(({ textContent }) => textContent);
    expect(rows()).toEqual([
      expect.stringMatching(/^Word meaningAwake until \w{3} \d+.*Let it rest$/),
      "Place valueWake it",
    ]);
    await press("Wake: Place value");
    await press("Let rest: Word meaning");
    expect(calls("POST /parent/kids/robin/wake").map((c) => c.body)).toEqual([
      { skill: "place-value", isAwake: true },
      { skill: "vocabulary", isAwake: false },
    ]);
    expect(calls(BOAT)).toHaveLength(3);
  });

  it("says so when waking one failed, and nothing where none rests", async () => {
    world.more = (call) => (call === BOAT ? levelsGrown() : undefined);
    world.refuse["POST /parent/kids/robin/wake"] = {
      status: 404,
      body: { error: "not_found" },
    };
    await children();
    await press("Wake: Place value");
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(button("Wake: Place value")).toBeEnabled();
  });

  it("says nothing of resting where nothing rests", async () => {
    await children();
    expect(screen.queryByRole("heading", { name: "Resting" })).toBeNull();
  });

  it("says it didn't come, and lets them try again", async () => {
    world.refuse[BOAT] = { status: 500, body: { error: "broken" } };
    await open();
    await press("Children");
    const again = await screen.findByRole("button", { name: /again/i });
    world.refuse = {};
    await press(again.textContent!);
    expect(
      await screen.findByRole("group", { name: "The boat of Robin" })
    ).toBeVisible();
  });
});
