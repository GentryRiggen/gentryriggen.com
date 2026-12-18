import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import type { Beat } from "../beats";
import { GUARD_MS, useBeats } from "../useBeats";

interface SceneProps {
  beats: readonly Beat[];
  isOn?: boolean;
  onEnd?: () => void;
  canSkip?: boolean;
  onGo?: () => void;
  onClose?: () => void;
}

function Scene({ beats, isOn, onEnd, canSkip, onGo, onClose }: SceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const story = useBeats(beats, { isOn, onEnd, canSkip, onGo, onClose, root });
  const ids = beats.map((b) => b.id);
  return (
    <div
      ref={root}
      data-testid="scene"
      data-at={story.id}
      data-cut={ids.filter(story.isCut).join(" ")}
      data-whole={ids.filter(story.isWhole).join(" ")}
      data-live={ids.filter(story.isLive).join(" ")}
      onClick={story.onClick}
    >
      <p data-beat="a" data-testid="part-a">
        A
      </p>
      <p data-beat="b c" data-testid="part-b">
        B
      </p>
      <p data-testid="unmarked">Nobody&apos;s</p>
      <button
        type="button"
        data-testid="shown-a"
        onClick={() => story.shown("a")}
      >
        a is out
      </button>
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
  { id: "b" },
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
    // No clock: it waits to be said.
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
    wait(GUARD_MS);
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
    wait(GUARD_MS);
    fireEvent.click(screen.getByTestId("button"));
    expect(at()).toBe("a");
  });

  it("ignores a tap in its first moment: it was meant for what was there", () => {
    render(<Scene beats={THREE} />);
    tap();
    expect(at()).toBe("a");
    wait(GUARD_MS);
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
    wait(GUARD_MS);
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
    wait(GUARD_MS);
    tap();
    expect(onEnd).not.toHaveBeenCalled();
    tap();
    tap();
    wait(1000);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("Space, Enter and the right arrow do what a tap does", () => {
    render(<Scene beats={[...THREE, { id: "d" }]} />);
    wait(GUARD_MS);
    key(" ");
    expect(at()).toBe("b");
    key("Enter");
    expect(at()).toBe("c");
    key("ArrowRight");
    expect(at()).toBe("d");
  });

  it("a key on a focused button presses the button, not a beat", () => {
    render(<Scene beats={THREE} />);
    wait(GUARD_MS);
    key("Enter", screen.getByTestId("button"));
    expect(at()).toBe("a");
  });

  it("Escape skips only where there is Skip", () => {
    const { unmount } = render(<Scene beats={THREE} />);
    wait(GUARD_MS);
    key("Escape");
    expect(at()).toBe("a");
    unmount();
    render(<Scene beats={THREE} canSkip />);
    wait(GUARD_MS);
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
      wait(GUARD_MS);
      tap();
      expect(finish.mock.calls).toEqual([["part-a"]]);
    } finally {
      proto.getAnimations = was;
    }
  });
});

/** Every motion on the page, finished or not, by the part it is on. */
function watchMotion() {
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
    ];
  };
  return { finish, restore: () => (proto.getAnimations = was) };
}

describe("a line, like a game's text box (0.65.3)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const LINES: readonly Beat[] = [
    { id: "a", isLine: true },
    { id: "b", isLine: true, ms: 1000 },
    { id: "c" },
  ];
  const data = (key: string) => screen.getByTestId("scene").dataset[key];

  it("the first tap shows it whole, the second moves on: never both", () => {
    render(<Scene beats={LINES} />);
    wait(GUARD_MS);
    tap();
    expect(at()).toBe("a");
    expect(data("whole")).toBe("a");
    expect(data("cut")).toBe("");
    tap();
    expect(at()).toBe("b");
    expect(data("cut")).toBe("a");
  });

  it("the keys do the same", () => {
    render(<Scene beats={LINES} />);
    wait(GUARD_MS);
    key(" ");
    expect(at()).toBe("a");
    key("Enter");
    expect(at()).toBe("b");
    key("ArrowRight");
    expect(at()).toBe("b");
    expect(data("whole")).toBe("a b");
    key("ArrowRight");
    expect(at()).toBe("c");
  });

  it("a line already out moves on with one tap", () => {
    render(<Scene beats={LINES} />);
    wait(GUARD_MS);
    fireEvent.click(screen.getByTestId("shown-a"));
    tap();
    expect(at()).toBe("b");
    expect(data("whole")).toBe("");
  });

  it("shown whole, it waits for the next tap: its end and its clock don't move it", () => {
    render(<Scene beats={LINES} />);
    wait(GUARD_MS);
    tap();
    // Its voice ends.
    fireEvent.click(screen.getByTestId("said-a"));
    expect(at()).toBe("a");
    tap();
    expect(at()).toBe("b");
    tap();
    wait(5000);
    expect(at()).toBe("b");
    tap();
    expect(at()).toBe("c");
  });

  it("said through untouched, it moves on by itself as before", () => {
    render(<Scene beats={LINES} />);
    fireEvent.click(screen.getByTestId("said-a"));
    expect(at()).toBe("b");
    wait(1000);
    expect(at()).toBe("c");
  });

  it("a held choice is never shown whole by a tap", () => {
    render(
      <Scene beats={[{ id: "a", isLine: true, isHeld: true }, { id: "c" }]} />
    );
    wait(GUARD_MS);
    tap();
    expect(data("whole")).toBe("");
  });

  it("shown whole plays its own motion to the end, and nobody else's", () => {
    const motion = watchMotion();
    try {
      render(<Scene beats={LINES} />);
      wait(GUARD_MS);
      tap();
      expect(motion.finish.mock.calls).toEqual([["part-a"]]);
    } finally {
      motion.restore();
    }
  });
});

describe("a cut beat's motion (0.65.3)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("finishes only the cut beat's parts: the next one comes in as it should", () => {
    const motion = watchMotion();
    try {
      render(<Scene beats={THREE} />);
      wait(GUARD_MS);
      tap();
      // b's part, there already and coming in, and the unmarked one, are
      // left to play.
      expect(motion.finish.mock.calls).toEqual([["part-a"]]);
    } finally {
      motion.restore();
    }
  });

  it("Skip finishes every beat it passes, and only those", () => {
    const motion = watchMotion();
    try {
      render(<Scene beats={[...THREE, { id: "d" }]} />);
      fireEvent.click(screen.getByTestId("skip"));
      expect(at()).toBe("d");
      expect(motion.finish.mock.calls.map(([id]) => id).sort()).toEqual([
        "part-a",
        "part-b",
        "part-b",
      ]);
    } finally {
      motion.restore();
    }
  });
});

describe("the guard (0.65.3: one, per beat with buttons)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const BUTTONS: readonly Beat[] = [
    { id: "a" },
    { id: "b" },
    { id: "c", hasButtons: true },
  ];
  const live = () => screen.getByTestId("scene").dataset.live;

  it("a beat's buttons go live a moment after it comes, not before", () => {
    render(<Scene beats={BUTTONS} />);
    expect(live()).toBe("");
    wait(GUARD_MS);
    expect(live()).toBe("a");
    tap();
    // No buttons: live at once.
    expect(live()).toBe("a b");
    tap();
    expect(at()).toBe("c");
    expect(live()).toBe("a b");
    wait(GUARD_MS - 1);
    expect(live()).toBe("a b");
    wait(1);
    expect(live()).toBe("a b c");
  });

  it("is the same 350 ms everywhere", () => {
    expect(GUARD_MS).toBe(350);
  });

  it("keys on the last beat press its button only once it is live", () => {
    const onGo = jest.fn();
    render(<Scene beats={BUTTONS} onGo={onGo} />);
    wait(GUARD_MS);
    key("Enter");
    key("Enter");
    expect(at()).toBe("c");
    // Pressed through fast: not the button it lands on.
    key("Enter");
    expect(onGo).not.toHaveBeenCalled();
    wait(GUARD_MS);
    key(" ");
    key("ArrowRight");
    key("Enter");
    expect(onGo).toHaveBeenCalledTimes(3);
  });

  it("taps never press the last beat's button: only the button does", () => {
    const onGo = jest.fn();
    render(<Scene beats={BUTTONS} onGo={onGo} />);
    wait(GUARD_MS);
    tap();
    tap();
    wait(GUARD_MS);
    tap();
    expect(onGo).not.toHaveBeenCalled();
  });

  it("a key held down never repeats through the beats", () => {
    render(<Scene beats={THREE} />);
    wait(GUARD_MS);
    fireEvent.keyDown(window, { key: "Enter", repeat: true });
    expect(at()).toBe("a");
  });
});

describe("Escape (0.65.3: the same everywhere)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("closes a scene with Close, from any beat, after the guard", () => {
    const onClose = jest.fn();
    render(<Scene beats={THREE} onClose={onClose} canSkip />);
    key("Escape");
    expect(onClose).not.toHaveBeenCalled();
    wait(GUARD_MS);
    key("Escape");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(at()).toBe("a");
  });

  it("skips to the end, and there presses its button", () => {
    const onGo = jest.fn();
    render(
      <Scene
        beats={[{ id: "a" }, { id: "b", hasButtons: true }]}
        canSkip
        onGo={onGo}
      />
    );
    wait(GUARD_MS);
    key("Escape");
    expect(at()).toBe("b");
    key("Escape");
    expect(onGo).not.toHaveBeenCalled();
    wait(GUARD_MS);
    key("Escape");
    expect(onGo).toHaveBeenCalledTimes(1);
  });

  it("ends a scene that ends itself (a fall)", () => {
    const onEnd = jest.fn();
    render(<Scene beats={[{ id: "a" }]} canSkip onEnd={onEnd} />);
    wait(GUARD_MS);
    key("Escape");
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});
