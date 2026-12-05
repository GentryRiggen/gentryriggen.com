import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { View } from "@/lib/shipwreck/lineup/view";
import { getShip } from "@/lib/shipwreck/ships";
import {
  defaultLivery,
  funLiveries,
  realLiveries,
} from "@/lib/shipwreck/ships/types";
import LineUp from "../LineUp";

// The 3D is checked in e2e; here only the screen over it (and what it is
// handed: the scene's last props).
let lastSceneProps: Record<string, unknown> | null = null;
function mockRecordScene(props: Record<string, unknown>) {
  lastSceneProps = props;
}
jest.mock("next/dynamic", () => () => {
  const Scene = (props: Record<string, unknown>) => {
    mockRecordScene(props);
    return <div data-testid="lineup-scene" />;
  };
  return Scene;
});
const sceneLiveries = () =>
  lastSceneProps?.liveries as Record<string, string | null>;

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

  describe("repainting the ships", () => {
    it("shows her real and fun paints in her card, big enough for small fingers", () => {
      render(<LineUp onBack={() => {}} />);
      const at = hooks().screenOf("titanic")!;
      tap(at.x, at.y);
      const card = screen.getByTestId("shipwreck-lineup-card");
      const spec = getShip("titanic");
      const ids = (row: string) =>
        within(within(card).getByTestId(`shipwreck-paint-${row}`))
          .getAllByTestId("shipwreck-paint")
          .map((b) => b.getAttribute("data-livery"));
      expect(ids("real")).toEqual(realLiveries(spec).map((l) => l.id));
      expect(ids("fun")).toEqual(funLiveries(spec).map((l) => l.id));
      for (const chip of within(card).getAllByTestId("shipwreck-paint"))
        expect(chip.className).toMatch(/\bsize-14\b/);
      // Her real paint, with no paint saved.
      const on = within(card)
        .getAllByTestId("shipwreck-paint")
        .filter((b) => b.getAttribute("aria-pressed") === "true");
      expect(on.map((b) => b.getAttribute("data-livery"))).toEqual([
        defaultLivery(spec),
      ]);
    });

    it("starts each ship in the paint the save gave her", () => {
      const fun = funLiveries(getShip("lusitania"))[0].id;
      render(<LineUp onBack={() => {}} liveries={{ lusitania: fun }} />);
      expect(sceneLiveries().lusitania).toBe(fun);
      expect(sceneLiveries().titanic).toBe(defaultLivery(getShip("titanic")));
      const at = hooks().screenOf("lusitania")!;
      tap(at.x, at.y);
      const chip = within(screen.getByTestId("shipwreck-lineup-card"))
        .getAllByTestId("shipwreck-paint")
        .find((b) => b.getAttribute("data-livery") === fun)!;
      expect(chip).toHaveAttribute("aria-pressed", "true");
    });

    it("ignores a saved paint she does not have", () => {
      render(<LineUp onBack={() => {}} liveries={{ titanic: "no-such" }} />);
      expect(sceneLiveries().titanic).toBe(defaultLivery(getShip("titanic")));
    });

    it("repaints her in the row at once and tells the game", () => {
      const onLivery = jest.fn();
      render(<LineUp onBack={() => {}} onLivery={onLivery} />);
      const at = hooks().screenOf("titanic")!;
      tap(at.x, at.y);
      const card = screen.getByTestId("shipwreck-lineup-card");
      const fun = funLiveries(getShip("titanic"))[1];
      const chip = within(card)
        .getAllByTestId("shipwreck-paint")
        .find((b) => b.getAttribute("data-livery") === fun.id)!;
      fireEvent.click(chip);
      expect(onLivery).toHaveBeenCalledWith("titanic", fun.id);
      // Tapping the paint she already wears changes nothing.
      fireEvent.click(chip);
      expect(onLivery).toHaveBeenCalledTimes(1);
      expect(sceneLiveries().titanic).toBe(fun.id);
      expect(chip).toHaveAttribute("aria-pressed", "true");
      // It says what that paint is.
      expect(
        within(card).getByTestId("shipwreck-livery-help")
      ).toHaveTextContent(fun.label);
      // The card stays open to try another.
      expect(screen.getByTestId("shipwreck-lineup-card")).toBeInTheDocument();
    });

    it("keeps the paint after the card closes and the ships stand up", () => {
      render(<LineUp onBack={() => {}} />);
      const at = hooks().screenOf("titanic")!;
      tap(at.x, at.y);
      const fun = funLiveries(getShip("titanic"))[0].id;
      fireEvent.click(
        within(screen.getByTestId("shipwreck-lineup-card"))
          .getAllByTestId("shipwreck-paint")
          .find((b) => b.getAttribute("data-livery") === fun)!
      );
      fireEvent.click(screen.getByTestId("shipwreck-lineup-card-close"));
      act(() => {
        fireEvent.click(screen.getByTestId("shipwreck-lineup-stand"));
      });
      expect(sceneLiveries().titanic).toBe(fun);
    });

    it("has no paints for a landmark", () => {
      render(<LineUp onBack={() => {}} />);
      const at = hooks().screenOf("esb")!;
      tap(at.x, at.y);
      const card = screen.getByTestId("shipwreck-lineup-card");
      expect(within(card).queryByTestId("shipwreck-paint")).toBeNull();
    });
  });
});
