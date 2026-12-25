import { render, screen } from "@testing-library/react";
import PowerPips from "../battle/PowerPips";

const pips = (power: number, maxPower: number) => {
  const { container, unmount } = render(
    <PowerPips power={power} maxPower={maxPower} />
  );
  const row = [...container.querySelectorAll("[data-pip]")].map((e) =>
    e.getAttribute("data-pip")
  );
  const label = screen.getByTestId("hp-power").getAttribute("aria-label");
  unmount();
  return { row, label };
};

describe("the power pips", () => {
  it("six of them: lit, spent, not reached", () => {
    const { row, label } = pips(2, 4);
    expect(row).toEqual(["lit", "lit", "spent", "spent", "locked", "locked"]);
    expect(label).toBe("Power 2 of 4");
  });

  it("Nitro's go past the sixth, one pip each", () => {
    const { row, label } = pips(8, 6);
    expect(row).toEqual([...Array(6).fill("lit"), "extra", "extra"]);
    expect(label).toBe("Power 8, 2 more than your 6");
  });

  it("and past your own before that", () => {
    expect(pips(5, 3).row).toEqual([
      ...Array(3).fill("lit"),
      "extra",
      "extra",
      "locked",
    ]);
  });
});
