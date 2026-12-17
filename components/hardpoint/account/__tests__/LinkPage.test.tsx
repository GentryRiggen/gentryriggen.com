import { act, fireEvent, render, screen } from "@testing-library/react";
import { REQUEST_KEY, matchNumber } from "@/lib/hardpoint/account/link";
import { PLAYER_AUTH_KEY } from "@/lib/hardpoint/account/keys";
import { FakeFirebase } from "@/lib/hardpoint/account/testing";
import { resetAuthCache } from "@/lib/leaderboard/auth";
import { resetDuelStore } from "../../duel/duelStore";
import { resetAccountStore, setAccountDeps } from "../accountStore";
import LinkPage from "../LinkPage";

const ID = "ab".repeat(32);
const EMAIL = "pilot@example.com";
let server: FakeFirebase;
const realFetch = globalThis.fetch;

beforeEach(() => {
  window.localStorage.clear();
  resetAuthCache();
  resetAccountStore();
  resetDuelStore();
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
  window.history.replaceState(null, "", `/hardpoint/link${query}`);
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
    JSON.stringify({ id: ID, email: EMAIL, at: Date.now() })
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
  type("hp-link-number", String(right === 11 ? 12 : 11));
  await press("hp-link-match");
  expect(server.links.size).toBe(0);
  expect(screen.getByRole("alert")).toHaveTextContent("isn't the number");
  type("hp-link-number", String(right));
  await press("hp-link-match");
  expect(await screen.findByText("You're signed in")).toBeInTheDocument();
  expect(server.links.get(ID)).toBe("code-0-abcdef");
  expect(window.localStorage.getItem(PLAYER_AUTH_KEY)).toBeNull();
});

it("gives up after three wrong numbers", async () => {
  await open();
  const wrong = String(matchNumber(ID) === 11 ? 12 : 11);
  for (let i = 0; i < 3; i += 1) {
    type("hp-link-number", wrong);
    await press("hp-link-match");
  }
  expect(screen.getByText("This link won't work")).toBeInTheDocument();
  expect(server.links.size).toBe(0);
});

it("plays in this browser for whoever knows the email", async () => {
  await open();
  await press("hp-link-here");
  type("hp-link-email", "someone@example.com");
  await press("hp-link-email-go");
  expect(await screen.findByRole("alert")).toHaveTextContent("isn't the email");
  type("hp-link-email", EMAIL);
  await press("hp-link-email-go");
  expect(await screen.findByText("You're signed in")).toBeInTheDocument();
});

it("says so when the address has no link in it", async () => {
  await open("");
  expect(screen.getByText("This link won't work")).toBeInTheDocument();
});
