import {
  createPlaybackStore,
  effectiveSpeed,
  hitTimeS,
  inHitWindow,
  SLOWMO_FUNNEL,
  SLOWMO_HALF,
  SLOWMO_HIT_BEFORE_S,
  SLOWMO_HIT_S,
  SLOWMO_RIDE_OUT_S,
  SLOWMO_ROLL,
  rollOver,
  shownSpeed,
  slowMoSpeed,
  slowMoSpeedIn,
  slowMoWindows,
} from "../playback";
import { britannic } from "../ships/britannic";
import { doria } from "../ships/doria";
import { endurance } from "../ships/endurance";
import { titanic } from "../ships/titanic";
import { triumph } from "../ships/triumph";
import type { Opening } from "../ships/types";
import type { SimEvent, SimEventKind } from "../sim/events";
import type { SimFrame, SimTrack } from "../sim/track";

function frame(t: number): SimFrame {
  return {
    t,
    realT: t,
    bodies: [{ part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }],
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: [],
  };
}

const ev = (kind: SimEventKind, t: number, index?: number): SimEvent => ({
  kind,
  t,
  realT: t,
  ...(index !== undefined ? { index } : {}),
});

function track(endT: number, extra: Partial<SimTrack> = {}): SimTrack {
  const frames: SimFrame[] = [];
  for (let t = 0; t <= endT; t += 10) frames.push(frame(t));
  return {
    frames,
    events: [ev("collision", 0)],
    outcome: "sank",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT,
    ...extra,
  };
}

const hole: Opening = {
  compartmentId: "c1",
  areaM2: 6,
  zLow: 2,
  zHigh: 6,
  x: 60,
  side: "starboard",
};

const movie = {
  speed: 100 as const,
  camera: "cinematic" as const,
  speedTouchedAt: -Infinity,
};

describe("slow motion at the big moments, every ship (1.48)", () => {
  it("an iceberg or a collision (no explosion) gets the hit window", () => {
    const tr = track(3000);
    const run = { ...movie, track: tr, openings: [hole], hits: [] };
    expect(slowMoWindows(tr, run)).toEqual([
      { from: -SLOWMO_HIT_BEFORE_S, to: SLOWMO_HIT_S, speed: 1, why: "hit" },
    ]);
    expect(effectiveSpeed({ ...run, t: 0 }, 1000)).toBe(1);
    expect(effectiveSpeed({ ...run, t: 15 }, 1000)).toBe(1);
    expect(effectiveSpeed({ ...run, t: 25 }, 1000)).toBe(100);
    expect(inHitWindow(tr, [hole], 15)).toBe(true);
    // The track alone (no holes known) has no hit.
    expect(slowMoSpeed(tr, 5)).toBeNull();
    // The real nights: the Titanic's iceberg, the Andrea Doria's
    // collision, the Britannic's mine.
    for (const spec of [titanic, doria, britannic]) {
      const r = { ...movie, track: tr, openings: spec.realNight };
      expect(effectiveSpeed({ ...r, t: 10 }, 1000)).toBe(1);
      expect(effectiveSpeed({ ...r, t: 60 }, 1000)).toBe(100);
    }
  });

  it("a torpedo keeps its run-in and its later hits", () => {
    const tr = track(3000, {
      events: [ev("collision", 0), ev("explosion", 8)],
    });
    const run = { ...movie, track: tr, openings: [hole], hits: [1, 2, 3] };
    const end = SLOWMO_HIT_S + hitTimeS(2, 3);
    expect(slowMoWindows(tr, run)).toEqual([
      { from: -SLOWMO_HIT_BEFORE_S, to: end, speed: 1, why: "hit" },
    ]);
    expect(effectiveSpeed({ ...run, t: -25 }, 1000)).toBe(100);
    expect(effectiveSpeed({ ...run, t: -15 }, 1000)).toBe(1);
    expect(effectiveSpeed({ ...run, t: end }, 1000)).toBe(1);
    expect(effectiveSpeed({ ...run, t: end + 1 }, 1000)).toBe(100);
  });

  it("no hit without a hole at the first moment: adrift, the ice's slow squeeze, a preview, a blow that never comes", () => {
    const tr = track(400000);
    const none = (openings: readonly Opening[], t: SimTrack = tr) =>
      slowMoWindows(t, { openings, hits: [] }).filter((w) => w.why === "hit");
    // The Carnival Triumph: no holes at all.
    expect(triumph.realNight).toEqual([]);
    expect(none(triumph.realNight)).toEqual([]);
    // The Endurance: her holes open days later at the squeeze.
    expect(none(endurance.realNight)).toEqual([]);
    expect(
      effectiveSpeed(
        { ...movie, track: tr, openings: endurance.realNight, t: 5 },
        1000
      )
    ).toBe(100);
    // A hole that opens a minute on is not the hit either.
    expect(none([{ ...hole, t: 60 }])).toEqual([]);
    // The title's preview (no holes).
    expect(none([])).toEqual([]);
    // A rammer that passes her by: no first event at all.
    expect(none([hole], track(1000, { events: [] }))).toEqual([]);
  });

  it("each funnel's fall plays at ×1, briefly", () => {
    const tr = track(5000, {
      events: [ev("collision", 0), ev("funnel-falls", 500, 0)],
    });
    expect(slowMoWindows(tr)).toEqual([
      {
        from: 500 - SLOWMO_FUNNEL.before,
        to: 500 + SLOWMO_FUNNEL.after,
        speed: 1,
        why: "funnel",
      },
    ]);
    expect(slowMoSpeed(tr, 493)).toBeNull();
    expect(slowMoSpeed(tr, 495)).toBe(1);
    expect(slowMoSpeed(tr, 509)).toBe(1);
    expect(slowMoSpeed(tr, 511)).toBeNull();
    const run = { ...movie, track: tr };
    expect(effectiveSpeed({ ...run, t: 500 }, 1000)).toBe(1);
    expect(effectiveSpeed({ ...run, t: 600 }, 1000)).toBe(100);
    expect(SLOWMO_FUNNEL.before + SLOWMO_FUNNEL.after).toBeLessThan(30);
  });

  it("overlapping windows: the slowest wins, listed in time order", () => {
    const tr = track(10000, {
      brokeAtT: 8000,
      sankAtT: 8100,
      events: [
        ev("collision", 0),
        ev("funnel-falls", 10, 0),
        ev("funnel-falls", 7990, 1),
        ev("funnel-falls", 7995, 2),
      ],
    });
    const w = slowMoWindows(tr, { openings: [hole], hits: [] });
    expect(w.map((x) => x.why)).toEqual([
      "hit",
      "funnel",
      "break",
      "funnel",
      "funnel",
      "plunge",
    ]);
    for (let i = 1; i < w.length; i++)
      expect(w[i].from).toBeGreaterThanOrEqual(w[i - 1].from);
    expect(slowMoSpeedIn(w, 12)).toBe(1);
    expect(slowMoSpeedIn(w, 7993)).toBe(1);
    expect(slowMoSpeedIn(w, 5000)).toBeNull();
    // A ×½ inside a ×1 is ×½.
    const mixed = [
      { from: 0, to: 100, speed: 1, why: "break" as const },
      { from: 40, to: 60, speed: SLOWMO_HALF.speed, why: "fall" as const },
    ];
    expect(slowMoSpeedIn(mixed, 30)).toBe(1);
    expect(slowMoSpeedIn(mixed, 50)).toBe(SLOWMO_HALF.speed);
    expect(slowMoSpeedIn(mixed, 70)).toBe(1);
  });

  it("any keel up plays at ×1; a late one does not slow the whole run", () => {
    const late = track(9000, {
      events: [ev("collision", 0), ev("capsized", 4000)],
    });
    expect(slowMoWindows(late)).toEqual([
      { from: 3970, to: 4008, speed: 1, why: "capsize" },
    ]);
    expect(slowMoSpeed(late, 100)).toBeNull();
    expect(slowMoSpeed(late, 3990)).toBe(1);
    // The wave ship's roll right after her wave: from just before the wave.
    const wave = track(3000, {
      events: [ev("collision", 0), ev("capsized", 25)],
    });
    expect(slowMoWindows(wave)).toEqual([
      { from: -6, to: 33, speed: 1, why: "capsize" },
    ]);
  });

  it("a rogue wave she rides out (the Queen Mary's) plays her lean and her rolls back at ×1", () => {
    const storm = {
      components: [],
      hsM: 8,
      windKn: 45,
      groups: [
        { t: 4.7, heightM: 28, count: 1, periodS: 13, dirDeg: 90, ride: false },
      ],
    } as const;
    const rides = track(250, {
      events: [ev("collision", 0), ev("sheltered", 245)],
      outcome: "floated",
      storm,
    });
    expect(slowMoWindows(rides)).toEqual([
      { from: 4.7 - 6, to: 4.7 + SLOWMO_RIDE_OUT_S, speed: 1, why: "wave" },
    ]);
    expect(slowMoSpeed(rides, 15)).toBe(1);
    expect(slowMoSpeed(rides, 120)).toBeNull();
    // A group in her ride (a storm's sisters, from ahead) is no rogue wave.
    const inRide = track(250, {
      storm: { ...storm, groups: [{ ...storm.groups[0], ride: undefined }] },
    });
    expect(slowMoWindows(inRide)).toEqual([]);
  });

  it("outside the windows the chosen pace returns; a touched speed and other cameras still win", () => {
    const tr = track(10000, { brokeAtT: 8000 });
    const run = { ...movie, track: tr, openings: [hole], hits: [] };
    expect(effectiveSpeed({ ...run, t: 10 }, 1000)).toBe(1);
    expect(effectiveSpeed({ ...run, t: 3000 }, 1000)).toBe(100);
    expect(effectiveSpeed({ ...run, t: 8000 }, 1000)).toBe(1);
    expect(effectiveSpeed({ ...run, t: 9000 }, 1000)).toBe(100);
    expect(effectiveSpeed({ ...run, t: 10, speedTouchedAt: 995 }, 1000)).toBe(
      100
    );
    expect(effectiveSpeed({ ...run, t: 10, camera: "orbit" }, 1000)).toBe(100);
  });

  it("in movie mode the chosen speed is the base pace: a just-touched speed never skips a window", () => {
    const tr = track(10000, { brokeAtT: 8000 });
    const run = { ...movie, track: tr, openings: [hole], hits: [] };
    const touched = { ...run, speedTouchedAt: 995, movie: true };
    expect(effectiveSpeed({ ...touched, t: 10 }, 1000)).toBe(1);
    expect(effectiveSpeed({ ...touched, t: 8000 }, 1000)).toBe(1);
    // Out of the windows: the pace chosen.
    expect(effectiveSpeed({ ...touched, t: 3000 }, 1000)).toBe(100);
    expect(effectiveSpeed({ ...touched, t: 3000, speed: 30 }, 1000)).toBe(30);
    // Movie off (or not said): the touch still wins, as before.
    expect(effectiveSpeed({ ...touched, t: 10, movie: false }, 1000)).toBe(100);
  });

  it("Play at the end card's end starts again, though a hair before the last frame", () => {
    const store = createPlaybackStore();
    store.setState({
      track: track(1000),
      done: true,
      computedT: 1000,
      t: 999.96,
    });
    store.getState().play();
    expect(store.getState().t).toBe(0);
    expect(store.getState().playing).toBe(true);
  });

  it("a new run starts in her real time and water", () => {
    const store = createPlaybackStore();
    store.getState().setUnderLight(2);
    store.setState({ time: "noon" });
    store.getState().start(titanic, titanic.realNight);
    expect(store.getState().time).toBeNull();
    expect(store.getState().underLight).toBe(0);
  });

  describe("the player in a slow-mo window (1.75.1)", () => {
    const inTheBreak = () => {
      const store = createPlaybackStore();
      store.setState({
        track: track(10000, { brokeAtT: 8000 }),
        done: true,
        computedT: 10000,
        openings: [hole],
        t: 7990,
        camera: "cinematic",
      });
      store.getState().setSpeed(100, -Infinity);
      store.getState().play();
      store.getState().tick(1, 1000);
      return store;
    };

    it("lights the speed she is really going", () => {
      const store = inTheBreak();
      expect(store.getState().slowMo).toBe(true);
      expect(shownSpeed(store.getState())).toBe(1);
      store.getState().seek(3000);
      expect(shownSpeed(store.getState())).toBe(100);
    });

    it("a touch to look around keeps the slow motion to its end", () => {
      const store = inTheBreak();
      store.getState().takeControl();
      expect(store.getState().camera).toBe("orbit");
      const t = store.getState().t;
      store.getState().tick(1, 1001);
      expect(store.getState().t).toBeCloseTo(t + 1);
      // Past the window: her own pace again, and no new window slows her.
      store.getState().seek(8500);
      store.getState().tick(1, 1002);
      expect(store.getState().t).toBeCloseTo(8600);
      expect(store.getState().slowMo).toBe(false);
    });

    it.each([false, true])(
      "a speed picked in the window is the speed she goes (movie %s)",
      (movie) => {
        const store = inTheBreak();
        store.getState().setMovie(movie);
        store.getState().setSpeed(10, 1001);
        const t = store.getState().t;
        // Long after the touch too: the window does not take hold again.
        store.getState().tick(1, 1050);
        expect(store.getState().t).toBeCloseTo(t + 10);
        expect(shownSpeed(store.getState())).toBe(10);
        // Seen again, it slows as ever.
        store.getState().seek(7990);
        store.getState().tick(1, 1100);
        expect(store.getState().t).toBeCloseTo(7991);
      }
    );
  });

  it("the store: setSpeed and seek keep movie mode; ticks in a window run at ×1 with slowMo on", () => {
    const store = createPlaybackStore();
    const tr = track(10000, { brokeAtT: 8000 });
    store.setState({
      track: tr,
      done: true,
      computedT: 10000,
      openings: [hole],
      hits: [],
      t: 3000,
    });
    store.getState().setMovie(true);
    store.getState().play();
    store.getState().setSpeed(30, 1000);
    expect(store.getState().movie).toBe(true);
    expect(store.getState().camera).toBe("cinematic");
    store.getState().tick(1, 1000.5);
    expect(store.getState().t).toBeCloseTo(3030);
    expect(store.getState().slowMo).toBe(false);
    store.getState().seek(7990);
    expect(store.getState().movie).toBe(true);
    expect(store.getState().camera).toBe("cinematic");
    // Into the break's window a second after the touch: ×1 all the same.
    store.getState().tick(1, 1001);
    expect(store.getState().t).toBeCloseTo(7991);
    expect(store.getState().slowMo).toBe(true);
    store.getState().pause();
    expect(store.getState().movie).toBe(true);
    store.getState().play();
    expect(store.getState().movie).toBe(true);
  });

  it("follows a track whose events grow (the runner's live arrays)", () => {
    const tr = track(5000);
    const run = { ...movie, track: tr };
    expect(effectiveSpeed({ ...run, t: 1000 }, 1000)).toBe(100);
    tr.events.push(ev("funnel-falls", 1000, 0));
    expect(effectiveSpeed({ ...run, t: 1000 }, 1000)).toBe(1);
  });

  it("never touches the track, the sim or the runner", () => {
    const deepFreeze = <T>(o: T): T => {
      if (o && typeof o === "object" && !Object.isFrozen(o)) {
        Object.freeze(o);
        for (const v of Object.values(o)) deepFreeze(v);
      }
      return o;
    };
    const tr = track(9000, {
      brokeAtT: 8000,
      sankAtT: 8100,
      events: [ev("collision", 0), ev("funnel-falls", 3000, 0)],
    });
    const before = JSON.stringify(tr);
    deepFreeze(tr);
    let advances = 0;
    const store = createPlaybackStore({
      createRunner: () => ({
        advance: () => {
          advances += 1;
          return true;
        },
        done: true,
        progress: () => 1,
        track: () => tr,
      }),
    });
    store.getState().start(titanic, titanic.realNight);
    store.getState().pump();
    expect(advances).toBe(1);
    store.getState().setSpeed(100, -Infinity);
    store.getState().setCamera("cinematic");
    store.getState().play();
    const seen: number[] = [];
    for (let i = 0; i < 200; i++) {
      const t0 = store.getState().t;
      store.getState().tick(0.5, 1000 + i);
      seen.push((store.getState().t - t0) / 0.5);
    }
    // The hit at ×1, then the chosen ×100.
    expect(seen[0]).toBe(1);
    expect(seen).toContain(100);
    expect(store.getState().speed).toBe(100);
    slowMoWindows(tr, { openings: titanic.realNight, hits: [] });
    expect(JSON.stringify(tr)).toBe(before);
    expect(store.getState().track!.frames).toBe(tr.frames);
    expect(store.getState().track!.events).toBe(tr.events);
    expect(advances).toBe(1);
  });
});

/** A night whose lean follows `lean(t)` (degrees), a frame each 10 s. */
function leaning(
  endT: number,
  lean: (t: number) => number,
  extra: Partial<SimTrack> = {}
): SimTrack {
  const tr = track(endT, extra);
  for (const f of tr.frames) f.listDeg = lean(f.t);
  return tr;
}

describe("her roll onto her side, from her frames (1.53)", () => {
  const ramp = (t0: number, degPerS: number) => (t: number) =>
    t < t0 ? 10 : Math.min(150, 10 + (t - t0) * degPerS);

  it("a quick roll over (the Andrea Doria's) plays at ×1, through 105°", () => {
    const tr = leaning(4000, ramp(2000, 0.5));
    const r = rollOver(tr)!;
    // 60° at 2100, 105° at 2190.
    expect(r.t).toBe(2100);
    expect(r.from).toBe(2100 - SLOWMO_ROLL.pad);
    expect(r.to).toBe(2190 + SLOWMO_ROLL.pad);
    expect(r.speed).toBe(1);
    expect(slowMoWindows(tr)).toContainEqual({
      from: r.from,
      to: r.to,
      speed: 1,
      why: "roll",
    });
    expect(slowMoSpeed(tr, 2150)).toBe(1);
  });

  it("a slow lean onto her side (the Queen Elizabeth's) plays at ×10 to her end", () => {
    const tr = leaning(3000, ramp(1000, 0.04), { outcome: "aground" });
    const r = rollOver(tr)!;
    expect(r.t).toBe(2250);
    expect(r.to).toBe(3000 + SLOWMO_ROLL.pad);
    expect(r.speed).toBe(SLOWMO_ROLL.slowSpeed);
    // Under a ×100 pace it slows to ×10; never speeds up a ×1 pace.
    const at = { track: tr, t: 2500, camera: "cinematic" as const };
    expect(
      effectiveSpeed({ ...at, speed: 100, speedTouchedAt: -Infinity }, 0)
    ).toBe(10);
    expect(
      effectiveSpeed({ ...at, speed: 1, speedTouchedAt: -Infinity }, 0)
    ).toBe(1);
  });

  it("either way, read from the lean (port or starboard), never a name", () => {
    const tr = leaning(4000, (t) => -ramp(2000, 0.5)(t));
    expect(rollOver(tr)?.t).toBe(2100);
  });

  it("none for a small list, a keel up (its own window), a storm, or after she sank", () => {
    expect(rollOver(leaning(4000, () => 40))).toBeNull();
    const keelUp = leaning(4000, ramp(2000, 0.5), {
      events: [ev("collision", 0), ev("capsized", 2400)],
    });
    expect(rollOver(keelUp)).toBeNull();
    expect(slowMoWindows(keelUp).some((w) => w.why === "roll")).toBe(false);
    const storm = leaning(4000, ramp(2000, 0.5), {
      storm: {} as SimTrack["storm"],
    });
    expect(rollOver(storm)).toBeNull();
    // Her lean on the way down (after the last of her went under).
    expect(
      rollOver(leaning(4000, ramp(2000, 0.5), { sankAtT: 2050 }))
    ).toBeNull();
  });

  it("follows the frames as they grow (the runner's live arrays)", () => {
    const tr = leaning(2000, () => 10);
    expect(slowMoSpeed(tr, 1900)).toBeNull();
    for (let t = 2010; t <= 2200; t += 10)
      tr.frames.push({ ...tr.frames[0], t, realT: t, listDeg: 61 });
    expect(slowMoSpeed(tr, 2100)).toBe(SLOWMO_ROLL.slowSpeed);
  });
});
