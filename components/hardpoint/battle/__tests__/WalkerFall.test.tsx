import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ART_VERSION } from "../../art/art";
import WalkerFall from "../WalkerFall";

describe("how a Walker goes", () => {
  it("goes straight on to the result with nothing to draw on", async () => {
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

  it("stands, then goes in its painted pose; Skip ends it", () => {
    const onDone = jest.fn();
    const { container } = render(
      <WalkerFall
        fall="kneel-pillar"
        who="you-quiet"
        stage="armed"
        ground="quiet"
        neon=""
        onDone={onDone}
      />
    );
    const srcs = [...container.querySelectorAll("img")].map((img) =>
      img.getAttribute("src")
    );
    expect(srcs).toContain(
      `/hardpoint/art/${ART_VERSION}/stage-you-quiet-armed-on.webp`
    );
    expect(srcs).toContain(
      `/hardpoint/art/${ART_VERSION}/fall-you-quiet-armed-kneel.webp`
    );
    fireEvent.click(screen.getByTestId("hp-fall-skip"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
