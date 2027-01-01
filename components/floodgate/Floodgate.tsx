"use client";

import { useEffect, useRef, useState } from "react";
import CloudInvite from "@/components/account/CloudInvite";
import { useCloudSave } from "@/components/account/useAccount";
import GameShell from "@/components/game-kit/GameShell";
import GameMenuButton from "@/components/game-kit/menu/GameMenuButton";
import { useGameServiceWorker } from "@/components/game-kit/useGameServiceWorker";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import {
  trackAwake,
  trackDare,
  trackFind,
  trackGoal,
  trackOpen,
  trackYear,
} from "@/lib/floodgate/analytics";
import { FLOODGATE_CLOUD } from "@/lib/floodgate/cloudSave";
import { DARE_IDS, nextDare, valleyOf } from "@/lib/floodgate/dareIds";
import { DARES } from "@/lib/floodgate/dares";
import {
  forgetAllLand,
  forgetLand,
  loadLand,
  saveLand,
} from "@/lib/floodgate/land";
import {
  addFind,
  goalsIn,
  grantWish,
  finishTown,
  openFirst,
  type Progress,
  wakeGoal,
  wonDare,
} from "@/lib/floodgate/progress";
import { folkOf, rankOf, townHad } from "@/lib/floodgate/town";
import { TOWNS } from "@/lib/floodgate/towns";
import {
  TOOLS,
  VALLEY_IDS,
  type DareId,
  type Gate,
  type Goal,
  type Drops,
  type Session,
  type SessionEvent,
  type ValleyId,
} from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { yearsHad } from "@/lib/floodgate/session";
import {
  forgetYears,
  keepYears,
  readYears,
  yearsLand,
} from "@/lib/floodgate/years/keep";
import { nameOf } from "@/lib/floodgate/years/land";
import { newHad, type YearsHad } from "@/lib/floodgate/years/run";
import { nextSeed } from "@/lib/floodgate/years/seeds";
import { FLOODGATE_VERSION } from "@/lib/floodgate/version";
import { ALL_CLIPS } from "@/lib/floodgate/voice/clips";
import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { createEar } from "./audio/ear";
import { useCaption, useFloodSound } from "./audio/useFloodSound";
import { floodDisplay, floodText } from "./fonts";
import { FLOODGATE_MENU } from "./menuLook";
import { captions, isFirst, memory, told } from "./options";
import {
  readProgress,
  reloadProgress,
  startOver,
  useProgress,
  writeProgress,
} from "./progressStore";
import DaresSheet from "./ui/DaresSheet";
import Finds from "./ui/Finds";
import { AwakeBar, EndBar } from "./ui/hud/Ends";
import type { Frames, Taps } from "./ui/hud/frames";
import { DISPLAY } from "./ui/hud/kit";
import BigTitle from "./ui/hud/BigTitle";
import { nowIsA } from "./ui/hud/names";
import { FLOODS } from "./ui/hud/yearWords";
import NewsLine from "./ui/hud/NewsLine";
import type { Pin } from "./ui/hud/Pins";
import Places from "./ui/hud/Places";
import { pinsOf, wishPin, yearPins } from "./ui/hud/pinsOf";
import PlayHud from "./ui/hud/PlayHud";
import Words from "./ui/hud/Words";
import YearsBar from "./ui/hud/YearsBar";
import YearsSheet from "./ui/YearsSheet";
import { ALL_PICTURES } from "./ui/pictures";
import Settings from "./ui/Settings";
import Title from "./ui/Title";
import type { Way } from "./ui/useSwipe";
import ValleySheet from "./ui/ValleySheet";
import {
  moodOf,
  isAllAwake,
  valleyAfter,
  viewOf,
  type Screen,
  type View,
} from "./ui/views";
import type { Engine } from "./engine/Engine";
import { useEngine } from "./useEngine";
import { useHand } from "./useHand";
import { useLatestKey } from "./useLatestKey";
import { useNotices, type TownGain } from "./useNotices";
import { useTestHooks } from "./useTestHooks";

/** What the town has of it, if anything: more folk, perhaps a milestone. */
function gainOf(was: Progress, now: Progress, id: ValleyId) {
  const before = folkOf(townHad(was, id));
  const after = folkOf(townHad(now, id));
  if (after <= before) return {};
  const rank = rankOf(after);
  const town: TownGain = {
    name: VALLEYS[id].name,
    more: after - before,
    rank: rank > rankOf(before) ? rank : null,
  };
  return { town };
}

const BRIDGE_SAID = "Drag the bridge across the river";
/** So many times as fast, when it is hurried on. */
const FAST = 3;

/** Under the town's name on the title. */
const lineOf = ({ year, grown }: YearsHad): string =>
  year === 1 && grown.length === 0
    ? "Six years. Six floods."
    : `Year ${year} of 6. Keep them dry.`;

type Page = "menu" | "dares" | "valley" | "finds";

const OFFLINE = [...ALL_PICTURES, ...ALL_CLIPS];
/** The land is kept this often while something is going on. */
const KEEP_MS = 20_000;

/**
 * Floodgate's root. One canvas stays up the whole time with a real valley in
 * it; everything to read or press is ordinary HTML over it.
 */
export default function Floodgate() {
  const progress = useProgress();
  const isCalm = usePrefersReducedMotion();
  const hasCaptions = captions.useValue();
  const wasTold = told.useValue();
  /** Which way the handle goes, until it has been pulled here once. */
  const hintFor: Record<Exclude<Screen, "title">, string | null> = {
    play: wasTold.includes("gate") ? null : "Pull it down",
    years: wasTold.includes("years") ? null : "Pull when you're ready",
    dare: null,
  };
  const a = useFloodSound();
  const [ear] = useState(() => createEar(a, memory));

  const [screen, setScreen] = useState<Screen>("title");
  const [page, setPage] = useState<Page | null>(null);
  const [valley, setValley] = useState<ValleyId>("creek");
  /** The town of the flood years; the title shows it, or one of the four. */
  const [town, setTown] = useState<YearsHad | null>(null);
  const [isTownFace, setIsTownFace] = useState(true);
  /** Which of the three places is being looked at, and time runs faster. */
  const [place, setPlace] = useState<number | null>(null);
  const [isFast, setIsFast] = useState(false);
  /** What the curtain says; null: it is up. */
  const [curtain, setCurtain] = useState<string | null>("");
  const [gate, setGate] = useState<Gate>(0);
  const [view, setView] = useState<View | null>(null);
  const [pins, setPins] = useState<readonly Pin[]>([]);
  const [dare, setDare] = useState<DareId | null>(null);
  const words = useCaption() ?? "";

  const canvas = useRef<HTMLCanvasElement>(null);
  const [frames] = useState<Frames>(() => new Set());
  const [taps] = useState<Taps>(() => new Set());
  /** The land differs from what is kept, and when it was last looked at. */
  const isChanged = useRef(false);
  const keptAt = useRef(0);
  const lookedAt = useRef<string | null>(null);
  const curtainTimer = useRef(0);
  const notices = useNotices();
  const hand = useHand(ear);
  const [isHidden, setIsHidden] = useState(false);
  /** Behind the dares the valley goes on: a swipe there changes it. */
  const isPaused = (page !== null && page !== "dares") || isHidden;
  const { engine, state } = useEngine({
    canvas,
    onEvents: (events, s) => onEvents(events, s),
    onBeat: (s) => onBeat(s),
    onBridge: () => notices.say(BRIDGE_SAID),
    frames,
    taps,
    onReady: () => {
      layYears("title");
      setCurtain(null);
    },
    tool: hand.tool,
    toy: hand.toy,
    isLooking: hand.isLooking,
    // The title is a picture.
    isDepths: hand.isDepths && screen !== "title",
    isCalm,
    isPaused,
    isShow: screen === "title",
  });
  const isReady = state === "ready";

  const keepTown = (s: Session, isDawn: boolean) => {
    const had = yearsHad(s);
    if (!had) return;
    isChanged.current = false;
    keepYears(had, s.field, isDawn);
    setTown(had);
  };
  const keepLand = () => {
    const s = engine.current?.session;
    keptAt.current = performance.now();
    if (!isChanged.current || !s) return;
    // A flood and what it did aren't kept: only what was built before it.
    if (screen === "years" && s.years?.stage === "build") keepTown(s, false);
    if (screen !== "play") return;
    isChanged.current = false;
    saveLand(s.valley.id, s.field);
  };

  const { isUpdateReady, update } = useGameUpdate("floodgate", {
    saveNow: keepLand,
    version: FLOODGATE_VERSION,
    serviceWorker: true,
  });
  useGameServiceWorker("floodgate", { extraUrls: OFFLINE });
  useCloudSave(FLOODGATE_CLOUD, {
    reload: reloadProgress,
    isPlaying: screen !== "title",
  });

  // ---- What the valley says

  const onEvents = (events: readonly SessionEvent[], s: Session) => {
    // On the title the river is only for show: nothing in it counts.
    if (screen === "title") return;
    const { id } = s.valley;
    for (const e of events) {
      ear.hear(e, s, hand.tool);
      switch (e.kind) {
        case "dug":
        case "piled":
        case "boom":
          isChanged.current = true;
          break;
        case "goal":
          notices.tell({ kind: "goal", goal: e.goal });
          // The flood years' own: nothing of the four valleys wakes.
          if (s.years) break;
          writeProgress(wakeGoal(readProgress(), id, e.goal.id));
          trackGoal(id, s.goals.filter((g) => g.isDone).length);
          break;
        case "awake":
          trackAwake(id);
          notices.offerNext();
          break;
        case "bridge-put":
          isChanged.current = true;
          break;
        case "find":
          writeProgress(addFind(readProgress(), e.find.id));
          trackFind(e.find.id);
          notices.tell({ kind: "find", id: e.find.id });
          break;
        case "grew":
          notices.grew({ brings: e.brings, more: e.more });
          break;
        case "rank":
          notices.tell({ kind: "rank", rank: e.rank, brings: e.brings });
          break;
        case "wish":
          if (screen === "play") notices.tell({ kind: "wish", wish: e.wish });
          break;
        case "granted":
          writeProgress(grantWish(readProgress(), e.wish.id));
          notices.tell({ kind: "granted", wish: e.wish });
          break;
        case "rewound":
          // What came true in that flood hasn't any more.
          notices.clear();
          setFast(false);
          break;
        case "seen":
          setFast(false);
          break;
        case "offer":
          trackYear(s.years!.year);
          break;
        case "year":
          setPlace(null);
          keepTown(s, true);
          notices.tell({ kind: "year", year: e.year, flood: s.years!.flood });
          // Once, as it comes: nobody would know otherwise that it can move.
          if (s.years!.wants.some(({ id, isNew }) => isNew && id === "bridge"))
            notices.say(BRIDGE_SAID);
          break;
        case "years-over":
          trackYear(6);
          writeProgress(
            finishTown(readProgress(), s.years!.seed, {
              folk: e.folk,
              drops: e.drops,
            })
          );
          forgetYears();
          break;
        case "dare-won":
          finishDare(e.swipes, e.drops);
          break;
        case "dare-lost":
          notices.showEnd({ kind: "lost", why: e.why });
          break;
      }
    }
  };

  const finishDare = (swipes: number, drops: Drops) => {
    if (!dare) return;
    const was = readProgress();
    const p = wonDare(was, dare, swipes);
    writeProgress(p);
    trackDare(dare, drops);
    const gain = gainOf(was, p, valleyOf(dare));
    notices.showEnd({ kind: "won", swipes, drops, ...gain }, () => {
      ear.drops(drops);
      const isAll = (p: Progress) =>
        DARE_IDS.every((id) => !id.startsWith(valley) || p.dares[id]);
      if (!isAll(was) && isAll(readProgress())) ear.allDares();
    });
  };

  const onBeat = (s: Session) => {
    if (isPaused) return;
    ear.beat(s, moodOf(screen, s), engine.current?.animals());
    if (screen === "title") return;
    if (s.gate > 0) isChanged.current = true;
    if (performance.now() - keptAt.current > KEEP_MS) keepLand();
    const now = viewOf(s);
    setView((was) => (JSON.stringify(was) === JSON.stringify(now) ? was : now));
  };

  // ---- Going somewhere

  /** Lays the valley out as it was left; the other two always start from new. */
  const lay = (id: ValleyId, to: Screen, which: DareId | null = null) => {
    const e = engine.current;
    if (!e) return;
    const p = readProgress();
    const isLeft = to === "play" || to === "title";
    if (to === "title") setIsTownFace(false);
    const land = isLeft ? loadLand(id) : null;
    e.open(
      id,
      to === "dare" ? "dare" : "play",
      // New land sleeps, whatever was awake on the old.
      {
        goals: land ? goalsIn(p, id) : [],
        finds: p.finds,
        town: townHad(p, id),
      },
      land,
      which ?? undefined
    );
    if (to === "title") e.setGate(1);
    isChanged.current = false;
    keptAt.current = performance.now();
    lookedAt.current = null;
    setView(viewOf(e.session));
    setPins(to === "title" ? [] : pinsOf(e.session));
    hand.start(which ? e.session.dare!.dare.tools[0] : "dig");
    setValley(id);
    setDare(which);
    setGate(to === "title" ? 0 : e.session.gate);
    setScreen(to);
  };

  /** The town as it was left, or a new one: `from` begins that one again. */
  const layYears = (to: "title" | "years", from?: number) => {
    const e = engine.current;
    if (!e) return;
    const kept = from === undefined ? readYears() : null;
    const had =
      kept ??
      newHad(
        from ??
          town?.seed ??
          nextSeed(Object.keys(readProgress().towns), null, Math.random)
      );
    e.openYears(
      had,
      kept ? yearsLand() : { now: null, dawn: null },
      to === "title"
    );
    keptAt.current = performance.now();
    lookedAt.current = null;
    isChanged.current = false;
    if (to === "years" && !kept) keepTown(e.session, true);
    setTown(had);
    setIsTownFace(true);
    setPlace(null);
    setIsFast(false);
    setView(viewOf(e.session));
    setPins([]);
    hand.start("pile");
    setDare(null);
    setGate(0);
    setScreen(to);
  };
  const goYears = (to: "title" | "years", from?: number) => {
    ear.tap();
    keepLand();
    notices.clear();
    ear.close();
    const seed = from ?? town?.seed;
    setCurtain(to === "title" || !seed ? "" : nameOf(seed));
    window.clearTimeout(curtainTimer.current);
    curtainTimer.current = window.setTimeout(() => {
      layYears(to, from);
      setPage(null);
      curtainTimer.current = window.setTimeout(() => setCurtain(null), 60);
      if (to === "title") return;
      trackOpen("creek", "years");
      ear.open("creek", "years");
    }, 220);
  };
  const newTown = () => {
    const last = town?.seed ?? null;
    forgetYears();
    goYears(
      "years",
      nextSeed(Object.keys(readProgress().towns), last, Math.random)
    );
  };
  const sameTown = () => {
    forgetYears();
    goYears("years", town?.seed);
  };

  const go = (id: ValleyId, to: Screen, which: DareId | null = null) => {
    keepLand();
    notices.clear();
    ear.close();
    const name =
      DARES[id].find((d) => d.id === which)?.name ?? VALLEYS[id].name;
    setCurtain(to === "title" ? "" : name);
    if (to !== "title") writeProgress(openFirst(readProgress(), id));
    window.clearTimeout(curtainTimer.current);
    curtainTimer.current = window.setTimeout(() => {
      lay(id, to, which);
      setPage(null);
      curtainTimer.current = window.setTimeout(() => setCurtain(null), 60);
      if (to === "title") return;
      trackOpen(id, to);
      ear.open(id, to, which ?? undefined);
    }, 220);
  };
  const press = (id: ValleyId, to: Screen) => {
    ear.tap();
    go(id, to);
  };
  /** On the title: from the town to the four valleys, and back. */
  const turnFace = () => {
    ear.tap();
    const isTown = isTownFace;
    setIsTownFace(!isTown);
    if (isTown) setValley(readProgress().last);
    engine.current?.swap(isTown ? 1 : -1, () =>
      isTown ? lay(readProgress().last, "title") : layYears("title")
    );
  };
  const openDare = (id: DareId) => {
    ear.tap();
    go(valleyOf(id), "dare", id);
  };
  /** On the title: the next valley stands there, and is where Play goes. */
  const turnTo = (id: ValleyId, way: Way) => {
    ear.tap();
    writeProgress(openFirst(readProgress(), id));
    // Its name at once; the valley as soon as the old one is out of sight.
    setValley(id);
    engine.current?.swap(way, () => lay(id, "title"));
  };

  const show = (next: Page | null) => {
    a.play("tap");
    setPage(next);
  };
  // ---- The lever and the tools

  const pull = (next: Gate) => {
    const e = engine.current;
    if (!e) return;
    if (screen === "years") {
      // All the way down, and the flood comes.
      if (next !== 2 || e.session.years?.stage !== "build") return;
      isFirst("years");
      hand.take(hand.tool === "toy" ? "pile" : hand.tool);
      keepTown(e.session, false);
      e.letItCome();
      return;
    }
    const was = e.session.gate;
    e.setGate(next);
    setGate(next);
    ear.gate(was, next);
    isFirst("gate");
  };
  const lookAt = (goal: Goal) => {
    const now = view?.places.goals.find((g) => g.goal.id === goal.id);
    engine.current?.lookAt(goal.x, goal.z);
    ear.place(goal, (now?.part ?? 0) >= 1);
  };
  /** Over to it; and back again when it is pressed twice. */
  const look = (pin: Pin) => {
    ear.tap();
    const isBack = lookedAt.current === pin.id;
    lookedAt.current = isBack ? null : pin.id;
    if (isBack) return engine.current?.lookAll();
    const goal = VALLEYS[valley].goals.find((g) => g.id === pin.id);
    const wish = pin.id === "wish" ? view?.town?.wish : null;
    if (wish) {
      engine.current?.lookAt(pin.x, pin.z);
      notices.say(wish.ask);
      ear.wishTapped(wish);
    } else if (goal) lookAt(goal);
    else if (pin.id.startsWith("want-")) {
      engine.current?.lookAt(pin.x, pin.z);
      notices.say(pin.label);
    } else engine.current?.lookAt(pin.x, pin.z);
  };
  /** The open hand; pressed again, all of the valley. */
  const openHand = () => {
    if (hand.isLooking) {
      ear.tap();
      lookedAt.current = null;
      engine.current?.lookAll();
    } else hand.look();
  };
  const undo = () => {
    if (!view?.undos) return;
    engine.current?.undo();
    isChanged.current = true;
  };
  const again = () => {
    ear.again();
    notices.clear();
    engine.current?.goAgain();
    const s = engine.current?.session;
    if (!s) return;
    setGate(s.gate);
    setView(viewOf(s));
  };
  // ---- The flood years

  const setFast = (is: boolean) => {
    setIsFast(is);
    engine.current?.hurry(is ? FAST : 1);
  };
  /** What the engine has done shows at once, and not with the next beat. */
  const inTown = (work: (e: Engine) => void) => {
    const e = engine.current;
    if (!e) return;
    setFast(false);
    work(e);
    setView(viewOf(e.session));
  };
  const chooseAt = (n: number) => {
    const offer = view?.years?.offers?.[n];
    if (!offer) return;
    ear.tap();
    setPlace(n);
    engine.current?.lookAt(offer.x, offer.z, 0.5);
  };
  const buildThere = () => {
    const offer = place === null ? null : view?.years?.offers?.[place];
    if (!offer) return;
    inTown((e) => e.growAt(place!));
    ear.boon(offer.boon);
  };
  const putBack = () => {
    engine.current?.putItBack();
    if (screen === "play") forgetLand(valley);
    isChanged.current = false;
    notices.clear();
    setGate(0);
    ear.putBack();
  };

  useEffect(() => {
    // The river goes quiet; the music plays on under a page.
    if (isPaused) ear.rest(valley, isHidden ? "off" : "calm");
  }, [isPaused, isHidden, valley, ear]);
  useVisibilityPause({
    onPersist: keepLand,
    onHidden: () => setIsHidden(true),
    onVisible: () => setIsHidden(false),
  });

  const back = () =>
    screen === "years" ? goYears("title") : press(valley, "title");
  const tools = dare ? DARES[valley].find((d) => d.id === dare)!.tools : TOOLS;
  useLatestKey((e) => {
    if (page === "menu") return;
    if (e.key === "Escape") {
      if (page) show(null);
      else if (screen === "title") return;
      else if (hand.isTrayOpen) hand.closeTray();
      else back();
      return;
    }
    if (page || screen === "title") return;
    const at = "12345".indexOf(e.key);
    const key = e.key.toLowerCase();
    if (at >= 0) {
      if (tools.includes(TOOLS[at])) hand.take(TOOLS[at]);
    } else if (key === "z") undo();
    else if (key === "h") openHand();
    else if (key === "d") hand.turnDepths();
    else if (key === "g")
      pull(screen === "years" ? 2 : (((gate + 1) % 3) as Gate));
  });

  useTestHooks(engine, {
    open: go,
    openYears: (seed) => goYears("years", seed),
    openDare: (id) => go(valleyOf(id), "dare", id),
    setGate: pull,
    pins: () =>
      pins
        .filter((pin) => !pin.isLoose)
        .map(({ id, x, z, up, where }) => {
          const at = where?.(engine.current!.session) ?? { x, z };
          return { id, x: at.x, z: at.z, up };
        }),
  });

  const isPlaying = screen !== "title" && view !== null;
  const townView = view?.town ?? null;
  const wish = screen === "play" ? townView?.wish : null;
  const years = screen === "years" ? (view?.years ?? null) : null;
  const name = years && town ? nameOf(town.seed) : VALLEYS[valley].name;
  const { news } = notices;
  const folkAt = (x: number, y: number) => {
    const e = engine.current;
    if (!e?.isFolkAt(x, y)) return null;
    return () => {
      const line = e.tapFolk(x, y);
      ear.folk();
      if (line) notices.say(line);
    };
  };
  return (
    <GameShell
      className={`fg ${floodDisplay.variable} ${floodText.variable} bg-[#101314] font-[family-name:var(--font-flood-text),system-ui,sans-serif] text-lg font-semibold text-[#f4eee0]`}
    >
      <main
        data-ready={isReady}
        data-screen={screen}
        data-valley={valley}
        data-testid="floodgate"
        // One thumb on a button and one on the valley: never the page's pinch.
        className="absolute inset-0 touch-none"
      >
        <h1 className="sr-only">Floodgate</h1>
        <canvas
          ref={canvas}
          aria-label="The valley. Drag to use the tool in your hand."
          data-testid="valley"
          onPointerDown={hand.closeTray}
          className="absolute inset-0 size-full touch-none"
        />
        {screen === "title" && (
          <Title
            progress={progress}
            isReady={isReady}
            valley={valley}
            isCovered={page !== null}
            onValley={turnTo}
            town={
              isTownFace && town
                ? { name: nameOf(town.seed), line: lineOf(town) }
                : null
            }
            onPlay={() => goYears("years")}
            onDig={() => press(valley, "play")}
            onDares={() => {
              // They are about the four valleys: over to those.
              if (isTownFace) turnFace();
              show("dares");
            }}
            onTurn={turnFace}
          >
            {/* A valley is awake: worth keeping. Asked here, never over play. */}
            <CloudInvite
              game="floodgate"
              isInline
              isDue={
                progress !== null &&
                (Object.keys(progress.towns).length > 0 ||
                  VALLEY_IDS.some((id) => isAllAwake(progress, id)))
              }
              message="Sign in to keep your towns and finds on any device."
            />
          </Title>
        )}
        {isPlaying && (
          <PlayHud
            canvas={canvas}
            isCovered={page !== null && page !== "menu"}
            frames={frames}
            taps={taps}
            name={name}
            view={view}
            gate={gate}
            tool={hand.tool}
            toy={hand.toy}
            isLooking={hand.isLooking}
            onHand={openHand}
            tools={tools}
            // The town's own first: it may hang over a place.
            pins={
              years
                ? yearPins(years, place)
                : wish
                  ? [wishPin(wish), ...pins]
                  : pins
            }
            folkAt={folkAt}
            isTrayOpen={hand.isTrayOpen}
            isDepths={hand.isDepths}
            onDepths={hand.turnDepths}
            drops={notices.end?.kind === "won" ? notices.end.drops : 0}
            hint={hintFor[screen]}
            isCalm={isCalm}
            onGate={pull}
            onTool={hand.take}
            onToy={hand.takeToy}
            onUndo={undo}
            onLook={(pin) => {
              const at = /^place-(\d)/.exec(pin.id);
              if (at) chooseAt(Number(at[1]));
              else look(pin);
            }}
            onSheet={() => show("valley")}
            news={
              news && news.kind !== "rank" && news.kind !== "year" ? (
                <NewsLine key={news.n} item={news} />
              ) : null
            }
            milestone={
              news?.kind === "rank" ? (
                <BigTitle
                  key={news.n}
                  testId="rank-title"
                  title={nowIsA(VALLEYS[valley].name, news.rank)}
                  under={news.brings}
                />
              ) : news?.kind === "year" ? (
                <BigTitle
                  key={news.n}
                  testId="year-title"
                  title={`Year ${news.year}`}
                  under={FLOODS[news.flood].name}
                />
              ) : null
            }
            words={
              <Words
                text={notices.said ?? words}
                isShown={hasCaptions || notices.said !== null}
              />
            }
            bar={
              years?.offers ? (
                <Places
                  offers={years.offers}
                  chosen={place}
                  onChoose={chooseAt}
                  onBuild={buildThere}
                  isSaid={hasCaptions && words !== ""}
                />
              ) : years ? (
                years.stage !== "build" && (
                  <YearsBar
                    name={name}
                    years={years}
                    isFast={isFast}
                    onFast={() => {
                      ear.tap();
                      setFast(!isFast);
                    }}
                    onRewind={() => inTown((e) => e.rewind())}
                    onNext={() => inTown((e) => e.goOn())}
                    onSame={sameTown}
                    onNew={newTown}
                  />
                )
              ) : notices.end ? (
                <EndBar
                  end={notices.end}
                  onAgain={again}
                  onNext={() => (dare ? openDare(nextDare(dare)) : back())}
                />
              ) : notices.isAwake ? (
                <AwakeBar
                  name={VALLEYS[valley].name}
                  wishes={
                    TOWNS[valley].wishes.length -
                    (townView?.had.wishes.length ?? 0)
                  }
                  onNext={() =>
                    press(valleyAfter(readProgress(), valley), "play")
                  }
                  onStay={notices.stay}
                />
              ) : null
            }
          />
        )}
        <div
          className={`pointer-events-none absolute top-0 right-0 z-20 ${SAFE_TOP} ${SAFE_SIDES} ${page && page !== "menu" ? "invisible" : ""}`}
        >
          <GameMenuButton look={FLOODGATE_MENU} onOpen={() => show("menu")} />
        </div>

        {page === "dares" && progress && (
          <DaresSheet
            valley={valley}
            progress={progress}
            onValley={turnTo}
            onPick={openDare}
            onClose={() => show(null)}
          />
        )}
        {page === "valley" && years && progress && (
          <YearsSheet
            name={name}
            years={years}
            towns={progress.towns}
            onYearOver={() => {
              setPage(null);
              inTown((e) => e.clearYear());
            }}
            onSame={sameTown}
            onNew={newTown}
            onClose={() => show(null)}
          />
        )}
        {page === "valley" && view && !years && (
          <ValleySheet
            valley={valley}
            goals={view.places.goals}
            finds={view.places.finds}
            town={townView}
            onOtherWish={() => {
              ear.tap();
              engine.current?.otherWish();
              const s = engine.current?.session;
              if (s) setView(viewOf(s));
            }}
            onLook={(goal) => {
              setPage(null);
              lookedAt.current = goal.id;
              lookAt(goal);
            }}
            onSay={(id) => a.say(`find-${id}`)}
            onPutBack={() => {
              setPage(null);
              putBack();
            }}
            onChangeValley={back}
            onClose={() => show(null)}
          />
        )}
        {page === "finds" && progress && (
          <Finds
            found={progress.finds}
            onSay={(id) => a.say(`find-${id}`)}
            onClose={() => show(null)}
          />
        )}
        {page === "menu" && (
          <Settings
            found={progress?.finds.length ?? 0}
            onFinds={() => setPage("finds")}
            onClose={() => show(null)}
            onStartOver={() => {
              isChanged.current = false;
              forgetAllLand();
              forgetYears();
              startOver();
              window.location.reload();
            }}
          />
        )}
        {state === "none" && (
          <p
            role="alert"
            className="absolute inset-x-6 top-1/3 z-50 rounded-3xl bg-[#1c2122] p-6 text-center text-xl"
          >
            This browser can&apos;t draw the valley. Try another one, or turn on
            graphics acceleration.
          </p>
        )}
        <div
          aria-hidden="true"
          data-testid="curtain"
          className={`pointer-events-none absolute inset-0 z-40 grid place-items-center bg-[#101314] transition-opacity duration-300 ${curtain === null || state === "none" ? "opacity-0" : "opacity-100"}`}
        >
          <span className={`${DISPLAY} text-4xl`}>{curtain}</span>
        </div>
      </main>
      {isUpdateReady && screen === "title" && (
        <UpdatePill
          onUpdate={update}
          testId="floodgate-update"
          title="Update ready"
          accentClassName="bg-[#d9ab52] text-[#15181a] focus-visible:ring-amber-200"
        />
      )}
    </GameShell>
  );
}
