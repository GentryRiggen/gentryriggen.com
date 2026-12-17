import { render, screen } from "@testing-library/react";
import MechCard from "../MechCard";
import { statLine } from "../cardName";

describe("a mech that never fires", () => {
  it("shows a shield for its reach on a Bulwark, not a pattern", () => {
    render(<MechCard unit="bulwark" />);
    expect(screen.getByTestId("hp-guard-glyph")).toBeInTheDocument();
  });

  it("keeps the reach grid for a mech that fires", () => {
    render(<MechCard unit="scout" />);
    expect(screen.queryByTestId("hp-guard-glyph")).toBeNull();
  });

  it("never says it attacks", () => {
    expect(statLine(0, 6)).toBe("never fires, 6 hull");
    expect(statLine(2, 3)).toBe("2 attack, 3 hull");
  });

  it("shows the clock in the header of a mech deployed this turn", () => {
    render(<MechCard unit="scout" isWaking wakingTestId="hp-waking-0" />);
    expect(screen.getByTestId("hp-waking-0")).toHaveTextContent(
      "Fires next turn"
    );
  });

  it("shows a tick in the header of a mech that has fired", () => {
    render(<MechCard unit="scout" isSpent />);
    expect(screen.getByText("Already fired")).toBeInTheDocument();
  });
});
