import { fireEvent, render, screen } from "@testing-library/react";
import type { View } from "@/lib/shipwreck/lineup/view";
import LineUp from "../LineUp";

// The 3D is checked in e2e; here only the screen over it.
jest.mock("next/dynamic", () => () => {
  const Scene = () => <div data-testid="lineup-scene" />;
  return Scene;
});

const STAGE = { width: 1000, height: 700 };

beforeAll(() => {
  // jsdom has no PointerEvent: a MouseEvent carries clientX/Y and the id.
  if (!("PointerEvent" in window)) {
    class FakePointerEvent extends MouseEvent {
      pointerId: number;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 0;
      }
    }
    (window as unknown as { PointerEvent: unknown }).PointerEvent =
      FakePointerEvent;
  }
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  jest.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    ...STAGE,
    left: 0,
    top: 0,
    right: STAGE.width,
    bottom: STAGE.height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect);
});

interface Hooks {
  screenOf(id: string): { x: number; y: number } | null;
  view(): View | null;
  info(): { mode: string; selected: string | null };
}
const hooks = () =>
  (window as unknown as { __shipwreckLineup: Hooks }).__shipwreckLineup;

function tap(x: number, y: number) {
  const layer = screen.getByTestId("shipwreck-lineup-touch");
  fireEvent.pointerDown(layer, { pointerId: 1, clientX: x, clientY: y });
  fireEvent.pointerUp(layer, { pointerId: 1, clientX: x, clientY: y });
}

describe("LineUp", () => {
  it("goes back to the title", () => {
    const onBack = jest.fn();
    render(<LineUp onBack={onBack} />);
    fireEvent.click(screen.getByTestId("shipwreck-lineup-back"));
    expect(onBack).toHaveBeenCalled();
  });

  it("stands the ships up and lies them down again", () => {
    render(<LineUp onBack={() => {}} />);
    const stand = screen.getByTestId("shipwreck-lineup-stand");
    expect(stand).toHaveTextContent("Stand them up");
    expect(stand).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(stand);
    expect(stand).toHaveTextContent("Lie them down");
    expect(stand).toHaveAttribute("aria-pressed", "true");
    expect(hooks().info().mode).toBe("stand");
    fireEvent.click(stand);
    expect(stand).toHaveTextContent("Stand them up");
  });

  it("shows a ship's words when she is tapped, and closes them", () => {
    render(<LineUp onBack={() => {}} />);
    const at = hooks().screenOf("titanic")!;
    tap(at.x, at.y);
    const card = screen.getByTestId("shipwreck-lineup-card");
    expect(card).toHaveTextContent("Titanic");
    expect(card).toHaveTextContent("269 metres (883 feet) long.");
    expect(card).toHaveTextContent("Almost as long as 3 football fields.");
    fireEvent.click(screen.getByTestId("shipwreck-lineup-card-close"));
    expect(screen.queryByTestId("shipwreck-lineup-card")).toBeNull();
  });

  it("closes the card on a tap in the empty sky", () => {
    render(<LineUp onBack={() => {}} />);
    const at = hooks().screenOf("titanic")!;
    tap(at.x, at.y);
    expect(screen.getByTestId("shipwreck-lineup-card")).toBeInTheDocument();
    tap(STAGE.width - 5, 5);
    expect(screen.queryByTestId("shipwreck-lineup-card")).toBeNull();
  });

  it("does not pick anything at the end of a drag", () => {
    render(<LineUp onBack={() => {}} />);
    const at = hooks().screenOf("titanic")!;
    const before = hooks().view()!;
    const layer = screen.getByTestId("shipwreck-lineup-touch");
    fireEvent.wheel(layer, { deltaY: -800, clientX: at.x, clientY: at.y });
    fireEvent.pointerDown(layer, { pointerId: 1, clientX: 500, clientY: 300 });
    fireEvent.pointerMove(layer, { pointerId: 1, clientX: 420, clientY: 300 });
    fireEvent.pointerUp(layer, { pointerId: 1, clientX: 420, clientY: 300 });
    expect(screen.queryByTestId("shipwreck-lineup-card")).toBeNull();
    const after = hooks().view()!;
    expect(after.halfW).toBeLessThan(before.halfW);
  });

  it("names the Poseidon as made up", () => {
    render(<LineUp onBack={() => {}} />);
    const at = hooks().screenOf("poseidon")!;
    tap(at.x, at.y);
    expect(screen.getByTestId("shipwreck-lineup-card")).toHaveTextContent(
      "A made-up ship from a film"
    );
  });

  it("shows a scale bar", () => {
    render(<LineUp onBack={() => {}} />);
    expect(screen.getByTestId("shipwreck-lineup-scale")).toHaveTextContent(
      /\d+ (m|km)/
    );
  });

  it("labels the ships big enough to carry a name", () => {
    render(<LineUp onBack={() => {}} />);
    expect(
      screen.getByTestId("shipwreck-lineup-label-titanic")
    ).toHaveTextContent("Titanic");
  });
});
