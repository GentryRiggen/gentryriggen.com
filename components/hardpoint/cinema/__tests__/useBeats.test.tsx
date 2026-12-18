import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import type { Beat } from "../beats";
import BeatBar from "../BeatBar";
import { START_GUARD_MS, useBeats } from "../useBeats";

interface SceneProps {
  beats: readonly Beat[];
  isOn?: boolean;
  onEnd?: () => void;
  canSkip?: boolean;
}

function Scene({ beats, isOn, onEnd, canSkip }: SceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const story = useBeats(beats, { isOn, onEnd, canSkip, root });
  return (
    <div
      ref={root}
      data-testid="scene"
      data-at={story.id}
      data-cut={beats
        .map((b) => b.id)
        .filter(story.isCut)
        .join(" ")}
      onClick={story.onClick}
    >
      <BeatBar beats={story.bar} before={1} />
      <p data-beat="a" data-testid="part-a">
        A
      </p>
      <button type="button" data-testid="button">
        A button
      </button>
      <button type="button" data-testid="skip" onClick={story.skip}>
        Skip
      </button>
      <button type="button" data-testid="go-c" onClick={() => story.go("c")}>
        To c
      </button>
      {/* A beat saying it is over by itself (its line is said). */}
      {beats.map((b) => (
        <button
          key={b.id}
          type="button"
          data-testid={`said-${b.id}`}
          onClick={() => story.done(b.id)}
        >
          {b.id} said
        </button>
      ))}
    </div>
  );
}

const THREE: readonly Beat[] = [
  { id: "a", ms: 1000 },
  { id: "b", about: 2000 },
  { id: "c" },
];

const at = () => screen.getByTestId("scene").dataset.at;
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const tap = () => fireEvent.click(screen.getByTestId("part-a"));
const key = (k: string, target: Element | Window = window) =>
  fireEvent.keyDown(target, { key: k });

describe("a scene in beats", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("moves on by its clock, or when a beat says it is over", () => {
    const said = (id: string) =>
      fireEvent.click(screen.getByTestId(`said-${id}`));
    render(<Scene beats={THREE} />);
    expect(at()).toBe("a");
    wait(999);
    expect(at()).toBe("a");
    wait(1);
    expect(at()).toBe("b");
    // A guess is only for the bar: it waits.
    wait(5000);
    expect(at()).toBe("b");
    said("a");
    expect(at()).toBe("b");
    said("b");
    expect(at()).toBe("c");
    expect(screen.getByTestId("scene").dataset.cut).toBe("");
  });

  it("a tap ends the beat playing, and the last one stays", () => {
    render(<Scene beats={THREE} />);
    wait(START_GUARD_MS);
    tap();
    expect(at()).toBe("b");
    tap();
    expect(at()).toBe("c");
    tap();
    expect(at()).toBe("c");
    expect(screen.getByTestId("scene").dataset.cut).toBe("a b");
  });

  it("a tap on a button is the button's, never a beat's", () => {
    render(<Scene beats={THREE} />);
    wait(START_GUARD_MS);
    fireEvent.click(screen.getByTestId("button"));
    expect(at()).toBe("a");
  });

  it("ignores a tap in its first moment: it was meant for what was there", () => {
    render(<Scene beats={THREE} />);
    tap();
    expect(at()).toBe("a");
    wait(START_GUARD_MS);
    tap();
    expect(at()).toBe("b");
  });

  it("does nothing before it is on", () => {
    const { rerender } = render(<Scene beats={THREE} isOn={false} />);
    wait(5000);
    tap();
    expect(at()).toBe("a");
    rerender(<Scene beats={THREE} isOn />);
    wait(1000);
    expect(at()).toBe("b");
  });

  it("Skip goes to the last beat, cutting the ones it passes", () => {
    render(<Scene beats={THREE} />);
    fireEvent.click(screen.getByTestId("skip"));
    expect(at()).toBe("c");
    expect(screen.getByTestId("scene").dataset.cut).toBe("a b");
  });

  it("a choice waits: a tap never passes it, only the scene", () => {
    render(
      <Scene beats={[{ id: "a" }, { id: "pick", isHeld: true }, { id: "c" }]} />
    );
    wait(START_GUARD_MS);
    tap();
    expect(at()).toBe("pick");
    tap();
    key("Enter");
    expect(at()).toBe("pick");
    fireEvent.click(screen.getByTestId("go-c"));
    expect(at()).toBe("c");
  });

  it("a scene that ends itself ends on the last beat, once", () => {
    const onEnd = jest.fn();
    render(<Scene beats={[{ id: "a" }, { id: "c", ms: 500 }]} onEnd={onEnd} />);
    wait(START_GUARD_MS);
    tap();
    expect(onEnd).not.toHaveBeenCalled();
    tap();
    tap();
    wait(1000);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("Space, Enter and the right arrow do what a tap does", () => {
    render(<Scene beats={[...THREE, { id: "d" }]} />);
    wait(START_GUARD_MS);
    key(" ");
    expect(at()).toBe("b");
    key("Enter");
    expect(at()).toBe("c");
    key("ArrowRight");
    expect(at()).toBe("d");
  });

  it("a key on a focused button presses the button, not a beat", () => {
    render(<Scene beats={THREE} />);
    wait(START_GUARD_MS);
    key("Enter", screen.getByTestId("button"));
    expect(at()).toBe("a");
  });

  it("Escape skips only where there is Skip", () => {
    const { unmount } = render(<Scene beats={THREE} />);
    wait(START_GUARD_MS);
    key("Escape");
    expect(at()).toBe("a");
    unmount();
    render(<Scene beats={THREE} canSkip />);
    wait(START_GUARD_MS);
    key("Escape");
    expect(at()).toBe("c");
  });

  it("plays a cut beat's own motion to its end, and nothing else's", () => {
    const finish = jest.fn();
    const proto = HTMLElement.prototype as unknown as {
      getAnimations?: () => unknown[];
    };
    const was = proto.getAnimations;
    proto.getAnimations = function (this: HTMLElement) {
      return [
        {
          effect: { getTiming: () => ({ iterations: 1 }) },
          finish: () => finish(this.dataset.testid),
        },
        // A glow that never ends carries on.
        {
          effect: { getTiming: () => ({ iterations: Infinity }) },
          finish: () => finish("endless"),
        },
      ];
    };
    try {
      render(<Scene beats={THREE} />);
      wait(START_GUARD_MS);
      tap();
      expect(finish.mock.calls).toEqual([["part-a"]]);
    } finally {
      proto.getAnimations = was;
    }
  });
});

describe("the bar across the top", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const ticks = () =>
    [...screen.getByTestId("hp-beat-bar").children].map(
      (tick) => tick.firstElementChild?.className ?? "empty"
    );

  it("has a tick a beat, the scenes around it counted in", () => {
    render(<Scene beats={THREE} />);
    const bar = screen.getByTestId("hp-beat-bar");
    expect(bar).toHaveAttribute("data-beat-count", "4");
    expect(bar).toHaveAttribute("data-beat-index", "1");
    expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(bar.className).toContain("pointer-events-none");
    expect(bar.className).toContain("safe-area-inset-top");
    const [before, now, next] = ticks();
    expect(before).toContain("bg-white");
    expect(now).toContain("[transform:scaleX(0)]");
    expect(now).not.toContain("scale-x-0");
    expect(next).toBe("empty");
  });

  it("fills the beat playing as it goes", () => {
    const animate = jest.fn(() => ({ cancel: jest.fn() }));
    const proto = HTMLElement.prototype as unknown as { animate?: unknown };
    const was = proto.animate;
    proto.animate = animate;
    try {
      render(<Scene beats={THREE} />);
      expect(animate).toHaveBeenCalledWith(
        [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
        expect.objectContaining({ duration: 1000, easing: "linear" })
      );
      wait(1000);
      // A guess never quite gets there before the beat ends.
      expect(animate).toHaveBeenLastCalledWith(
        [{ transform: "scaleX(0)" }, { transform: "scaleX(0.92)" }],
        expect.objectContaining({ duration: 2000 })
      );
    } finally {
      proto.animate = was;
    }
  });

  it("with less motion asked for, the beat playing is half lit and still", () => {
    const animate = jest.fn(() => ({ cancel: jest.fn() }));
    const proto = HTMLElement.prototype as unknown as { animate?: unknown };
    const was = proto.animate;
    const media = window.matchMedia;
    proto.animate = animate;
    window.matchMedia = ((query: string) => ({
      ...media(query),
      matches: query.includes("reduce"),
    })) as typeof window.matchMedia;
    try {
      render(<Scene beats={THREE} />);
      expect(animate).not.toHaveBeenCalled();
      expect(ticks()[1]).toContain("bg-white/60");
      wait(1000);
      // It still moves on by its clock.
      expect(at()).toBe("b");
    } finally {
      proto.animate = was;
      window.matchMedia = media;
    }
  });

  it("the last beat, waiting for a button, is full", () => {
    render(<Scene beats={THREE} />);
    fireEvent.click(screen.getByTestId("skip"));
    expect(ticks()[3]).toContain("bg-white");
    expect(ticks()[3]).not.toContain("/60");
  });
});
