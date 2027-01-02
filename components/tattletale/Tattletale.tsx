"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ownerHere } from "@/components/account/cloudSync";
import { useCloudSave } from "@/components/account/useAccount";
import { AccountSkinProvider } from "@/components/account/skin";
import GameShell from "@/components/game-kit/GameShell";
import GameMenuButton from "@/components/game-kit/menu/GameMenuButton";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { TATTLETALE_CLOUD } from "@/lib/tattletale/cloudSave";
import { fooledAs, housePage } from "@/lib/tattletale/book";
import { HOUSES } from "@/lib/tattletale/house";
import { learn } from "@/lib/tattletale/memory";
import { NIGHTS } from "@/lib/tattletale/nights";
import { TICKS } from "@/lib/tattletale/round";
import { afterRound } from "@/lib/tattletale/save";
import type { QuietId } from "@/lib/tattletale/quiet";
import { marksWon } from "@/lib/tattletale/score";
import {
  type Beat,
  isWon,
  marksOf,
  placeOf,
  tell as tellOf,
} from "@/lib/tattletale/story";
import type {
  HouseId,
  KindId,
  Own,
  Round,
  RoundEvent,
  Sort,
} from "@/lib/tattletale/types";
import { TATTLETALE_VERSION } from "@/lib/tattletale/version";
import { HOUSE_WORDS, nightCue } from "@/lib/tattletale/voice/aboard";
import { type HouseCue, SCRIPT } from "@/lib/tattletale/voice/script";
import { Ear } from "./audio/ear";
import { useCaption, useTattleSound } from "./audio/useTattleSound";
import { setInk } from "./engine/bubble";
import { Game } from "./engine/Game";
import type { Hit, Way } from "./engine/hands";
import { pointers } from "./engine/pointers";
import { tattleDisplay, tattleText } from "./fonts";
import { TATTLETALE_MENU } from "./menuLook";
import { lessons, note } from "./lessons";
import { captions, lastPlace, told } from "./options";
import {
  earn,
  readSave,
  reloadSave,
  startOver,
  useSave,
  writeSave,
} from "./progress";
import { gatherStars, keepPhoto } from "./photos";
import Backdrop from "./ui/Backdrop";
import Book from "./ui/Book";
import Controls from "./ui/Controls";
import Counted, { type CountedKind } from "./ui/Counted";
import Done, { type Result } from "./ui/Done";
import Hud, { type Frames } from "./ui/Hud";
import Leave, { AskLeave } from "./ui/Leave";
import LookAt, { cueFor, wordsOf } from "./ui/LookAt";
import { type Front, FRONTS, frontFor, frontOf, type Side } from "./ui/fronts";
import Nights from "./ui/Nights";
import Notebook from "./ui/Notebook";
import { notesOf } from "./ui/notes";
import Notices from "./ui/Notices";
import Pocket from "./ui/Pocket";
import Settings from "./ui/Settings";
import { DISPLAY, TEXT } from "./ui/style";
import { TATTLETALE_ACCOUNT } from "./accountLook";
import Tell, { cueOf } from "./ui/Tell";
import Title from "./ui/Title";
import Words, { type Said } from "./ui/Words";
import { useHints } from "./useHints";
import { useLater } from "./useLater";
import { useTour } from "./useTour";

/** "title": where, and how. "nights": one of her houses, and which night. */
type Screen = "title" | "nights" | "play" | "tell" | "done";

/** After the photo is down, before a word is said of it. */
const SAID_MS = 500;
/** After it ends, before the house tells. */
const ENDS_MS = 2300;
/** The house tells the first rounds by itself; then only when asked. */
const TELLS = 2;
/** How long a moment of the telling stays by itself. */
const HELD_MS = 3100;

/** The one thing to say of it: your place, or else how it ended. */
function lineOf(r: Round, place: ReturnType<typeof placeOf>): HouseCue {
  if (place) return place.how === "luck" ? "end-luck" : `why-${place.why.is}`;
  if (r.ending === "caught") return "end-caught";
  if (r.ending === "home") return "end-home";
  return r.wasFound ? "end-away" : "end-never";
}

/**
 * Tattletale's root: the title, and one canvas with the house in it, kept from
 * the first time it is wanted, with a few words over it.
 */
export default function Tattletale() {
  const save = useSave();
  const isCalm = usePrefersReducedMotion();
  const hasCaptions = captions.useValue();
  const caption = useCaption();
  const sound = useTattleSound();
  const hints = useHints(sound);

  const [screen, setScreen] = useState<Screen>("title");
  const [page, setPage] = useState<
    "menu" | "notebook" | "leave" | "album" | null
  >(null);
  const [picked, setPicked] = useState<number | null>(null);
  /** The ten things, or only the house's own hiding places. */
  const [sort, setSort] = useState<Sort>("things");
  const [isReady, setIsReady] = useState(false);
  const [isBroken, setIsBroken] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [round, setRound] = useState(0);
  const [way, setWay] = useState<Way>("look");
  const [isPlanning, setIsPlanning] = useState(false);
  const [looked, setLooked] = useState<{ hit: Hit; cue: HouseCue } | null>(
    null
  );
  const [own, setOwn] = useState<readonly { kind: Own; picture: string }[]>([]);
  const [counted, setCounted] = useState<readonly CountedKind[]>([]);
  const [beats, setBeats] = useState<readonly Beat[]>([]);
  const [beat, setBeat] = useState(0);
  const [isHeld, setIsHeld] = useState(false);
  const [isShown, setIsShown] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  /** The same, for when it is put down, and whether it has been. */
  const put = useRef<Result | null>(null);
  const isPut = useRef(false);

  const shell = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game | null>(null);
  const ear = useRef<Ear | null>(null);
  const wish = useRef<Game["wish"]>(null);
  /** As this round began: whose game it was, and what Gran knew. */
  const began = useRef<{ owner: string | null; memory: string }>(null);
  /** What the nights leave for the house. */
  const kept = useRef<Parameters<Game["keep"]>[0]>(null);
  const [frames] = useState<Frames>(() => new Set());
  // A round stays in the house it began in, whatever arrives meanwhile.
  const [at, setAt] = useState<HouseId | null>(null);
  const place = lastPlace.useValue();
  const front: Front =
    frontOf(place) ?? FRONTS.find((f) => f.house === save?.house) ?? FRONTS[0];
  const house = at ?? front.house ?? save?.house ?? "gran";
  /** The one the canvas has in it. */
  const [shown, setShown] = useState<HouseId | null>(null);
  const isThere = isReady && (shown === null || shown === house);
  const night = picked ?? save?.houses[house].reached ?? 1;

  const { isUpdateReady, update } = useGameUpdate("tattletale", {
    saveNow: () => writeSave(readSave()),
    version: TATTLETALE_VERSION,
  });
  useCloudSave(TATTLETALE_CLOUD, { reload: reloadSave });
  useVisibilityPause({
    onHidden: () => setIsHidden(true),
    onVisible: () => setIsHidden(false),
  });

  // The house is built once it is where you are: a real room needs the space.
  const [isWanted, setIsWanted] = useState(false);
  if (!isWanted && save && (front.house || screen !== "title"))
    setIsWanted(true);
  const [news, setNews] = useState(0);
  /** A way to play was pressed before the house was up. */
  const [waiting, setWaiting] = useState<Sort | null>(null);

  const isPaused = page !== null || isHidden;
  const later = useLater(isPaused);
  const lit = useTour(sound, screen === "title" && !isPaused && save !== null);

  // ---- The telling, and how it went

  const done = useCallback(() => {
    later.drop();
    sound.hush();
    game.current?.rest();
    setScreen("done");
    const now = put.current;
    if (!now) return;
    sound.play(now.isWin ? "won" : "lost");
    // Looked at again, after the film: it has all been said.
    if (isPut.current) return;
    isPut.current = true;
    const { never, fooled, home } = now.won;
    const n = [never, fooled, home].filter(Boolean).length;
    for (let i = 0; i < n; i += 1) sound.noise("stamp", 0, 1, 0.62 + i * 0.3);
    later.in(SAID_MS + n * 300, () => sound.say(now.line, true));
  }, [later, sound]);
  const tell = useCallback(() => {
    const g = game.current;
    if (!g) return;
    sound.muffle(0);
    sound.steam(0);
    if (!g.tell()) return done();
    setBeats(g.tale!.beats);
    setBeat(0);
    setIsHeld(false);
    setScreen("tell");
    sound.play("tell");
    sound.noise("rewind");
  }, [done, sound]);
  const onNext = useCallback(() => {
    const g = game.current;
    if (!g?.tale) return;
    later.drop();
    sound.hush();
    setIsHeld(false);
    if (!g.tellOn()) return done();
    setBeat(g.tale!.index);
    sound.noise("rewind");
  }, [done, later, sound]);

  // ---- What the round says

  const finish = (r: Round) => {
    const was = readSave();
    const { id } = r.house;
    const known = was.houses[id].memory;
    // The account's game arrived meanwhile: her notes in it are the ones to
    // keep, not what she made of a round begun without them.
    const memory =
      JSON.stringify(known) === began.current?.memory ? learn(r) : known;
    // Somebody else signed in while it was on: it isn't theirs to have won.
    const owner = began.current?.owner ?? null;
    const isTheirs = owner !== null && ownerHere("tattletale") !== owner;
    const won = marksOf(r);
    const { save: next } = afterRound(
      was,
      id,
      r.night.n,
      won,
      isWon(r),
      memory
    );
    if (!isTheirs) writeSave(next);
    // Into the album with it, if she was fooled.
    const fooled = isTheirs ? null : fooledAs(r);
    if (fooled) {
      const page = housePage(id, fooled.kind);
      earn(page, fooled.stars);
      const photo = game.current?.photo(fooled.t);
      if (photo) keepPhoto(page, fooled.stars, photo);
    }
    const place = placeOf(tellOf(r));
    const now: Result = {
      isWin: isWon(r),
      won,
      line: lineOf(r, place),
      photo: game.current?.photo(place?.t ?? r.tick / TICKS) ?? null,
    };
    put.current = now;
    isPut.current = false;
    setResult(now);
    later.in(ENDS_MS, next.rounds <= TELLS ? tell : done);
  };

  const onEvents = (events: readonly RoundEvent[], r: Round) => {
    ear.current?.hear(events, r);
    hints.hear(events, r);
    for (const e of events) if (e.is === "phew") note(e.id, "kept");
    if (events.some((e) => e.is === "over")) finish(r);
  };
  const onHeld = (b: Beat) => {
    setIsHeld(true);
    sound.noise("clack");
    sound.say(cueOf(b), true);
    later.in(HELD_MS, onNext);
  };
  const onFrame = (g: Game, dt: number) => {
    for (const f of frames) f(g);
    if (g.wish !== wish.current) {
      wish.current = g.wish;
      if (g.wish) {
        setLooked(null);
        sound.noise("tap");
        hints.wished();
      }
    }
    if (g.mode === "play") {
      // She isn't looking: in another room, or with her face to the clock.
      const isFree = g.canPeek || g.round.phase === "count";
      hints.byHand(
        isFree && g.hands.canPlace && !g.round.kid.quiet,
        g.hands.putting
      );
    }
    if (g.mode === "plan") sound.play("plan");
    else if (g.mode === "play")
      sound.play(ear.current!.beat(g.round, g.waits ? 0 : dt));
  };
  const onLook = (hit: Hit) => {
    const r = game.current?.round;
    const cue = r ? cueFor(hit, r) : null;
    setLooked(cue && { hit, cue });
    if (!cue) return;
    hints.looked();
    sound.noise("tap");
    sound.say(cue, true);
  };
  const onInto = () => {
    sound.noise("cloth", 0, 0.5);
    hints.wentIn();
  };
  const onWay = (next: Way) => {
    setWay(next);
    setLooked(null);
  };
  /** Time has stopped, and a hand shows you how to keep quiet. */
  const onShow = (id: QuietId | null) => {
    setIsShown(id !== null);
    if (!id) return;
    hints.clear();
    sound.say(`how-${id}`, true);
  };
  /** She turns to the clock. */
  const onReady = () => {
    const g = game.current;
    if (g?.mode !== "plan") return;
    sound.hush();
    sound.noise("tap");
    setIsPlanning(false);
    setLooked(null);
    (document.activeElement as HTMLElement | null)?.blur();
    const isPlanned = g.wish !== null;
    g.ready();
    hints.begin(readSave().rounds, isPlanned, sort);
  };

  const host = { onEvents, onHeld, onFrame, onLook, onWay, onReady, onInto };
  const latest = useRef(host);
  useEffect(() => {
    latest.current = host;
  });

  const isAwake = save !== null;
  useEffect(() => {
    if (isAwake) gatherStars();
  }, [isAwake]);

  // ---- The canvas, from when it is wanted

  useEffect(() => {
    if (!isWanted) return;
    const family = getComputedStyle(shell.current!).getPropertyValue(
      "--font-tattle-display"
    );
    setInk(`${family}, Georgia, serif`);
    let g: Game;
    try {
      g = new Game(
        canvas.current!,
        {
          onEvents: (e, r) => latest.current.onEvents(e, r),
          onTold: (e, r) => ear.current?.hear(e, r, true),
          onHeld: (b) => latest.current.onHeld(b),
          onFrame: (now, dt) => latest.current.onFrame(now, dt),
          onLook: (hit) => latest.current.onLook(hit),
          onWay: (next) => latest.current.onWay(next),
          onReady: () => latest.current.onReady(),
          onInto: () => latest.current.onInto(),
        },
        HOUSES[readSave().house]
      );
    } catch {
      // No 3D on this device: say so, rather than a black page.
      const late = window.setTimeout(() => setIsBroken(true));
      return () => window.clearTimeout(late);
    }
    game.current = g;
    ear.current = new Ear(sound, g.eye);
    if (kept.current) g.keep(kept.current);
    const up = window.setTimeout(() => setIsReady(true), 60);
    const size = new ResizeObserver(() => g.resize());
    size.observe(canvas.current!);
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !g.isPlaying) return;
      if (e.target instanceof HTMLButtonElement) return;
      if (g.hands.key(e.code, true)) e.preventDefault();
    };
    const release = (e: KeyboardEvent) => void g.hands.key(e.code, false);
    const blur = () => g.hands.cancel();
    // By hand: React's wheel listeners can't keep the page from zooming.
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const box = canvas.current!.getBoundingClientRect();
      g.hands.wheel(
        e.clientX - box.left,
        e.clientY - box.top,
        e.deltaX,
        e.deltaY,
        e.ctrlKey,
        e.deltaMode !== 0
      );
    };
    const sheet = canvas.current!;
    sheet.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", blur);
    const off = createTestHooks("__tattletale", {
      game: g,
      save: readSave,
      ...pointers(g),
    });
    return () => {
      off();
      window.clearTimeout(up);
      size.disconnect();
      sheet.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", blur);
      g.dispose();
      game.current = null;
    };
  }, [sound, isWanted]);

  useEffect(() => {
    const g = game.current;
    if (!g) return;
    // Behind the title nobody sees it.
    g.isPaused = isPaused || screen === "title";
    g.isCalm = isCalm;
    if (isPaused) g.hands.cancel();
    // Closing the menu gives its button the keys back: the game wants them.
    else if (g.isPlaying)
      (document.activeElement as HTMLElement | null)?.blur();
  }, [isPaused, isCalm, isReady, screen]);
  // Only ever before a round: that stays where it is.
  useEffect(() => {
    const isOpen = screen === "title" || screen === "nights";
    if (!isReady || !isOpen || shown === house) return;
    // Building it takes a moment: the old one is gone first, out of sight.
    const id = window.setTimeout(
      () => {
        game.current?.setHouse(HOUSES[house]);
        setShown(house);
      },
      shown ? 220 : 0
    );
    return () => window.clearTimeout(id);
  }, [house, shown, screen, isReady]);
  // Each night has its own weather, and the title shows the one you choose.
  useEffect(() => {
    game.current?.night(night, !isReady);
  }, [night, house, isReady]);
  useEffect(() => {
    if (screen === "title" || screen === "nights") sound.play("title");
  }, [screen, sound]);

  // ---- From one screen to the next

  const begin = (n: number, as: Sort = sort) => {
    if (!isReady && !isBroken) return setWaiting(as);
    setWaiting(null);
    later.drop();
    sound.hush();
    sound.noise("tap");
    setPicked(n);
    setAt(house);
    setSort(as);
    setResult(null);
    setScreen("play");
    setRound((k) => k + 1);
    (document.activeElement as HTMLElement | null)?.blur();
    ear.current?.open();
    setWay("look");
    setIsPlanning(true);
    setLooked(null);
    const { memory } = readSave().houses[house];
    began.current = {
      owner: ownerHere("tattletale"),
      memory: JSON.stringify(memory),
    };
    const g = game.current;
    if (!g) return;
    g.setHouse(HOUSES[house]);
    setShown(house);
    g.start(n, Math.floor(Math.random() * 2 ** 31), memory, as);
    const { pocket, gran, things } = g.round;
    const all: Own[] = ["me", ...pocket.map((o) => o.kind)];
    setOwn(all.map((kind) => ({ kind, picture: g.picture(kind) })));
    setCounted(
      gran.mind.counted.map((kind) => ({
        kind,
        picture: g.picture(kind),
        n: things.filter((t) => t.kind === kind).length,
      }))
    );
    hints.plan(as);
  };
  const start = useRef(begin);
  useEffect(() => {
    start.current = begin;
  });
  useEffect(() => {
    if (waiting && isReady && screen === "nights")
      start.current(night, waiting);
  }, [waiting, isReady, screen, night]);
  const onFront = (to: Front) => {
    sound.noise("tap");
    sound.say(to.said, true);
    if (to.id === front.id) return;
    setPicked(null);
    lastPlace.set(to.id);
    if (to.house) writeSave({ ...readSave(), house: to.house });
  };
  const onSide = (side: Side) => {
    sound.hush();
    sound.noise("tap");
    const to = frontFor(front, side);
    // The one that was picked stays picked, wherever this is played.
    if (!to.house) return;
    setScreen("nights");
    sound.say(nightCue(to.house, night), true);
  };
  /** Back to where it was chosen: the same house, and the same night. */
  const toNights = () => {
    later.drop();
    sound.hush();
    sound.muffle(0);
    sound.steam(0);
    hints.clear();
    setPage(null);
    setResult(null);
    setPicked(night);
    // Somebody's account may have brought another one meanwhile.
    const now = readSave();
    if (now.house !== house) writeSave({ ...now, house });
    setAt(null);
    setWaiting(null);
    setScreen("nights");
    game.current?.title();
  };
  /** Only a round that is being played is asked about: nothing else is lost. */
  const onLeave = () => {
    sound.noise("tap");
    if (game.current?.mode === "play") setPage("leave");
    else onBack();
  };
  const onBack = () => {
    if (screen !== "nights") return toNights();
    sound.hush();
    setPage(null);
    setWaiting(null);
    setScreen("title");
  };
  const pointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return [e.pointerId, e.clientX - box.left, e.clientY - box.top] as const;
  };

  // The one thing that is written: what you asked about, or a word of help, or
  // the night as it begins.
  const said: Said | null = looked
    ? { id: looked.cue, ...wordsOf(looked.cue) }
    : hints.hint
      ? { id: hints.hint, line: SCRIPT[hints.hint][0], isHint: true }
      : isPlanning
        ? {
            id: "night",
            name: `Night ${night}`,
            line: SCRIPT[nightCue(house, night)][0],
          }
        : null;

  return (
    <GameShell
      className={`bg-[#0b1638] text-[#fbf0d9] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      <AccountSkinProvider value={TATTLETALE_ACCOUNT}>
        <main
          ref={shell}
          data-testid="tattletale"
          data-screen={screen}
          data-ready={isReady}
          className="absolute inset-0"
        >
          <h1 className="sr-only">Tattletale</h1>
          <canvas
            ref={canvas}
            aria-label={HOUSE_WORDS[house].seen}
            className={`absolute inset-0 size-full touch-none scroll-mb-[env(safe-area-inset-bottom)] transition-opacity ${isThere ? "opacity-100 duration-700" : "opacity-0 duration-200"}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              game.current?.hands.press(...pointer(e), e.pointerType);
            }}
            onPointerMove={(e) => game.current?.hands.move(...pointer(e))}
            onPointerUp={(e) => game.current?.hands.release(e.pointerId)}
            onPointerCancel={(e) => game.current?.hands.lose(e.pointerId)}
            onContextMenu={(e) => e.preventDefault()}
          />
          {!save && (
            <p
              className={`absolute inset-0 grid place-items-center text-5xl ${DISPLAY}`}
            >
              Tattletale
            </p>
          )}
          {isBroken && screen !== "title" && (
            <p
              className={`absolute inset-0 grid place-items-center p-8 text-center text-xl ${TEXT}`}
            >
              This device can&apos;t draw Gran&apos;s house. Try another
              browser.
            </p>
          )}

          {screen !== "title" && (
            <div
              // safe-area-ok: the night comes down a little, behind the way out
              className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-[linear-gradient(to_bottom,rgba(7,11,30,.6),rgba(7,11,30,.3)_50%,transparent)] short:h-24"
            />
          )}
          {screen === "play" && (
            <>
              {/* The night comes up a little, for what is written on it. */}
              <div
                // safe-area-ok: a wash behind the words
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-[linear-gradient(to_top,rgba(7,11,30,.8),rgba(7,11,30,.62)_38%,rgba(7,11,30,.2)_76%,transparent)] max-sm:h-64 short:h-24`}
              />
              <Hud frames={frames} />
              {looked && (
                <LookAt
                  key={JSON.stringify(looked.hit)}
                  hit={looked.hit}
                  frames={frames}
                />
              )}
              {(isPlanning || way === "look") && <Counted all={counted} />}
              <Words
                said={said}
                caption={hasCaptions && !isShown ? caption : null}
              />
              <Pocket
                key={round}
                frames={frames}
                game={game}
                own={own}
                isPlanning={isPlanning}
                onName={(kind) => onLook({ on: "pocket", kind })}
              />
              <Controls
                frames={frames}
                game={game}
                way={way}
                place={house === "boat" ? "boat" : "house"}
                isPlanning={isPlanning}
                onReady={onReady}
                onShow={onShow}
              />
            </>
          )}

          {(screen === "title" || screen === "nights") && save && (
            <Backdrop front={front} isGone={screen === "nights" && isThere} />
          )}
          {screen === "nights" && save && (
            <Nights
              save={save}
              house={house}
              night={night}
              onNight={(n) => {
                setPicked(n);
                sound.noise("tap");
                sound.say(nightCue(house, n), true);
              }}
              onPlay={(as) => begin(night, as)}
              onKept={(now) => {
                kept.current = now;
                game.current?.keep(now);
              }}
            />
          )}
          {screen === "title" && save && (
            <div className="tattle-in">
              <Title
                front={front}
                onFront={onFront}
                onSide={onSide}
                onAlbum={() => {
                  sound.hush();
                  sound.noise("tap");
                  setPage("album");
                }}
                lit={lit}
                news={news}
              />
            </div>
          )}
          {screen === "tell" && (
            <Tell
              house={house}
              beats={beats}
              index={beat}
              isHeld={isHeld}
              onNext={onNext}
              onSkip={done}
            />
          )}
          {screen === "done" && result && (
            <Done
              result={result}
              hasNext={night < NIGHTS.length}
              onAgain={() => begin(night)}
              onNext={() => begin(Math.min(NIGHTS.length, night + 1))}
              onReplay={tell}
            />
          )}
          {screen !== "title" && <Leave onLeave={onLeave} />}

          <Notices
            screen={
              save && screen !== "play" && screen !== "tell" ? screen : null
            }
            isCovered={page !== null}
            isUpdateReady={isUpdateReady}
            onUpdate={update}
            isWorthKeeping={save !== null && marksWon(save) > 0}
            onTall={setNews}
          />
          <div
            className={`pointer-events-none absolute top-0 right-0 z-10 ${SAFE_TOP} pr-[max(0.75rem,env(safe-area-inset-right))]`}
          >
            <GameMenuButton
              look={TATTLETALE_MENU}
              onOpen={() => setPage("menu")}
            />
          </div>
          {page === "notebook" && save && (
            <Notebook
              notes={notesOf(save.houses[house].memory, house)}
              picture={(kind: KindId) => game.current?.picture(kind) ?? null}
              onClose={() => setPage(null)}
            />
          )}
          {page === "album" && (
            <Book at={front.id} sound={sound} onClose={() => setPage(null)} />
          )}
          {page === "leave" && (
            <AskLeave onLeave={toNights} onStay={() => setPage(null)} />
          )}
          {page === "menu" && (
            <Settings
              isOut={screen !== "title"}
              onNotebook={() => setPage("notebook")}
              onLeave={onBack}
              onStartOver={() => {
                toNights();
                setScreen("title");
                startOver();
                told.set([]);
                lessons.set({});
                setPicked(null);
              }}
              onClose={() => setPage(null)}
            />
          )}
        </main>
      </AccountSkinProvider>
    </GameShell>
  );
}
