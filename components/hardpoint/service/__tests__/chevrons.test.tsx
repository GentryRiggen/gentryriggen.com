import { render, screen } from "@testing-library/react";
import CardFace from "../../battle/CardFace";
import ServiceMark from "../ServiceMark";
import { serviceLine } from "../serviceLine";

describe("chevrons on your cards", () => {
  it("draws one to three chevrons, then a star, and nothing at 0", () => {
    const { container, rerender } = render(<ServiceMark tier={0} />);
    expect(container).toBeEmptyDOMElement();
    for (const tier of [1, 2, 3]) {
      rerender(<ServiceMark tier={tier} />);
      expect(container.querySelectorAll("g path")).toHaveLength(tier);
    }
    rerender(<ServiceMark tier={4} />);
    expect(screen.getByRole("img", { name: "Decorated" })).toBeInTheDocument();
    expect(container.querySelector("path")).toHaveAttribute(
      "fill",
      "currentColor"
    );
  });

  it("marks your card at any size, never the enemy's", () => {
    const { rerender } = render(
      <CardFace unit="lancer" size="hand" owner="player" serviceTier={2} />
    );
    expect(screen.getByTestId("hp-card-service")).toHaveAttribute(
      "data-tier",
      "2"
    );
    rerender(
      <CardFace unit="barrage" size="large" owner={null} serviceTier={3} />
    );
    expect(screen.getByTestId("hp-card-service")).toHaveAttribute(
      "data-tier",
      "3"
    );
    rerender(
      <CardFace unit="lancer" size="hand" owner="enemy" serviceTier={2} />
    );
    expect(screen.queryByTestId("hp-card-service")).toBeNull();
  });

  it("says a card's record in words", () => {
    expect(serviceLine(undefined)).toBeNull();
    expect(serviceLine({ p: 0, k: 0 })).toBeNull();
    expect(serviceLine({ p: 4, k: 1 })).toBe("Played 4 · Destroyed 1");
    expect(serviceLine({ p: 112, k: 47 })).toBe(
      "Played 112 · Destroyed 47 · Decorated"
    );
    expect(serviceLine({ p: 50, k: 30 })).toBe(
      "Played 50 · Destroyed 30 · Veteran"
    );
  });
});
