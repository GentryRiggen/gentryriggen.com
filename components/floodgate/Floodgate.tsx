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
  trackHold,
  trackOpen,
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
  holdBest,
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
  type BoonId,
  type DareId,
  type Gate,
  type Goal,
  type Drops,
  type Session,
  type SessionEvent,
  type ValleyId,
} from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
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
import NewsLine from "./ui/hud/NewsLine";
import type { Pin } from "./ui/hud/Pins";
import { pinsOf, wishPin } from "./ui/hud/pinsOf";
import PlayHud from "./ui/hud/PlayHud";
import RankTitle from "./ui/hud/RankTitle";
import Words from "./ui/hud/Words";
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
    hold: wasTold.includes("hold") ? null : "Pull when you're ready",
    dare: null,
  };
  const a = useFloodSound();
  const [ear] = useState(() => createEar(a, memory));

  const [screen, setScreen] = useState<Screen>("title");
  const [page, setPage] = useState<Page | null>(null);
  const [valley, setValley] = useState<ValleyId>("creek");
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
    frames,
    taps,
    onReady: () => {
      lay(readProgress().last, "title");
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

  const keepLand = () => {
    const s = engine.current?.session;
    keptAt.current = performance.now();
    if (screen !== "play" || !isChanged.current || !s) return;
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
          writeProgress(wakeGoal(readProgress(), id, e.goal.id));
          trackGoal(id, s.goals.filter((g) => g.isDone).length);
          notices.tell({ kind: "goal", goal: e.goal });
          break;
        case "awake":
          trackAwake(id);
          notices.offerNext();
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
        case "hold-over":
          finishHold(id, e.held);
          // The houses with wet feet, and then all of it again.
          engine.current?.lookAt(s.valley.hold.town.x, s.valley.hold.town.z);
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

  const finishHold = (id: ValleyId, held: number) => {
    const was = readProgress();
    const p = holdBest(was, id, held);
    const isBest = p !== was;
    writeProgress(p);
    trackHold(id, held);
    ear.holdOver(isBest);
    notices.showEnd({
      kind: "hold",
      held,
      best: p.held[id] ?? 0,
      isBest,
      ...gainOf(was, p, id),
    });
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
    const land = isLeft ? loadLand(id) : null;
    e.open(
      id,
      to === "title" ? "play" : to,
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
    hand.start(
      which ? e.session.dare!.dare.tools[0] : to === "hold" ? "pile" : "dig"
    );
    setValley(id);
    setDare(which);
    setGate(to === "title" ? 0 : e.session.gate);
    setScreen(to);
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
    if (screen === "hold") {
      // All the way down, and the flood comes.
      if (next !== 2 || e.session.hold?.stage !== "build") return;
      isFirst("hold");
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
    else engine.current?.lookAt(pin.x, pin.z);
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
    if (screen === "hold") engine.current?.lookAll();
    const s = engine.current?.session;
    if (!s) return;
    setGate(s.gate);
    setView(viewOf(s));
  };
  const takeHelp = (id: BoonId) => {
    engine.current?.takeBoon(id);
    ear.boon(id);
  };
  const putBack = () => {
    engine.current?.putItBack();
    // Hold it! has its own ground; the land made in play is left be.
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

  const back = () => press(valley, "title");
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
      pull(screen === "hold" ? 2 : (((gate + 1) % 3) as Gate));
  });

  useTestHooks(engine, {
    open: go,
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
  const town = view?.town ?? null;
  const wish = screen === "play" ? town?.wish : null;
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
            onPlay={() => press(valley, "play")}
            onDares={() => show("dares")}
            onHold={() => press(valley, "hold")}
          >
            {/* A valley is awake: worth keeping. Asked here, never over play. */}
            <CloudInvite
              game="floodgate"
              isInline
              isDue={
                progress !== null &&
                VALLEY_IDS.some((id) => isAllAwake(progress, id))
              }
              message="Sign in to keep your finds on any device."
            />
          </Title>
        )}
        {isPlaying && (
          <PlayHud
            canvas={canvas}
            isCovered={page !== null && page !== "menu"}
            frames={frames}
            taps={taps}
            valley={valley}
            view={view}
            gate={gate}
            tool={hand.tool}
            toy={hand.toy}
            isLooking={hand.isLooking}
            onHand={openHand}
            tools={tools}
            // The town's own first: it may hang over a place.
            pins={wish ? [wishPin(wish), ...pins] : pins}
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
            onLook={look}
            onSheet={() => show("valley")}
            onHelp={takeHelp}
            news={
              news && news.kind !== "rank" ? (
                <NewsLine key={news.n} item={news} />
              ) : null
            }
            milestone={
              news?.kind === "rank" ? (
                <RankTitle
                  key={news.n}
                  name={VALLEYS[valley].name}
                  rank={news.rank}
                  brings={news.brings}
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
              notices.end ? (
                <EndBar
                  end={notices.end}
                  onAgain={again}
                  onNext={() => (dare ? openDare(nextDare(dare)) : back())}
                />
              ) : notices.isAwake ? (
                <AwakeBar
                  name={VALLEYS[valley].name}
                  wishes={
                    TOWNS[valley].wishes.length - (town?.had.wishes.length ?? 0)
                  }
                  onNext={() =>
                    press(valleyAfter(readProgress(), valley), "play")
                  }
                  onHold={() => press(valley, "hold")}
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
        {page === "valley" && view && (
          <ValleySheet
            valley={valley}
            goals={view.places.goals}
            finds={view.places.finds}
            town={town}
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
