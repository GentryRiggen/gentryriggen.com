import { OPPONENTS } from "@/lib/hardpoint/commander/commanders";
import {
  dealFace,
  FACE_SOUND,
  FACE_WAYS,
  type FaceWay,
  forceFace,
  pickFace,
  rememberFace,
} from "../ways";

describe("how a commander's picture goes", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => forceFace(null));

  it("shows every goodbye before one comes round again", () => {
    const shown: FaceWay[] = [];
    for (let i = 0; i < FACE_WAYS.length; i++) {
      const way = dealFace("goodbye", "brass");
      rememberFace("goodbye", way);
      shown.push(way);
    }
    expect(new Set(shown).size).toBe(FACE_WAYS.length);
  });

  it("never cracks a screen that was black", () => {
    for (let seed = 0; seed < 60; seed++)
      for (const { faction } of OPPONENTS)
        expect(pickFace("gloat", faction, seed, [])).not.toBe("crack");
  });

  it("keeps goodbyes and gloats apart", () => {
    rememberFace("goodbye", "burn");
    expect(window.localStorage.getItem("hardpoint:gloats")).toBeNull();
  });

  it("has a sound for every way, and a test hook", () => {
    for (const way of FACE_WAYS) expect(FACE_SOUND[way]).toBeTruthy();
    forceFace("snow");
    expect(dealFace("goodbye", "quiet")).toBe("snow");
  });
});
