import { render, screen } from "@testing-library/react";
import { NO_REWARDS, type Rewards } from "@/lib/hardpoint/rewards";
import Debrief from "../Debrief";

const tick = (patch: Partial<Rewards["contracts"][number]>) => ({
  id: "c1",
  title: "Destroy 10 enemy mechs",
  before: 4,
  progress: 7,
  target: 10,
  done: false,
  scrap: 20,
  ...patch,
});

describe("the debrief", () => {
  it("shows nothing for a battle that paid nothing", () => {
    const { container } = render(<Debrief rewards={NO_REWARDS} />);
    expect(container).toBeEmptyDOMElement();
    render(<Debrief rewards={null} />);
    expect(screen.queryByTestId("hp-debrief")).toBeNull();
  });

  it("puts finished contracts first, then progress, then promoted cards", () => {
    render(
      <Debrief
        rewards={{
          contracts: [
            tick({ id: "moved" }),
            tick({
              id: "paid",
              title: "Win 2 battles",
              before: 1,
              progress: 2,
              target: 2,
              done: true,
              scrap: 25,
            }),
          ],
          chevrons: [
            { card: "lancer", tier: 3 },
            { card: "scout", tier: 4 },
          ],
          contractScrap: 25,
        }}
      />
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((r) => r.dataset.testid)).toEqual([
      "hp-debrief-done-paid",
      "hp-debrief-tick-moved",
      "hp-debrief-card-lancer",
      "hp-debrief-card-scout",
    ]);
    expect(screen.getByTestId("hp-debrief-done-paid")).toHaveTextContent(
      "Win 2 battles"
    );
    expect(screen.getByLabelText("25 Scrap")).toBeInTheDocument();
    expect(screen.getByTestId("hp-debrief-tick-moved")).toHaveTextContent(
      "4 → 7/10"
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "7"
    );
    const lancer = screen.getByTestId("hp-debrief-card-lancer");
    expect(lancer).toHaveTextContent("Lancer");
    expect(lancer).toHaveTextContent("Veteran");
    expect(lancer.querySelector("[data-tier]")).toHaveAttribute(
      "data-tier",
      "3"
    );
    expect(screen.getByTestId("hp-debrief-card-scout")).toHaveTextContent(
      "Decorated"
    );
  });
});
