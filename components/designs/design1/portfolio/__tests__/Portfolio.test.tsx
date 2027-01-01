import { fireEvent, render, screen } from "@testing-library/react";
import { GAMES } from "../../games";
import Career from "../Career";
import GamesLink from "../GamesLink";
import YearOfWork from "../YearOfWork";

describe("YearOfWork", () => {
  it("shows the build-time numbers before the live ones arrive", () => {
    global.fetch = jest.fn(() => new Promise<Response>(() => {}));
    render(<YearOfWork releases={217} games={6} />);
    expect(screen.getByText("217")).toBeInTheDocument();
    expect(screen.getByText(/across 6 games/)).toBeInTheDocument();
  });

  it("goes without the chart when they never do", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("offline"));
    render(<YearOfWork releases={217} games={6} />);
    await screen.findByText(/across 6 games\./);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("says a week's count, and keeps it when a finger lifts", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        contributions: 7692,
        weeks: Array.from({ length: 52 }, (_, i) => i),
      }),
    }) as unknown as typeof fetch;
    render(<YearOfWork releases={217} games={6} />);
    const chart = await screen.findByRole("img", { name: /51 in the busiest/ });
    chart.getBoundingClientRect = () => ({ left: 0, width: 520 }) as DOMRect;
    fireEvent(
      chart,
      new MouseEvent("pointerdown", { bubbles: true, clientX: 515 })
    );
    expect(screen.getByText(/This week: 51 contributions/)).toBeInTheDocument();
  });
});

describe("Career", () => {
  it("lists the jobs and what Gentry builds with", () => {
    render(<Career />);
    expect(screen.getByText("Lockheed Martin")).toBeInTheDocument();
    expect(screen.getByText(/Claude Code/)).toBeInTheDocument();
  });
});

describe("GamesLink", () => {
  it("leads to every game, and names the newest release", () => {
    render(
      <GamesLink
        latest={{
          gameId: "shipwreck",
          gameName: "Shipwreck",
          version: "1.0.0",
          date: "Dec 30",
          title: "The Ice Cream Ship",
          href: "/shipwreck/versions",
        }}
      />
    );
    expect(screen.getByTestId("games-link")).toHaveAttribute("href", "/games");
    expect(screen.getByTestId("games-link")).toHaveTextContent(
      `${GAMES.length} of them`
    );
    expect(
      screen.getByRole("link", { name: "Shipwreck, The Ice Cream Ship" })
    ).toHaveAttribute("href", "/shipwreck/versions");
  });
});
