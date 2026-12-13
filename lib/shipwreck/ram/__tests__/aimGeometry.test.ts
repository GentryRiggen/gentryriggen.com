import { specFor } from "../../ships";
import { runInCaption } from "../../story";
import {
  AIM_ARROW_LEN,
  AIM_END_ROOM,
  AIM_VIEW_W,
  aimHeading,
  aimLayout,
  angleFromHandle,
  arrowPose,
  clientToView,
  fromViewX,
  gashSpan,
  isGlancing,
  ramAimKind,
  roomAtX,
  sideFromViewY,
  snapAimAngle,
  stepRoom,
  toViewX,
} from "../aimGeometry";
import { defaultRamCompartmentId, ramRun } from "../ramSpec";

const titanic = specFor("titanic", "olympic");
const layout = aimLayout(titanic);

describe("the aim picture", () => {
  it("fits her between the end rooms, bow to the right", () => {
    expect(layout.width).toBe(AIM_VIEW_W);
    expect(toViewX(layout, layout.x0)).toBeCloseTo(AIM_END_ROOM);
    expect(toViewX(layout, layout.x1)).toBeCloseTo(AIM_VIEW_W - AIM_END_ROOM);
    expect(fromViewX(layout, toViewX(layout, 12.5))).toBeCloseTo(12.5);
    // Room above and below her for the arrow, square on.
    expect(layout.cy - layout.halfB * layout.k).toBeGreaterThan(AIM_ARROW_LEN);
    expect(layout.height).toBeGreaterThanOrEqual(2 * layout.cy - 1);
    expect(aimLayout(titanic)).toBe(layout);
  });

  it("snaps to her main rooms, aft to fore, the ones ram mode accepts", () => {
    const main = titanic.compartments.filter(
      (c) => !c.span || c.span.side === "centre"
    );
    expect(layout.rooms.map((r) => r.id).sort()).toEqual(
      main.map((c) => c.id).sort()
    );
    for (let i = 1; i < layout.rooms.length; i += 1)
      expect(layout.rooms[i].midX).toBeGreaterThan(layout.rooms[i - 1].midX);
    expect(layout.bulkheads).toHaveLength(layout.rooms.length - 1);
    // Every room is a real choice: its run hits its middle.
    const mid = roomAtX(layout, 0);
    expect(mid.id).toBe(defaultRamCompartmentId(titanic));
    const bow = layout.rooms[layout.rooms.length - 1];
    expect(roomAtX(layout, layout.x1 + 50).id).toBe(bow.id);
    expect(roomAtX(layout, layout.x0 - 50).id).toBe(layout.rooms[0].id);
  });

  it("steps along her rooms and stops at her ends", () => {
    const [first, second] = layout.rooms;
    expect(stepRoom(layout, first.id, 1).id).toBe(second.id);
    expect(stepRoom(layout, first.id, -1).id).toBe(first.id);
    const last = layout.rooms[layout.rooms.length - 1];
    expect(stepRoom(layout, last.id, 1).id).toBe(last.id);
  });
});

describe("the arrow", () => {
  const room = roomAtX(layout, 0);

  it("square on points straight at her side, from below on the right", () => {
    const { tip, tail } = arrowPose(layout, room, "starboard", 90);
    expect(tip.x).toBeCloseTo(toViewX(layout, room.midX));
    expect(tip.y).toBeGreaterThan(layout.cy);
    expect(tail.x).toBeCloseTo(tip.x);
    expect(tail.y).toBeCloseTo(tip.y + AIM_ARROW_LEN);
    const port = arrowPose(layout, room, "port", 90);
    expect(port.tip.y).toBeLessThan(layout.cy);
    expect(port.tail.y).toBeCloseTo(port.tip.y - AIM_ARROW_LEN);
  });

  it("a shallow angle comes from astern, nearly along her: a scrape", () => {
    const { tip, tail } = arrowPose(layout, room, "starboard", 20);
    expect(tail.x).toBeLessThan(tip.x - AIM_ARROW_LEN * 0.9);
    expect(tail.y - tip.y).toBeLessThan(AIM_ARROW_LEN * 0.35);
    const ahead = arrowPose(layout, room, "port", 160);
    expect(ahead.tail.x).toBeGreaterThan(ahead.tip.x + AIM_ARROW_LEN * 0.9);
    expect(aimHeading(160, "port").y).toBeGreaterThan(0);
  });

  it("the twist handle sets the angle about the tip: snapped and clamped", () => {
    for (const side of ["port", "starboard"] as const) {
      const { tip } = arrowPose(layout, room, side, 90);
      for (const deg of [20, 35, 90, 140, 160]) {
        const { tail } = arrowPose(layout, room, side, deg);
        expect(angleFromHandle(tip, tail, side)).toBe(deg);
      }
      // 47° snaps to 45°; 8° clamps to 20°; 175° to 160°.
      const at = (deg: number) => {
        const h = aimHeading(deg, side);
        return { x: tip.x - h.x * 100, y: tip.y - h.y * 100 };
      };
      expect(angleFromHandle(tip, at(47), side)).toBe(45);
      expect(angleFromHandle(tip, at(8), side)).toBe(20);
      expect(angleFromHandle(tip, at(175), side)).toBe(160);
      // Dragged across her (behind the tip): the nearer end.
      expect(angleFromHandle(tip, at(-30), side)).toBe(20);
      expect(angleFromHandle(tip, at(-150), side)).toBe(160);
    }
    expect(snapAimAngle(Number.NaN)).toBe(90);
    expect(snapAimAngle(92)).toBe(90);
  });

  it("changes side only past her centreline", () => {
    const band = (layout.halfB * layout.k) / 2;
    expect(sideFromViewY(layout, layout.cy + 1, "port")).toBe("port");
    expect(sideFromViewY(layout, layout.cy + band + 1, "port")).toBe(
      "starboard"
    );
    expect(sideFromViewY(layout, layout.cy - band - 1, "starboard")).toBe(
      "port"
    );
  });
});

describe("clientToView", () => {
  it("maps a letterboxed picture back to view units", () => {
    // 1000 × 500 drawn into a 400 × 400 box: 0.4 px a unit, 100 px bars.
    const rect = { left: 10, top: 20, width: 400, height: 400 };
    expect(clientToView(rect, 1000, 500, 10, 120)).toEqual({ x: 0, y: 0 });
    expect(clientToView(rect, 1000, 500, 410, 320)).toEqual({
      x: 1000,
      y: 500,
    });
  });
});

describe("the gash preview", () => {
  it("runs along her side from the blow's hole, kept on her", () => {
    const run = ramRun("titanic", "fitzgerald");
    const hitX = run.target.rammer!.hitX;
    const span = gashSpan(layout, hitX, run.damage);
    expect(span).not.toBeNull();
    expect(span!.toX - span!.fromX).toBeCloseTo(run.damage!.hole.lengthM, 0);
    expect(gashSpan(layout, hitX, null)).toBeNull();
    expect(gashSpan(layout, hitX, { ...run.damage!, holed: false })).toBeNull();
    // Past her stern: cut at her end.
    const atStern = gashSpan(layout, layout.x0, run.damage);
    expect(atStern === null || atStern.fromX >= layout.x0).toBe(true);
  });
});

describe("the aim's words", () => {
  it("names square, slanting and glancing blows", () => {
    expect(ramAimKind(90)).toBe("square");
    expect(ramAimKind(100)).toBe("square");
    expect(ramAimKind(60)).toBe("astern");
    expect(ramAimKind(130)).toBe("ahead");
    expect(isGlancing(30)).toBe(true);
    expect(isGlancing(150)).toBe(true);
    expect(isGlancing(60)).toBe(false);
  });

  it("the run-in caption says how the blow comes in, and a slow one", () => {
    const say = (choice: Parameters<typeof ramRun>[2]) =>
      runInCaption(ramRun("titanic", "fitzgerald", choice).target, 1, -25);
    expect(say({})).toBe(
      "The Fitzgerald steams straight at the Titanic's right side."
    );
    expect(say({ speed: "slow" })).toBe(
      "The Fitzgerald steams slowly toward the Titanic's right side."
    );
    expect(say({ angleDeg: 30 })).toBe(
      "The Fitzgerald comes up from behind and turns in at the Titanic's right side."
    );
    expect(say({ angleDeg: 150, side: "port", speed: "slow" })).toBe(
      "The Fitzgerald comes slowly from ahead and turns in at the Titanic's left side."
    );
    expect(say({ angleDeg: 40, stopped: true, speed: "half" })).toBe(
      "The Titanic has stopped. The Fitzgerald comes up from behind and turns in at her right side."
    );
  });
});
