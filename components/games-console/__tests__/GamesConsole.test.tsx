import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { PLAYED_KEY } from "@/lib/games-console/played";
import { buildReleases, buildShelf } from "@/lib/games-console/shelf";
import GamesConsole from "../GamesConsole";

const shelf = buildShelf();

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/games");
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => buildReleases(),
  }) as unknown as typeof fetch;
});

const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const tile = (name: RegExp) =>
  within(screen.getByTestId("console-rail")).getByRole("link", { name });

it("opens on the game with the newest release, ready to play", () => {
  render(<GamesConsole shelf={shelf} />);
  expect(title()).toBe(shelf[0].name);
  expect(screen.getByTestId("console-play")).toHaveAttribute(
    "href",
    shelf[0].href
  );
  expect(screen.getByTestId("console-play")).toHaveTextContent("Play");
  expect(
    within(screen.getByTestId("console-rail")).getAllByRole("link")
  ).toHaveLength(shelf.length);
});

it("opens on the last game played here, and says Continue", () => {
  localStorage.setItem(
    PLAYED_KEY,
    JSON.stringify({ "planet-smasher": { at: 5, version: "0.1.0" } })
  );
  render(<GamesConsole shelf={shelf} />);
  expect(title()).toBe("Planet Smasher");
  expect(screen.getByTestId("console-play")).toHaveTextContent("Continue");
  expect(tile(/Planet Smasher/)).toHaveTextContent("Updated");
});

it("shows a game on the first tap and starts it on the second", () => {
  render(<GamesConsole shelf={shelf} />);
  const hardpoint = tile(/Hardpoint/);
  const tap = () => {
    fireEvent.pointerDown(hardpoint);
    fireEvent.focus(hardpoint);
    fireEvent.click(hardpoint, { detail: 1 });
  };
  tap();
  expect(title()).toBe("Hardpoint");
  expect(screen.queryByTestId("console-launch")).toBeNull();
  tap();
  expect(screen.getByTestId("console-launch")).toHaveTextContent("Hardpoint");
});

it("walks the shelf with the arrow keys, round the end", () => {
  render(<GamesConsole shelf={shelf} />);
  fireEvent.keyDown(window, { key: "ArrowRight" });
  expect(title()).toBe(shelf[1].name);
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  expect(title()).toBe(shelf[shelf.length - 1].name);
});

it("finds a game, and things inside the games", async () => {
  render(<GamesConsole shelf={shelf} />);
  fireEvent.keyDown(window, { key: "/" });
  const box = screen.getByLabelText("Search the games");
  expect(box).toHaveFocus();
  await act(async () => {});
  fireEvent.change(box, { target: { value: "kraken" } });
  const cards = within(screen.getByTestId("console-library"));
  expect(cards.getAllByRole("link")).toHaveLength(1);
  expect(cards.getByRole("link")).toHaveAttribute("href", "/shipwreck");
  expect(screen.getByText("Inside the games")).toBeInTheDocument();
  fireEvent.change(box, { target: { value: "zzzz" } });
  fireEvent.click(screen.getByRole("button", { name: "show everything" }));
  expect(
    within(screen.getByTestId("console-library")).getAllByRole("link")
  ).toHaveLength(shelf.length);
});

it("shows the stats, and goes without them offline", async () => {
  global.fetch = jest.fn().mockRejectedValue(new Error("offline"));
  render(<GamesConsole shelf={shelf} />);
  fireEvent.click(screen.getByRole("button", { name: "Stats" }));
  await act(async () => {});
  expect(window.location.hash).toBe("#stats");
  expect(
    screen.getByRole("heading", { name: new RegExp(`^${shelf.length} games`) })
  ).toBeInTheDocument();
  expect(screen.queryByText("Just shipped")).toBeNull();
});
