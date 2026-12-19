import { render, screen, within } from "@testing-library/react";
import { RANK, RANKS } from "@/lib/hardpoint/ranked/ranks";
import { anchorFor } from "../path/PathStrip";
import RankBadge from "../ranked/RankBadge";
import RankLadder from "../ranked/RankLadder";
import HardpointGoal from "../ranked/HardpointGoal";

describe("RankBadge", () => {
  it("draws every rank in its band's metal, with its own gradients", () => {
    const { container } = render(
      <>
        {RANKS.map((_, i) => (
          <RankBadge key={i} rank={i} />
        ))}
      </>
    );
    const tiers = RANKS.map((_, i) =>
      container
        .querySelector(`[data-testid="hp-rank-badge-${i}"]`)
        ?.getAttribute("data-tier")
    );
    expect(tiers).toEqual([
      "enlisted",
      "enlisted",
      "enlisted",
      "lance",
      "lance",
      "field",
      "field",
      "field",
      "high",
      "high",
    ]);
    // Several badges share a screen: no two may share a gradient id.
    const ids = [...container.querySelectorAll("[id]")].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("RankLadder", () => {
  it("lists Warlord at the top and Recruit at the foot, in four bands", () => {
    render(
      <RankLadder
        rank={RANK.captain}
        stars={2}
        faction="brass"
        onClose={() => {}}
      />
    );
    const rows = screen
      .getAllByTestId(/^hp-ladder-rank-\d+$/)
      .map((row) => Number(row.dataset.testid?.split("-").pop()));
    expect(rows).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
    expect(
      screen.getAllByTestId(/^hp-ladder-tier-/).map((t) => t.dataset.testid)
    ).toEqual([
      "hp-ladder-tier-high",
      "hp-ladder-tier-field",
      "hp-ladder-tier-lance",
      "hp-ladder-tier-enlisted",
    ]);
  });

  it("locks the ranks above yours and shows your stars", () => {
    render(
      <RankLadder
        rank={RANK.captain}
        stars={2}
        faction="brass"
        onClose={() => {}}
      />
    );
    expect(screen.getByTestId("hp-ladder-rank-6").dataset.state).toBe("ahead");
    expect(screen.getByTestId("hp-ladder-rank-4").dataset.state).toBe(
      "cleared"
    );
    const you = screen.getByTestId("hp-ladder-rank-5");
    expect(you.dataset.state).toBe("you");
    expect(within(you).getByTestId("hp-stars").dataset.filled).toBe("2");
    // The floors, Recruit aside (nothing is below it).
    expect(screen.queryByTestId("hp-ladder-floor-0")).toBeNull();
    for (const floor of [3, 5, 8]) {
      expect(screen.getByTestId(`hp-ladder-floor-${floor}`)).toBeTruthy();
    }
  });
});

describe("hardpoints", () => {
  it("lists every hardpoint on the ladder: held, taking, held before", () => {
    render(
      <RankLadder
        rank={RANK.private}
        stars={0}
        bestRank={RANK.sergeant}
        faction="quiet"
        onClose={() => {}}
      />
    );
    expect(screen.getByTestId("hp-ladder-held").textContent).toContain(
      "2 of 10"
    );
    const ground = (rank: number) =>
      screen.getByTestId(`hp-ladder-hardpoint-${rank}`).dataset.ground;
    expect([0, 1, 2, 3, 4].map(ground)).toEqual([
      "held",
      "held",
      "taking",
      "lost",
      "ahead",
    ]);
    expect(screen.getByTestId("hp-ladder-hardpoint-2").textContent).toContain(
      "Food for the cellars"
    );
  });

  it("names what a promotion took and what comes next", () => {
    render(
      <HardpointGoal faction="brass" rank={RANK.private} change="taken" />
    );
    expect(screen.getByTestId("hp-hardpoint-taken").textContent).toBe(
      "Taken: Millbrook Well"
    );
    expect(screen.getByTestId("hp-hardpoint-goal").textContent).toContain(
      "Taking Harl grain store"
    );
  });

  it("names what a demotion gave up, and holds all at the top", () => {
    const { unmount } = render(
      <HardpointGoal faction="brass" rank={RANK.private} change="lost" />
    );
    expect(screen.getByTestId("hp-hardpoint-lost").textContent).toBe(
      "Given up: Harl grain store"
    );
    unmount();
    render(<HardpointGoal faction="brass" rank={RANK.warlord} />);
    expect(screen.getByTestId("hp-hardpoint-goal").textContent).toContain(
      "All 10 hardpoints held."
    );
  });
});

describe("path labels (anchorFor)", () => {
  // A strip whose readable part runs from 30 to 360.
  const fit = (center: number, width = 50) => anchorFor(center, width, 30, 360);

  it("centres a name with room", () => {
    expect(fit(200)).toBe("center");
  });

  it("runs a name near an edge off to the side with room", () => {
    expect(fit(40)).toBe("after");
    expect(fit(345)).toBe("before");
  });

  it("hides a name that fits neither way", () => {
    expect(fit(10)).toBe("hidden");
    expect(fit(380)).toBe("hidden");
  });
});
