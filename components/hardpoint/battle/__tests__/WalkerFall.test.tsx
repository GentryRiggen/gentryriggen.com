import { render, screen, waitFor } from "@testing-library/react";
import WalkerFall from "../WalkerFall";

describe("how a Walker goes", () => {
  it("goes straight on to the result when the 3D can't start", async () => {
    const onDone = jest.fn();
    render(
      <WalkerFall
        fall="stagger-flash"
        who="rattle"
        ground="rattlers"
        neon=""
        onDone={onDone}
      />
    );
    expect(screen.getByTestId("hp-fall")).toBeInTheDocument();
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1), {
      timeout: 6000,
    });
  });
});
