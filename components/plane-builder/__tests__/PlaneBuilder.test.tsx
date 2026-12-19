import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PlaneBuilder from "../PlaneBuilder";
import { PLANE_BUILDER_VERSION } from "@/lib/plane-builder/version";
import { newProgress } from "@/lib/plane-builder/economy/progress";
import { SAVE_KEY, saveProgress } from "@/lib/plane-builder/persist/local";
import { usePlaneBuilderStore as store } from "@/lib/plane-builder/state/store";

jest.mock("@/components/ship-builder/hooks/useWebGLSupport", () => ({
  __esModule: true,
  default: () => true,
}));

jest.mock("../scene/GameStage", () => ({
  __esModule: true,
  default: () => null,
}));

const mockUpdate = {
  isUpdateReady: false,
  update: jest.fn(),
  versionUrl: "",
  version: "",
  saveNow: null as null | (() => void),
};
jest.mock("@/components/game-kit/useGameUpdate", () => ({
  useGameUpdate: (
    slug: string,
    { saveNow, version }: { saveNow: () => void; version: string }
  ) => {
    mockUpdate.versionUrl = `/${slug}/version.json`;
    mockUpdate.version = version;
    mockUpdate.saveNow = saveNow;
    return {
      isUpdateReady: mockUpdate.isUpdateReady,
      update: mockUpdate.update,
    };
  },
}));

beforeEach(() => {
  mockUpdate.isUpdateReady = false;
  window.localStorage.clear();
  store.setState(store.getInitialState(), true);
});

describe("PlaneBuilder", () => {
  it("does not overwrite a real save on mount, but saves later changes", () => {
    const seeded = newProgress();
    seeded.levels.meadow.coins = 321;
    saveProgress(seeded);
    const before = window.localStorage.getItem(SAVE_KEY);

    render(<PlaneBuilder />);

    expect(window.localStorage.getItem(SAVE_KEY)).toBe(before);
    expect(store.getState().progress.levels.meadow.coins).toBe(321);

    act(() => {
      store.getState().restart("meadow");
    });
    const saved = JSON.parse(window.localStorage.getItem(SAVE_KEY)!);
    expect(saved.progress.levels.meadow.coins).toBe(0);
  });

  it("shows a dismissible notice when the save was unreadable", async () => {
    window.localStorage.setItem(SAVE_KEY, "{not json");
    render(<PlaneBuilder />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Your old save couldn't be read, so we started fresh. A copy was kept."
    );
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("draws the level list inside the safe area", () => {
    render(<PlaneBuilder />);
    const level = screen.getByRole("article", { name: "Backyard Meadow" });
    expect(level.closest("[data-safe-area]")).toHaveClass(
      "pt-[env(safe-area-inset-top)]",
      "pb-[env(safe-area-inset-bottom)]"
    );
  });

  it("lets the hangar sheet run edge to edge", () => {
    render(<PlaneBuilder />);
    act(() => store.getState().openLevel("meadow"));
    const hangar = screen.getByRole("region", { name: "Hangar" });
    expect(hangar.closest("[data-safe-area]")).toBeNull();
  });

  it("shows the reward modal in the safe area before the hangar", async () => {
    render(<PlaneBuilder />);
    act(() => {
      store.getState().openLevel("meadow");
      store.getState().startLaunch();
      store.getState().beginFlight({ pitch: 0.3, yaw: 0, power: 1 });
      store.getState().completeFlight({
        distance: 100,
        coins: 0,
        rings: 0,
        finished: false,
        finishTime: null,
        endReason: "landed",
      });
    });
    const dialog = screen.getByRole("dialog");
    expect(dialog.closest("[data-safe-area]")).not.toBeNull();
    expect(screen.queryByRole("region", { name: "Hangar" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Stop!" }));
    expect(screen.queryByRole("region", { name: "Hangar" })).toBeNull();
    // Reduced motion is off in jsdom, so wait for the reveal to finish.
    await userEvent.click(
      await screen.findByRole("button", { name: "Continue" }, { timeout: 3000 })
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("region", { name: "Hangar" })).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Flight results" })
    ).toBeVisible();
  });
});

describe("PlaneBuilder updates", () => {
  it("offers the update pill on the level screen when a newer version is ready", async () => {
    mockUpdate.isUpdateReady = true;
    render(<PlaneBuilder />);
    expect(mockUpdate.versionUrl).toBe("/plane-builder/version.json");
    expect(mockUpdate.version).toBe(PLANE_BUILDER_VERSION);
    await userEvent.click(screen.getByTestId("update-pill"));
    expect(mockUpdate.update).toHaveBeenCalledTimes(1);
  });

  it("shows no pill when the game is current", () => {
    render(<PlaneBuilder />);
    expect(screen.queryByTestId("update-pill")).toBeNull();
  });

  it("hides the pill during a flight", () => {
    mockUpdate.isUpdateReady = true;
    render(<PlaneBuilder />);
    act(() => store.setState({ screen: "flight" }));
    expect(screen.queryByTestId("update-pill")).toBeNull();
  });

  it("saves the progress before updating", () => {
    const seeded = newProgress();
    seeded.levels.meadow.coins = 77;
    saveProgress(seeded);
    render(<PlaneBuilder />);
    window.localStorage.removeItem(SAVE_KEY);
    mockUpdate.saveNow?.();
    const saved = JSON.parse(window.localStorage.getItem(SAVE_KEY)!);
    expect(saved.progress.levels.meadow.coins).toBe(77);
  });
});
