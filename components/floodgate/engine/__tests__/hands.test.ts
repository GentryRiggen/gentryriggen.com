/** @jest-environment jsdom */
import type { Tool } from "@/lib/floodgate/types";
import { Hands, type Reach } from "../hands";

/** A finger, as Safari tells of it. */
function finger(
  canvas: HTMLCanvasElement,
  name: string,
  t: number,
  x: number,
  y: number,
  id = 1
) {
  const e = new MouseEvent(name, { clientX: x, clientY: y, cancelable: true });
  Object.defineProperties(e, {
    pointerId: { value: id },
    pointerType: { value: "touch" },
    timeStamp: { value: t },
  });
  canvas.dispatchEvent(e);
}

function held(tool: Tool, isLooking = false, hasBridge = false) {
  const said: string[] = [];
  const say =
    (name: string) =>
    (...given: unknown[]) => {
      if (said[said.length - 1] !== name) said.push(name);
      return given.length > 99;
    };
  const turns: boolean[] = [];
  const reach: Reach = {
    tool: () => tool,
    isLooking: () => isLooking,
    poke: say("poke"),
    isOn: () => true,
    take: () => hasBridge,
    carry: say("carry"),
    putDown: (hasMoved) => {
      say(hasMoved ? "put" : "tapped")();
    },
    touch: () => {
      say("touch")();
      return false;
    },
    aim: say("aim"),
    work: say("work"),
    end: say("end"),
    cancel: say("cancel"),
    tap: say("tap"),
    grab: say("grab"),
    drag: (_, canTurn) => {
      turns.push(canTurn);
      say("drag")();
    },
    letGo: say("letGo"),
    turn: say("turn"),
    zoom: say("zoom"),
    scroll: say("scroll"),
    hover: () => undefined,
  };
  const canvas = document.createElement("canvas");
  const hands = new Hands(canvas, reach);
  return { canvas, hands, said, turns };
}

describe("the open hand", () => {
  it("moves the land with one finger, and never digs", () => {
    const { canvas, hands, said } = held("dig", true);
    finger(canvas, "pointerdown", 0, 100, 100);
    finger(canvas, "pointermove", 400, 160, 100);
    hands.flush(400);
    finger(canvas, "pointerup", 420, 160, 100);
    expect(said).toEqual(["grab", "drag", "letGo"]);
  });

  it("taps", () => {
    const { canvas, said } = held("dig", true);
    finger(canvas, "pointerdown", 0, 100, 100);
    finger(canvas, "pointerup", 120, 103, 101);
    expect(said).toEqual(["grab", "letGo", "poke"]);
  });
});

describe("the bridge under the finger", () => {
  it.each([["dig"], ["boom"]] as const)("is carried, not %s", (tool) => {
    const { canvas, hands, said } = held(tool, false, true);
    finger(canvas, "pointerdown", 0, 100, 100);
    finger(canvas, "pointermove", 40, 160, 100);
    hands.flush(50);
    finger(canvas, "pointerup", 420, 160, 100);
    expect(said).toEqual(["carry", "put"]);
  });

  it("is only tapped, and stays; a second finger puts it down", () => {
    const one = held("dig", true, true);
    finger(one.canvas, "pointerdown", 0, 100, 100);
    one.hands.flush(50);
    finger(one.canvas, "pointerup", 120, 103, 101);
    expect(one.said).toEqual(["tapped"]);

    const two = held("dig", false, true);
    finger(two.canvas, "pointerdown", 0, 100, 100, 1);
    finger(two.canvas, "pointermove", 40, 160, 100, 1);
    two.hands.flush(50);
    finger(two.canvas, "pointerdown", 60, 200, 200, 2);
    expect(two.said).toEqual(["carry", "put", "grab"]);
  });
});

describe("a boom or a toy", () => {
  it("moves the land when the finger is off at once", () => {
    const { canvas, hands, said } = held("boom");
    finger(canvas, "pointerdown", 0, 100, 100);
    finger(canvas, "pointermove", 90, 140, 100);
    hands.flush(100);
    hands.flush(116);
    finger(canvas, "pointerup", 300, 180, 100);
    expect(said).toEqual(["touch", "cancel", "grab", "drag", "letGo"]);
  });

  it("takes aim when the finger waits first, and lands where it lifts", () => {
    const { canvas, hands, said } = held("toy");
    finger(canvas, "pointerdown", 0, 100, 100);
    hands.flush(300);
    finger(canvas, "pointermove", 400, 160, 100);
    hands.flush(410);
    finger(canvas, "pointerup", 500, 160, 100);
    expect(said).toEqual(["touch", "aim", "end"]);
  });

  it("lands on a tap", () => {
    const { canvas, said } = held("boom");
    finger(canvas, "pointerdown", 0, 100, 100);
    finger(canvas, "pointerup", 80, 101, 100);
    expect(said).toContain("end");
    expect(said).not.toContain("cancel");
  });
});

describe("two fingers", () => {
  const pinch = (lean: number) => {
    const { canvas, hands, turns, said } = held("dig");
    finger(canvas, "pointerdown", 0, 100, 200, 1);
    finger(canvas, "pointerdown", 20, 200, 200, 2);
    finger(canvas, "pointermove", 200, 320, 200 + 220 * Math.tan(lean), 2);
    hands.flush(216);
    return { turns, said };
  };

  it("spread without turning the land, though they lean a little", () => {
    expect(pinch(0.17).turns).toEqual([false]);
    expect(pinch(0.17).said).not.toContain("work");
  });

  it("turn it when it is meant", () => {
    expect(pinch(0.4).turns).toEqual([true]);
  });
});
