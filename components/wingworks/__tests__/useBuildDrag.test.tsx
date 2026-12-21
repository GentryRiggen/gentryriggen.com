import { act, renderHook } from "@testing-library/react";
import { newDesign } from "@/lib/wingworks/build/design";
import useBuildDrag, { targetsByCentre } from "../hangar/useBuildDrag";
import { createBridge } from "../hangar/bridge";
import { createDragStore } from "../hangar/dragStore";

const PART = "tank-small" as const;

function setup() {
  const bridge = createBridge();
  const drag = createDragStore();
  const design = newDesign("a", "Zoom", 1);
  const place = jest.fn(() => true);
  const hook = renderHook(() =>
    useBuildDrag({
      bridge,
      drag,
      bin: { current: null },
      design,
      place,
      remove: jest.fn(),
    })
  );
  const targets = targetsByCentre(design, PART);
  const key = (k: string, init: KeyboardEventInit = {}) =>
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: k, bubbles: true, ...init })
      );
    });
  const hot = () => {
    const t = drag.getState().target;
    return t ? `${t.owner}/${t.socket}` : null;
  };
  const id = (i: number) => `${targets[i].owner}/${targets[i].socket}`;
  return { hook, drag, bridge, place, targets, key, hot, id };
}

describe("startPartKey", () => {
  it("offers the sockets nearest the plane's centre first", () => {
    const { hook, targets, hot, id } = setup();
    expect(targets.length).toBeGreaterThan(2);
    act(() => hook.result.current.startPartKey(PART));
    expect(hot()).toBe(id(0));
  });

  it("Right and Left step through the sockets and wrap round", () => {
    const { hook, targets, key, hot, id } = setup();
    act(() => hook.result.current.startPartKey(PART));
    key("ArrowRight");
    expect(hot()).toBe(id(1));
    key("ArrowLeft");
    key("ArrowLeft");
    expect(hot()).toBe(id(targets.length - 1));
    key("ArrowRight");
    expect(hot()).toBe(id(0));
  });

  it("Enter places the part on the chosen socket", () => {
    const { hook, place, key, targets } = setup();
    act(() => hook.result.current.startPartKey(PART));
    key("ArrowRight");
    key("Enter");
    expect(place).toHaveBeenCalledWith(
      PART,
      targets[1].owner,
      targets[1].socket
    );
  });

  it("a held-down Enter places nothing until a fresh press", () => {
    const { hook, place, key, drag } = setup();
    act(() => hook.result.current.startPartKey(PART));
    key("Enter", { repeat: true });
    expect(place).not.toHaveBeenCalled();
    expect(drag.getState().kind).toBe("part");
    key("Enter");
    expect(place).toHaveBeenCalledTimes(1);
  });

  it("Escape puts the part down", () => {
    const { hook, place, key, drag, bridge } = setup();
    act(() => hook.result.current.startPartKey(PART));
    expect(bridge.holding).toBe(true);
    key("Escape");
    expect(drag.getState().kind).toBeNull();
    expect(bridge.holding).toBe(false);
    key("Enter");
    expect(place).not.toHaveBeenCalled();
  });

  it("a pointer press cancels it", () => {
    const { hook, drag } = setup();
    act(() => hook.result.current.startPartKey(PART));
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    expect(drag.getState().kind).toBeNull();
  });

  it("the window losing focus cancels it", () => {
    const { hook, drag, key, place } = setup();
    act(() => hook.result.current.startPartKey(PART));
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });
    expect(drag.getState().kind).toBeNull();
    key("Enter");
    expect(place).not.toHaveBeenCalled();
  });

  it("the page being hidden cancels it", () => {
    const { hook, drag, key, place } = setup();
    act(() => hook.result.current.startPartKey(PART));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(drag.getState().kind).toBeNull();
    key("Enter");
    expect(place).not.toHaveBeenCalled();
  });
});

describe("dragging the other cockpit", () => {
  const down = (id: number) => ({
    pointerId: id,
    clientX: 0,
    clientY: 0,
    currentTarget: document.createElement("div"),
    pointerType: "mouse",
  });
  const ptr = (type: string, id: number, x: number, y: number) => {
    const e = new Event(type);
    Object.assign(e, { pointerId: id, clientX: x, clientY: y });
    window.dispatchEvent(e);
  };

  function run(over: boolean, accepts: boolean) {
    const bridge = createBridge();
    bridge.pickPart = () => (over ? "root" : null);
    const drag = createDragStore();
    const swap = jest.fn(() => accepts);
    const place = jest.fn(() => true);
    const hook = renderHook(() =>
      useBuildDrag({
        bridge,
        drag,
        bin: { current: null },
        design: newDesign("a", "Zoom", 1),
        place,
        remove: jest.fn(),
        swap,
      })
    );
    act(() => hook.result.current.startPart("cockpit-big", down(1)));
    act(() => ptr("pointermove", 1, 100, 100));
    return { drag, swap, place };
  }

  it("snaps its ghost onto the plane's cockpit and swaps on release", () => {
    const { drag, swap, place } = run(true, true);
    expect(drag.getState().target).toEqual({
      owner: "root",
      socket: "cockpit",
    });
    act(() => ptr("pointerup", 1, 100, 100));
    expect(swap).toHaveBeenCalledWith("cockpit-big");
    expect(place).not.toHaveBeenCalled();
  });

  it("dropped off the plane it does nothing", () => {
    const { drag, swap } = run(false, true);
    expect(drag.getState().target).toBeNull();
    act(() => ptr("pointerup", 1, 100, 100));
    expect(swap).not.toHaveBeenCalled();
  });
});

describe("a finger on a tray tile", () => {
  const ptr = (type: string, id: number, x: number, y: number) => {
    const e = new Event(type);
    Object.assign(e, { pointerId: id, clientX: x, clientY: y });
    window.dispatchEvent(e);
  };
  function press(scrolls: boolean) {
    const drag = createDragStore();
    const hook = renderHook(() =>
      useBuildDrag({
        bridge: createBridge(),
        drag,
        bin: { current: null },
        design: newDesign("a", "Zoom", 1),
        place: jest.fn(() => true),
        remove: jest.fn(),
      })
    );
    const tile = document.createElement("button");
    if (scrolls) tile.dataset.pan = "x";
    act(() =>
      hook.result.current.startPart(PART, {
        pointerId: 7,
        clientX: 100,
        clientY: 300,
        currentTarget: tile,
        pointerType: "touch",
      })
    );
    return drag;
  }

  it("drags sideways when the row fits (nothing to scroll)", () => {
    const drag = press(false);
    act(() => ptr("pointermove", 7, 130, 302));
    expect(drag.getState().kind).toBe("part");
  });

  it("a sideways swipe scrolls a row that overflows; up or down drags", () => {
    const drag = press(true);
    act(() => ptr("pointermove", 7, 130, 302));
    expect(drag.getState().kind).toBeNull();
    act(() => ptr("pointermove", 7, 130, 280));
    expect(drag.getState().kind).toBe("part");
  });
});
