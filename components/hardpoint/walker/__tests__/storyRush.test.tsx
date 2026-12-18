import { act, fireEvent, render, screen } from "@testing-library/react";
import { GUARD_MS } from "../../cinema/useBeats";
import Rebuilt from "../Rebuilt";

/** The 3D, stood in for: the stage a story plays on. */
const stage = { rush: jest.fn(), close: jest.fn() };
const openStage = jest.fn((options: unknown) => {
  void options;
  return stage;
});
jest.mock("../../cinema/stage", () => ({
  ...jest.requireActual("../../cinema/stage"),
  openStage: (options: unknown) => openStage(options),
}));

const scene = () => screen.getByRole("dialog");
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
/** Lets the story's code come down (a dynamic import). */
const load = () => act(async () => Promise.resolve());
/** The words come in once the film's beat is over. */
const isTold = () =>
  !screen.getByRole("heading").closest("div")?.className.includes("invisible");

describe("a story's 3D, rushed by a tap (0.64.0)", () => {
  const was = (globalThis as { WebGL2RenderingContext?: unknown })
    .WebGL2RenderingContext;
  beforeEach(() => {
    jest.useFakeTimers();
    stage.rush.mockClear();
    openStage.mockClear();
    // There is WebGL: the story plays in 3D.
    (
      globalThis as { WebGL2RenderingContext?: unknown }
    ).WebGL2RenderingContext = class {};
  });
  afterEach(() => {
    (
      globalThis as { WebGL2RenderingContext?: unknown }
    ).WebGL2RenderingContext = was;
    jest.useRealTimers();
  });

  it("a tap plays the film on to its words", async () => {
    render(<Rebuilt stage="armoured" faction="brass" onDone={jest.fn()} />);
    await load();
    expect(openStage).toHaveBeenCalledTimes(1);
    expect(isTold()).toBe(false);
    wait(GUARD_MS);
    fireEvent.click(scene());
    expect(isTold()).toBe(true);
    expect(stage.rush).toHaveBeenCalledTimes(1);
    const [until] = stage.rush.mock.calls[0] as [() => boolean];
    // It plays on until the story says the words may come.
    expect(until()).toBe(false);
  });

  it("a tap before the film is up rushes it as it opens", async () => {
    render(<Rebuilt stage="armoured" faction="brass" onDone={jest.fn()} />);
    wait(GUARD_MS);
    fireEvent.click(scene());
    expect(stage.rush).not.toHaveBeenCalled();
    await load();
    expect(openStage).toHaveBeenCalledTimes(1);
    expect(stage.rush).toHaveBeenCalledTimes(1);
  });
});
