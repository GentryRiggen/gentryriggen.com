import { fireEvent, render, screen } from "@testing-library/react";
import type { HitGroup } from "@/lib/hardpoint/battle/hitLog";
import EndOverlay from "../EndOverlay";

const HITS: HitGroup[] = [
  {
    source: { kind: "mech", unit: "artillery", isReturnFire: false },
    victim: "walker",
    damage: 4,
    count: 2,
    rounds: [3, 5],
    lanes: [1],
  },
  {
    source: { kind: "mech", unit: "brawler", isReturnFire: true },
    victim: "militia",
    damage: 3,
    count: 1,
    rounds: [4],
    lanes: [0],
  },
];

describe("EndOverlay", () => {
  it("a loss offers what hit you, opt in, as facts", () => {
    const onDone = jest.fn();
    render(
      <EndOverlay
        winner="enemy"
        rounds={4}
        enemyName="Major Rook"
        doneLabel="Back to training"
        onDone={onDone}
        hits={HITS}
        onAgain={() => {}}
      />
    );
    expect(screen.queryByTestId("hp-hits")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-hits-toggle"));
    expect(screen.getByTestId("hp-hits")).toHaveTextContent(
      "Their Artillery hit your Walker for 4, twice."
    );
    expect(screen.getByTestId("hp-hits")).toHaveTextContent(
      "Their Brawler hit back at your Militia for 3."
    );
    expect(screen.getByTestId("hp-end-again")).toBeInTheDocument();
    // A way out at the top too.
    fireEvent.click(screen.getByTestId("hp-end-back"));
    expect(onDone).toHaveBeenCalled();
  });

  it("a win says nothing about hits", () => {
    render(
      <EndOverlay
        winner="player"
        rounds={4}
        enemyName="Major Rook"
        doneLabel="Back"
        onDone={() => {}}
        hits={HITS}
      />
    );
    expect(screen.queryByTestId("hp-hits-toggle")).toBeNull();
    expect(screen.queryByTestId("hp-end-again")).toBeNull();
  });
});
