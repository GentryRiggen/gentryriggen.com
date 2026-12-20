import { act, renderHook } from "@testing-library/react";
import useSteering, { FULL_PX } from "../flight/useSteering";

function pointer(
  target: EventTarget,
  type: string,
  id: number,
  x: number,
  y: number
) {
  const e = new MouseEvent(type, {
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(e, "pointerId", { value: id });
  act(() => {
    target.dispatchEvent(e);
  });
}

function key(type: "keydown" | "keyup", k: string) {
  act(() => {
    window.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true }));
  });
}

function setup() {
  const layer = document.createElement("div");
  const button = document.createElement("button");
  const icon = document.createElement("span");
  button.appendChild(icon);
  layer.appendChild(button);
  document.body.appendChild(layer);
  const ref = { current: layer };
  const { result, unmount } = renderHook(() => useSteering(ref));
  return { layer, button, icon, steering: () => result.current, unmount };
}

describe("useSteering", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("maps ±80 px to full", () => {
    expect(FULL_PX).toBe(80);
  });

  it("a touch that starts on a button never steers", () => {
    const { button, icon, steering } = setup();
    pointer(icon, "pointerdown", 1, 100, 100);
    pointer(window, "pointermove", 1, 180, 20);
    expect(steering().read()).toEqual({ pitch: 0, roll: 0 });
    pointer(window, "pointerup", 1, 180, 20);
    pointer(button, "pointerdown", 2, 100, 100);
    pointer(window, "pointermove", 2, 20, 180);
    expect(steering().read()).toEqual({ pitch: 0, roll: 0 });
  });

  it("the first finger steers from where it went down", () => {
    const { layer, steering } = setup();
    pointer(layer, "pointerdown", 1, 100, 100);
    expect(steering().read()).toEqual({ pitch: 0, roll: 0 });
    pointer(window, "pointermove", 1, 180, 100);
    expect(steering().read()).toEqual({ pitch: 0, roll: 1 });
    // Up the screen is nose up; past 80 px it stays full.
    pointer(window, "pointermove", 1, 60, 300);
    expect(steering().read()).toEqual({ pitch: -1, roll: -0.5 });
    pointer(window, "pointermove", 1, 100, 60);
    expect(steering().read()).toEqual({ pitch: 0.5, roll: 0 });
  });

  it("ignores a second finger, and lets go when the first lifts", () => {
    const { layer, steering } = setup();
    pointer(layer, "pointerdown", 1, 100, 100);
    pointer(window, "pointermove", 1, 180, 100);
    pointer(layer, "pointerdown", 2, 400, 400);
    pointer(window, "pointermove", 2, 400, 480);
    expect(steering().read()).toEqual({ pitch: 0, roll: 1 });
    pointer(window, "pointerup", 2, 400, 480);
    expect(steering().read()).toEqual({ pitch: 0, roll: 1 });
    pointer(window, "pointerup", 1, 180, 100);
    expect(steering().read()).toEqual({ pitch: 0, roll: 0 });
    // The second finger, still down, never takes over.
    pointer(window, "pointermove", 2, 300, 300);
    expect(steering().read()).toEqual({ pitch: 0, roll: 0 });
  });

  it("a cancelled touch lets go too", () => {
    const { layer, steering } = setup();
    pointer(layer, "pointerdown", 1, 100, 100);
    pointer(window, "pointermove", 1, 140, 100);
    expect(steering().read().roll).toBeCloseTo(0.5);
    pointer(window, "pointercancel", 1, 140, 100);
    expect(steering().read()).toEqual({ pitch: 0, roll: 0 });
  });

  it("steers with the arrows and WASD", () => {
    const { steering } = setup();
    key("keydown", "ArrowRight");
    expect(steering().read()).toEqual({ pitch: 0, roll: 1 });
    key("keydown", "w");
    expect(steering().read()).toEqual({ pitch: 1, roll: 1 });
    key("keyup", "ArrowRight");
    key("keyup", "w");
    expect(steering().read()).toEqual({ pitch: 0, roll: 0 });
    key("keydown", "A");
    key("keydown", "ArrowDown");
    expect(steering().read()).toEqual({ pitch: -1, roll: -1 });
    key("keyup", "A");
    key("keyup", "ArrowDown");
    expect(steering().read()).toEqual({ pitch: 0, roll: 0 });
  });

  it("stops listening when unmounted", () => {
    const { layer, steering, unmount } = setup();
    const s = steering();
    unmount();
    pointer(layer, "pointerdown", 1, 100, 100);
    pointer(window, "pointermove", 1, 180, 100);
    expect(s.read()).toEqual({ pitch: 0, roll: 0 });
  });
});
