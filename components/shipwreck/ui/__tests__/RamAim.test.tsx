import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import {
  aimHeading,
  aimLayout,
  arrowPose,
  roomAtX,
  toViewX,
} from "@/lib/shipwreck/ram/aimGeometry";
import {
  type RamSpeed,
  defaultRamCompartmentId,
} from "@/lib/shipwreck/ram/ramSpec";
import { specFor } from "@/lib/shipwreck/ships";
import RamAim, { AIM_SETTLE_MS, type RamAimValue, aimWords } from "../RamAim";

// jsdom has no PointerEvent: give pointer events their id and position.
if (typeof window.PointerEvent === "undefined") {
  class TestPointerEvent extends MouseEvent {
    pointerId: number;
    pointerType: string;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? "touch";
    }
  }
  Object.defineProperty(window, "PointerEvent", { value: TestPointerEvent });
}

const spec = specFor("titanic", "olympic");
const layout = aimLayout(spec);

// The picture drawn at its own size: a client px is a view unit.
beforeEach(() => {
  jest.spyOn(SVGElement.prototype, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    x: 0,
    y: 0,
    width: layout.width,
    height: layout.height,
    right: layout.width,
    bottom: layout.height,
    toJSON: () => ({}),
  } as DOMRect);
});
afterEach(() => jest.restoreAllMocks());

function Harness({
  initial,
  speed = "full",
  onAim,
}: {
  initial?: Partial<RamAimValue>;
  speed?: RamSpeed;
  onAim?: (v: RamAimValue) => void;
}) {
  const [value, setValue] = useState<RamAimValue>({
    hitId: defaultRamCompartmentId(spec),
    side: "starboard",
    angleDeg: 90,
    ...initial,
  });
  return (
    <RamAim
      spec={spec}
      rammer="fitzgerald"
      value={value}
      stopped={false}
      speed={speed}
      onAim={(v) => {
        onAim?.(v);
        setValue(v);
      }}
    />
  );
}

const aim = () => screen.getByTestId("shipwreck-ram-aim");
const pointer = (x: number, y: number, pointerId = 1) => ({
  clientX: x,
  clientY: y,
  pointerId,
  pointerType: "touch",
});

describe("RamAim", () => {
  it("starts square on at her middle room, right side, with the hole drawn", () => {
    render(<Harness />);
    expect(aim()).toHaveAttribute("data-angle", "90");
    expect(aim()).toHaveAttribute("data-hit", defaultRamCompartmentId(spec));
    expect(aim()).toHaveAttribute("data-side", "starboard");
    expect(aim()).toHaveAttribute("data-holed", "true");
    expect(screen.getByTestId("shipwreck-ram-aim-gash")).toBeInTheDocument();
    expect(screen.getByTestId("shipwreck-ram-aim-words")).toHaveTextContent(
      "Straight at her side"
    );
    // Touch-sized handles: the twist handle and the arrow are sliders.
    const twist = screen.getByTestId("shipwreck-ram-aim-twist");
    expect(twist).toHaveAttribute("role", "slider");
    expect(twist).toHaveAttribute("aria-valuenow", "90");
    expect(screen.getByTestId("shipwreck-ram-aim-arrow")).toHaveAttribute(
      "role",
      "slider"
    );
  });

  it("grows the twist handle to a finger's width on a small screen", () => {
    // The picture drawn 350 px wide (a phone): the handle is scaled up so
    // it stays at least 44 px across on screen.
    jest.spyOn(SVGElement.prototype, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      x: 0,
      y: 0,
      width: 350,
      height: (350 * layout.height) / layout.width,
      right: 350,
      bottom: (350 * layout.height) / layout.width,
      toJSON: () => ({}),
    } as DOMRect);
    render(<Harness />);
    const t = screen.getByTestId("shipwreck-ram-aim-twist");
    const k = Number(
      /scale\(([\d.]+)\)/.exec(t.getAttribute("transform")!)![1]
    );
    // 76 units across at 1000 / 350 units per px, times k: ≥ 44 px.
    expect((76 * k * 350) / layout.width).toBeGreaterThanOrEqual(44);
  });

  describe("on a phone held upright (1.56.1)", () => {
    const W = 350;
    // The picture drawn W px wide at its own shape (its viewBox as drawn).
    beforeEach(() => {
      jest
        .spyOn(SVGElement.prototype, "getBoundingClientRect")
        .mockImplementation(function (this: SVGElement) {
          const vb = (this.closest("svg")?.getAttribute("viewBox") ?? "")
            .split(" ")
            .map(Number);
          const h = vb.length === 4 ? (W * vb[3]) / vb[2] : W;
          return {
            left: 0,
            top: 0,
            x: 0,
            y: 0,
            width: W,
            height: h,
            right: W,
            bottom: h,
            toJSON: () => ({}),
          } as DOMRect;
        });
    });
    const viewBox = () =>
      aim()
        .querySelector("svg")!
        .getAttribute("viewBox")!
        .split(" ")
        .map(Number);

    it("stands taller, with the handle and the side words clear of each other", () => {
      render(<Harness />);
      const [, minY, , h] = viewBox();
      expect(minY).toBeLessThan(0);
      expect(h).toBeGreaterThan(layout.height);
      const arrow = screen.getByTestId("shipwreck-ram-aim-arrow");
      const twist = screen.getByTestId("shipwreck-ram-aim-twist");
      const labels = [...aim().querySelectorAll("svg > text")].slice(0, 2);
      for (const side of ["ArrowUp", "ArrowDown"]) {
        for (const room of ["Home", "End"]) {
          for (const angle of ["Home", "End"]) {
            fireEvent.keyDown(arrow, { key: side });
            fireEvent.keyDown(arrow, { key: room });
            fireEvent.keyDown(twist, { key: angle });
            const m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/.exec(
              twist.getAttribute("transform")!
            )!;
            const [x, y, k] = [Number(m[1]), Number(m[2]), Number(m[3])];
            const r = 38 * k;
            // Inside the picture (its middle on it, side to side).
            expect(y - r).toBeGreaterThanOrEqual(minY);
            expect(y + r).toBeLessThanOrEqual(minY + h);
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThanOrEqual(layout.width);
            // Never over a side word: the top one is above it, the
            // bottom one below.
            const size = Number(labels[0].getAttribute("font-size"));
            expect(Number(labels[0].getAttribute("y"))).toBeLessThan(y - r);
            expect(Number(labels[1].getAttribute("y")) - size).toBeGreaterThan(
              y + r
            );
          }
        }
      }
    });

    it("a tap lands where it is drawn on the taller picture", () => {
      render(<Harness />);
      const svg = aim().querySelector("svg")!;
      const [, minY, vw] = viewBox();
      const s = W / vw;
      const first = layout.rooms[0];
      // Her left side at her first room, on the screen.
      const y = layout.cy - layout.halfBreadthAt(first.midX) * layout.k - 10;
      fireEvent.pointerDown(
        svg,
        pointer(toViewX(layout, first.midX) * s, (y - minY) * s)
      );
      fireEvent.pointerUp(svg, pointer(0, 0));
      expect(aim()).toHaveAttribute("data-hit", first.id);
      expect(aim()).toHaveAttribute("data-side", "port");
    });
  });

  it("dragging the arrow along her side snaps it to a room", () => {
    const onAim = jest.fn();
    render(<Harness onAim={onAim} />);
    const svg = aim().querySelector("svg")!;
    const room = roomAtX(layout, 0);
    const { tip, tail } = arrowPose(layout, room, "starboard", 90);
    const grab = { x: (tip.x + tail.x) / 2, y: (tip.y + tail.y) / 2 };
    fireEvent.pointerDown(
      screen.getByTestId("shipwreck-ram-aim-arrow"),
      pointer(grab.x, grab.y)
    );
    // Toward her bow, between two bulkheads of her foremost rooms.
    const target = layout.rooms[layout.rooms.length - 2];
    const vx = toViewX(
      layout,
      target.fromX + 0.3 * (target.toX - target.fromX)
    );
    fireEvent.pointerMove(svg, pointer(vx, grab.y));
    expect(aim()).toHaveAttribute("data-hit", target.id);
    expect(aim()).toHaveAttribute("data-side", "starboard");
    // Snapped: the tip sits at the room's middle, not under the finger.
    expect(onAim).toHaveBeenLastCalledWith({
      hitId: target.id,
      side: "starboard",
      angleDeg: 90,
    });
    // Across to the top half: her left side.
    fireEvent.pointerMove(
      svg,
      pointer(vx, layout.cy - layout.halfB * layout.k - 20)
    );
    expect(aim()).toHaveAttribute("data-side", "port");
    fireEvent.pointerUp(svg, pointer(vx, 40));
    // Off the drag, another finger's move changes nothing.
    fireEvent.pointerMove(svg, pointer(toViewX(layout, layout.x0), 40, 2));
    expect(aim()).toHaveAttribute("data-hit", target.id);
  });

  it("a tap on the picture moves the hit there", () => {
    render(<Harness />);
    const svg = aim().querySelector("svg")!;
    const first = layout.rooms[0];
    fireEvent.pointerDown(
      svg,
      pointer(toViewX(layout, first.midX), layout.height - 20)
    );
    fireEvent.pointerUp(svg, pointer(0, 0));
    expect(aim()).toHaveAttribute("data-hit", first.id);
    expect(aim()).toHaveAttribute("data-side", "starboard");
  });

  it("twisting the handle sets the angle: snapped to 5° and clamped to 20–160", () => {
    render(<Harness />);
    const svg = aim().querySelector("svg")!;
    const room = roomAtX(layout, 0);
    const { tip, tail } = arrowPose(layout, room, "starboard", 90);
    fireEvent.pointerDown(
      screen.getByTestId("shipwreck-ram-aim-twist"),
      pointer(tail.x, tail.y)
    );
    const at = (deg: number) => {
      const h = aimHeading(deg, "starboard");
      return pointer(tip.x - h.x * 120, tip.y - h.y * 120);
    };
    fireEvent.pointerMove(svg, at(33));
    expect(aim()).toHaveAttribute("data-angle", "35");
    expect(screen.getByTestId("shipwreck-ram-aim-words")).toHaveTextContent(
      "A scrape from behind"
    );
    fireEvent.pointerMove(svg, at(5));
    expect(aim()).toHaveAttribute("data-angle", "20");
    fireEvent.pointerMove(svg, at(178));
    expect(aim()).toHaveAttribute("data-angle", "160");
    fireEvent.pointerMove(svg, at(118));
    expect(aim()).toHaveAttribute("data-angle", "120");
    expect(screen.getByTestId("shipwreck-ram-aim-words")).toHaveTextContent(
      "A slant from ahead"
    );
    // The hole waits while the handle is held, faded.
    expect(aim()).toHaveAttribute("data-stale", "true");
    fireEvent.pointerUp(svg, at(118));
    expect(aim()).toHaveAttribute("data-angle", "120");
    // The hit room never moved.
    expect(aim()).toHaveAttribute("data-hit", room.id);
  });

  it("the hole is worked out once the aim rests", () => {
    jest.useFakeTimers();
    try {
      render(<Harness />);
      fireEvent.keyDown(screen.getByTestId("shipwreck-ram-aim-twist"), {
        key: "Home",
      });
      expect(aim()).toHaveAttribute("data-stale", "true");
      act(() => {
        jest.advanceTimersByTime(AIM_SETTLE_MS + 10);
      });
      expect(aim()).not.toHaveAttribute("data-stale");
      expect(aim()).toHaveAttribute("data-holed");
    } finally {
      jest.useRealTimers();
    }
  });

  it("arrow keys move the hit, change the side and turn the arrow", () => {
    render(<Harness />);
    const arrow = screen.getByTestId("shipwreck-ram-aim-arrow");
    const mid = roomAtX(layout, 0);
    const i = layout.rooms.findIndex((r) => r.id === mid.id);
    fireEvent.keyDown(arrow, { key: "ArrowRight" });
    expect(aim()).toHaveAttribute("data-hit", layout.rooms[i + 1].id);
    fireEvent.keyDown(arrow, { key: "ArrowLeft" });
    fireEvent.keyDown(arrow, { key: "ArrowLeft" });
    expect(aim()).toHaveAttribute("data-hit", layout.rooms[i - 1].id);
    fireEvent.keyDown(arrow, { key: "Home" });
    expect(aim()).toHaveAttribute("data-hit", layout.rooms[0].id);
    fireEvent.keyDown(arrow, { key: "ArrowUp" });
    expect(aim()).toHaveAttribute("data-side", "port");
    fireEvent.keyDown(arrow, { key: "ArrowDown" });
    expect(aim()).toHaveAttribute("data-side", "starboard");

    const twist = screen.getByTestId("shipwreck-ram-aim-twist");
    fireEvent.keyDown(twist, { key: "ArrowLeft" });
    expect(aim()).toHaveAttribute("data-angle", "85");
    fireEvent.keyDown(twist, { key: "PageUp" });
    expect(aim()).toHaveAttribute("data-angle", "100");
    fireEvent.keyDown(twist, { key: "End" });
    fireEvent.keyDown(twist, { key: "ArrowRight" });
    expect(aim()).toHaveAttribute("data-angle", "160");
    expect(twist).toHaveAttribute("aria-valuenow", "160");
    fireEvent.keyDown(twist, { key: "Home" });
    expect(aim()).toHaveAttribute("data-angle", "20");
  });

  it("reads a saved angle off the 5° steps onto them", () => {
    render(<Harness initial={{ angleDeg: 47 }} />);
    expect(aim()).toHaveAttribute("data-angle", "45");
  });
});

describe("aimWords", () => {
  it("says square, slant or scrape, from behind or ahead", () => {
    expect(aimWords(90)).toBe("Straight at her side");
    expect(aimWords(60)).toBe("A slant from behind");
    expect(aimWords(25)).toBe("A scrape from behind");
    expect(aimWords(150)).toBe("A scrape from ahead");
  });
});
