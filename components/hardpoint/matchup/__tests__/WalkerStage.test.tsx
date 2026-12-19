import { render } from "@testing-library/react";
import { loadSeen } from "../../cinema/deal";
import { ARRIVALS } from "../arrivals";
import WalkerStage from "../WalkerStage";

describe("the painted Walkers' ways in", () => {
  it("never stamps a ring, an oval or a glow over the Walker (0.75.3)", () => {
    for (const entry of ARRIVALS) {
      const { container, unmount } = render(
        <WalkerStage who="brix" entry={entry} />
      );
      expect(container.querySelector(".rounded-full")).toBeNull();
      expect(container.querySelector('[class*="rounded-[50%]"]')).toBeNull();
      expect(container.querySelector('[class*="radial-gradient(circle"]')).toBe(
        null
      );
      unmount();
    }
  });

  it("cuts the seam open with the Walker's own silhouette", () => {
    const { container } = render(<WalkerStage who="brix" entry="seam" />);
    expect(container.querySelector(".hp-arr-shape")).not.toBeNull();
    expect(container.querySelector(".hp-arr-lit")).not.toBeNull();
    expect(container.querySelector(".hp-arr-burn")).not.toBeNull();
  });

  it("forgets the retired ignite in a saved seen list", () => {
    window.localStorage.setItem(
      "hardpoint:arrivals",
      JSON.stringify(["ignite", "slam"])
    );
    expect(loadSeen("hardpoint:arrivals", ARRIVALS)).toEqual(["slam"]);
  });
});
