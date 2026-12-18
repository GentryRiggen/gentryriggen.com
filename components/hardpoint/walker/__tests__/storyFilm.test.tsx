import { act, fireEvent, render, screen } from "@testing-library/react";
import { GUARD_MS } from "../../cinema/useBeats";
import Rebuilt from "../Rebuilt";
import TrophyCard from "../TrophyCard";

const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const srcs = (testId: string) =>
  Array.from(
    screen.getByTestId(testId).querySelectorAll("img"),
    (img) => img.getAttribute("src") ?? ""
  );

/** Painted (0.75.0): no 3D, the pictures play the film. */
describe("your Walker's stories, painted", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("Rebuilt: the old stage, then the new one; a tap brings the words", () => {
    const onDone = jest.fn();
    render(<Rebuilt stage="armed" faction="quiet" onDone={onDone} />);
    const scene = screen.getByTestId("hp-rebuilt");
    expect(scene.querySelector("canvas")).toBeNull();
    expect(srcs("hp-story")).toEqual([
      expect.stringContaining("stage-you-quiet-on"),
      expect.stringContaining("stage-you-quiet-armed-on"),
    ]);
    expect(scene).toHaveAttribute("data-beat-at", "film");
    wait(GUARD_MS);
    fireEvent.click(scene);
    expect(scene).toHaveAttribute("data-beat-at", "told");
    wait(GUARD_MS);
    fireEvent.click(screen.getByTestId("hp-rebuilt-done"));
    expect(onDone).toHaveBeenCalled();
  });

  it("Rebuilt: the words come by themselves once the film has played", () => {
    render(<Rebuilt stage="warlord" faction="brass" onDone={jest.fn()} />);
    wait(3000);
    expect(screen.getByTestId("hp-rebuilt")).toHaveAttribute(
      "data-beat-at",
      "told"
    );
  });

  it("a trophy: their Walker, dark and lit, then yours", () => {
    render(
      <TrophyCard
        trophy="brix"
        faction="rattlers"
        stage="armoured"
        onWear={jest.fn()}
        onDone={jest.fn()}
      />
    );
    expect(srcs("hp-story")).toEqual([
      expect.stringContaining("stage-brix-off"),
      expect.stringContaining("stage-brix-on"),
      expect.stringContaining("stage-you-rattlers-on"),
    ]);
  });
});
