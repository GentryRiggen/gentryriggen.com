"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { getShip } from "@/lib/shipwreck/ships";
import { shortNameOf } from "@/lib/shipwreck/ships/names";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import type { ShipStyle } from "@/lib/shipwreck/style";
import type { ShipwreckUnplugHooks } from "@/lib/shipwreck/testHooks";
import {
  ALL_FINDS,
  ESCAPES,
  findOf,
  isHeap,
  seabedVisit,
  type SeabedVisit,
} from "@/lib/shipwreck/unplug/finds";
import {
  fleetOf,
  heave,
  HEAVES,
  newRun,
  refill,
  ride,
  rideOver,
  shove,
  SHOVES,
  starOf,
  step,
  type UnplugEvent,
  type UnplugPhase,
} from "@/lib/shipwreck/unplug/run";
import { newRide, stepRide, type RideEvent } from "@/lib/shipwreck/unplug/ride";
import {
  END_IDS,
  ENDS,
  flush,
  newStay,
  nextEnd,
  poke,
  stepStay,
  type EndId,
  type StayEvent,
} from "@/lib/shipwreck/unplug/ends";
import { PEARLS, TOP, type DriveEvent } from "@/lib/shipwreck/unplug/drive";
import {
  BURPED,
  leftWords,
  THROWN_KINDS,
  THROWN_NAMES,
  type ThrownKind,
} from "@/lib/shipwreck/unplug/throwing";
import * as say from "@/lib/shipwreck/unplug/words";
import Icon from "../ui/Icon";
import ShipwreckErrorBoundary from "../ui/ShipwreckErrorBoundary";
import type { UnplugInfo, UnplugStage } from "./UnplugScene";
import { useUnplugSound } from "./useUnplugSound";

const UnplugScene = dynamic(() => import("./UnplugScene"), { ssr: false });

interface UnplugProps {
  /** The ship on the start screen: the one that gets stuck. */
  ship: ShipId;
  liveries?: Partial<Record<ShipId, string>>;
  styles?: Partial<Record<ShipId, ShipStyle>>;
  /** Everything ever found on the sea bed (the save's). */
  found?: readonly string[];
  onFound: (id: string) => void;
  /** The most ducks grabbed riding the drain, and a ride's own. */
  drainBest?: number;
  /** Places seen at the end of it. */
  drainEnds?: readonly string[];
  onRode: (ducks: number, end: EndId) => void;
  isSoundOn: boolean;
  onSound: () => void;
  engine: () => VoiceEngine | null;
  onBack: () => void;
}

const NONE: readonly string[] = [];
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300";
const CARD =
  "rounded-3xl border border-white/70 bg-white/90 text-slate-900 shadow-xl shadow-slate-950/30 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-50";
const ROUND = `pointer-events-auto grid size-14 shrink-0 touch-manipulation place-items-center rounded-full border border-white/70 bg-white/90 text-slate-900 shadow-lg shadow-slate-950/30 active:scale-95 sm:size-16 short:size-12 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-50 ${FOCUS}`;
const PILL = `pointer-events-auto inline-flex min-h-14 touch-manipulation items-center justify-center rounded-full px-7 text-lg font-bold active:scale-95 sm:text-xl short:min-h-12 ${FOCUS}`;
const MAIN = `${PILL} bg-sky-600 text-white hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400`;
const OTHER = `${PILL} bg-slate-200 text-slate-900 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-50 dark:hover:bg-slate-600`;
/** The one big thing to do now. */
const BIG = `pointer-events-auto inline-flex min-h-20 touch-manipulation items-center justify-center rounded-full border-4 border-white bg-orange-500 px-12 text-3xl font-black tracking-wide text-slate-950 shadow-2xl shadow-slate-950/40 hover:bg-orange-400 active:scale-90 sm:min-h-24 sm:text-4xl short:min-h-14 short:px-8 short:text-2xl dark:border-white dark:bg-orange-500 dark:hover:bg-orange-400 ${FOCUS}`;

const GO = `pointer-events-auto grid shrink-0 place-items-center rounded-full border-4 border-white bg-orange-500 text-base font-black text-slate-950 shadow-lg shadow-slate-950/30 active:scale-95 sm:text-lg dark:border-white dark:bg-orange-500 dark:text-slate-950 ${FOCUS}`;

const TAP_PX = 12;
/** How far the thumb goes for full gas. */
const STICK_PX = 58;
/** The last visit since the page loaded, so the next is never the same. */
let lastVisit: SeabedVisit | null = null;
/** Where the last ride came out, and (tests) where the next one must. */
let lastEnd: EndId | null = null;
let wantedEnd: EndId | null = null;

const newStage = (): UnplugStage => ({
  run: newRun(),
  yaw: 0,
  yawTo: 0,
  pitch: -0.12,
  pitchTo: -0.12,
  throws: [],
  kinds: [],
  thrown: 0,
  gone: 0,
  ride: null,
  steer: 0,
  stay: null,
  drive: null,
  wantsDrive: false,
  stick: { x: 0, y: 0 },
  isTurbo: false,
});

/**
 * Pull the plug (1.96): heave the plug out of the bottom of the ocean, watch
 * the sea and every ship go round and down, shove the one that gets stuck,
 * look for what was hiding on the sea bed, and turn on the tap. Its own
 * screen and its own 3D (one WebGL context at a time).
 */
export default function Unplug({
  ship,
  liveries,
  styles,
  found = NONE,
  onFound,
  drainBest = 0,
  drainEnds = NONE,
  onRode,
  isSoundOn,
  onSound,
  engine,
  onBack,
}: UnplugProps) {
  const star = starOf(ship);
  const fleet = useMemo(() => fleetOf(star), [star]);
  const name = useMemo(() => theName(star), [star]);
  const isReducedMotion = usePrefersReducedMotion();
  const { play, bath, roar, motor } = useUnplugSound(engine, isSoundOn);

  const stage = useRef<UnplugStage>(newStage());
  const [phase, setPhase] = useState<UnplugPhase>("ready");
  const [pulls, setPulls] = useState(0);
  const [visit, setVisit] = useState(() =>
    seabedVisit(Math.random(), found, lastVisit)
  );
  useEffect(() => {
    lastVisit = visit;
  }, [visit]);
  const [opened, setOpened] = useState<readonly string[]>([]);
  const [taken, setTaken] = useState<readonly string[]>([]);
  const [held, setHeld] = useState<string | null>(null);
  const [escaped, setEscaped] = useState(0);
  const [said, setSaid] = useState<string>(say.HELLO);
  /** Things gone down the hole, what is in our hand, and its picture. */
  const [ducks, setDucks] = useState(0);
  const [kind, setKind] = useState<ThrownKind>("duck");
  const [pictures, setPictures] = useState<Record<ThrownKind, string> | null>(
    null
  );
  const [left, setLeft] = useState<string | null>(null);
  /** Ducks grabbed on this ride, and how it ended. */
  const [grabbed, setGrabbed] = useState(0);
  const [rode, setRode] = useState<{
    ducks: number;
    isBest: boolean;
    end: EndId;
    /** Places seen so far, this one too. */
    seen: number;
  } | null>(null);
  /** What has been poked there, and if we are on the way home. */
  const [poked, setPoked] = useState<readonly string[]>([]);
  const [isFlushing, setFlushing] = useState(false);
  /** White, as we shoot out into the light: one more each time. */
  const [flash, setFlash] = useState(0);
  const [isDriving, setDriving] = useState(false);
  const [pearls, setPearls] = useState(0);
  /** The thumb stick: where the thumb went down, and where it is (px). */
  const [stick, setStick] = useState<{
    x: number;
    y: number;
    dx: number;
    dy: number;
  } | null>(null);
  const honks = useRef(0);
  const [isReady, setReady] = useState(false);
  const pickRef = useRef<((u: number, v: number) => string | null) | null>(
    null
  );
  const infoRef = useRef<(() => UnplugInfo) | null>(null);
  const mainRef = useRef<HTMLButtonElement>(null);

  const got = visit.finds.filter((id) => taken.includes(id)).length;
  const find = findOf(held);
  const ever = ALL_FINDS.filter(
    (f) => found.includes(f.id) || taken.includes(f.id)
  ).length;

  const hear = useCallback(
    (events: readonly UnplugEvent[]) => {
      for (const e of events) {
        switch (e) {
          case "heave":
            play("heave");
            setSaid(say.heaveWords(stage.current.run.heaves));
            break;
          case "pop":
            // As the plug comes out, not as the chain is pulled.
            window.setTimeout(() => play("pop"), 1150);
            break;
          case "whirl":
            setSaid(say.WHIRL_WORDS);
            break;
          case "stuck":
            play("stuck");
            setSaid(capital(say.stuckWords(name)));
            break;
          case "shove":
            play("shove");
            setSaid(say.shoveWords(stage.current.run.shoves));
            break;
          case "gulp":
            play("gulp");
            break;
          case "ride":
            stage.current.ride = newRide(Math.random());
            stage.current.steer = 0;
            stage.current.stay = null;
            setGrabbed(0);
            setPoked([]);
            setFlushing(false);
            setRode(null);
            play("zoom");
            setSaid(say.RIDE_WORDS);
            break;
          case "slurp":
            play("burp");
            setSaid(say.SLURP_WORDS);
            break;
          case "dry":
            setSaid(say.DRY_WORDS);
            break;
          case "plug":
            bath("clunk");
            setSaid(say.PLUG_WORDS);
            break;
          case "tap":
            bath("ding");
            setSaid(say.TAP_WORDS);
            break;
          case "splutter":
            play("splutter");
            setSaid(say.SPLUTTER_WORDS);
            break;
          case "ship":
            bath("pop");
            bath("toot");
            setSaid(say.shipOutWords(name));
            break;
          case "full":
            bath("fanfare");
            setLeft(leftWords(stage.current.kinds));
            break;
        }
      }
      setPhase(stage.current.run.phase);
      setPulls(
        stage.current.run.phase === "stuck"
          ? stage.current.run.shoves
          : stage.current.run.heaves
      );
    },
    [play, bath, name]
  );

  const hearRide = useCallback(
    (events: readonly RideEvent[]) => {
      const r = stage.current.ride;
      if (!r) return;
      for (const e of events) {
        if (e === "duck") play("grab", r.row - 1);
        else if (e === "gold") play("gold");
        else if (e === "splat") play("splat");
        else if (e === "soap" || e === "loop") play("zoom");
        else if (e === "out") {
          const end = wantedEnd ?? nextEnd(drainEnds, lastEnd, Math.random());
          wantedEnd = null;
          lastEnd = end;
          stage.current.stay = newStay(end);
          stage.current.steer = 0;
          play("out");
          onRode(r.ducks, end);
          setFlash((n) => n + 1);
          setRode({
            ducks: r.ducks,
            isBest: r.ducks > drainBest,
            end,
            seen: END_IDS.filter((id) => id === end || drainEnds.includes(id))
              .length,
          });
          setSaid(ENDS[end].hello);
        }
        if (say.RIDE_SAID[e] && !(e === "spin" && r.spins > 1))
          setSaid(say.RIDE_SAID[e]);
      }
      setGrabbed(r.ducks);
    },
    [play, onRode, drainBest, drainEnds]
  );
  const hearDrive = useCallback(
    (events: readonly DriveEvent[]) => {
      const d = stage.current.drive;
      if (!d) return;
      for (const e of events) {
        if (e === "pearl") {
          play("pearl", d.got.size - 1);
          setPearls(d.got.size);
        } else if (e === "jump") play("zoom");
        else if (e === "land") bath("clunk", 0.6);
        else if (e === "big" || e === "bump") play("crunch");
        else if (e === "hole") play("gulp");
        else if (e === "spat") {
          play("belch");
          play("zoom");
        } else if (e === "all" || e === "island") bath("fanfare");
        if (say.DRIVE_SAID[e]) setSaid(say.DRIVE_SAID[e]);
      }
    },
    [play, bath]
  );
  const drive = () => {
    stage.current.wantsDrive = true;
    stage.current.stick = { x: 0, y: 0 };
    stage.current.isTurbo = false;
    setPearls(0);
    setDriving(true);
    setSaid(say.DRIVE_WORDS);
    play("honk", 1);
  };
  const honk = () => {
    honks.current += 1 + Math.floor(Math.random() * 3);
    play("honk", honks.current);
  };
  const turboBy = useCallback(
    (isOn: number) => {
      if (isOn && !stage.current.isTurbo) play("zoom");
      stage.current.isTurbo = isOn !== 0;
    },
    [play]
  );
  const goRiding = useCallback(() => hear(ride(stage.current.run)), [hear]);
  const getOff = useCallback(() => {
    const s = stage.current;
    // What she grabbed comes out of the tap with her.
    if (s.run.rideFrom === "gulp") s.thrown += s.ride?.ducks ?? 0;
    rideOver(s.run);
    s.ride = null;
    s.stay = null;
    s.steer = 0;
    setRode(null);
    setSaid(s.run.phase === "ready" ? say.HELLO : "");
    setPhase(s.run.phase);
  }, []);
  /** To the light at the end of it, at once. */
  const skipRide = () => {
    const r = stage.current.ride;
    if (r && !r.isDone) r.s = Math.max(r.s, r.course.length - 30);
  };
  const hearStay = useCallback(
    (events: readonly StayEvent[]) => {
      const { stay } = stage.current;
      for (const e of events) {
        if (e === "land") play("bigsplash");
        else if (e === "home") {
          setFlash((n) => n + 1);
          getOff();
        } else if (stay) {
          END_SOUNDS[stay.id]({ play, bath });
          setSaid(ENDS[stay.id].all);
        }
      }
    },
    [play, bath, getOff]
  );
  const pokeAt = (id: string) => {
    const { stay } = stage.current;
    const line = stay && poke(stay, id);
    if (!line) return;
    setSaid(line);
    setPoked([...stay.poked.keys()]);
    POKE_SOUNDS[id]?.({ play, bath });
  };
  const isPoked = rode !== null && poked.length === ENDS[rode.end].pokes.length;
  const goHome = () => {
    const { stay } = stage.current;
    if (!stay || !flush(stay)) return;
    bath("flush");
    setFlushing(true);
    setSaid(say.FLUSH_WORDS);
  };
  const steerBy = useCallback((to: number) => {
    stage.current.steer = to;
  }, []);
  // Her engine, and the arrow keys to drive her with.
  useEffect(() => {
    if (!isDriving || phase !== "dry") return;
    const timer = window.setInterval(() => {
      const d = stage.current.drive;
      motor(
        !d || document.hidden || d.downT >= 0
          ? null
          : (Math.hypot(d.vx, d.vz) / TOP) * (d.isAir ? 1.25 : 1)
      );
    }, 90);
    const held = new Set<string>();
    const KEYS: Readonly<Record<string, string>> = {
      ArrowLeft: "left",
      a: "left",
      ArrowRight: "right",
      d: "right",
      ArrowUp: "up",
      w: "up",
      ArrowDown: "down",
      s: "down",
      Shift: "turbo",
    };
    const turn = (e: KeyboardEvent) => {
      const way = KEYS[e.key];
      if (!way) return;
      if (way !== "turbo") e.preventDefault();
      if (e.type === "keydown") held.add(way);
      else held.delete(way);
      const on = (w: string) => (held.has(w) ? 1 : 0);
      stage.current.stick = {
        x: on("right") - on("left"),
        y: on("down") - on("up"),
      };
      if (way === "turbo") turboBy(on("turbo"));
    };
    window.addEventListener("keydown", turn);
    window.addEventListener("keyup", turn);
    return () => {
      window.clearInterval(timer);
      motor(null);
      window.removeEventListener("keydown", turn);
      window.removeEventListener("keyup", turn);
    };
  }, [isDriving, phase, motor, turboBy]);
  // Left and right on a keyboard.
  useEffect(() => {
    if (phase !== "ride") return;
    const held = new Set<string>();
    const way = (e: KeyboardEvent) =>
      e.key === "ArrowLeft" || e.key === "a"
        ? "left"
        : e.key === "ArrowRight" || e.key === "d"
          ? "right"
          : null;
    const turn = (e: KeyboardEvent) => {
      const w = way(e);
      if (!w) return;
      e.preventDefault();
      if (e.type === "keydown") held.add(w);
      else held.delete(w);
      stage.current.steer =
        (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
    };
    window.addEventListener("keydown", turn);
    window.addEventListener("keyup", turn);
    return () => {
      window.removeEventListener("keydown", turn);
      window.removeEventListener("keyup", turn);
    };
  }, [phase]);

  // The water's roar follows the whirlpool and the tap.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const { run } = stage.current;
      if (document.hidden) return roar(0);
      const isTap =
        run.phase === "fill" && run.t > 2.3 && (run.t < 7.5 || run.t > 9.5);
      if (run.phase === "ride") {
        const { stay } = stage.current;
        if (stay) return roar(stay.flushAt === null ? 0.05 : 0.6);
        const v = stage.current.ride?.v ?? 0;
        return roar(Math.min(1, v / 150));
      }
      roar(isTap ? 0.7 : run.phase === "stuck" ? 0.15 : run.whirl);
    }, 150);
    return () => window.clearInterval(timer);
  }, [roar]);
  // Words said on the sea bed get out of the way of the view.
  useEffect(() => {
    if ((phase !== "dry" && phase !== "ride") || !said) return;
    const timer = window.setTimeout(
      () => setSaid(""),
      phase === "ride" ? (rode ? 5200 : 2600) : 6500
    );
    return () => window.clearTimeout(timer);
  }, [phase, said, rode]);
  // There she goes.
  useEffect(() => {
    if (phase !== "drain") return;
    const timer = window.setTimeout(() => setSaid(say.goingWords(name)), 13500);
    return () => window.clearTimeout(timer);
  }, [phase, name]);

  useEffect(() => {
    // Less motion: the ride is there to choose, never a surprise.
    if (isReducedMotion) stage.current.run.hasRidden = true;
  }, [isReducedMotion]);

  const pull = useCallback(() => hear(heave(stage.current.run)), [hear]);
  const push = useCallback(() => hear(shove(stage.current.run)), [hear]);
  const throwIn = (u: number, v: number, what = kind) => {
    stage.current.throws.push([u, v, what]);
    THROW_SOUNDS[what]({ play, bath });
  };
  const throwOne = (what: ThrownKind) => {
    setKind(what);
    throwIn(...somewhere(), what);
  };

  const pick = (id: string) => {
    if (held || taken.includes(id) || stage.current.run.phase !== "dry") return;
    const isStop = !isHeap(id) && (id !== "octopus" || escaped >= ESCAPES);
    if (isDriving && isStop) {
      // Hands off, to look at it.
      stage.current.stick = { x: 0, y: 0 };
    }
    const thing = visit.things.find((t) => t.id === id);
    if (!thing) return;
    if (id === "octopus" && escaped < ESCAPES) {
      play("scuttle");
      setSaid(say.escapeWords(escaped + 1));
      const to = visit.escapes[escaped];
      setEscaped(escaped + 1);
      // Turn after it, so it is a chase and not a guess.
      lookTo(to.angle + (escaped ? 0.5 : -0.35));
      return;
    }
    const isCovered =
      (thing.cover === "weed" || thing.cover === "mud") && !opened.includes(id);
    if (isCovered) {
      setOpened([...opened, id]);
      bath("squirt");
      if (isHeap(id)) {
        setTaken([...taken, id]);
        const n = Number(id.slice(5)) % say.HEAP_WORDS.length;
        setSaid(say.HEAP_WORDS[n]);
        return;
      }
    }
    setTaken([...taken, id]);
    setHeld(id);
    setSaid("");
    if (id === "whale") play("song");
    else bath(FIND_SOUNDS[id] ?? "treasure");
    onFound(id);
  };
  const putBack = () => {
    // Facing the way we were, at what we found.
    setHeld(null);
    if (got >= visit.finds.length) {
      bath("fanfare");
      setSaid("You found everything! Now, about all that missing water…");
    }
  };
  const lookTo = (angle: number) => {
    const s = stage.current;
    const d = (angle - s.yawTo) % (Math.PI * 2);
    s.yawTo +=
      d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d;
  };
  const fill = () => {
    setHeld(null);
    setDriving(false);
    setStick(null);
    hear(refill(stage.current.run));
  };
  const again = () => {
    const s = stage.current;
    s.run = { ...newRun(), hasRidden: isReducedMotion };
    s.thrown = 0;
    s.kinds = [];
    s.gone = 0;
    setDucks(0);
    setVisit(seabedVisit(Math.random(), [...found, ...taken], visit));
    setOpened([]);
    setTaken([]);
    setEscaped(0);
    setSaid(say.HELLO);
    setPulls(0);
    setPhase("ready");
  };

  useEffect(() => {
    if (
      isReady &&
      (held || phase === "full" || phase === "stuck" || phase === "ready")
    )
      mainRef.current?.focus({ preventScroll: true });
  }, [held, phase, isReady]);

  useEffect(() =>
    createTestHooks<ShipwreckUnplugHooks>("__shipwreckUnplug", {
      info: () => {
        const i = infoRef.current?.();
        const { run } = stage.current;
        return {
          isReady: i?.ready ?? false,
          calls: i?.calls ?? 0,
          triangles: i?.triangles ?? 0,
          phase: run.phase,
          level: run.level,
          found: got,
          held,
          thrown: stage.current.thrown,
          gone: stage.current.gone,
          things: visit.things.map((t) => ({
            id: t.id,
            cover: t.cover,
            angle: t.angle,
          })),
          finds: visit.finds,
          ride: stage.current.ride && {
            s: stage.current.ride.s,
            ducks: stage.current.ride.ducks,
            isDone: stage.current.ride.isDone,
          },
          stay: stage.current.stay && {
            id: stage.current.stay.id,
            t: stage.current.stay.t,
            poked: [...stage.current.stay.poked.keys()],
            isAll: stage.current.stay.allAt !== null,
            spots: Object.fromEntries(
              ENDS[stage.current.stay.id].pokes.map((p) => [
                p.id,
                infoRef.current?.().endSpotOf(p.id) ?? null,
              ])
            ),
          },
          drive: stage.current.drive && {
            x: stage.current.drive.x,
            y: stage.current.drive.y,
            z: stage.current.drive.z,
            pearls: stage.current.drive.got.size,
          },
        };
      },
      spot: (id) => infoRef.current?.().spotOf(id) ?? null,
      skip: (seconds) => {
        for (let s = 0; s < seconds; s += 1 / 30) {
          const r = stage.current.ride;
          const { stay } = stage.current;
          if (stay) hearStay(stepStay(stay, 1 / 30));
          else if (r && stage.current.run.phase === "ride")
            hearRide(stepRide(r, 1 / 30, stage.current.steer));
          else hear(step(stage.current.run, 1 / 30));
        }
      },
      look: (angle, pitch) => {
        lookTo(angle);
        stage.current.yaw = stage.current.yawTo;
        if (pitch !== undefined)
          stage.current.pitch = stage.current.pitchTo = pitch;
      },
      pick,
      end: (id) => {
        wantedEnd = END_IDS.find((e) => e === id) ?? null;
      },
      drive: (x, y, isTurbo) => {
        stage.current.stick = { x, y };
        stage.current.isTurbo = !!isTurbo;
      },
      put: (x, z, yaw) => {
        const d = stage.current.drive;
        if (d) Object.assign(d, { x, z, yaw, vx: 0, vz: 0 });
        stage.current.yaw = stage.current.yawTo = yaw;
      },
    })
  );

  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    yaw: number;
    pitch: number;
    px: number;
  } | null>(null);
  const placeOf = (e: ReactPointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return [
      (e.clientX - box.left) / box.width,
      (e.clientY - box.top) / box.height,
    ] as const;
  };
  /** She goes towards the finger. */
  const steerTo = (e: ReactPointerEvent<HTMLDivElement>) => {
    const x = (placeOf(e)[0] - 0.5) / 0.3;
    stage.current.steer = Math.max(-1, Math.min(1, x));
  };
  const letGo = () => {
    stage.current.steer = 0;
    stage.current.stick = { x: 0, y: 0 };
    setStick(null);
  };
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current || !isReady) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (phase === "ride" && !rode) steerTo(e);
    if (isDriving && phase === "dry" && !held) {
      const box = e.currentTarget.getBoundingClientRect();
      setStick({
        x: e.clientX - box.left,
        y: e.clientY - box.top,
        dx: 0,
        dy: 0,
      });
    }
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: stage.current.yawTo,
      pitch: stage.current.pitchTo,
      px: 0,
    };
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (phase === "ride") return rode ? undefined : steerTo(e);
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.px = Math.max(d.px, Math.hypot(dx, dy));
    if (isDriving && phase === "dry") {
      // The stick follows a thumb that wanders off.
      const far = Math.max(STICK_PX, Math.hypot(dx, dy));
      const k = held ? 0 : 1 / far;
      stage.current.stick = { x: dx * k, y: dy * k };
      setStick(
        (s) => s && { ...s, dx: dx * k * STICK_PX, dy: dy * k * STICK_PX }
      );
      return;
    }
    if (d.px <= TAP_PX || phase !== "dry" || held) return;
    const k = 1.25 / Math.max(420, e.currentTarget.clientHeight);
    stage.current.yawTo = d.yaw - dx * k;
    stage.current.pitchTo = Math.max(-1.15, Math.min(0.45, d.pitch + dy * k));
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    letGo();
    // A pull on the chain, or a tap: either way, heave.
    if (phase === "ready") pull();
    else if (phase === "stuck") push();
    else if (d.px > TAP_PX || held) return;
    else if (phase === "drain") throwIn(...placeOf(e));
    else if (phase === "ride") {
      const id = rode && pickRef.current?.(...placeOf(e));
      if (id) pokeAt(id);
    } else if (phase === "dry") {
      const id = pickRef.current?.(...placeOf(e));
      if (id) pick(id);
    }
  };

  return (
    <div
      data-testid="shipwreck-unplug"
      data-phase={phase}
      className="absolute inset-0 select-none overflow-hidden bg-[#8fc0d6] dark:bg-[#8fc0d6]"
    >
      <div
        className="absolute inset-0 touch-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = null;
          letGo();
        }}
      >
        <ShipwreckErrorBoundary>
          <UnplugScene
            stage={stage}
            star={star}
            fleet={fleet}
            liveries={liveries}
            styles={styles}
            visit={visit}
            opened={opened}
            taken={taken}
            held={held}
            escaped={escaped}
            isReducedMotion={isReducedMotion}
            onEvents={hear}
            onRide={hearRide}
            onStay={hearStay}
            onDrive={hearDrive}
            onReach={pick}
            onDuckGone={() => {
              setDucks(stage.current.gone);
              bath("glug", 1.3);
            }}
            onBurp={(what) => {
              play("belch");
              setSaid(BURPED[what]);
            }}
            onPictures={setPictures}
            onSplash={() => play("bigsplash")}
            pickRef={pickRef}
            infoRef={infoRef}
            onReady={() => setReady(true)}
          />
        </ShipwreckErrorBoundary>
      </div>
      {flash > 0 && (
        <div
          key={flash}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-[shipwreck-unplug-out_900ms_ease-out_both] bg-white dark:bg-white"
        />
      )}
      {!isReady && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <p className={`${CARD} px-7 py-4 text-2xl font-bold`}>
            Looking for the plug…
          </p>
        </div>
      )}

      {stick && !held && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 size-0"
          ref={(el) => {
            el?.style.setProperty(
              "transform",
              `translate(${stick.x}px, ${stick.y}px)`
            );
          }}
        >
          <span className="absolute -left-16 -top-16 size-32 rounded-full border-4 border-white/70 bg-slate-900/20 dark:border-white/70 dark:bg-slate-900/20" />
          <span
            className="absolute -left-8 -top-8 size-16 rounded-full bg-white/90 shadow-lg dark:bg-white/90"
            ref={(el) => {
              el?.style.setProperty(
                "transform",
                `translate(${stick.dx}px, ${stick.dy}px)`
              );
            }}
          />
        </div>
      )}

      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <button
          type="button"
          aria-label="Back to the ships"
          data-testid="shipwreck-unplug-back"
          onClick={onBack}
          className={ROUND}
        >
          <Icon name="back" className="size-7" />
        </button>
        <div className="flex min-w-0 flex-col items-center gap-2">
          {phase === "dry" && (
            <p
              data-testid="shipwreck-unplug-count"
              className={`${CARD} px-5 py-2 text-center text-lg font-extrabold tabular-nums leading-tight sm:text-2xl`}
            >
              {got} of {visit.finds.length} found
              {isDriving && (
                <span className="ml-3 whitespace-nowrap text-rose-700 dark:text-rose-300">
                  {pearls} of {PEARLS} pearls
                </span>
              )}
            </p>
          )}
          {(phase === "drain" || phase === "stuck" || phase === "gulp") &&
            ducks > 0 && (
              <p
                data-testid="shipwreck-unplug-ducks"
                className={`${CARD} px-5 py-2 text-center text-base font-extrabold tabular-nums leading-tight sm:text-xl`}
              >
                {ducks} {ducks === 1 ? "thing" : "things"} down the hole
              </p>
            )}
          {phase === "ride" && rode && (
            <p
              data-testid="shipwreck-unplug-rode"
              className={`${CARD} flex items-center gap-2 px-5 py-1.5 text-base font-extrabold tabular-nums leading-tight sm:text-xl`}
            >
              <Icon name="duck" className="size-6 sm:size-7" />
              {rode.ducks}
              <span className="sr-only">ducks</span>
              {rode.isBest && (
                <span className="text-rose-700 dark:text-rose-300">
                  Best ever!
                </span>
              )}
              <span className="border-l-2 border-slate-300 pl-2 text-sky-700 dark:border-slate-600 dark:text-sky-300">
                {rode.seen === END_IDS.length
                  ? "All 4 found!"
                  : `Place ${rode.seen} of ${END_IDS.length}`}
              </span>
            </p>
          )}
          {phase === "ride" && !rode && (
            <p
              data-testid="shipwreck-unplug-grabbed"
              className={`${CARD} flex items-center gap-2 px-5 py-2 text-2xl font-extrabold tabular-nums leading-tight sm:text-3xl`}
            >
              <Icon name="duck" className="size-7 sm:size-8" />
              {grabbed}
              <span className="sr-only">ducks</span>
            </p>
          )}
          <p
            aria-live="polite"
            data-testid="shipwreck-unplug-words"
            className={`max-w-xl text-balance text-center text-lg font-bold leading-snug sm:text-2xl short:text-base ${
              said && isReady && phase !== "full" ? `${CARD} px-5 py-2.5` : ""
            }`}
          >
            {isReady && phase !== "full" ? said : ""}
          </p>
        </div>
        <button
          type="button"
          aria-label={isSoundOn ? "Turn sound off" : "Turn sound on"}
          data-testid="shipwreck-unplug-sound"
          onClick={onSound}
          className={ROUND}
        >
          <Icon name={isSoundOn ? "sound" : "mute"} className="size-7" />
        </button>
      </div>

      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center gap-3 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        {isReady && (phase === "ready" || phase === "stuck") && (
          <div className="flex flex-col items-center gap-3 short:gap-1.5">
            <Pips
              n={pulls}
              of={phase === "ready" ? HEAVES : SHOVES}
              label={phase === "ready" ? "Pulls" : "Shoves"}
            />
            <button
              ref={mainRef}
              type="button"
              data-testid={
                phase === "ready"
                  ? "shipwreck-unplug-heave"
                  : "shipwreck-unplug-shove"
              }
              onClick={phase === "ready" ? pull : push}
              className={BIG}
            >
              {phase === "ready" ? "HEAVE!" : "SHOVE!"}
            </button>
            {phase === "ready" && (
              <p
                className={`${CARD} px-4 py-1.5 text-center text-sm font-semibold sm:text-base`}
              >
                {star !== ship &&
                  `${capital(say.restingWords(theName(ship), name))} `}
                {say.SAFE_WORDS}
              </p>
            )}
            {phase === "ready" && drainBest > 0 && (
              <button
                type="button"
                data-testid="shipwreck-unplug-ride"
                onClick={goRiding}
                className={`${OTHER} shadow-lg short:min-h-11`}
              >
                Just ride the drain!
              </button>
            )}
          </div>
        )}
        {phase === "drain" && isReady && (
          <div
            role="group"
            aria-label="Throw something in"
            className={`${CARD} pointer-events-auto grid grid-cols-4 gap-1.5 p-2 sm:grid-cols-8 sm:gap-2 short:grid-cols-8 short:gap-1 short:p-1.5`}
          >
            {THROWN_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                aria-label={`Throw in a ${THROWN_NAMES[k]}`}
                aria-pressed={kind === k}
                data-testid={`shipwreck-unplug-${k}`}
                onClick={() => throwOne(k)}
                className={`grid size-16 touch-manipulation place-items-center rounded-2xl border-4 active:scale-90 sm:size-18 short:size-13 ${
                  kind === k
                    ? "border-orange-500 bg-sky-200 dark:border-orange-400 dark:bg-sky-800"
                    : "border-transparent bg-sky-100 dark:bg-slate-700"
                } ${FOCUS}`}
              >
                {pictures?.[k] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- drawn here, a data URL
                  <img
                    src={pictures[k]}
                    alt=""
                    draggable={false}
                    className="pointer-events-none size-full object-contain"
                  />
                ) : (
                  <span className="text-xs font-bold">{THROWN_NAMES[k]}</span>
                )}
              </button>
            ))}
          </div>
        )}
        {phase === "ride" && !rode && (
          <>
            <Hold label="Steer left" way={-1} onSteer={steerBy} />
            <button
              type="button"
              data-testid="shipwreck-unplug-skip"
              onClick={skipRide}
              className={`${OTHER} mx-auto shadow-lg`}
            >
              Skip to the end
            </button>
            <Hold label="Steer right" way={1} onSteer={steerBy} />
          </>
        )}
        {phase === "ride" && rode && !isFlushing && (
          <div className="flex flex-col items-center gap-3 short:flex-row">
            <div
              className={`${CARD} flex items-center gap-3 px-4 py-1.5 text-base font-bold sm:text-lg`}
            >
              {isPoked ? "You tapped everything!" : "Tap everything!"}
              <Pips
                n={poked.length}
                of={ENDS[rode.end].pokes.length}
                label="Things tapped"
              />
            </div>
            {/* For a keyboard: a finger pokes the things themselves. */}
            <div className="sr-only">
              {ENDS[rode.end].pokes.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`shipwreck-unplug-poke-${p.id}`}
                  onClick={() => pokeAt(p.id)}
                >
                  Poke the {p.name}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-testid="shipwreck-unplug-ride-on"
                onClick={goHome}
                className={isPoked ? BIG : `${MAIN} shadow-lg`}
              >
                FLUSH!
              </button>
              <button
                type="button"
                data-testid="shipwreck-unplug-ride-again"
                onClick={() => {
                  // Back to the top, and down a new pipe.
                  rideOver(stage.current.run);
                  goRiding();
                }}
                className={`${OTHER} shadow-lg`}
              >
                Ride again!
              </button>
            </div>
          </div>
        )}
        {phase === "dry" && !held && isDriving && (
          <>
            <button
              type="button"
              data-testid="shipwreck-unplug-honk"
              onPointerDown={honk}
              onClick={(e) => {
                // A keyboard's press: a finger honked on the way down.
                if (e.detail === 0) honk();
              }}
              className={`${ROUND} size-20 text-base font-black sm:size-24 sm:text-lg short:size-16`}
            >
              HONK
            </button>
            <button
              type="button"
              data-testid="shipwreck-unplug-fill"
              onClick={fill}
              className={`${got >= visit.finds.length ? MAIN : OTHER} mx-auto shadow-lg`}
            >
              Put the plug back
            </button>
            <Hold label="Turbo" way={1} onSteer={turboBy} word="TURBO" />
          </>
        )}
        {phase === "dry" && !held && !isDriving && (
          <>
            <button
              type="button"
              aria-label="Look left"
              data-testid="shipwreck-unplug-left"
              onClick={() => {
                stage.current.yawTo -= 0.7;
              }}
              className={`${ROUND} mr-auto`}
            >
              <Icon name="back" className="size-7" />
            </button>
            <div className="mr-auto flex flex-col items-center gap-3 short:flex-row">
              <button
                type="button"
                data-testid="shipwreck-unplug-drive"
                onClick={drive}
                className={BIG}
              >
                DRIVE!
              </button>
              <button
                type="button"
                data-testid="shipwreck-unplug-fill"
                onClick={fill}
                className={`${got >= visit.finds.length ? MAIN : OTHER} shadow-lg`}
              >
                Put the plug back
              </button>
            </div>
            <button
              type="button"
              aria-label="Look right"
              data-testid="shipwreck-unplug-right"
              onClick={() => {
                stage.current.yawTo += 0.7;
              }}
              className={ROUND}
            >
              <Icon name="back" className="size-7 rotate-180" />
            </button>
          </>
        )}
        {find && (
          <div
            role="dialog"
            aria-label={find.name}
            data-testid="shipwreck-unplug-find"
            className={`${CARD} pointer-events-auto flex w-full max-w-xl flex-col items-center gap-2 p-4 text-center sm:p-5 short:max-w-3xl short:gap-1 short:p-2.5`}
          >
            <h2 className="text-2xl font-extrabold sm:text-3xl short:text-xl">
              {find.name}
            </h2>
            <p className="text-lg font-semibold sm:text-xl short:text-base">
              {find.line}
            </p>
            <p className="text-base leading-snug sm:text-lg short:text-sm">
              {find.isPretend && (
                <span className="mr-1.5 rounded-full bg-amber-300 px-2 py-0.5 text-sm font-bold text-slate-950">
                  Just pretend
                </span>
              )}
              {find.fact}
            </p>
            <button
              ref={mainRef}
              type="button"
              data-testid="shipwreck-unplug-next"
              onClick={putBack}
              className={`${MAIN} mt-1`}
            >
              {got >= visit.finds.length ? "Found them all!" : "Keep looking!"}
            </button>
          </div>
        )}
        {phase === "full" && (
          <div
            role="dialog"
            aria-label={say.DONE_TITLE}
            data-testid="shipwreck-unplug-done"
            className={`${CARD} pointer-events-auto flex w-full max-w-xl flex-col items-center gap-2 p-5 text-center short:max-w-3xl short:gap-1 short:p-3`}
          >
            <h2 className="text-2xl font-extrabold sm:text-3xl short:text-xl">
              {say.DONE_TITLE}
            </h2>
            <p className="text-lg font-semibold leading-snug short:text-base">
              {say.doneWords(name)} {left}
            </p>
            <p className="text-base font-bold text-sky-700 dark:text-sky-300">
              You&apos;ve found {ever} of {ALL_FINDS.length} things on the
              bottom of the sea.
            </p>
            <p className="text-base leading-snug short:text-sm">
              {say.TRUE_WORDS}
            </p>
            <div className="mt-1 flex flex-wrap justify-center gap-3">
              <button
                ref={mainRef}
                type="button"
                data-testid="shipwreck-unplug-again"
                onClick={again}
                className={MAIN}
              >
                Pull it again!
              </button>
              <button
                type="button"
                data-testid="shipwreck-unplug-ride"
                onClick={goRiding}
                className={OTHER}
              >
                Ride the drain!
              </button>
              <button type="button" onClick={onBack} className={OTHER}>
                Back to the ships
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Held down, she turns that way. */
function Hold({
  label,
  way,
  onSteer,
  word,
}: {
  label: string;
  way: 1 | -1;
  onSteer: (to: number) => void;
  /** Written on it, in place of the arrow. */
  word?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-testid={
        word
          ? "shipwreck-unplug-turbo"
          : `shipwreck-unplug-steer-${way > 0 ? "right" : "left"}`
      }
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onSteer(way);
      }}
      onPointerUp={() => onSteer(0)}
      onPointerCancel={() => onSteer(0)}
      onLostPointerCapture={() => onSteer(0)}
      onContextMenu={(e) => e.preventDefault()}
      className={`${word ? GO : ROUND} size-20 touch-none sm:size-24 short:size-16`}
    >
      {word ?? (
        <Icon
          name="back"
          className={`size-10 ${way > 0 ? "rotate-180" : ""}`}
        />
      )}
    </button>
  );
}

function Pips({ n, of, label }: { n: number; of: number; label: string }) {
  return (
    <div
      role="img"
      aria-label={`${label}: ${n} of ${of}`}
      className="flex gap-2"
    >
      {Array.from({ length: of }, (_, i) => (
        <span
          key={i}
          className={`size-4 rounded-full border-2 border-white shadow sm:size-5 short:size-3 ${
            i < n
              ? "bg-orange-500 dark:bg-orange-500"
              : "bg-slate-900/40 dark:bg-slate-900/40"
          }`}
        />
      ))}
    </div>
  );
}

const theName = (id: ShipId) => {
  const short = shortNameOf(getShip(id));
  return /^(the|a) /i.test(short) ? short : `the ${short}`;
};
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** What a thing says when it is found (missing: a chime). */
const FIND_SOUNDS: Readonly<
  Record<string, Parameters<ReturnType<typeof useUnplugSound>["bath"]>[0]>
> = {
  "golden-duck": "fanfare",
  submarine: "ding",
  soap: "squeak",
  sock: "squirt",
  clam: "pop",
  smoker: "hiss",
  crab: "tock",
  anchor: "clunk",
};

type Sounds = Pick<ReturnType<typeof useUnplugSound>, "play" | "bath">;
/** What a thing says as it is thrown. */
const THROW_SOUNDS: Readonly<Record<ThrownKind, (s: Sounds) => void>> = {
  duck: ({ bath }) => bath("squeak", 0.8),
  piano: ({ play }) => play("chord"),
  toilet: ({ bath }) => bath("flush", 0.8),
  dino: ({ play }) => play("roar"),
  cow: ({ play }) => play("moo"),
  pizza: ({ play }) => play("splat"),
  sofa: ({ play }) => play("fwump"),
  ball: ({ play }) => play("boing"),
};

/** Somewhere on the sea, for a thing picked with its button. */
const somewhere = (): [number, number] => [
  0.18 + 0.64 * Math.random(),
  0.4 + 0.3 * Math.random(),
];

/** What a thing at the end of the drain says when it is poked. */
const POKE_SOUNDS: Readonly<Record<string, (s: Sounds) => void>> = {
  cat: ({ bath }) => bath("meow"),
  roll: ({ bath }) => bath("whirr"),
  lid: ({ bath }) => window.setTimeout(() => bath("crash"), 480),
  plunger: ({ play }) => play("schloop"),
  toes: ({ play }) => play("giggle"),
  duck: ({ bath }) => bath("squeak"),
  soap: ({ play }) => play("zoom"),
  tap: ({ play }) => play("bigsplash"),
  diver: ({ play }) => {
    play("boing");
    window.setTimeout(() => play("bigsplash"), 1550);
  },
  floaty: ({ play }) => play("moo"),
  tan: ({ play }) => play("blip"),
  earth: ({ play }) => play("splutter"),
  king: ({ play }) => play("giant"),
  socks: ({ play }) => play("boing"),
  dino: ({ play }) => play("chord"),
  pile: ({ bath }) => bath("crash"),
};
/** The big moment, once everything has been poked. */
const END_SOUNDS: Readonly<Record<EndId, (s: Sounds) => void>> = {
  loo: ({ play }) => play("belch"),
  bath: ({ play }) => play("giant"),
  moon: ({ play }) => play("ufo"),
  lost: ({ play }) => play("party"),
};
