"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import {
  effectiveSpeed,
  stageSpec,
  stageStory,
  type PlaybackState,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import { onCannonSound } from "@/lib/shipwreck/cannons/store";
import { getShip, hasNoSteam, specFor } from "@/lib/shipwreck/ships";
import { atSandbar } from "@/lib/shipwreck/ships/sandbar";
import { atSnag } from "@/lib/shipwreck/ships/snag";
import type { SceneRuntime } from "@/components/shipwreck/scene/runtime";
import { createBeds, type Beds } from "./beds";
import { createCueScheduler, type BarCues, type WalkCueInput } from "./cues";
import { createLeakyCues } from "./leakyCues";
import { createMeltCues } from "./meltCues";
import { onToyTap } from "@/lib/shipwreck/toys/taps";
import { createToyCues } from "./toyCues";
import { playToyTap } from "./toyVoices";
import { createPeopleCues } from "./peopleCues";
import {
  createDiveBeds,
  createDiveCueGate,
  playDiveCue,
  type DiveBeds,
  type DiveCue,
} from "./dive";
import { playGun } from "./gunVoices";
import { playShutter } from "./shutter";
import { playWhistle } from "./whistle";
import { playStickerSlap } from "./sticker";
import { CUE_BUS_LEVEL, playCue } from "./voices";

/** Seconds between updates of the held beds (their levels glide anyway). */
const BED_EVERY_S = 0.2;
/** How fast the night bus fades when sound goes off or the night is left. */
const MUTE_TC_S = 0.05;
/** While walking (real time, even when paused): how often the walk is heard (ms). */
const WALK_EVERY_MS = 200;
/** While diving (real time, paused at the run's end): how often (ms). */
const DIVE_EVERY_MS = 100;

/**
 * The night's own buses on an engine: everything goes through `night`
 * (silenced at once when sound goes off, cues already playing included);
 * the cues go through a lower sub-bus first.
 */
interface NightBuses {
  forEngine: VoiceEngine;
  beds: Beds;
  cue: VoiceEngine;
  night: GainNode;
  cueGain: GainNode;
  isOn: boolean;
  /** The dive's hum and motor, built on the first dive (R28). */
  dive: DiveBeds | null;
}

function createNightBuses(engine: VoiceEngine, isOn: boolean): NightBuses {
  const night = engine.ctx.createGain();
  night.gain.value = isOn ? 1 : 0;
  night.connect(engine.bus);
  const cueGain = engine.ctx.createGain();
  cueGain.gain.value = CUE_BUS_LEVEL;
  cueGain.connect(night);
  return {
    forEngine: engine,
    beds: createBeds({ ...engine, bus: night }),
    cue: { ...engine, bus: cueGain },
    night,
    cueGain,
    isOn,
    dive: null,
  };
}

function disposeNightBuses(b: NightBuses) {
  b.beds.dispose();
  b.dive?.dispose();
  try {
    b.cueGain.disconnect();
    b.night.disconnect();
  } catch {
    /* the context is gone */
  }
}

/** What came of the sandbar in this run (the Queen Anne's Revenge's story). */
function barCuesOf(
  s: Pick<PlaybackState, "barRun" | "kraken" | "ship" | "wreck">
): BarCues | undefined {
  if (!s.barRun || s.kraken) return undefined;
  const bar = specFor(s.ship, s.wreck ?? undefined).sandbar;
  return bar ? atSandbar(bar, s.barRun) : undefined;
}

/** What came of the snag in this run (the steamboat Arabia's story). */
function snagCuesOf(
  s: Pick<PlaybackState, "snagRun" | "ship" | "wreck">
): BarCues | undefined {
  if (!s.snagRun) return undefined;
  const snag = specFor(s.ship, s.wreck ?? undefined).snag;
  return snag ? atSnag(snag, s.snagRun) : undefined;
}

/**
 * Wires the night's sound (and, given the scene's runtime, the walk's
 * splash and scrape, and the dive's hum, motor, ping, chime and thud in
 * place of the night's beds): nothing plays until the player's first tap
 * unlocks the audio (ambient session, so their music keeps going); beds run
 * only while `active` (the night screen) and `enabled` (the sound button).
 * Call once, high in the tree. Returns the camera's shutter (1.59): it
 * plays only on the night screen with sound on; and `sticker`, a new
 * sticker's slap on any screen while `enabled` (1.60); and `engine`, for a
 * screen that plays its own sounds (Bath time, 1.70), null while it can't.
 */
export function useShipwreckSound(
  store: PlaybackStore,
  active: boolean,
  enabled: boolean,
  runtime?: SceneRuntime
): {
  shutter: () => void;
  sticker: () => void;
  engine: () => VoiceEngine | null;
} {
  const audio = useResilientAudio();
  const live = useRef({ active, enabled });
  const refresh = useRef<(() => void) | null>(null);
  const shutterRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    live.current = { active, enabled };
    // Sound switched off or the night left: quiet the beds right away.
    refresh.current?.();
  }, [active, enabled]);

  useEffect(() => {
    if (!audio.isSupported()) return;
    let buses: NightBuses | null = null;
    let lastBedAt = -Infinity;
    const isOn = () => live.current.active && live.current.enabled;

    /**
     * The buses for the current engine. A null engine (hidden, paused or
     * waiting to rebuild) keeps what exists, so a plain resume brings the
     * beds straight back; only a new engine replaces them.
     */
    const current = (): NightBuses | null => {
      const engine = audio.engine();
      if (engine && engine !== buses?.forEngine) {
        if (buses) disposeNightBuses(buses);
        buses = createNightBuses(engine, isOn());
        lastBedAt = -Infinity;
      }
      return engine ? buses : null;
    };
    const setOn = (b: NightBuses, on: boolean) => {
      if (b.isOn === on) return;
      b.isOn = on;
      b.night.gain.setTargetAtTime(
        on ? 1 : 0,
        b.forEngine.ctx.currentTime,
        MUTE_TC_S
      );
    };

    const scheduler = createCueScheduler((cue, level) => {
      if (!isOn()) return;
      const b = current();
      if (b) playCue(b.cue, cue, level);
    });

    const unsubEngine = audio.onEngine(() => refresh.current?.());
    shutterRef.current = () => {
      if (!isOn()) return;
      const b = current();
      if (b) playShutter(b.cue);
    };

    const leakyCues = createLeakyCues();
    const meltCues = createMeltCues();
    const toyCues = createToyCues();
    const peopleCues = createPeopleCues();
    // (The scene clears its plan as each frame starts and sets it again:
    // asked between them it is whole.)
    const splashing = (s: PlaybackState) =>
      s.splashWindows.length > 0 ? (runtime?.splash.plan ?? null) : null;
    const walk: WalkCueInput = { phase: "off", splash: 0 };
    let walkTimer: ReturnType<typeof setInterval> | null = null;
    let diveTimer: ReturnType<typeof setInterval> | null = null;
    const diveGate = createDiveCueGate();
    // The dive's counters as last heard (a new dive starts from its own).
    const heard = {
      dive: null as SceneRuntime["dive"],
      bumps: 0,
      finds: 0,
      pings: 0,
    };
    const heardFloat = {
      f: null as SceneRuntime["float"],
      bumps: 0,
      whistles: 0,
      boats: 0,
    };
    const diving = () =>
      !!runtime && store.getState().dive.phase !== "off" && !!runtime.dive;

    const onChange = () => {
      const s = store.getState();
      const { active: isActive, enabled: isOn } = live.current;
      if (!s.track) return;
      const now = performance.now() / 1000;
      // Keep the pointer moving even when silent, so turning sound on (or
      // returning to the night) never replays old events.
      scheduler.update(s.track.events, s.track.frames, {
        t: s.t,
        playing: s.playing,
        speed: effectiveSpeed(s, now),
        snapId: s.snapId,
        underwater: s.camera === "underwater",
        now,
        // Her wreck's sounds (its sea, its whistles and blasts).
        ship: stageStory(s),
        // On the wreckage: the sea all round, as in it.
        walk: runtime
          ? walkNow(s.float.on ? "water" : s.walk.phase)
          : undefined,
        hits: s.hits.length,
        storm: s.track.storm,
        stormScale: s.track.stormScale,
        way: runtime?.wake.amount,
        // Steering works (R9 of the Heritage): the tanker never touches her.
        noBlow: s.steeringWorks,
        // The fire never starts (the Carnival Triumph's What if).
        noFire: s.fireNeverStarts,
        // Her 3,965 cars are aboard only when the Felicity Ace herself is.
        cars: s.ship === "felicity",
        // The ice lets go (the Endurance's What if): no squeeze.
        iceFree: s.iceLetsGo,
        // No gusts (the Vasa's What if): the breeze alone.
        noGusts: s.windRun?.gusts === false,
        // What came of the sandbar (the Queen Anne's Revenge's evening).
        bar: barCuesOf(s),
        snag: snagCuesOf(s),
        // A ship with no steam (the Vasa, the $1 Yacht) in a steamship's
        // story: no steam, engines or whistle (her data's, never her id).
        sails: hasNoSteam(getShip(s.ship)),
        // The $1 Yacht's lake: her drips, jumps and cheer, from the run.
        // Anybody else's people splashing in, while the scene shows them.
        // (And the Tokio Express's boxes, toys and ducks.)
        scene: peopleCues(
          splashing(s),
          toyCues(
            meltCues(
              leakyCues(s.track, stageSpec(s)),
              s.track,
              stageSpec(s),
              s.snagRun
            ),
            s.track,
            stageSpec(s),
            s.toys.ducks
          )
        ),
      });
      onFloat(s);
      if (now - lastBedAt < BED_EVERY_S) return;
      lastBedAt = now;
      const b = current();
      if (!b) return;
      setOn(b, isActive && isOn);
      // Diving: the dive's own beds instead of the night's (onDive).
      b.beds.apply(scheduler.bed, isActive && isOn && !diving());
      if (!diving()) b.dive?.apply({ diving: false, speed01: 0 }, false);
    };
    /**
     * The dive (R28), in real time: its hum and motor follow the sub, and
     * each new bump, find or ping (the runtime's counters) plays its
     * one-shot, rate-limited, only while sound is on.
     */
    const onDive = () => {
      const d = runtime?.dive ?? null;
      if (!d || store.getState().dive.phase === "off") return;
      const on = isOn();
      if (heard.dive !== d) {
        heard.dive = d;
        heard.bumps = d.bumps;
        heard.finds = d.finds;
        heard.pings = d.pings;
      }
      const b = current();
      if (b) {
        setOn(b, on);
        b.dive = b.dive ?? createDiveBeds({ ...b.forEngine, bus: b.night });
        b.dive.apply({ diving: true, speed01: d.speed01 }, on);
        b.beds.apply(scheduler.bed, false);
      }
      const now = performance.now() / 1000;
      const play = (cue: DiveCue, fresh: boolean) => {
        if (!fresh || !on || !b || !diveGate(cue, now)) return;
        playDiveCue(b.cue, cue);
      };
      play("thud", d.bumps !== heard.bumps);
      play("chime", d.finds !== heard.finds);
      play("ping", d.pings !== heard.pings);
      heard.bumps = d.bumps;
      heard.finds = d.finds;
      heard.pings = d.pings;
    };
    /** The wreckage: bumps, whistles and the lifeboat's arrival. */
    function onFloat(s: PlaybackState): void {
      const f = s.float.on ? (runtime?.float ?? null) : null;
      if (heardFloat.f !== f) {
        heardFloat.f = f;
        heardFloat.bumps = f?.bumps ?? 0;
        heardFloat.whistles = f?.whistles ?? 0;
        heardFloat.boats = f?.boats ?? 0;
      }
      if (!f) return;
      const b = isOn() ? current() : null;
      const now = performance.now() / 1000;
      if (b) {
        if (f.whistles !== heardFloat.whistles) playWhistle(b.cue);
        if (f.bumps !== heardFloat.bumps && diveGate("thud", now))
          playDiveCue(b.cue, "thud");
        if (f.boats !== heardFloat.boats) playDiveCue(b.cue, "chime");
      }
      heardFloat.bumps = f.bumps;
      heardFloat.whistles = f.whistles;
      heardFloat.boats = f.boats;
    }
    function walkNow(phase: WalkCueInput["phase"]): WalkCueInput {
      walk.phase = phase;
      walk.splash = runtime!.walkSplash;
      walk.inside = runtime!.walkInside;
      walk.wet = runtime!.walkWet;
      return walk;
    }
    // Walking runs in real time, so a paused night still hears it: tick
    // while walking (the store does not change then).
    const syncWalkTimer = () => {
      const now = store.getState();
      const walking = !!runtime && (now.walk.phase !== "off" || now.float.on);
      if (walking && walkTimer === null)
        walkTimer = setInterval(onChange, WALK_EVERY_MS);
      else if (!walking && walkTimer !== null) {
        clearInterval(walkTimer);
        walkTimer = null;
      }
      // Diving is real time too (the night stays paused at its end).
      const isDiving = !!runtime && store.getState().dive.phase !== "off";
      if (isDiving && diveTimer === null)
        diveTimer = setInterval(onDive, DIVE_EVERY_MS);
      else if (!isDiving && diveTimer !== null) {
        clearInterval(diveTimer);
        diveTimer = null;
        lastBedAt = -Infinity;
      }
    };
    // "Fire the cannons!": the player's own, whatever the run is doing.
    const unsubGuns = onCannonSound((sound, level) => {
      if (!isOn()) return;
      const b = current();
      if (!b) return;
      setOn(b, true);
      playGun(b.cue, sound, level);
    });
    // A tapped toy, the player's own too (a paused storm as well).
    const unsubToys = onToyTap((kind, turn) => {
      if (!isOn()) return;
      const b = current();
      if (!b) return;
      setOn(b, true);
      playToyTap(b.cue, kind, turn);
    });
    const unsub = store.subscribe(() => {
      syncWalkTimer();
      onChange();
    });
    refresh.current = () => {
      lastBedAt = -Infinity;
      // Mute at once, even before a track exists (in-flight cues too).
      const b = current();
      if (b) setOn(b, isOn());
      onChange();
    };
    // Back from hidden: the kit resumes the context in its own listener,
    // so refresh after it (the beds return even while paused).
    let resumeTimer: ReturnType<typeof setTimeout> | null = null;
    const onShow = () => {
      if (document.visibilityState === "hidden") return;
      if (resumeTimer !== null) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        resumeTimer = null;
        refresh.current?.();
      }, 0);
    };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", onShow);
    return () => {
      refresh.current = null;
      shutterRef.current = null;
      unsub();
      unsubGuns();
      unsubToys();
      if (walkTimer !== null) clearInterval(walkTimer);
      if (diveTimer !== null) clearInterval(diveTimer);
      unsubEngine();
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pageshow", onShow);
      if (resumeTimer !== null) clearTimeout(resumeTimer);
      if (buses) disposeNightBuses(buses);
    };
  }, [audio, store, runtime]);

  const shutter = useCallback(() => shutterRef.current?.(), []);
  const sticker = useCallback(() => {
    if (!live.current.enabled) return;
    const engine = audio.engine();
    if (engine) playStickerSlap(engine);
  }, [audio]);
  const engine = useCallback(
    () => (live.current.enabled ? audio.engine() : null),
    [audio]
  );
  return useMemo(
    () => ({ shutter, sticker, engine }),
    [shutter, sticker, engine]
  );
}
