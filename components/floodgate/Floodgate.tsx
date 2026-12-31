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
  trackFind,
  trackGoal,
  trackHold,
  trackOpen,
} from "@/lib/floodgate/analytics";
import { FLOODGATE_CLOUD } from "@/lib/floodgate/cloudSave";
import {
  forgetAllLand,
  forgetLand,
  loadLand,
  saveLand,
} from "@/lib/floodgate/land";
import {
  addFind,
  goalsIn,
  holdBest,
  openFirst,
  wakeGoal,
} from "@/lib/floodgate/progress";
import {
  TOOLS,
  VALLEY_IDS,
  type Gate,
  type Goal,
  type Mode,
  type Session,
  type SessionEvent,
  type ValleyId,
} from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { FLOODGATE_VERSION } from "@/lib/floodgate/version";
import { ALL_CLIPS } from "@/lib/floodgate/voice/clips";
import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { useCaption, useFloodSound } from "./audio/useFloodSound";
import { floodDisplay, floodText } from "./fonts";
import { FLOODGATE_MENU } from "./menuLook";
import { captions, isFirst, told } from "./options";
import {
  readProgress,
  reloadProgress,
  startOver,
  useProgress,
  writeProgress,
} from "./progressStore";
import Awake from "./ui/Awake";
import Caption from "./ui/Caption";
import Finds from "./ui/Finds";
import { Ear, lavaIn } from "./ui/hear";
import { HoldHow, HoldOver } from "./ui/HoldCards";
import { DISPLAY } from "./ui/kit";
import News from "./ui/News";
import { ALL_PICTURES } from "./ui/pictures";
import PlayHud from "./ui/PlayHud";
import Settings from "./ui/Settings";
import Title from "./ui/Title";
import Valleys from "./ui/Valleys";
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
import { useNotices } from "./useNotices";
import { useTestHooks } from "./useTestHooks";

type Page = "menu" | "valleys" | "finds" | "how";

const OFFLINE = [...ALL_PICTURES, ...ALL_CLIPS];
/** The land is kept this often while something is going on. */
const KEEP_MS = 20_000;
/** Into a valley before the first hint, in its own seconds. */
const HINT_AT = 30;

/**
 * Floodgate's root. One canvas stays up the whole time with a real valley in
 * it; everything to read or press is ordinary HTML over it.
 */
export default function Floodgate() {
  const progress = useProgress();
  const isCalm = usePrefersReducedMotion();
  const hasCaptions = captions.useValue();
  const hasPulled = told.useValue().includes("gate");
  const a = useFloodSound();
  const [ear] = useState(() => new Ear(a));

  const [screen, setScreen] = useState<Screen>("title");
  const [page, setPage] = useState<Page | null>(null);
  /** Which mode the picker picks for. */
  const [pickFor, setPickFor] = useState<Mode>("play");
  const [valley, setValley] = useState<ValleyId>("creek");
  /** What the curtain says; null: it is up. */
  const [curtain, setCurtain] = useState<string | null>("");
  const [gate, setGate] = useState<Gate>(0);
  const [view, setView] = useState<View | null>(null);
  const [hidden, setHidden] = useState("");
  const words = useCaption() ?? "";

  const canvas = useRef<HTMLCanvasElement>(null);
  /** The land differs from what is kept, and when it was last looked at. */
  const isChanged = useRef(false);
  const keptAt = useRef(0);
  const lookedAt = useRef<string | null>(null);
  const curtainTimer = useRef(0);
  const notices = useNotices();
  const hand = useHand(a);
  const [isHidden, setIsHidden] = useState(false);
  const isPaused = page !== null || isHidden;
  const { engine, state } = useEngine({
    canvas,
    onEvents: (events, s) => onEvents(events, s),
    onBeat: (s) => onBeat(s),
    onReady: () => {
      lay(readProgress().last, "title");
      setCurtain(null);
    },
    tool: hand.tool,
    toy: hand.toy,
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
      ear.hear(e, s, hand.tool === "stone" ? "stone" : "pile");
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
        case "held":
          notices.tell({ kind: "held", held: e.n });
          break;
        case "hold-over":
          finishHold(id, e.held);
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
    a.say(isBest ? "hold-best" : "over-1");
    notices.showEnd({ held, best: p.held[id] ?? 0, isBest }, () => {
      if (isBest) a.play("best");
    });
  };

  const onBeat = (s: Session) => {
    if (isPaused) return;
    const lava = lavaIn(s);
    a.world({
      rush: s.rush,
      gate: s.gate,
      mood: moodOf(screen, s),
      valley: s.valley.id,
      lava,
    });
    if (screen === "title") return;
    if (s.gate > 0) isChanged.current = true;
    if (performance.now() - keptAt.current > KEEP_MS) keepLand();
    if (screen === "play" && s.t > HINT_AT) ear.hint(s);
    const now = viewOf(s);
    setView((was) => (JSON.stringify(was) === JSON.stringify(now) ? was : now));
  };

  // ---- Going somewhere

  /** Lays the valley out as it was left; Hold it! always starts from new. */
  const lay = (id: ValleyId, to: Screen) => {
    const e = engine.current;
    if (!e) return;
    const p = readProgress();
    const land = to === "hold" ? null : loadLand(id);
    e.open(
      id,
      to === "hold" ? "hold" : "play",
      // New land sleeps, whatever was awake on the old.
      { goals: land ? goalsIn(p, id) : [], finds: p.finds },
      land ?? undefined
    );
    if (to === "title") e.setGate(1);
    isChanged.current = false;
    keptAt.current = performance.now();
    lookedAt.current = null;
    setView(viewOf(e.session));
    hand.start(to === "hold" ? "pile" : "dig");
    setValley(id);
    setGate(0);
    setScreen(to);
  };

  const go = (id: ValleyId, to: Screen) => {
    keepLand();
    notices.clear();
    a.hush();
    setCurtain(to === "title" ? "" : VALLEYS[id].name);
    if (to !== "title") writeProgress(openFirst(readProgress(), id));
    window.clearTimeout(curtainTimer.current);
    curtainTimer.current = window.setTimeout(() => {
      lay(id, to);
      const isNew = to === "hold" && isFirst("hold");
      // It waits behind the pictures, so it has to be drawn first.
      if (isNew) engine.current?.render();
      setPage(isNew ? "how" : null);
      curtainTimer.current = window.setTimeout(() => setCurtain(null), 60);
      if (to === "title") return;
      trackOpen(id, to);
      a.say(to === "hold" ? "hold-start" : `hello-${id}`);
      if (to === "play" && !hasPulled) a.say("first-gate");
    }, 220);
  };
  const press = (id: ValleyId, to: Screen) => {
    a.play("tap");
    go(id, to);
  };

  const show = (next: Page | null) => {
    a.play("tap");
    setPage(next);
  };
  const pick = (mode: Mode) => {
    setPickFor(mode);
    show("valleys");
  };

  // ---- The lever and the tools

  const pull = (next: Gate) => {
    const was = engine.current?.session.gate ?? 0;
    engine.current?.setGate(next);
    setGate(next);
    if (next === was) return;
    a.play(next > was ? "gate-up" : "gate-down", next / 2);
    if (isFirst("gate")) a.say("first-dig");
    if (next === 2 && isFirst("flood")) a.say("first-flood");
  };
  /** Over to it; and back again when it is pressed twice. */
  const look = (goal: Goal) => {
    a.play("tap");
    const isBack = lookedAt.current === goal.id;
    lookedAt.current = isBack ? null : goal.id;
    if (isBack) engine.current?.lookAll();
    else engine.current?.lookAt(goal.x, goal.z);
    const now = view?.places.goals.find((g) => g.goal.id === goal.id);
    if (!isBack && now && now.part < 1) a.say(`thirsty-${goal.drawn}`);
  };
  const putBack = () => {
    engine.current?.putItBack();
    // Hold it! has its own ground; the land made in play is left be.
    if (screen === "play") forgetLand(valley);
    isChanged.current = false;
    notices.clear();
    setGate(0);
    a.play("gate-down");
    a.say("put-back");
  };

  useEffect(() => {
    // The river goes quiet; the music plays on under a page.
    if (isPaused)
      a.world({
        rush: 0,
        gate: 0,
        mood: isHidden ? "off" : "calm",
        valley,
        lava: 0,
      });
  }, [isPaused, isHidden, valley, a]);
  useVisibilityPause({
    onPersist: keepLand,
    onHidden: () => setIsHidden(true),
    onVisible: () => setIsHidden(false),
  });

  const back = () => press(valley, "title");
  useLatestKey((e) => {
    if (page === "menu") return;
    if (e.key === "Escape") {
      if (page === "how" || screen === "title") setPage(null);
      else if (page) show(null);
      else if (hand.isTrayOpen) hand.closeTray();
      else back();
      return;
    }
    if (page || screen === "title") return;
    const at = "12345".indexOf(e.key);
    if (at >= 0) hand.take(TOOLS[at]);
    else if (e.key.toLowerCase() === "g" && screen === "play")
      pull(((gate + 1) % 3) as Gate);
  });

  useTestHooks(engine, { open: go, setGate: pull });

  const isPlaying = screen !== "title" && view !== null;
  return (
    <GameShell
      className={`${floodDisplay.variable} ${floodText.variable} bg-[#0b2759] font-[family-name:var(--font-flood-text),system-ui,sans-serif] text-lg font-semibold text-[#f8f4e7]`}
    >
      <main
        data-ready={isReady}
        data-screen={screen}
        data-valley={valley}
        data-testid="floodgate"
        className="absolute inset-0"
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
            onPlay={() => press(readProgress().last, "play")}
            onHold={() => press(readProgress().last, "hold")}
            onValleys={() => pick("play")}
            onFinds={() => show("finds")}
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
            view={view}
            gate={gate}
            tool={hand.tool}
            toy={hand.toy}
            isTrayOpen={hand.isTrayOpen}
            hasArrow={!hasPulled}
            best={progress?.held[valley] ?? 0}
            onBack={back}
            onGate={pull}
            onTool={hand.take}
            onToy={hand.takeToy}
            onLook={look}
            onFinds={() => show("finds")}
            onPutBack={putBack}
            onCome={() => engine.current?.letItCome()}
            offer={
              notices.isAwake && (
                <Awake
                  name={VALLEYS[valley].name}
                  onNext={() =>
                    press(valleyAfter(readProgress(), valley), "play")
                  }
                  onHold={() => press(valley, "hold")}
                  onStay={notices.stay}
                />
              )
            }
          >
            <Caption
              text={words}
              isShown={hasCaptions && hidden !== words}
              onHide={() => setHidden(words)}
            />
            {notices.news && <News key={notices.news.n} item={notices.news} />}
          </PlayHud>
        )}
        {notices.end && screen === "hold" && (
          <HoldOver
            end={notices.end}
            onAgain={() => {
              a.play("tap");
              notices.clear();
              engine.current?.goAgain();
            }}
            onValleys={() => pick("hold")}
            onBack={back}
          />
        )}
        <div
          className={`pointer-events-none absolute top-0 right-0 z-20 ${SAFE_TOP} ${SAFE_SIDES}`}
        >
          <GameMenuButton look={FLOODGATE_MENU} onOpen={() => show("menu")} />
        </div>

        {page === "how" && <HoldHow onStart={() => show(null)} />}
        {page === "valleys" && progress && (
          <Valleys
            mode={pickFor}
            progress={progress}
            onPick={(id) => press(id, pickFor)}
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
            className="absolute inset-x-6 top-1/3 z-50 rounded-[10px] border-2 border-[#f8f4e7] bg-[#12397f] p-5 text-center text-xl"
          >
            This browser can&apos;t draw the valley. Try another one, or turn on
            graphics acceleration.
          </p>
        )}
        <div
          aria-hidden="true"
          data-testid="curtain"
          className={`pointer-events-none absolute inset-0 z-40 grid place-items-center bg-[linear-gradient(200deg,#2560b8,#12397f_45%,#0b2759)] transition-opacity duration-200 ${curtain === null || state === "none" ? "opacity-0" : "opacity-100"}`}
        >
          <span className={`${DISPLAY} text-7xl`}>{curtain}</span>
        </div>
      </main>
      {isUpdateReady && screen === "title" && (
        <UpdatePill
          onUpdate={update}
          testId="floodgate-update"
          title="Update ready"
          accentClassName="bg-[#efb94a] text-[#10254d] focus-visible:ring-amber-200"
        />
      )}
    </GameShell>
  );
}
