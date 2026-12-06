import { diveInput } from "../dive";
import { createPlaybackStore, type PlaybackStore } from "../playback";
import { parseSaveSalvaging } from "../save";
import { lusitania } from "../ships/lusitania";
import { titanic } from "../ships/titanic";
import type { SimRunner } from "../sim/run";
import type { SimFrame, SimTrack } from "../sim/track";
import { walkInput } from "../walk";

/**
 * The dive in the playback store (spec R1, R2, R25; plan Review Focus 1
 * and 2): who may start one, what it leaves, and that seeking, a new run,
 * a ship change, a reset or another camera end it cleanly.
 */

function frame(t: number): SimFrame {
  return {
    t,
    realT: t,
    bodies: [{ part: "whole", x: 0, y: 0, z: -500, pitch: 0, roll: 0, yaw: 0 }],
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 0,
    groundedParts: [],
  };
}

/** A runner done after `steps` advances, ending `outcome`. */
function fakeRunner(outcome: SimTrack["outcome"], steps = 1): SimRunner {
  let n = 0;
  const track: SimTrack = {
    frames: [frame(0)],
    events: [],
    outcome,
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: 1000,
  };
  return {
    advance() {
      n += 1;
      if (n >= steps) track.frames = [frame(0), frame(500), frame(1000)];
      return n >= steps;
    },
    get done() {
      return n >= steps;
    },
    progress: () => Math.min(1, n / steps),
    track: () => track,
  };
}

function fakeStore(outcome: SimTrack["outcome"], steps = 1): PlaybackStore {
  const store = createPlaybackStore({
    createRunner: () => fakeRunner(outcome, steps),
  });
  store.getState().start(titanic, titanic.realNight);
  return store;
}

/** A real Titanic night, computed once and shared (about a second). */
let real: PlaybackStore;
beforeAll(() => {
  real = createPlaybackStore();
  real.getState().start(titanic, titanic.realNight);
  for (let i = 0; i < 200 && !real.getState().done; i += 1)
    real.getState().pump(1000);
});

function realStore(): PlaybackStore {
  // A fresh store over the same finished run: copy the computed state in.
  const s = real.getState();
  const store = createPlaybackStore({
    createRunner: () => {
      const track = s.track!;
      return {
        advance: () => true,
        done: true,
        progress: () => 1,
        track: () => track,
      };
    },
  });
  store.getState().start(titanic, titanic.realNight);
  store.getState().pump();
  return store;
}

afterEach(() => {
  walkInput.forward = 0;
  walkInput.strafe = 0;
  walkInput.lookDx = 0;
  walkInput.lookDy = 0;
  diveInput.rise = 0;
});

describe("startDive", () => {
  it("is refused while the night still computes and for a run that floats", () => {
    const computing = fakeStore("sank", 3);
    computing.getState().pump();
    expect(computing.getState().done).toBe(false);
    expect(computing.getState().startDive("end", [])).toBe(false);
    expect(computing.getState().dive.phase).toBe("off");
    expect(computing.getState().camera).toBe("orbit");

    const floated = fakeStore("floated");
    floated.getState().pump();
    expect(floated.getState().done).toBe(true);
    expect(floated.getState().startDive("end", [])).toBe(false);
    expect(floated.getState().dive.phase).toBe("off");

    const capsized = fakeStore("capsized");
    capsized.getState().pump();
    expect(capsized.getState().startDive("wreck", [])).toBe(false);
    // And before any run at all.
    expect(createPlaybackStore().getState().startDive("end", [])).toBe(false);
  });

  it("starts on a real Titanic night pumped to the end: the dive camera, the way down, paused", () => {
    const store = realStore();
    expect(store.getState().done).toBe(true);
    expect(store.getState().track?.outcome).toBe("sank");
    store.getState().play();
    const seq = store.getState().dive.seq;
    const snap = store.getState().snapId;
    expect(store.getState().startDive("end", ["anchors", "anchors"])).toBe(
      true
    );
    const s = store.getState();
    expect(s.camera).toBe("dive");
    expect(s.dive.phase).toBe("down");
    expect(s.dive.from).toBe("end");
    expect(s.dive.seq).toBe(seq + 1);
    expect(s.dive.found).toEqual(["anchors"]);
    expect(s.dive.lastFound).toBeNull();
    expect(s.playing).toBe(false);
    expect(s.snapId).toBe(snap + 1);
    // At the run's end (the wreck the dive is built from).
    expect(s.t).toBe(s.computedT);
  });

  it("leaves a walk, X-ray and a place, and zeroes the controls", () => {
    const store = fakeStore("sank");
    store.getState().pump();
    store.getState().startWalk();
    expect(store.getState().camera).toBe("walk");
    store.getState().setXray(true);
    walkInput.forward = 1;
    walkInput.lookDx = 30;
    diveInput.rise = -1;
    expect(store.getState().startDive("wreck", [])).toBe(true);
    const s = store.getState();
    expect(s.camera).toBe("dive");
    expect(s.walk.phase).toBe("off");
    expect(s.xray).toBe(false);
    expect(s.place).toBeNull();
    expect(walkInput.forward).toBe(0);
    expect(walkInput.lookDx).toBe(0);
    expect(diveInput.rise).toBe(0);
  });

  it("does nothing when already diving (no jump back to the top)", () => {
    const store = fakeStore("sank");
    store.getState().pump();
    expect(store.getState().startDive("end", ["anchors"])).toBe(true);
    store.getState().diveArrived();
    store.getState().foundDive("bell");
    const before = store.getState();
    expect(store.getState().startDive("wreck", [])).toBe(false);
    const s = store.getState();
    expect(s.dive).toBe(before.dive);
    expect(s.dive.phase).toBe("on");
    expect(s.dive.from).toBe("end");
    expect(s.dive.found).toEqual(["anchors", "bell"]);
    expect(s.camera).toBe("dive");
    // Once it has ended, a new dive starts again.
    store.getState().leaveDive();
    expect(store.getState().startDive("wreck", [])).toBe(true);
    expect(store.getState().dive.seq).toBe(before.dive.seq + 1);
  });

  it("dives an aground wreck too", () => {
    const store = fakeStore("aground");
    store.getState().pump();
    expect(store.getState().startDive("end", [])).toBe(true);
  });
});

describe("the way down and finds", () => {
  function diving(): PlaybackStore {
    const store = fakeStore("sank");
    store.getState().pump();
    store.getState().startDive("end", []);
    return store;
  }

  it("arrives (or skips) from down to on, and only from down", () => {
    const a = diving();
    a.getState().diveArrived();
    expect(a.getState().dive.phase).toBe("on");
    const b = diving();
    b.getState().skipDiveDown();
    expect(b.getState().dive.phase).toBe("on");
    b.getState().leaveDive();
    b.getState().diveArrived();
    b.getState().skipDiveDown();
    expect(b.getState().dive.phase).toBe("off");
  });

  it("finds each id once and counts each new find", () => {
    const store = diving();
    store.getState().diveArrived();
    store.getState().foundDive("anchors");
    store.getState().foundDive("anchors");
    expect(store.getState().dive.found).toEqual(["anchors"]);
    expect(store.getState().dive.lastFound).toEqual({ id: "anchors", n: 1 });
    store.getState().foundDive("boilers");
    expect(store.getState().dive.found).toEqual(["anchors", "boilers"]);
    expect(store.getState().dive.lastFound).toEqual({ id: "boilers", n: 2 });
  });

  it("finds nothing when not diving", () => {
    const store = fakeStore("sank");
    store.getState().pump();
    store.getState().foundDive("anchors");
    expect(store.getState().dive.found).toEqual([]);
    expect(store.getState().dive.lastFound).toBeNull();
  });
});

describe("ending a dive", () => {
  function diving(): PlaybackStore {
    const store = fakeStore("sank");
    store.getState().pump();
    store.getState().startDive("wreck", ["anchors"]);
    store.getState().diveArrived();
    walkInput.forward = 1;
    walkInput.strafe = -1;
    walkInput.lookDy = 12;
    diveInput.rise = 1;
    return store;
  }
  const off = (store: PlaybackStore) => {
    const s = store.getState();
    expect(s.dive.phase).toBe("off");
    expect(s.camera).not.toBe("dive");
    expect(walkInput.forward).toBe(0);
    expect(walkInput.strafe).toBe(0);
    expect(diveInput.rise).toBe(0);
  };

  it("leaveDive: off, the free camera, the controls zeroed, where it came from kept", () => {
    const store = diving();
    const snap = store.getState().snapId;
    store.getState().leaveDive();
    off(store);
    const s = store.getState();
    expect(s.camera).toBe("orbit");
    expect(walkInput.lookDy).toBe(0);
    expect(s.dive.from).toBe("wreck");
    expect(s.snapId).toBe(snap + 1);
  });

  it("seek(0) ends it on the free camera", () => {
    const store = diving();
    store.getState().seek(0);
    off(store);
    expect(store.getState().camera).toBe("orbit");
    expect(store.getState().t).toBe(0);
  });

  it("a new run, a ship change and a reset end it", () => {
    const a = diving();
    a.getState().start(titanic, titanic.realNight);
    off(a);
    expect(a.getState().camera).toBe("orbit");
    const b = diving();
    b.getState().setShip("lusitania");
    off(b);
    expect(b.getState().camera).toBe("orbit");
    const c = diving();
    c.getState().reset();
    off(c);
    expect(c.getState().camera).toBe("orbit");
    // A new run of another ship too.
    const d = diving();
    d.getState().start(lusitania, lusitania.realNight);
    off(d);
  });

  it("another camera, taking control, playing or flying to a view end it", () => {
    const a = diving();
    a.getState().setCamera("cinematic");
    off(a);
    expect(a.getState().camera).toBe("cinematic");
    const b = diving();
    b.getState().takeControl();
    off(b);
    const c = diving();
    c.getState().play();
    off(c);
    const d = diving();
    d.getState().flyToView({ target: [0, 0, 0], cam: [10, 10, 10] });
    off(d);
  });

  it("setCamera('dive') is not a way in (only startDive is)", () => {
    const store = fakeStore("sank");
    store.getState().pump();
    store.getState().setCamera("dive");
    expect(store.getState().camera).toBe("orbit");
    expect(store.getState().dive.phase).toBe("off");
  });
});

describe("the saved camera", () => {
  it("never restores the dive", () => {
    const parsed = parseSaveSalvaging({
      v: 2,
      settings: { sound: true, speed: 30, camera: "dive" },
      seen: { realNight: false, endings: [] },
      lastWhatIf: [],
    });
    expect(parsed?.save.settings.camera).toBe("orbit");
  });
});
