import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ADMIN_UID } from "@/lib/analytics/admin";
import { item, round } from "@/lib/quiz/client/__tests__/parentFixtures";
import { isInFrame } from "@/lib/quiz/client/frame";
import { DEVICE_KEY } from "@/lib/quiz/client/deviceKey";
import { DANGER, PAGE } from "../look";
import ParentApp from "../ParentApp";
import {
  HOUR,
  REVIEW,
  ROW,
  calls,
  firebase,
  later,
  openQuestion,
  openRound,
  press,
  setUp,
  world,
} from "./parentHarness";

jest.mock("@/lib/firebase/client");
jest.mock("@/lib/quiz/client/frame", () => ({ isInFrame: jest.fn() }));
jest.mock("@/lib/firebase/config", () => ({
  isFirebaseConfigured: () => true,
}));
jest.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ variable: "font" }),
}));

beforeEach(setUp);
afterEach(() => jest.restoreAllMocks());

describe("who may open it", () => {
  it("stays shut on an iPad the children play on, sign-in and all", () => {
    window.localStorage.setItem(DEVICE_KEY, "home.key");
    render(<ParentApp />);
    expect(
      screen.getByRole("heading", { name: "Open this on your phone" })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
    expect(firebase.watchAuth).not.toHaveBeenCalled();
  });

  it("draws nothing inside another page but a way out", () => {
    jest.mocked(isInFrame).mockReturnValue(true);
    const { container } = render(<ParentApp />);
    expect(container.children).toHaveLength(1);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/dunno/parent");
    expect(screen.getByRole("link")).toHaveAttribute("target", "_top");
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
    expect(firebase.watchAuth).not.toHaveBeenCalled();
    jest.mocked(isInFrame).mockReturnValue(false);
  });

  it("wipes everything when signing out", async () => {
    await openRound();
    await press("Sign out");
    expect(await screen.findByLabelText("Password")).toBeInTheDocument();
    expect(
      screen.getByText(/^Only sign in on your own phone, never on/)
    ).toBeVisible();
    expect(document.body).not.toHaveTextContent("Robin");
    expect(Object.keys(localStorage)).toEqual(["analytics-exclude"]);
  });

  it("says a wrong password in a colour that can be read", async () => {
    render(<ParentApp />);
    await waitFor(() => expect(firebase.watchAuth).toHaveBeenCalled());
    act(() => world.emit(null));
    firebase.signInWithEmail.mockRejectedValueOnce(new Error("no"));
    await userEvent.type(await screen.findByLabelText("Email"), "a@b.test");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await press("Sign in");
    expect(await screen.findByRole("alert")).toHaveClass(...DANGER.split(" "));
    const colour = (classes: string, what: string) =>
      classes.split(" ").find((name) => name.startsWith(`${what}-[`))!;
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5]
        .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const mode of ["", "dark:"]) {
      const [a, b] = [
        colour(PAGE, `${mode}bg`),
        colour(DANGER, `${mode}text`),
      ].map((name) => light(name.match(/#\w{6}/)![0]));
      const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      expect(contrast).toBeGreaterThan(4.5);
    }
  });

  it("asks for an old password again before anything is asked for", async () => {
    world.signedInAt = Date.now() - 12 * HOUR;
    render(<ParentApp />);
    await waitFor(() => expect(firebase.watchAuth).toHaveBeenCalled());
    act(() => world.emit({ uid: ADMIN_UID, email: null }));
    await userEvent.type(await screen.findByLabelText("Email"), "a@b.test");
    expect(world.sent).toEqual([]);
    await userEvent.type(screen.getByLabelText("Password"), "made-up");
    await press("Sign in");
    expect(await screen.findByRole("button", { name: ROW })).toBeVisible();
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  });

  it("hides what is open when the function wants it, and loses nothing", async () => {
    world.stored = round({ items: [item({ result: "needs_parent" })] });
    await openRound();
    await openQuestion();
    await press(/^Learned it/);
    world.refuse[REVIEW] = { status: 401, body: { error: "sign_in_again" } };
    await press("Approve");
    later();
    await press("Yes, approve");
    await screen.findByLabelText("Password");
    expect(screen.getByRole("article", { hidden: true })).not.toBeVisible();
    world.refuse = {};
    await userEvent.type(screen.getByLabelText("Email"), "a@b.test");
    await userEvent.type(screen.getByLabelText("Password"), "made-up");
    await press("Sign in");
    expect(await screen.findByText("Robin's round is approved.")).toBeVisible();
    expect(calls(REVIEW)[1].body).toMatchObject({ results: { q1: "learned" } });
  });
});
