"use client";

import { List, Map as MapIcon, Wrench, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import CloudInvite from "@/components/account/CloudInvite";
import { useCloudSave } from "@/components/account/useAccount";
import GameShell from "@/components/game-kit/GameShell";
import GameMenuButton from "@/components/game-kit/menu/GameMenuButton";
import { useGameServiceWorker } from "@/components/game-kit/useGameServiceWorker";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { trackJob, trackOpen, trackSecret } from "@/lib/tides-out/analytics";
import { TIDES_OUT_CLOUD } from "@/lib/tides-out/cloudSave";
import { SECRETS } from "@/lib/tides-out/garage";
import { SEA_JOBS, type JobId, type SeaId } from "@/lib/tides-out/ids";
import { JOB_WORDS, jobOf, kindOf, seaOf } from "@/lib/tides-out/jobs";
import {
  buy,
  costOf,
  finishJob,
  purse,
  SEA_STARS,
  starsOf,
  type Progress,
} from "@/lib/tides-out/progress";
import { PART_IDS } from "@/lib/tides-out/ids";
import { SEAS } from "@/lib/tides-out/seas";
import type { Session, SessionEvent } from "@/lib/tides-out/session";
import { TIDES_OUT_VERSION } from "@/lib/tides-out/version";
import { LESSONS, placeWord, trickWord } from "@/lib/tides-out/words";
import { useTideSound } from "./audio/useTideSound";
import type { Engine, Stage } from "./engine/Engine";
import { tideDisplay, tideText } from "./fonts";
import { TIDES_OUT_MENU } from "./menuLook";
import { ALL_PICTURES } from "./pictures";
import {
  readProgress,
  reloadProgress,
  startOver,
  useProgress,
  writeProgress,
} from "./progressStore";
import { hum, moodOf, sound } from "./sounds";
import Controls from "./ui/Controls";
import EndCard, { type Ended } from "./ui/EndCard";
import Garage from "./ui/Garage";
import JobCard from "./ui/JobCard";
import JobList from "./ui/JobList";
import { DISPLAY, FOCUS, Pearl, Star } from "./ui/kit";
import LostThings from "./ui/LostThings";
import RunHud, { viewOf, type RunView } from "./ui/RunHud";
import SeaMap from "./ui/SeaMap";
import Settings from "./ui/Settings";
import Title from "./ui/Title";

type Page = "jobs" | "seas" | "lost" | "menu";

declare global {
  interface Window {
    /** For the browser tests; never in a build that ships. */
    __tidesOut?: {
      engine: () => Engine | null;
      progress: () => Progress;
      setProgress: (p: Partial<Progress>) => void;
      job: (id: JobId) => void;
      skip: () => void;
    };
  }
}

const canBuyAny = (p: Progress) =>
  PART_IDS.some((id) => {
    const cost = costOf(p, id);
    return cost !== null && purse(p) >= cost;
  });

/** Stars before a grown-up is asked, once, about signing in. */
const INVITE_AT = 3;

/** Long enough to read twice. */
const wordsMs = (text: string) => 2600 + text.length * 60;

/**
 * Tide's Out's root. One canvas stays up the whole time; the engine moves
 * what is in it, and everything to read or tap is ordinary HTML over it.
 */
export default function TidesOut() {
  const progress = useProgress();
  const isCalm = usePrefersReducedMotion();
  const { isUpdateReady, update } = useGameUpdate("tides-out", {
    saveNow: () => writeProgress(readProgress()),
    version: TIDES_OUT_VERSION,
    serviceWorker: true,
  });
  useGameServiceWorker("tides-out", { extraUrls: ALL_PICTURES });
  const a = useTideSound();

  const [stage, setStage] = useState<Stage>("title");
  const [sea, setSea] = useState<SeaId>("coral");
  const [isReady, setIsReady] = useState(false);
  const [hasNo3d, setHasNo3d] = useState(false);
  const [isCurtain, setIsCurtain] = useState(true);
  const [heaves, setHeaves] = useState(0);
  const [page, setPage] = useState<Page | null>(null);
  const [card, setCard] = useState<JobId | null>(null);
  const [run, setRun] = useState<RunView | null>(null);
  const [ended, setEnded] = useState<Ended | null>(null);
  const [words, setWords] = useState("");
  const [shout, setShout] = useState<{
    n: number;
    text: string;
    more: string;
  } | null>(null);
  const [lesson, setLesson] = useState(-1);
  const isRunning = run !== null && ended === null;
  useCloudSave(TIDES_OUT_CLOUD, {
    reload: reloadProgress,
    isPlaying: isRunning,
  });

  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const tank = useRef<HTMLSpanElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const wordsTimer = useRef(0);
  const shoutTimer = useRef(0);
  const endTimer = useRef(0);
  const shouts = useRef(0);

  /** Says it and shows it, for a while. */
  const tell = useCallback(
    (text: string, isLasting = false) => {
      a.say(text);
      setWords(text);
      window.clearTimeout(wordsTimer.current);
      if (!isLasting)
        wordsTimer.current = window.setTimeout(
          () => setWords(""),
          wordsMs(text)
        );
    },
    [a]
  );
  const yell = (text: string, more = "") => {
    shouts.current += 1;
    setShout({ n: shouts.current, text, more });
    window.clearTimeout(shoutTimer.current);
    shoutTimer.current = window.setTimeout(() => setShout(null), 1300);
  };

  /** Hides the swap: laying out a sea takes a moment on an old iPad. */
  const behindCurtain = (work: () => void) => {
    setIsCurtain(true);
    window.setTimeout(() => {
      work();
      window.setTimeout(() => setIsCurtain(false), 60);
    }, 260);
  };

  const teach = (n: number) => {
    if (starsOf(readProgress()) > 0 || n >= LESSONS.length) {
      setLesson(-1);
      return;
    }
    setLesson(n);
    tell(LESSONS[n], true);
  };

  const onEvents = (events: readonly SessionEvent[], s: Session) => {
    for (const e of events) {
      sound(a, e);
      switch (e.kind) {
        case "trick": {
          yell(
            trickWord(e.trick, e.turns),
            e.chain > 1 ? `+${e.points}  ×${e.chain}` : `+${e.points}`
          );
          const p = readProgress();
          writeProgress({ ...p, flips: p.flips + e.turns });
          if (lesson === 1) teach(2);
          break;
        }
        case "botch":
          yell("Oof!");
          break;
        case "count":
          yell(String(e.n));
          break;
        case "go":
          yell("Go!");
          break;
        case "horn":
          tell("Here comes the sea! Low ground floods first.");
          break;
        case "hurry":
          if (kindOf(s.run!.id) === "treasure" && s.run!.homeFor === 0)
            tell("Get home!");
          break;
        case "bank":
          yell(`+${e.worth}`, "Safe at home!");
          break;
        case "place":
          yell(placeWord(e.place));
          break;
        case "gate":
          if (e.lap === 1 && s.run!.passed === s.world.sea.race.gates.length)
            yell("Last lap!");
          break;
        case "full":
          yell("Full!", "To the deep pool!");
          break;
        case "slop":
          yell("One hopped out!");
          break;
        case "tip":
          yell(`+${e.n} fish`, "Splash!");
          break;
        case "dig":
          yell("Got it!", e.left > 0 ? `${e.left} to go` : "");
          break;
        case "hit":
          yell("Bonk!", e.left > 0 ? `${e.left} more` : "");
          break;
        case "secret": {
          const p = readProgress();
          if (!p.secrets.includes(e.id)) {
            writeProgress({
              ...p,
              secrets: [...p.secrets, e.id],
              earned: p.earned + 25,
              look: { ...p.look, topper: e.id },
            });
            trackSecret(e.id);
          }
          yell(SECRETS[e.id].name, "+25");
          tell(`You found it! ${SECRETS[e.id].fact}`);
          break;
        }
        case "pearl":
          // In a job they count at the end of it.
          if (!s.run) {
            const p = readProgress();
            writeProgress({ ...p, earned: p.earned + e.worth });
          }
          break;
        case "post":
          openCard(e.id);
          break;
        case "over":
          finish(s);
          break;
        default:
      }
    }
  };

  const finish = (s: Session) => {
    const { id, end } = s.run!;
    if (!end) return;
    const done = finishJob(readProgress(), { id, ...end });
    writeProgress(done.progress);
    trackJob(id, end.stars);
    const { progress: p } = done;
    window.clearTimeout(endTimer.current);
    // First a look at what happened.
    endTimer.current = window.setTimeout(
      () => {
        setEnded({
          id,
          end,
          best: p.best[id],
          isBest: done.isBest,
          newStars: done.newStars,
          bonus: done.bonus,
          opened: done.opened,
          held: p.stars[id] ?? 0,
          canBuy: canBuyAny(p),
        });
        a.say(
          done.opened
            ? `${end.how} You opened a new sea! ${SEAS[done.opened].name}!`
            : end.how
        );
        for (let i = 1; i <= end.stars; i += 1)
          window.setTimeout(() => a.play("star", i), 180 + i * 260);
      },
      end.isWin ? 900 : 1500
    );
  };

  const onBeat = (s: Session, now: Stage) => {
    const isStill =
      page !== null || card !== null || (s.run?.phase === "over" && !!ended);
    hum(a, s, readProgress(), now, isStill);
    if (s.run?.phase !== "over")
      a.music(page || card ? "garage" : moodOf(now, s), s.world.sea.id);
    tank.current?.style.setProperty("transform", `scaleY(${s.drive.tank})`);
    if (now !== "drive") return;
    if (lesson === 0 && Math.hypot(s.drive.vx, s.drive.vz) > 24) teach(1);
    const view = viewOf(s);
    setRun((was) =>
      JSON.stringify(was) === JSON.stringify(view) ? was : view
    );
  };

  const onPulled = (n: number) => {
    setHeaves(n);
    a.play("heave", n);
    if (n < 3) return;
    a.play("pop");
    a.play("bigsplash");
    setStage("drain");
  };
  const onDrained = () => {
    a.play("gulp");
    window.setTimeout(() => a.play("burp"), 900);
    setStage("drive");
    const p = readProgress();
    const id = engine.current!.session.world.sea.id;
    const isFirst = !p.seen.includes(id);
    if (isFirst) writeProgress({ ...p, seen: [...p.seen, id] });
    if (starsOf(p) === 0) teach(0);
    else if (isFirst) tell(`${SEAS[id].name}! ${SEAS[id].line}`);
  };

  const latest = useRef({ onEvents, onBeat, onPulled, onDrained });
  useEffect(() => {
    latest.current = { onEvents, onBeat, onPulled, onDrained };
  });

  // The engine: loaded after the page, one for the whole visit.
  useEffect(() => {
    let isGone = false;
    let made: Engine | null = null;
    let sized: ResizeObserver | null = null;
    const boot = async () => {
      const node = canvas.current!;
      const [{ Engine: Make }] = await Promise.all([
        import("./engine/Engine"),
        // The numbers on the posts are drawn in it.
        document.fonts?.load(`40px ${tideDisplay.style.fontFamily}`),
      ]);
      if (isGone) return;
      made = new Make(node, {
        onEvents: (e, s) => latest.current.onEvents(e, s),
        onBeat: (s, now) => latest.current.onBeat(s, now),
        onPulled: (n) => latest.current.onPulled(n),
        onDrained: () => latest.current.onDrained(),
      });
      made.font = tideDisplay.style.fontFamily;
      const p = readProgress();
      made.setProgress(p);
      made.open(p.sea, "title");
      engine.current = made;
      setSea(p.sea);
      setIsReady(true);
      setIsCurtain(false);
      made.start();
      sized = new ResizeObserver(() => made?.resize());
      sized.observe(node);
    };
    boot().catch(() => {
      if (isGone) return;
      setHasNo3d(true);
      setIsCurtain(false);
    });
    return () => {
      isGone = true;
      sized?.disconnect();
      made?.dispose();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    if (engine.current) engine.current.isCalm = isCalm;
  }, [isCalm, isReady]);
  useEffect(() => {
    if (progress) engine.current?.setProgress(progress);
  }, [progress, isReady]);
  const isPaused = page !== null || (card !== null && !isCurtain);
  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    e.isPaused = isPaused;
    if (isPaused) a.motor(null);
  }, [isPaused, isReady, a]);

  useVisibilityPause({
    onPersist: () => writeProgress(readProgress()),
    onHidden: () => engine.current?.stop(),
    onVisible: () => engine.current?.start(),
  });

  const hasCard = ended !== null && stage === "drive";
  useEffect(() => {
    if (engine.current) engine.current.hasCard = hasCard;
  }, [hasCard]);

  const hasMirror = run?.kind === "wave" && !ended;
  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    const place = () => {
      const box = hasMirror ? mirror.current?.getBoundingClientRect() : null;
      e.mirror = box
        ? { x: box.x, y: box.y, w: box.width, h: box.height }
        : null;
    };
    place();
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      e.mirror = null;
    };
  }, [hasMirror]);

  // ---- What the buttons do

  const openCard = (id: JobId) => {
    if (engine.current) Object.assign(engine.current.stick, { x: 0, y: 0 });
    setPage(null);
    setCard(id);
    setLesson(-1);
    setWords("");
    a.play("open");
    a.say(`${jobOf(id).name}. ${JOB_WORDS[kindOf(id)].what}`);
  };
  const go = (id: JobId) => {
    window.clearTimeout(endTimer.current);
    setCard(null);
    setPage(null);
    setWords("");
    a.hush();
    a.play("tap");
    const start = () => {
      setEnded(null);
      engine.current?.job(id);
      setStage("drive");
    };
    const e = engine.current;
    // Again is at once; another sea bed is laid out behind the curtain.
    if (e && (kindOf(id) === "wave") === e.session.world.isCanyon) start();
    else behindCurtain(start);
  };
  const free = () => {
    window.clearTimeout(endTimer.current);
    a.hush();
    a.play("tap");
    const back = () => {
      setEnded(null);
      setRun(null);
      engine.current?.free();
      setStage("drive");
    };
    if (engine.current?.session.world.isCanyon) behindCurtain(back);
    else back();
  };
  const goSea = (id: SeaId) => {
    a.play("open");
    a.hush();
    setPage(null);
    trackOpen(id);
    window.clearTimeout(endTimer.current);
    if (!ended && id === sea && !run) return;
    behindCurtain(() => {
      writeProgress({ ...readProgress(), sea: id });
      setSea(id);
      setEnded(null);
      setRun(null);
      setHeaves(0);
      setStage("title");
      engine.current?.open(id, "title");
    });
  };
  const garage = (isOn: boolean) => {
    window.clearTimeout(endTimer.current);
    a.play(isOn ? "open" : "tap");
    const swap = () => {
      if (isOn && run) {
        setEnded(null);
        setRun(null);
        engine.current?.free();
      }
      engine.current?.garage(isOn);
      setStage(isOn ? "garage" : "drive");
    };
    setWords("");
    if (isOn) trackOpen("garage");
    if (engine.current?.session.world.isCanyon) behindCurtain(swap);
    else swap();
  };
  const show = (next: Page | null) => {
    a.play(next ? "open" : "tap");
    if (!next) a.hush();
    if (next === "lost") trackOpen("secrets");
    setPage(next);
  };
  const pull = () => {
    const e = engine.current;
    if (!e) return;
    // The first time takes three; after that, one good heave.
    e.pull(readProgress().seen.includes(sea) && starsOf(readProgress()) > 0);
  };

  useEffect(
    () =>
      createTestHooks("__tidesOut", {
        engine: () => engine.current,
        progress: readProgress,
        setProgress: (p: Partial<Progress>) =>
          writeProgress({ ...readProgress(), ...p }),
        job: (id: JobId) => go(id),
        skip: () => engine.current?.skipDrain(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const isDriving = stage === "drive" && !ended && !card && !page && isReady;
  const TOP =
    "pointer-events-auto grid size-14 shrink-0 touch-manipulation place-items-center rounded-full border-4 border-[#12343b] bg-[#fff3dc] text-[#12343b] active:scale-95";

  return (
    <GameShell
      className={`${tideDisplay.variable} ${tideText.variable} bg-[#0b3c46] font-[family-name:var(--font-tide-text),system-ui,sans-serif] text-[#12343b]`}
    >
      <main
        data-ready={isReady}
        data-stage={stage}
        data-testid="tides-out"
        className="absolute inset-0"
      >
        <h1 className="sr-only">Tide&apos;s Out</h1>
        <canvas
          ref={canvas}
          aria-hidden="true"
          data-testid="sea-bed"
          className="absolute inset-0 h-full w-full"
        />
        {isDriving && (
          <Controls
            tank={tank}
            isPing={run?.kind === "hunt"}
            onStick={(s) => {
              if (engine.current) Object.assign(engine.current.stick, s);
            }}
            onTurbo={(isOn) => {
              if (engine.current) engine.current.isTurbo = isOn;
            }}
            onHonk={() => engine.current?.honk()}
          />
        )}
        {stage === "drain" && (
          <button
            type="button"
            aria-label="Skip to the bottom"
            data-testid="skip-drain"
            onClick={() => engine.current?.skipDrain()}
            className="absolute inset-0 h-full w-full"
          />
        )}
        {stage === "title" && (
          <Title
            sea={SEAS[sea].name}
            heaves={heaves}
            isReady={isReady}
            onPull={pull}
          />
        )}

        {/* The top: ways out on the left, the menu on the right. */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 ${SAFE_TOP} ${SAFE_SIDES}`}
        >
          <div className="flex min-w-14 gap-2">
            {isDriving && !run && progress && (
              <>
                <button
                  type="button"
                  aria-label="Seas"
                  data-testid="open-seas"
                  onClick={() => show("seas")}
                  className={`${TOP} ${FOCUS}`}
                >
                  <MapIcon
                    className="size-7"
                    strokeWidth={2.75}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  aria-label="Jobs"
                  data-testid="open-jobs"
                  onClick={() => show("jobs")}
                  className={`${TOP} ${FOCUS}`}
                >
                  <List className="size-7" strokeWidth={3} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={
                    canBuyAny(progress)
                      ? "Garage: you can buy a part"
                      : "Garage"
                  }
                  data-testid="open-garage"
                  onClick={() => garage(true)}
                  className={`${TOP} ${FOCUS} ${canBuyAny(progress) ? "!bg-[#ffb52e]" : ""}`}
                >
                  <Wrench
                    className="size-7"
                    strokeWidth={2.75}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  aria-label="Lost things"
                  data-testid="open-lost"
                  onClick={() => show("lost")}
                  className={`${TOP} ${FOCUS}`}
                >
                  <span className={`${DISPLAY} text-3xl leading-none`}>?</span>
                </button>
              </>
            )}
            {isDriving && run && (
              <button
                type="button"
                aria-label="Stop this job"
                data-testid="quit"
                onClick={free}
                className={`${TOP} ${FOCUS}`}
              >
                <X className="size-8" strokeWidth={3.5} aria-hidden="true" />
              </button>
            )}
          </div>
          {stage !== "garage" && !page && (
            <GameMenuButton look={TIDES_OUT_MENU} onOpen={() => show("menu")} />
          )}
        </div>

        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center gap-2 ${SAFE_TOP} ${SAFE_SIDES}`}
        >
          {isDriving && !run && progress && (
            <p
              className="mt-16 flex items-center gap-3 rounded-full border-4 border-[#12343b] bg-[#fff3dc] px-4 py-0.5 text-xl font-extrabold tabular-nums sm:mt-1.5"
              aria-label={`${starsOf(progress)} stars, ${purse(progress)} pearls`}
              data-testid="score"
            >
              <Star isOn className="size-7" />
              {starsOf(progress)}
              <Pearl className="size-6" />
              {purse(progress)}
            </p>
          )}
          {run && !ended && stage === "drive" && (
            <div className="mt-16 sm:mx-20 sm:mt-0">
              <RunHud view={run} />
            </div>
          )}
          {hasMirror && (
            <div
              ref={mirror}
              data-testid="mirror"
              aria-hidden="true"
              className="aspect-[2.6] w-[min(46vw,17rem)] rounded-2xl short:w-36 shadow-[0_0_0_5px_#12343b,0_0_0_9px_#fff3dc,0_0_0_13px_#12343b]"
            />
          )}
          <p
            aria-live="polite"
            data-testid="words"
            className={
              words && !card && !ended && !page
                ? "max-w-xl rounded-2xl border-4 border-[#12343b] bg-[#fff3dc] px-4 py-2 text-center text-xl leading-snug font-bold text-balance sm:text-2xl short:text-lg"
                : "sr-only"
            }
          >
            {words}
          </p>
        </div>

        {shout && !card && !ended && !page && (
          <div
            key={shout.n}
            aria-hidden="true"
            data-testid="shout"
            className="to-shout pointer-events-none absolute inset-x-0 top-[34%] flex flex-col items-center text-center"
          >
            <span
              className={`${DISPLAY} px-6 text-6xl leading-none text-[#fff3dc] [-webkit-text-stroke:10px_#12343b] [paint-order:stroke_fill] sm:text-7xl short:text-5xl`}
            >
              {shout.text}
            </span>
            {shout.more && (
              <span
                className={`${DISPLAY} mt-2 text-4xl leading-none text-[#ffb52e] [-webkit-text-stroke:8px_#12343b] [paint-order:stroke_fill] sm:text-5xl`}
              >
                {shout.more}
              </span>
            )}
          </div>
        )}

        {card && progress && (
          <JobCard
            id={card}
            n={SEA_JOBS[seaOf(card)].indexOf(kindOf(card)) + 1}
            stars={progress.stars[card] ?? 0}
            best={progress.best[card]}
            onGo={() => go(card)}
            onNo={() => {
              a.hush();
              a.play("tap");
              setCard(null);
            }}
          />
        )}
        {ended && stage === "drive" && (
          <EndCard
            ended={ended}
            onAgain={() => go(ended.id)}
            onOn={free}
            onGarage={() => garage(true)}
            onSea={goSea}
          >
            {/* Never over the driving, nor where it can't fit. */}
            <CloudInvite
              game="tides-out"
              isInline
              isDue={
                progress !== null &&
                starsOf(progress) >= INVITE_AT &&
                window.innerHeight >= 740
              }
              message="Sign in to keep your stars and pearls on any device."
            />
          </EndCard>
        )}
        {stage === "garage" && progress && (
          <Garage
            progress={progress}
            onBuy={(part) => {
              const next = buy(readProgress(), part);
              a.play(next ? "buy" : "nope");
              if (next) writeProgress(next);
            }}
            onLook={(look) => {
              a.play("tap");
              const p = readProgress();
              writeProgress({ ...p, look: { ...p.look, ...look } });
            }}
            onClose={() => garage(false)}
          />
        )}
        {page === "jobs" && progress && (
          <JobList
            sea={sea}
            progress={progress}
            onPick={openCard}
            onClose={() => show(null)}
          />
        )}
        {page === "seas" && progress && (
          <SeaMap
            progress={progress}
            onPick={goSea}
            onLocked={(id) => {
              a.play("nope");
              const n = SEA_STARS[id] - starsOf(readProgress());
              a.say(
                `${SEAS[id].name}. ${n} more ${n === 1 ? "star" : "stars"} to pull this plug.`
              );
            }}
            onClose={() => show(null)}
          />
        )}
        {page === "lost" && progress && (
          <LostThings
            progress={progress}
            sea={sea}
            onSay={(text) => a.say(text)}
            onClose={() => show(null)}
          />
        )}
        {page === "menu" && (
          <Settings
            onClose={() => show(null)}
            onStartOver={() => {
              startOver();
              window.location.reload();
            }}
          />
        )}
        {hasNo3d && (
          <p
            role="alert"
            className="absolute inset-x-6 top-1/3 z-20 rounded-2xl border-4 border-[#12343b] bg-[#fff3dc] p-5 text-center text-xl font-bold"
          >
            This browser can&apos;t draw the sea. Try another one, or turn on
            graphics acceleration.
          </p>
        )}
        <div
          aria-hidden="true"
          data-testid="curtain"
          className={`pointer-events-none absolute inset-0 z-40 grid place-items-center bg-[#0b8f8a] transition-opacity duration-200 ${isCurtain ? "opacity-100" : "opacity-0"}`}
        >
          <span className={`${DISPLAY} text-5xl text-[#fff3dc]`}>
            {isReady ? SEAS[sea].name : "Tide's Out"}
          </span>
        </div>
      </main>
      {isUpdateReady && !isRunning && (
        <UpdatePill
          onUpdate={update}
          testId="tides-out-update"
          title="Update ready"
          accentClassName="bg-[#f2571a] text-white focus-visible:ring-orange-200"
        />
      )}
    </GameShell>
  );
}
