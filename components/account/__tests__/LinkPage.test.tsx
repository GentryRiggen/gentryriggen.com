import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { REQUEST_KEY, matchNumber } from "@/lib/account/link";
import { PLAYER_AUTH_KEY } from "@/lib/account/keys";
import { FakeFirebase } from "@/lib/account/testing";
import { resetAuthCache } from "@/lib/leaderboard/auth";

import { resetAccountState, setAccountDeps } from "../accountStore";
import LinkPage, {
  TRIES_KEPT_MS,
  TRIES_PREFIX,
  dropOldTries,
  triesKey,
} from "../LinkPage";

// jsdom has no SubtleCrypto; the browsers the page runs in do.
Object.defineProperty(globalThis, "crypto", {
  value: webcrypto,
  configurable: true,
});
Object.defineProperty(globalThis, "TextEncoder", {
  value: TextEncoder,
  configurable: true,
});

const ID = "ab".repeat(32);
const EMAIL = "pilot@example.com";
let server: FakeFirebase;
const realFetch = globalThis.fetch;

beforeEach(() => {
  window.localStorage.clear();
  resetAuthCache();
  resetAccountState();

  server = new FakeFirebase();
  server.mail.push({ email: EMAIL, url: "", code: "code-0-abcdef" });
  globalThis.fetch = server.fetch;
  setAccountDeps({
    fetchImpl: server.fetch,
    getAppCheckHeaders: async () => ({}),
  });
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

async function open(query = `?r=${ID}&oobCode=code-0-abcdef&mode=signIn`) {
  window.history.replaceState(null, "", `/account/link${query}`);
  await act(async () => {
    render(<LinkPage />);
  });
  // Hashing the code takes a moment.
  await waitFor(() =>
    expect(screen.getByTestId("account-link")).not.toHaveAttribute(
      "data-step",
      "reading"
    )
  );
}
const type = (id: string, value: string) =>
  fireEvent.change(screen.getByTestId(id), { target: { value } });
const press = (id: string) =>
  act(async () => {
    fireEvent.click(screen.getByTestId(id));
  });

it("signs in at once in the browser that asked, and hides the code", async () => {
  window.localStorage.setItem(
    REQUEST_KEY,
    JSON.stringify({ id: ID, email: EMAIL, at: Date.now(), from: "shipwreck" })
  );
  await open();
  expect(await screen.findByText("You're signed in")).toBeInTheDocument();
  expect(window.location.search).toBe("");
  expect(window.localStorage.getItem(PLAYER_AUTH_KEY)).not.toBeNull();
  expect(window.localStorage.getItem(REQUEST_KEY)).toBeNull();
});

/** A four-digit number that isn't the link's. */
const wrongNumber = () => (matchNumber(ID) === "1111" ? "2222" : "1111");

it("hands over only for the right four-digit number", async () => {
  await open();
  const right = matchNumber(ID);
  expect(right).toMatch(/^\d{4}$/);
  expect(screen.getByTestId("link-number")).toHaveAttribute("maxLength", "4");
  type("link-number", right.slice(0, 3));
  expect(screen.getByTestId("link-match")).toBeDisabled();
  type("link-number", wrongNumber());
  await press("link-match");
  expect(server.links.size).toBe(0);
  expect(screen.getByRole("alert")).toHaveTextContent("isn't the number");
  type("link-number", right);
  await press("link-match");
  expect(await screen.findByText("You're signed in")).toBeInTheDocument();
  expect(server.links.get(ID)).toBe("code-0-abcdef");
  expect(window.localStorage.getItem(PLAYER_AUTH_KEY)).toBeNull();
});

it("locks the link after three wrong numbers", async () => {
  await open();
  for (let i = 0; i < 3; i += 1) {
    type("link-number", wrongNumber());
    await press("link-match");
  }
  expect(screen.getByText("This link is locked")).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent("This link is locked");
  expect(screen.queryByTestId("link-number")).toBeNull();
  expect(server.links.size).toBe(0);
});

it("keeps the lock after a reload, under a hash of the code", async () => {
  await open();
  for (let i = 0; i < 2; i += 1) {
    type("link-number", wrongNumber());
    await press("link-match");
  }
  cleanup();
  // Tapping the email's link again: one try is left.
  await open();
  type("link-number", wrongNumber());
  await press("link-match");
  expect(screen.getByText("This link is locked")).toBeInTheDocument();
  cleanup();
  await open();
  expect(screen.getByText("This link is locked")).toBeInTheDocument();
  expect(screen.queryByTestId("link-number")).toBeNull();

  const key = await triesKey("code-0-abcdef");
  expect(key).toMatch(new RegExp(`^${TRIES_PREFIX}[0-9a-f]{16}$`));
  expect(window.localStorage.getItem(key)).toMatch(/^3:\d+$/);
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const k = window.localStorage.key(i) ?? "";
    expect(k).not.toContain("code-0-abcdef");
    expect(window.localStorage.getItem(k)).not.toContain("code-0-abcdef");
  }
});

it("lets go of tries for links over a day old", () => {
  const now = Date.now();
  window.localStorage.setItem(
    `${TRIES_PREFIX}old`,
    `3:${now - TRIES_KEPT_MS - 1}`
  );
  window.localStorage.setItem(`${TRIES_PREFIX}new`, `2:${now - 60_000}`);
  window.localStorage.setItem(`${TRIES_PREFIX}bad`, "x");
  window.localStorage.setItem("gr:other", "1:0");
  dropOldTries(now);
  expect(window.localStorage.getItem(`${TRIES_PREFIX}old`)).toBeNull();
  expect(window.localStorage.getItem(`${TRIES_PREFIX}bad`)).toBeNull();
  expect(window.localStorage.getItem(`${TRIES_PREFIX}new`)).toBe(
    `2:${now - 60_000}`
  );
  expect(window.localStorage.getItem("gr:other")).toBe("1:0");
});

it("plays in this browser for whoever knows the email", async () => {
  await open();
  await press("link-here");
  type("link-email", "someone@example.com");
  await press("link-email-go");
  expect(await screen.findByRole("alert")).toHaveTextContent("isn't the email");
  type("link-email", EMAIL);
  await press("link-email-go");
  expect(await screen.findByText("You're signed in")).toBeInTheDocument();
});

it("says so when the address has no link in it", async () => {
  await open("");
  expect(screen.getByText("This link won't work")).toBeInTheDocument();
});

it("names the game the link was asked for in, and goes back to it", async () => {
  window.localStorage.setItem(
    REQUEST_KEY,
    JSON.stringify({
      id: ID,
      email: EMAIL,
      at: Date.now(),
      from: "planet-smasher",
    })
  );
  await open(`?r=${ID}&oobCode=code-0-abcdef&from=planet-smasher`);
  expect(
    await screen.findByText("Taking you back to Planet Smasher…")
  ).toBeInTheDocument();
  expect(screen.getByTestId("link-open")).toHaveAttribute(
    "href",
    "/planet-smasher"
  );
});

it("never sends the player anywhere but a game or the account", async () => {
  await open(`?r=${ID}&oobCode=code-0-abcdef&from=https://evil.example`);
  expect(screen.getByText("Sign in to the game")).toBeInTheDocument();
  await press("link-here");
  type("link-email", EMAIL);
  await press("link-email-go");
  expect(screen.getByTestId("link-open")).toHaveAttribute("href", "/account");
});
