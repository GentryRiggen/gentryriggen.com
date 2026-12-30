import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import { PARENT_VERSION } from "@/lib/quiz/client/parentVersion";
import { BEHIND } from "../look";
import {
  calls,
  open,
  openQuestion,
  openRound,
  press,
  setUp,
} from "./parentHarness";

jest.mock("@/components/game-kit/useGameUpdate");
jest.mock("@/lib/firebase/client");
jest.mock("@/lib/firebase/config", () => ({
  isFirebaseConfigured: () => true,
}));
jest.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ variable: "font" }),
}));

const update = jest.fn();
const ready = (isUpdateReady: boolean) =>
  jest.mocked(useGameUpdate).mockReturnValue({ isUpdateReady, update });

beforeEach(() => {
  setUp();
  ready(true);
});
afterEach(() => jest.restoreAllMocks());

const card = () => screen.queryByTestId("update-pill-card");

describe("on a home screen", () => {
  it("offers a new version, and only updates when it is tapped", async () => {
    await open();
    expect(jest.mocked(useGameUpdate)).toHaveBeenCalledWith(
      "dunno/parent",
      expect.objectContaining({ version: PARENT_VERSION })
    );
    expect(card()).toHaveTextContent("It only takes a moment.");
    expect(update).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId("update-pill"));
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("says nothing when there is none", async () => {
    ready(false);
    await open();
    expect(card()).toBeNull();
  });

  it("stays out of a round, and says what it would clear", async () => {
    await openRound();
    expect(card()!.parentElement).toHaveClass("hidden");
    await openQuestion();
    await press(/^Not yet/);
    act(() => {
      window.location.hash = "#rounds";
    });
    await waitFor(() =>
      expect(card()!.parentElement).not.toHaveClass("hidden")
    );
    expect(card()).toHaveTextContent(/Updating clears them/);
    await userEvent.click(screen.getByTestId("update-pill-later"));
    expect(card()).toBeNull();
  });

  it("looks for new rounds when iOS brings it back from its cache", async () => {
    await open();
    const asked = () => calls("GET /parent/rounds?status=waiting").length;
    await waitFor(() => expect(asked()).toBe(1));
    const shown = (persisted: boolean) =>
      act(async () => {
        const event = new Event("pageshow");
        Object.defineProperty(event, "persisted", { value: persisted });
        window.dispatchEvent(event);
      });
    await shown(false);
    expect(asked()).toBe(1);
    await shown(true);
    expect(asked()).toBe(2);
  });

  it("paints what is behind the page, and takes it off again", async () => {
    const { unmount } = await open();
    expect(document.body).toHaveClass(...BEHIND);
    unmount();
    expect(document.body).not.toHaveClass(...BEHIND);
  });
});
