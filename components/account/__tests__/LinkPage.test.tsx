import { act, fireEvent, render, screen } from "@testing-library/react";
import { REQUEST_KEY, matchNumber } from "@/lib/account/link";
import { PLAYER_AUTH_KEY } from "@/lib/account/keys";
import { FakeFirebase } from "@/lib/account/testing";
import { resetAuthCache } from "@/lib/leaderboard/auth";

import { resetAccountState, setAccountDeps } from "../accountStore";
import LinkPage from "../LinkPage";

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

it("hands over only for the right number", async () => {
  await open();
  const right = matchNumber(ID);
  type("link-number", String(right === 11 ? 12 : 11));
  await press("link-match");
  expect(server.links.size).toBe(0);
  expect(screen.getByRole("alert")).toHaveTextContent("isn't the number");
  type("link-number", String(right));
  await press("link-match");
  expect(await screen.findByText("You're signed in")).toBeInTheDocument();
  expect(server.links.get(ID)).toBe("code-0-abcdef");
  expect(window.localStorage.getItem(PLAYER_AUTH_KEY)).toBeNull();
});

it("gives up after three wrong numbers", async () => {
  await open();
  const wrong = String(matchNumber(ID) === 11 ? 12 : 11);
  for (let i = 0; i < 3; i += 1) {
    type("link-number", wrong);
    await press("link-match");
  }
  expect(screen.getByText("This link won't work")).toBeInTheDocument();
  expect(server.links.size).toBe(0);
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
    JSON.stringify({ id: ID, email: EMAIL, at: Date.now(), from: "flamelings" })
  );
  await open(`?r=${ID}&oobCode=code-0-abcdef&from=flamelings`);
  expect(
    await screen.findByText("Taking you back to Flamelings…")
  ).toBeInTheDocument();
  expect(screen.getByTestId("link-open")).toHaveAttribute(
    "href",
    "/flamelings"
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
