import { render, screen } from "@testing-library/react";
import LockOn, { hullAfter, lockTone } from "../LockOn";
import type { Preview } from "../targeting";

const hit = (n: number, extra: Partial<Preview> = {}): Preview => ({
  main: `-${n}`,
  back: null,
  isRisky: false,
  hit: n,
  ...extra,
});

describe("LockOn (0.78.0)", () => {
  it("puts the outcome on a face-up card's hull: before and after", () => {
    render(<LockOn preview={hit(1)} hull={3} />);
    expect(screen.getByTestId("hp-lock")).toHaveAttribute("data-lock", "hit");
    expect(screen.getByTestId("hp-lock-hull")).toHaveTextContent("3→2");
    expect(screen.queryByText("Wrecked")).toBeNull();
  });

  it("puts the Dug In shield by the number when the trait cut the hit", () => {
    render(<LockOn preview={hit(1, { dugIn: "brass" })} hull={2} />);
    const badge = screen.getByTestId("hp-lock-hull");
    expect(badge).toContainElement(screen.getByTestId("hp-lock-dug-in"));
    expect(badge).toHaveTextContent(/Dug In.*2→1/);
  });

  it("no shield when nothing was cut", () => {
    render(<LockOn preview={hit(1)} hull={2} />);
    expect(screen.queryByTestId("hp-lock-dug-in")).toBeNull();
  });

  it("marks a hit that wrecks it, in red, with the hull to 0", () => {
    render(
      <LockOn preview={hit(3, { main: "Destroyed", wrecks: "yes" })} hull={2} />
    );
    expect(screen.getByTestId("hp-lock")).toHaveAttribute("data-lock", "kill");
    expect(screen.getByText("Wrecked")).toBeInTheDocument();
    expect(screen.getByTestId("hp-lock-hull")).toHaveTextContent("2→0");
  });

  it("gives a face-down card the damage, and says when it may wreck", () => {
    render(
      <LockOn
        preview={hit(2, {
          main: "-2 ?",
          wrecks: "maybe",
          back: "may hit back",
          isRisky: true,
        })}
        hull={null}
      />
    );
    expect(screen.getByTestId("hp-lock-hull")).toHaveTextContent("-2");
    expect(screen.getByText("May wreck")).toBeInTheDocument();
    expect(screen.getByText("may hit back")).toBeInTheDocument();
  });

  it("reads a repair in purple, capped at full hull", () => {
    const heal: Preview = {
      main: "+2",
      back: null,
      isRisky: false,
      tone: "heal",
      heal: 2,
    };
    render(<LockOn preview={heal} hull={3} maxHull={4} />);
    expect(screen.getByTestId("hp-lock")).toHaveAttribute("data-lock", "heal");
    expect(screen.getByTestId("hp-lock-hull")).toHaveTextContent("3→4");
  });

  it("writes a word preview out, with no hull change", () => {
    render(
      <LockOn
        preview={{
          main: "Jam",
          back: "no hitting back",
          isRisky: false,
          tone: "info",
        }}
        hull={3}
      />
    );
    expect(screen.getByText("Jam")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-lock-hull")).toBeNull();
  });

  it("works out the hull left", () => {
    expect(hullAfter(hit(5), 3)).toBe(0);
    expect(hullAfter(hit(0), 3)).toBe(3);
    expect(
      lockTone({ main: "Show", back: null, isRisky: false, tone: "info" })
    ).toBe("info");
  });
});
