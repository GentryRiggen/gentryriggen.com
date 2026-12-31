"use client";

import { CarFront, Map as MapIcon, RotateCcw, Shuffle, X } from "lucide-react";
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
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { trackOpen, trackSecret } from "@/lib/tides-out/analytics";
import { TIDES_OUT_CLOUD } from "@/lib/tides-out/cloudSave";
import { SECRETS } from "@/lib/tides-out/garage";
import {
  ALL_PIECES,
  PIECES,
  piecesOf,
  placeOf,
  withPiece,
} from "@/lib/tides-out/far/pieces";
import { FAR, type EarnedId } from "@/lib/tides-out/far/places";
import { farWords, pieceWords } from "@/lib/tides-out/far/words";
import { CAR_IDS, HORN_IDS, type CarId } from "@/lib/tides-out/cars";
import {
  CARS,
  crazyLook,
  lookOf,
  mixLook,
  type CarLook,
} from "@/lib/tides-out/looks";
import { hasKit, SHOP_LINES } from "@/lib/tides-out/custom";
import { keepBuild, lookNow, type Progress } from "@/lib/tides-out/progress";
import { isFar, REGION_NAMES, type RegionId } from "@/lib/tides-out/regions";
import {
  ALL_FLAGS,
  crownFor,
  CROWNS,
  DOWN_THERE,
  flagsEver,
  flagsIn,
  gnomesIn,
  isLandOpen,
  landAt,
  landOf,
  LANDS,
  levelAt,
  PLANET_OPEN,
  PLANET_SHUT,
  nextLevel,
  type LevelId,
  type PlaceId,
  type Way,
} from "@/lib/tides-out/lands";
import { hasCar, PRIZES } from "@/lib/tides-out/lands/prizes";
import { SEAS } from "@/lib/tides-out/seas";
import type { Session, SessionEvent } from "@/lib/tides-out/session";
import { WONKS, type WonkId } from "@/lib/tides-out/wonk";
import { TIDES_OUT_VERSION } from "@/lib/tides-out/version";
import { Director } from "@/lib/tides-out/voice/director";
import {
  carWords,
  foundWords,
  LESSONS,
  seaWords,
  STUNT_WORDS,
  SURPRISE_WORDS,
  trickWord,
} from "@/lib/tides-out/words";
import { tideChannels, useTideSound } from "./audio/useTideSound";
import { hintFor } from "@/lib/tides-out/titanic/hunt";
import { bolted, takenApart } from "@/lib/tides-out/titanic/mending";
import { PART_IDS, TITANIC_WORDS } from "@/lib/tides-out/titanic/parts";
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
import { hum, moodOf, seaNow, sound } from "./sounds";
import type { MapMark } from "./titanic/MapMarks";
import {
  TitanicButtons,
  TitanicChip,
  titanicNow,
  type TitanicNow,
} from "./titanic/TitanicHud";
import { tellTitanic } from "./titanic/telling";
import Atlas, { type AtlasPage } from "./ui/Atlas";
import Controls from "./ui/Controls";
import Garage from "./ui/Garage";
import MiniMap from "./ui/MiniMap";
import PieceChip from "./ui/PieceChip";
import { DISPLAY, FOCUS, GLASS, Push } from "./ui/kit";
import {
  Flag,
  GoldGnome,
  TitleCard,
  WinCard,
  type LandWon,
} from "./ui/LandCards";
import { captions, steeringHelp } from "./options";
import Caption from "./ui/Caption";
import Settings from "./ui/Settings";
import Title from "./ui/Title";
import WonkPill from "./ui/WonkPill";

type Page = AtlasPage | "menu";

declare global {
  interface Window {
    /** For the browser tests; never in a build that ships. */
    __tidesOut?: {
      engine: () => Engine | null;
      progress: () => Progress;
      setProgress: (p: Partial<Progress>) => void;
      skip: () => void;
      /** Makes her a wonky car, for `lasts` seconds or until null. */
      wonk: (id: WonkId | null, lasts?: number) => void;
      /** The first `n` of the Titanic's parts are on. */
      titanic: (n: number) => void;
      /** Through the door, or straight into a level. */
      land: (id: PlaceId, level?: LevelId) => void;
      /** For the picture script. */
      looks: (car: CarId) => CarLook;
    };
  }
}

/** Flags before a grown-up is asked, once, about signing in. */
const INVITE_AT = 5;

/** A level's name, over the picture; the curtain is part of it. */
const TITLE_MS = 1900;

/** Long enough to read twice. */
const wordsMs = (text: string) => 2600 + text.length * 60;

/**
 * Tide's Out's root. One canvas stays up the whole time; the engine moves
 * what is in it, and everything to read or tap is ordinary HTML over it.
 */
export default function TidesOut() {
  const progress = useProgress();
  const isCalm = usePrefersReducedMotion();
  const isHelped = steeringHelp.useValue();
  const hasCaptions = captions.useValue();
  const { isUpdateReady, update } = useGameUpdate("tides-out", {
    saveNow: () => writeProgress(readProgress()),
    version: TIDES_OUT_VERSION,
    serviceWorker: true,
  });
  useGameServiceWorker("tides-out", { extraUrls: ALL_PICTURES });
  const a = useTideSound();

  const [stage, setStage] = useState<Stage>("title");
  const [isReady, setIsReady] = useState(false);
  const [hasNo3d, setHasNo3d] = useState(false);
  const [isCurtain, setIsCurtain] = useState(true);
  /** What the curtain says: where we are off to. */
  const [ahead, setAhead] = useState("Tide's Out");
  const [region, setRegion] = useState<RegionId>("coral");
  const [heaves, setHeaves] = useState(0);
  const [page, setPage] = useState<Page | null>(null);
  /** Where she was when the map was opened. */
  const [spot, setSpot] = useState({ x: 0, z: 0, yaw: 0 });
  /** The Titanic: what is on the chain, how far along she is. */
  const [ship, setShip] = useState<TitanicNow | null>(null);
  const [mark, setMark] = useState<MapMark | null>(null);
  const [words, setWords] = useState("");
  const [shout, setShout] = useState<{
    n: number;
    text: string;
    more: string;
  } | null>(null);
  const [wonk, setWonk] = useState<{ id: WonkId; hasEnd: boolean } | null>(
    null
  );
  /** The land she is in, and the level; null: the sea bed. */
  const [place, setPlace] = useState<{
    id: PlaceId;
    level: LevelId | null;
  } | null>(null);
  /** A car she has just found the last piece of: a button to get in. */
  const [prize, setPrize] = useState<EarnedId | null>(null);
  const [titled, setTitled] = useState<LevelId | null>(null);
  const [won, setWon] = useState<LandWon | null>(null);
  const [lesson, setLesson] = useState(-1);
  const isRunning = !!place?.level && !won;
  useCloudSave(TIDES_OUT_CLOUD, {
    reload: reloadProgress,
    isPlaying: isRunning,
  });

  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const tank = useRef<SVGCircleElement>(null);
  const wonkLeft = useRef<HTMLSpanElement>(null);
  /** Which of a wonky car's lines comes next. */
  const wonkLines = useRef<Record<string, number>>({});
  const wordsTimer = useRef(0);
  const shoutTimer = useRef(0);
  const endTimer = useRef(0);
  const shouts = useRef(0);
  const [director] = useState(() => new Director(Math.random));
  const wasThere = useRef(new Set<RegionId>());
  const hasBeen = useRef(new Set<PlaceId>());
  const titleTimer = useRef(0);
  /** Told once a visit; that the last flag has only just been got; and that
   *  a planet has only just woken. */
  const hasSeenHole = useRef(false);
  const isAllDone = useRef(false);
  const hasWoken = useRef(false);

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
  /** One of a few, in turn, so none is heard twice running. */
  const tellNext = (key: string, lines: readonly string[]) => {
    if (lines.length === 0) return;
    const seen = wonkLines.current;
    seen[key] = (seen[key] ?? Math.floor(Math.random() * lines.length)) + 1;
    tell(lines[seen[key] % lines.length]);
  };
  const yell = (text: string, more = "") => {
    shouts.current += 1;
    setShout({ n: shouts.current, text, more });
    window.clearTimeout(shoutTimer.current);
    shoutTimer.current = window.setTimeout(() => setShout(null), 1300);
  };

  /** Hides the swap: laying out a sea takes a moment on an old iPad. */
  const behindCurtain = (name: string, work: () => void) => {
    setAhead(name);
    setIsCurtain(true);
    window.setTimeout(() => {
      // Won just as she was leaving: too late for the card.
      window.clearTimeout(endTimer.current);
      try {
        work();
      } finally {
        window.setTimeout(() => setIsCurtain(false), 60);
      }
    }, 260);
  };

  const teach = (n: number) => {
    const isLast = n >= LESSONS.length - 1;
    setLesson(isLast ? -1 : n);
    tell(LESSONS[n], !isLast);
  };

  /** Something to say about it, if anybody would hear it. */
  const remark = (text: string | null) => {
    if (!text || a.isTalking() || !tideChannels.voice.get()) return;
    tell(text);
    director.told();
  };

  const onEvents = (events: readonly SessionEvent[], s: Session) => {
    for (const e of events) {
      sound(a, e, s, engine.current!.wearing);
      tellTitanic(e, s, { tell, yell, wordsMs });
      switch (e.kind) {
        case "trick": {
          yell(trickWord(e.trick, e.turns), e.chain > 1 ? `×${e.chain}` : "");
          const p = readProgress();
          writeProgress({ ...p, flips: p.flips + e.turns });
          if (lesson === 1) teach(2);
          break;
        }
        case "botch":
          yell("Oof!");
          break;
        case "crash":
          if (e.n % 5 === 0) yell(`Smash ×${e.n}!`);
          break;
        case "zoom":
          if (e.n === 3) yell("What a slide!");
          break;
        case "secret": {
          const p = readProgress();
          if (!p.secrets.includes(e.id)) {
            writeProgress({
              ...p,
              secrets: [...p.secrets, e.id],
              looks: { ...p.looks, [p.car]: { ...lookNow(p), roof: e.id } },
            });
            trackSecret(e.id);
          }
          yell(SECRETS[e.id].name);
          tell(foundWords(SECRETS[e.id].fact));
          break;
        }
        case "piece": {
          const was = readProgress();
          const p = { ...was, pieces: withPiece(was.pieces, e.car, e.i) };
          const n = piecesOf(p.pieces, e.car);
          const isWhole = p.pieces[e.car] === ALL_PIECES;
          writeProgress(p);
          if (isWhole) {
            yell(`${CARS[e.car].name}!`, "It's all yours!");
            setPrize(e.car);
          } else yell(`${n} of ${PIECES}!`, "You found a piece!");
          tell(pieceWords(placeOf(e.car), n, e.i));
          break;
        }
        case "region": {
          setRegion(e.id);
          yell(REGION_NAMES[e.id]);
          if (e.id === "stunt") {
            const isNew = !wasThere.current.has("stunt");
            wasThere.current.add("stunt");
            remark(isNew ? STUNT_WORDS : director.region("stunt"));
            break;
          }
          if (isFar(e.id)) {
            const isNew = !wasThere.current.has(e.id);
            wasThere.current.add(e.id);
            const isWhole = hasCar(readProgress(), FAR[e.id].car);
            if (isNew && !isWhole) tell(farWords(e.id).first);
            else remark(director.region(e.id));
            break;
          }
          trackOpen(e.id);
          const p = readProgress();
          if (p.seen.includes(e.id)) {
            remark(director.region(e.id));
            break;
          }
          writeProgress({ ...p, seen: [...p.seen, e.id] });
          tell(seaWords(SEAS[e.id]));
          break;
        }
        case "surprise": {
          const [what, more] = SURPRISE_WORDS[e.id];
          yell(what, more);
          a.say(`${what} ${more}`);
          break;
        }
        case "wonkon":
          yell(WONKS[e.id].name);
          tellNext(`on-${e.id}`, WONKS[e.id].on);
          break;
        case "wonkoff":
          tellNext(`off-${e.id}`, WONKS[e.id].off);
          break;
        case "level":
          enter(landOf(e.id), e.id);
          break;
        case "door":
          throughDoor(e.to);
          break;
        case "tell":
          tell(e.text);
          break;
        case "yell":
          yell(e.text, e.more);
          break;
        case "fell":
          tell(e.line);
          break;
        case "goldgnome":
          yell("Golden gnome!");
          break;
        case "won":
          winLevel(e, s);
          break;
        case "hoop":
          yell(e.n > 1 ? `${e.n} hoops!` : "Hoop!");
          break;
        case "boing":
          if (e.n > 1) yell(`Boing ×${e.n}!`);
          break;
        case "score":
          if (e.what === "goal") yell("GOAL!");
          else if (e.what === "dominoes") yell("Dominoes!", "Every last one!");
          else if (e.what === "pile") yell("Crash!", "What a mess!");
          else if (e.n >= e.of) yell("STRIKE!");
          else yell(`${e.n} down!`, `${e.of - e.n} still standing`);
          break;
        case "parton": {
          const p = readProgress();
          writeProgress({ ...p, titanic: bolted(p.titanic, e.id) });
          break;
        }
        default:
      }
    }
    remark(director.hear(events, s, a.isTalking() || lesson >= 0));
  };

  /** The flag is hers: first the party, then the punchline. */
  const winLevel = (e: Extract<SessionEvent, { kind: "won" }>, s: Session) => {
    const p = readProgress();
    const land = landOf(e.id);
    const old = p.lands[e.id];
    const hasGnome = s.land?.gnome?.isGot === true;
    const now = {
      ...p,
      lands: {
        ...p.lands,
        [e.id]: {
          quick: e.isQuick || !!old?.quick,
          gnome: hasGnome || !!old?.gnome,
          best: Math.min(e.time, old?.best ?? Infinity),
        },
      },
    };
    writeProgress(now);
    if (!old && flagsIn(now, land) === landAt(land)!.levels.length)
      isAllDone.current = true;
    const woke = LANDS.find(
      (l) => !isLandOpen(p, l.id) && isLandOpen(now, l.id)
    );
    if (woke) hasWoken.current = true;
    const prize = PRIZES[land];
    setWords("");
    window.clearTimeout(endTimer.current);
    endTimer.current = window.setTimeout(() => {
      setWon({
        id: e.id,
        line: e.line,
        time: e.time,
        isBest: !!old?.best && e.time < old.best,
        hasGnome,
        next: nextLevel(now, e.id),
        woke: woke?.id ?? null,
        prize: hasCar(now, prize) && !hasCar(p, prize) ? prize : null,
      });
      a.say(e.line);
      const crown = crownFor(levelAt(e.id)!.quick, e.time);
      const n = 1 + CROWNS.indexOf(crown) + Number(hasGnome);
      for (let i = 1; i <= n; i += 1)
        window.setTimeout(() => a.play("star", i), 180 + i * 260);
    }, 1500);
  };

  const onBeat = (s: Session, now: Stage) => {
    const isStill = page !== null || won !== null;
    const { tune } = readProgress();
    hum(a, s, engine.current!.wearing.car, tune, now, isStill);
    if (!(s.land && s.land.wonT >= 0))
      a.music(page ? "garage" : moodOf(now, s), seaNow(s));
    const gauge = tank.current;
    if (gauge) {
      const { tank: left, isAir, ride } = s.drive;
      gauge.style.setProperty("stroke-dashoffset", String(100 - left * 100));
      const { dataset } = gauge.closest("button")!;
      const flag = (name: string, isOn: boolean) => {
        if (isOn) dataset[name] = "";
        else delete dataset[name];
      };
      flag("low", left < 0.12);
      // Up there it does something else.
      flag("air", isAir && !ride && !s.wonk);
    }
    const w = s.wonk;
    setWonk((was) =>
      was?.id === w?.id && was?.hasEnd === (w ? w.lasts < 1e6 : undefined)
        ? was
        : w
          ? { id: w.id, hasEnd: w.lasts < 1e6 }
          : null
    );
    if (w)
      wonkLeft.current?.style.setProperty(
        "transform",
        `scaleX(${w.lasts < 1e6 ? Math.max(0, 1 - w.t / w.lasts) : 1})`
      );
    if (now !== "drive") return;
    if (
      s.world.open &&
      !hasSeenHole.current &&
      lesson < 0 &&
      !isStill &&
      !a.isTalking() &&
      Math.hypot(s.drive.x, s.drive.z) < 300
    ) {
      hasSeenHole.current = true;
      if (flagsEver(readProgress()) === 0) tell(DOWN_THERE);
    }
    if (lesson === 0 && Math.hypot(s.drive.vx, s.drive.vz) > 24) teach(1);
    a.loadVoice();
    remark(director.tick(0.1, s, a.isTalking() || lesson >= 0 || isStill));
    const her = titanicNow(s);
    setShip((was) => (JSON.stringify(was) === JSON.stringify(her) ? was : her));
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
    if (p.flips === 0) teach(0);
    if (!p.seen.includes("coral"))
      writeProgress({ ...p, seen: [...p.seen, "coral"] });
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
        // The names on the arches are drawn in it.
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
      engine.current = made;
      made.open("title");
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
    if (!engine.current) return;
    engine.current.isCalm = isCalm;
    engine.current.isHelped = isHelped;
  }, [isCalm, isHelped, isReady]);
  useEffect(() => {
    if (progress) engine.current?.setProgress(progress);
  }, [progress, isReady]);
  const isPaused = page !== null;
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

  const hasCard = won !== null && stage === "drive";
  useEffect(() => {
    if (engine.current) engine.current.hasCard = hasCard;
  }, [hasCard]);

  // ---- What the buttons do

  /** The flag is hers, and the card with the news is on its way. */
  const isWinning = () => (engine.current?.session.land?.wonT ?? -1) >= 0;

  const free = () => {
    window.clearTimeout(endTimer.current);
    a.hush();
    a.play("tap");
    setPage(null);
    setWords("");
    const back = () => {
      setPlace(null);
      setWon(null);
      engine.current?.free();
      setStage("drive");
    };
    if (engine.current?.session.world.open) back();
    else behindCurtain("Back to the sea bed", back);
  };
  const travel = (to: RegionId) => {
    a.play("open");
    a.hush();
    setPage(null);
    setWords("");
    behindCurtain(REGION_NAMES[to], () => {
      setPlace(null);
      setWon(null);
      setRegion(to);
      engine.current?.travel(to);
      setStage("drive");
    });
  };
  /** Into a land or one of its levels; `from`: the level just left. */
  const enter = (
    to: PlaceId,
    level: LevelId | null,
    from: LevelId | Way | null = null
  ) => {
    const land = landAt(to);
    if (!land) return;
    window.clearTimeout(endTimer.current);
    window.clearTimeout(titleTimer.current);
    a.hush();
    setPage(null);
    setWords("");
    setShout(null);
    setLesson(-1);
    setTitled(level);
    if (level)
      titleTimer.current = window.setTimeout(() => setTitled(null), TITLE_MS);
    behindCurtain(level ? "" : land.name, () => {
      setWon(null);
      setPlace({ id: to, level });
      engine.current?.land(to, level, from);
      setStage("drive");
      if (level) tell(levelAt(level)!.line);
      else if (isAllDone.current) tell(ALL_FLAGS);
      else if (to === "middle" && hasWoken.current) tell(PLANET_OPEN);
      else if (!hasBeen.current.has(to)) tell(land.line);
      if (level) return;
      hasBeen.current.add(to);
      isAllDone.current = false;
      if (to === "middle") hasWoken.current = false;
    });
  };
  /** Through a door, or off a jump: the sea bed, the Middle, or a land. */
  const throughDoor = (to: Way) => {
    if (to === "sea") return free();
    if (to !== "middle" && !isLandOpen(readProgress(), to))
      return tell(PLANET_SHUT);
    a.play("whoosh");
    enter(to, null, place?.id ?? "sea");
  };
  const garage = (isOn: boolean) => {
    a.play(isOn ? "open" : "tap");
    engine.current?.garage(isOn);
    setStage(isOn ? "garage" : "drive");
    setWords("");
    setShout(null);
    if (isOn) trackOpen("garage");
  };
  /** In it goes, and she says what it is. */
  const takeCar = (car: CarId, isTold: boolean) => {
    writeProgress({ ...readProgress(), car });
    engine.current?.ta(true);
    a.play("swap");
    if (isTold) a.say(carWords(CARS[car]));
    else yell(`${CARS[car].name}!`);
  };
  const wear = (look: Partial<CarLook>) => {
    const p = readProgress();
    const was = lookNow(p);
    writeProgress({
      ...p,
      looks: { ...p.looks, [p.car]: { ...lookNow(p), ...look } },
    });
    engine.current?.ta(false);
    if (look.horn) {
      a.play("honk", HORN_IDS.indexOf(look.horn));
      engine.current?.honk();
      return;
    }
    if (look.trail) engine.current?.blow();
    if (look.exhaust && look.exhaust !== "none") {
      a.play("backfire");
      engine.current?.pop();
      return;
    }
    if (look.kit && hasKit(look, "hydraulics") && !hasKit(was, "hydraulics")) {
      a.play("hydraulics");
      a.say(SHOP_LINES.hydraulics);
      engine.current?.hop();
      return;
    }
    if (look.ride !== undefined || look.wheelSize !== undefined) {
      a.play("hydraulics");
      return;
    }
    if (look.rim || look.tyre) {
      a.play("wrench");
      return;
    }
    a.play(
      look.size !== undefined && look.size !== lookNow(p).size
        ? look.size > lookNow(p).size
          ? "grow"
          : "shrink"
        : "buy"
    );
  };
  const show = (next: Page | null) => {
    a.play(next ? "open" : "tap");
    if (!next) a.hush();
    const d = engine.current?.session.drive;
    if (next && d) setSpot({ x: d.x, z: d.z, yaw: d.yaw });
    const h = engine.current?.session.hunt;
    setMark(
      h && d
        ? {
            dock: h.dock,
            n: h.on.length,
            hint: h.tow ? null : hintFor(h, d.x, d.z),
          }
        : null
    );
    setPage(next);
  };
  const pull = () => {
    const e = engine.current;
    if (!e) return;
    // The first time takes three; after that, one good heave.
    e.pull(readProgress().flips > 0);
  };

  useEffect(
    () =>
      createTestHooks("__tidesOut", {
        engine: () => engine.current,
        progress: readProgress,
        setProgress: (p: Partial<Progress>) =>
          writeProgress({ ...readProgress(), ...p }),
        skip: () => engine.current?.skipDrain(),
        wonk: (id: WonkId | null, lasts?: number) =>
          engine.current?.wonk(id, lasts),
        titanic: (n: number) => {
          const p = readProgress();
          writeProgress({
            ...p,
            titanic: { ...p.titanic, parts: PART_IDS.slice(0, n) },
          });
        },
        land: (id: PlaceId, level?: LevelId) => enter(id, level ?? null),
        looks: lookOf,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const isDriving = stage === "drive" && !won && !page && isReady;
  const inLevel = place?.level ?? null;
  const TOP = `pointer-events-auto grid size-14 shrink-0 touch-manipulation place-items-center rounded-full ${GLASS} active:scale-95`;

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
            onStick={(s) => {
              if (engine.current) Object.assign(engine.current.stick, s);
            }}
            onTurbo={(isOn) => {
              if (engine.current) engine.current.isTurbo = isOn;
            }}
            onHonk={() => {
              const e = engine.current;
              e?.honk();
              if (e && hasKit(e.wearing.look, "hydraulics"))
                a.play("hydraulics");
            }}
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
          <Title heaves={heaves} isReady={isReady} onPull={pull} />
        )}

        {/* The top: ways out on the left, the menu on the right. */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 ${SAFE_TOP} ${SAFE_SIDES}`}
        >
          <div className="flex min-w-14 gap-2">
            {isDriving && !inLevel && (
              <>
                {place ? (
                  <button
                    type="button"
                    aria-label="All the worlds"
                    data-testid="open-map"
                    onClick={() => show("lands")}
                    className={`${TOP} ${FOCUS}`}
                  >
                    <MapIcon
                      className="size-7"
                      strokeWidth={2.75}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <MiniMap
                    where={() => engine.current?.session?.drive}
                    onOpen={() => show("map")}
                  />
                )}
                <button
                  type="button"
                  aria-label="Garage"
                  data-testid="open-garage"
                  onClick={() => garage(true)}
                  className={`${TOP} ${FOCUS} !border-[#fff3dc] !bg-[#ffb52e] !text-[#12343b]`}
                >
                  <CarFront
                    className="size-8"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  aria-label="Another car"
                  data-testid="next-car"
                  onClick={() => {
                    const p = readProgress();
                    const mine = CAR_IDS.filter(
                      (id) => id !== p.car && hasCar(p, id)
                    );
                    takeCar(
                      mine[Math.floor(Math.random() * mine.length)],
                      false
                    );
                  }}
                  className={`${TOP} ${FOCUS}`}
                >
                  <Shuffle
                    className="size-7"
                    strokeWidth={2.75}
                    aria-hidden="true"
                  />
                </button>
              </>
            )}
            {isDriving && inLevel && (
              <button
                type="button"
                aria-label="Back to the land"
                data-testid="quit"
                onClick={() => {
                  if (isWinning()) return;
                  a.play("tap");
                  enter(landOf(inLevel), null, inLevel);
                }}
                className={`${TOP} ${FOCUS}`}
              >
                <X className="size-8" strokeWidth={3.5} aria-hidden="true" />
              </button>
            )}
            {isDriving && inLevel && (
              <button
                type="button"
                aria-label="Start this level again"
                data-testid="restart-level"
                onClick={() => {
                  if (isWinning()) return;
                  a.play("tap");
                  enter(landOf(inLevel), inLevel);
                }}
                className={`${TOP} ${FOCUS}`}
              >
                <RotateCcw
                  className="size-7"
                  strokeWidth={3}
                  aria-hidden="true"
                />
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
          {isDriving && !inLevel && (
            <div className="mt-28 flex flex-col items-center gap-2 sm:mt-1.5 short:mt-1.5">
              {place && place.id !== "middle" && progress && (
                <p
                  className={`flex items-center gap-2 rounded-full px-4 py-1 text-xl font-extrabold tabular-nums ${GLASS}`}
                  aria-label={`${flagsIn(progress, place.id)} flags, ${gnomesIn(progress, place.id)} golden gnomes`}
                  data-testid="land-score"
                >
                  <Flag isOn className="size-7" />
                  {flagsIn(progress, place.id)}/
                  {landAt(place.id)!.levels.length}
                  <GoldGnome isOn className="ml-2 size-7" />
                  {gnomesIn(progress, place.id)}
                </p>
              )}
              {place?.id === "middle" && progress && (
                <p
                  className={`flex items-center gap-2 rounded-full px-4 py-1 text-xl font-extrabold tabular-nums ${GLASS}`}
                  aria-label={`${flagsEver(progress)} flags altogether`}
                  data-testid="flags-ever"
                >
                  <Flag isOn className="size-7" />
                  {flagsEver(progress)}
                </p>
              )}
              {ship && <TitanicChip now={ship} />}
              {!place && progress && isFar(region) && (
                <PieceChip place={region} got={progress.pieces} />
              )}
              {wonk && (
                <WonkPill
                  name={WONKS[wonk.id].name}
                  hasEnd={wonk.hasEnd}
                  left={wonkLeft}
                  onOff={() => engine.current?.wonk(null)}
                />
              )}
            </div>
          )}
          {/* Clear of the buttons on a narrow screen. */}
          {isDriving && inLevel && (
            <div
              aria-hidden="true"
              className="h-14 sm:hidden landscape:hidden"
            />
          )}
          <Caption
            text={words}
            isShown={hasCaptions && !won && !page && stage !== "garage"}
            onHide={() => {
              window.clearTimeout(wordsTimer.current);
              setWords("");
            }}
          />
        </div>

        {/* What there is to press just here, over the thumbs on a tall
            screen; over the caption on a wide one. */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
        >
          <div
            className={`mb-64 flex flex-col items-center gap-3 ${words && hasCaptions ? "landscape:mb-20" : "landscape:mb-5"}`}
          >
            {isDriving && ship && (
              <TitanicButtons
                now={ship}
                onBoard={() => engine.current?.boardShip()}
                onLeave={() => engine.current?.leaveShip()}
                onAgain={() => {
                  const p = readProgress();
                  writeProgress({ ...p, titanic: takenApart(p.titanic) });
                  a.play("smash", 1);
                  tell(TITANIC_WORDS.again);
                }}
              />
            )}
            {isDriving && prize && (
              <div className="to-rise">
                <Push
                  tone="gold"
                  testId="drive-prize"
                  onClick={() => {
                    setPrize(null);
                    takeCar(prize, true);
                  }}
                >
                  <CarFront
                    className="size-7"
                    strokeWidth={2.75}
                    aria-hidden="true"
                  />
                  Drive it now!
                </Push>
              </div>
            )}
          </div>
        </div>

        {shout && !won && !page && !titled && (
          <div
            key={shout.n}
            aria-hidden="true"
            data-testid="shout"
            className="to-shout pointer-events-none absolute inset-x-0 top-[38%] sm:top-[17%] short:top-[30%] flex flex-col items-center text-center"
          >
            <span
              className={`${DISPLAY} px-6 text-5xl leading-none text-[#fff3dc] drop-shadow-[0_4px_10px_rgba(6,20,26,.4)] [-webkit-text-stroke:7px_#12343b] [paint-order:stroke_fill] sm:text-6xl short:text-4xl`}
            >
              {shout.text}
            </span>
            {shout.more && (
              <span
                className={`${DISPLAY} mt-2 text-3xl leading-none text-[#ffb52e] [-webkit-text-stroke:6px_#12343b] [paint-order:stroke_fill] sm:text-4xl short:text-2xl`}
              >
                {shout.more}
              </span>
            )}
          </div>
        )}

        {titled && <TitleCard id={titled} />}
        {won && stage === "drive" && (
          <WinCard
            won={won}
            onNext={() => {
              a.play("tap");
              enter(landOf(won.id), won.next);
            }}
            onAgain={() => {
              a.play("tap");
              enter(landOf(won.id), won.id);
            }}
            onLand={() => {
              a.play("tap");
              enter(landOf(won.id), null, won.id);
            }}
            onWoke={() => {
              a.play("whoosh");
              if (won.woke) enter(won.woke, null, "middle");
            }}
            onDrive={() => {
              const land = landOf(won.id);
              // The car's own line is the one to hear on the way out.
              isAllDone.current = false;
              hasBeen.current.add(land);
              enter(land, null, won.id);
              if (won.prize) takeCar(won.prize, true);
            }}
          >
            {/* Never over the driving, nor where it can't fit. */}
            <CloudInvite
              game="tides-out"
              isInline
              isDue={
                progress !== null &&
                flagsEver(progress) >= INVITE_AT &&
                window.innerHeight >= 740
              }
              message="Sign in to keep your flags and cars on any device."
            />
          </WinCard>
        )}
        {stage === "garage" && progress && (
          <Garage
            progress={progress}
            onCar={(car) => takeCar(car, true)}
            onLocked={(text) => {
              a.play("tap");
              a.say(text);
            }}
            onGo={(to) => {
              garage(false);
              travel(to);
            }}
            onLand={(to) => {
              garage(false);
              enter(to, null, to === "middle" ? "sea" : "middle");
            }}
            onLook={wear}
            onTune={(tune) => {
              const p = readProgress();
              writeProgress({ ...p, tune: { ...p.tune, ...tune } });
              a.play("buy");
            }}
            onDice={(isCrazy) => {
              const p = readProgress();
              const look = isCrazy
                ? crazyLook(Math.random)
                : mixLook(Math.random, lookNow(p));
              writeProgress({ ...p, looks: { ...p.looks, [p.car]: look } });
              engine.current?.lookAt(null);
              engine.current?.ta(true);
              if (hasKit(look, "hydraulics")) engine.current?.hop();
              a.play("mystery");
            }}
            wonk={wonk?.id ?? null}
            onWonk={(id) => {
              // Said now, not again when she drives out.
              engine.current?.wonk(id);
              engine.current?.ta(id !== null);
              if (!id) return;
              a.play("mystery");
              a.say(WONKS[id].name);
            }}
            onSpin={(across, up) => engine.current?.turn(across, up)}
            onZoom={(by) => engine.current?.zoom(by)}
            onEye={(part) => engine.current?.lookAt(part)}
            onKeep={(slot) => {
              writeProgress(keepBuild(readProgress(), slot));
              a.play("star");
              a.say(SHOP_LINES.saved);
            }}
            onWear={(look) => {
              const p = readProgress();
              writeProgress({ ...p, looks: { ...p.looks, [p.car]: look } });
              engine.current?.ta(true);
              a.play("swap");
            }}
            pictureOf={(look) => engine.current?.snap(look) ?? ""}
            onClose={() => garage(false)}
          />
        )}
        {page && page !== "menu" && progress && (
          <Atlas
            page={page}
            progress={progress}
            at={place ? null : spot}
            land={place?.id ?? null}
            onHome={place ? free : () => show(null)}
            onLand={(id) => enter(id, null, id === "middle" ? "sea" : "middle")}
            onLevel={(id) => enter(landOf(id), id)}
            region={region}
            titanic={mark}
            onPage={(next) => {
              a.play("tap");
              a.hush();
              if (next === "lost") trackOpen("secrets");
              setPage(next);
            }}
            onTravel={travel}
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
          <span className={`${DISPLAY} text-5xl text-[#fff3dc]`}>{ahead}</span>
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
