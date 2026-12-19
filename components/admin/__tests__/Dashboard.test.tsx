import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { verifyBattles } from "@/lib/hardpoint/telemetry/summary";
import { cellsOf } from "@/lib/hardpoint/telemetry/totals";
import Dashboard from "../Dashboard";
import * as client from "@/lib/firebase/client";
import type { PageviewDoc } from "@/lib/analytics/types";
import { playedRecord } from "@/lib/hardpoint/telemetry/__tests__/fixtures";

jest.mock("@/lib/firebase/client");
jest.mock("../SeasonBoardAdmin", () => ({
  __esModule: true,
  default: () => <div data-testid="season-board-admin" />,
}));
jest.mock("../DuelDeckAdmin", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("../VisitorMap", () => ({
  __esModule: true,
  default: () => <div data-testid="map" />,
}));

const mockClient = jest.mocked(client);

function view(overrides: Partial<PageviewDoc>): PageviewDoc {
  return {
    ts: new Date(),
    site: "home",
    path: "/",
    ref: "",
    device: "desktop",
    browser: "Chrome",
    os: "macOS",
    screen: "1440+",
    tz: "America/Denver",
    vid: "a",
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockClient.fetchPageviews.mockResolvedValue({
    docs: [
      view({ vid: "a" }),
      view({ vid: "b", path: "/ship-builder", site: "ship-builder" }),
      view({ vid: "c", path: "/ship-builder/versions", site: "ship-builder" }),
      view({ vid: "d", path: "/plane-builder", site: "plane-builder" }),
    ],
    truncated: false,
  });
});

it("loads data and shows the overview totals", async () => {
  render(<Dashboard />);
  expect(screen.getByText(/loading/i)).toBeInTheDocument();
  const views = await screen.findByTestId("stat-views");
  expect(within(views).getByText("4")).toBeInTheDocument();
  expect(screen.getByTestId("map")).toBeInTheDocument();
});

it("shows a Plane Builder tab scoped to its views", async () => {
  render(<Dashboard />);
  await screen.findByTestId("stat-views");
  await userEvent.click(screen.getByRole("tab", { name: "Plane Builder" }));
  expect(
    within(screen.getByTestId("stat-views")).getByText("1")
  ).toBeInTheDocument();
});

it("shows Planet Smasher and Ever Onward tabs scoped to their views", async () => {
  mockClient.fetchPageviews.mockResolvedValue({
    docs: [
      view({ vid: "a", path: "/planet-smasher", site: "planet-smasher" }),
      view({
        vid: "b",
        path: "/planet-smasher/versions",
        site: "planet-smasher",
      }),
      view({ vid: "c", path: "/ever-onward", site: "ever-onward" }),
    ],
    truncated: false,
  });
  render(<Dashboard />);
  await screen.findByTestId("stat-views");
  await userEvent.click(screen.getByRole("tab", { name: "Planet Smasher" }));
  expect(
    within(screen.getByTestId("stat-views")).getByText("2")
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("tab", { name: "Ever Onward" }));
  expect(
    within(screen.getByTestId("stat-views")).getByText("1")
  ).toBeInTheDocument();
});

it("switches scope with the tabs", async () => {
  render(<Dashboard />);
  await screen.findByTestId("stat-views");
  await userEvent.click(screen.getByRole("tab", { name: "Ship Builder" }));
  expect(
    within(screen.getByTestId("stat-views")).getByText("2")
  ).toBeInTheDocument();
  expect(screen.getByText("/ship-builder/versions")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("tab", { name: "Home (/)" }));
  expect(
    within(screen.getByTestId("stat-views")).getByText("1")
  ).toBeInTheDocument();
});

describe("Games tab", () => {
  const flight = {
    site: "plane-builder" as const,
    name: "flight_end" as const,
    day: "2026-10-30",
    props: {
      world: "meadow",
      outcome: "crash",
      dist: 3,
      crashX: 100,
      obstacle: "tree",
      tiers: 2,
      daily: 0,
    },
  };

  beforeEach(() => {
    mockClient.fetchGameEvents.mockResolvedValue({
      events: [flight, flight],
      truncated: false,
    });
  });

  it("loads game events only when the tab is opened", async () => {
    render(<Dashboard />);
    await screen.findByTestId("stat-views");
    expect(mockClient.fetchGameEvents).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("tab", { name: "Games" }));
    expect(
      within(await screen.findByTestId("plane-flights")).getByText("2")
    ).toBeInTheDocument();
    expect(screen.getByTestId("world-meadow")).toBeInTheDocument();
    expect(mockClient.fetchGameEvents).toHaveBeenCalledTimes(1);
  });

  it("shows why loading failed", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockClient.fetchGameEvents.mockRejectedValue(
      Object.assign(new Error("x"), { code: "permission-denied" })
    );
    render(<Dashboard />);
    await userEvent.click(screen.getByRole("tab", { name: "Games" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "permission-denied"
    );
    consoleError.mockRestore();
  });
});

describe("Hardpoint tab", () => {
  it("opens on the nightly totals, and loads raw records only when asked", async () => {
    const records = [playedRecord()];
    mockClient.fetchHardpointStats.mockResolvedValue({
      days: [
        {
          v: 1,
          day: "2026-12-18",
          cells: cellsOf(verifyBattles(records)),
          records: 1,
          skipped: 0,
          duplicates: 0,
          trimmed: false,
          capped: false,
          ranAt: Date.now(),
          by: "0.83.0",
        },
      ],
      skipped: 0,
    });
    mockClient.fetchHardpointBattles.mockResolvedValue({
      records,
      cappedDays: ["2026-12-18"],
      skipped: 1,
    });
    render(<Dashboard />);
    await screen.findByTestId("stat-views");
    expect(mockClient.fetchHardpointStats).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("tab", { name: "Hardpoint" }));
    expect(await screen.findByTestId("hardpoint-totals")).toBeInTheDocument();
    expect(screen.getByTestId("hardpoint-rollup-status")).toHaveTextContent(
      "1 of the last 7 days counted, through 2026-12-18"
    );
    expect(mockClient.fetchHardpointBattles).not.toHaveBeenCalled();
    expect(screen.queryByTestId("stat-views")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Raw battles" }));
    expect(await screen.findByTestId("hardpoint-view")).toBeInTheDocument();
    expect(screen.getByText(/1 records didn/)).toBeInTheDocument();
    expect(screen.getByText(/hit the cap.*2026-12-18/)).toBeInTheDocument();
  });
});

it("refetches when the range changes", async () => {
  render(<Dashboard />);
  await screen.findByTestId("stat-views");
  expect(mockClient.fetchPageviews).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByRole("button", { name: "30 days" }));
  await waitFor(() =>
    expect(mockClient.fetchPageviews).toHaveBeenCalledTimes(2)
  );
});

describe("when loading fails", () => {
  let consoleError: jest.SpyInstance;
  beforeEach(() => {
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => consoleError.mockRestore());

  it("shows the Firebase error code and logs the error", async () => {
    const failure = Object.assign(
      new Error("Missing or insufficient permissions."),
      {
        code: "permission-denied",
      }
    );
    mockClient.fetchPageviews.mockRejectedValue(failure);
    render(<Dashboard />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      /couldn.t load analytics \(permission-denied\)/i
    );
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to load analytics",
      failure
    );
  });

  it("falls back to the message, then to a generic reason", async () => {
    mockClient.fetchPageviews.mockRejectedValueOnce(new Error("network down"));
    const { unmount } = render(<Dashboard />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "(network down)"
    );
    unmount();
    mockClient.fetchPageviews.mockRejectedValueOnce("boom");
    render(<Dashboard />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "(unknown error)"
    );
  });
});

it("warns when the data was truncated and hides the change figures", async () => {
  mockClient.fetchPageviews.mockResolvedValue({
    docs: [view({ vid: "a" })],
    truncated: true,
  });
  render(<Dashboard />);
  expect(
    await screen.findByText(/older views are missing/i)
  ).toBeInTheDocument();
  expect(
    within(screen.getByTestId("stat-views")).getByText(/change unavailable/i)
  ).toBeInTheDocument();
  expect(screen.queryByText(/vs previous period/i)).not.toBeInTheDocument();
});

it("shows the change figures when the data is complete", async () => {
  render(<Dashboard />);
  const views = await screen.findByTestId("stat-views");
  expect(within(views).queryByText(/change unavailable/i)).toBeNull();
});
