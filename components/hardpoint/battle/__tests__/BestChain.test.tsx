import { render, screen } from "@testing-library/react";
import BestChain from "../BestChain";

const best = { count: 4, id: "breach" } as const;

describe("your best chain on the result", () => {
  it("says so when it is your longest against them, and only then", () => {
    const { rerender } = render(
      <BestChain best={best} record={{ name: "Brix", count: 3 }} />
    );
    expect(screen.getByTestId("hp-chain-record")).toHaveTextContent(
      "Your longest against Brix"
    );
    rerender(<BestChain best={best} record={{ name: "Brix", count: 4 }} />);
    expect(screen.queryByTestId("hp-chain-record")).toBeNull();
    rerender(<BestChain best={best} />);
    expect(screen.getByTestId("hp-best-chain")).toHaveTextContent("×4");
    expect(screen.queryByTestId("hp-chain-record")).toBeNull();
  });
});
