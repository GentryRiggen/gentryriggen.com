"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CloudInvite from "@/components/account/CloudInvite";
import { useCloudSave } from "@/components/account/useAccount";
import GameShell from "@/components/game-kit/GameShell";
import { useGameServiceWorker } from "@/components/game-kit/useGameServiceWorker";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import { trackDone, trackFound, trackOpen } from "@/lib/bug-safari/analytics";
import { ALL_PICTURES } from "@/lib/bug-safari/art";
import { BABIES, type BabyId, type RaiseStep } from "@/lib/bug-safari/babies";
import {
  ALL_BUGS,
  BUG_IDS,
  BUGS,
  HIDEOUTS,
  bugsIn,
  PLACES,
  type BugId,
  type PlaceId,
} from "@/lib/bug-safari/bugs";
import { CHANGELOG } from "@/lib/bug-safari/changelog";
import { BUG_SAFARI_CLOUD } from "@/lib/bug-safari/cloudSave";
import {
  callFor,
  helperTitle,
  RESCUE_COUNT,
  RESCUE_PLACES,
  RESCUE_WORDS,
  type Help,
  type RescuePlace,
} from "@/lib/bug-safari/helps";
import { hideLevel, isSneaky } from "@/lib/bug-safari/hiding";
import { newMystery, whyNot, type Mystery } from "@/lib/bug-safari/mystery";
import {
  helpsDone,
  kindsMet,
  meet,
  newPlace,
  starsOf,
} from "@/lib/bug-safari/progress";
import { isReady } from "@/lib/bug-safari/rareTrail";
import {
  HAT_IDS,
  HAT_NAMES,
  HAT_WORDS,
  type HatId,
} from "@/lib/bug-safari/hats";
import { RACE_WORDS, rivals } from "@/lib/bug-safari/race";
import { isRareId, RARES, type RareId } from "@/lib/bug-safari/rare";
import { TRICKS, type TrickId } from "@/lib/bug-safari/tricks";
import { BUG_SAFARI_VERSION } from "@/lib/bug-safari/version";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { useBugAudio } from "./audio/useBugAudio";
import type { Explore, ExploreOptions } from "./engine/explore";
import type { Inspect, SpotOnScreen } from "./engine/inspect";
import type { Race } from "./engine/race";
import type { Raise } from "./engine/raise";
import type { Stage } from "./engine/stage";
import type { TrickMode } from "./engine/tricks/base";
import { bugDisplay, bugHand } from "./fonts";
import {
  readProgress,
  reloadProgress,
  useProgress,
  writeProgress,
} from "./progressStore";
import Babies from "./ui/Babies";
import BugBook from "./ui/BugBook";
import Cheer, { cheerWords, type CheerNews } from "./ui/Cheer";
import DressUp, { DressPhoto } from "./ui/DressUp";
import ExploreHud, { HoldRing, RING_LENGTH } from "./ui/ExploreHud";
import { Confetti } from "./ui/kit";
import { HandOver, HiderPick, HideHud } from "./ui/HideGame";
import MysteryCard from "./ui/MysteryCard";
import LookPanel, { type LookTool } from "./ui/LookPanel";
import NameAsk from "./ui/NameAsk";
import RaceHud, { RacePick } from "./ui/RaceHud";
import RaiseHud from "./ui/RaiseHud";
import RescueHud from "./ui/RescueHud";
import SafariMap from "./ui/SafariMap";
import Settings from "./ui/Settings";
import Title from "./ui/Title";
import TrickHud from "./ui/TrickHud";
import Tricks from "./ui/Tricks";
import WhatsNew from "./ui/WhatsNew";
import { keepPicture, polaroid } from "./snap";
import { useNews } from "./useNews";

type Engine = typeof import("./engine");
type Screen =
  | "title"
  | "name"
  | "map"
  | "place"
  | "garden"
  | "book"
  | "babies"
  | "raise"
  | "rescue"
  | "tricks"
  | "trick"
  | "dress"
  | "racers"
  | "race"
  | "mystery"
  | "hiders"
  | "hiding"
  | "handover"
  | "seeking";

interface Look {
  id: BugId;
  from: "catch" | "garden" | "book";
  isNew: boolean;
  isRare?: boolean;
}

/** Long enough to hear, then out of the way of the bugs. */
const captionMs = (text: string) => 3500 + text.length * 70;

/** Bugs met before a grown-up is asked, once, about signing in. */
const INVITE_AT = 5;

const LEG_WORDS: Record<number, string> = {
  0: "No legs at all! It uses strong muscles to slide and squeeze along.",
  6: "Six legs! Every insect has six legs.",
  8: "Eight legs! So it isn't an insect. It's a spider!",
  10: "Ten legs, if you count the claws! It isn't an insect. It's a crab!",
  14: "Fourteen legs! It isn't an insect. It's a cousin of crabs and shrimp.",
  30: "Thirty legs, fifteen on each side! It isn't an insect. It's a centipede!",
  200: "We counted twenty, and there are lots more! A millipede like this has about two hundred.",
};

/** Where counting them needs another word. */
const LEG_WORDS_OF: Partial<Record<BugId, string>> = {
  hermitcrab:
    "You can see six, with the claws. Four tiny ones hide in the shell and hold on. That makes ten!",
  snail: "No legs at all! A snail slides along on one big, sticky foot.",
  slug: "No legs at all! A slug slides along on one big, slimy foot.",
  earthworm:
    "No legs at all! It grips the dirt with tiny bristles, then stretches and squeezes along.",
  inchworm:
    "Six real legs in front, and four soft, squishy ones at the back to hold on. That makes ten!",
  springtail:
    "Six legs! But it isn't quite an insect. It's an insect's little cousin.",
  scorpion:
    "Eight legs! The big pincers aren't legs. It isn't an insect. It's a spider's cousin!",
  velvetmite:
    "Eight legs! So it isn't an insect. It's a mite, and mites are cousins of spiders.",
  waterscorpion:
    "Six legs, so it's an insect! A real scorpion has eight. The front two are for grabbing.",
  glowworm: "Six legs! So it isn't a worm at all. It's a beetle!",
  railroadworm: "Six legs! So it isn't a worm at all. It's a beetle!",
};

const withA = (name: string) =>
  `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`;

/**
 * Bug Safari's root. One canvas stays up the whole time and the engine swaps
 * what is on it; everything to tap or read is ordinary HTML over the top.
 */
export default function BugSafari() {
  const progress = useProgress();
  const isReduced = usePrefersReducedMotion();
  const { isUpdateReady, update } = useGameUpdate("bug-safari", {
    // Every find is saved as it happens.
    saveNow: () => writeProgress(readProgress()),
    version: BUG_SAFARI_VERSION,
    serviceWorker: true,
  });
  useCloudSave(BUG_SAFARI_CLOUD, { reload: reloadProgress });
  useGameServiceWorker("bug-safari", { extraUrls: ALL_PICTURES });

  const [screen, setScreen] = useState<Screen>("title");
  const [place, setPlace] = useState<PlaceId>("meadow");
  const [bookFrom, setBookFrom] = useState<"map" | "place" | "garden">("map");
  const [look, setLook] = useState<Look | null>(null);
  const [lookText, setLookText] = useState("");
  const [active, setActive] = useState<LookTool | number | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [cheers, setCheers] = useState<CheerNews[]>([]);
  const [caption, setCaption] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isNewsOpen, setIsNewsOpen] = useState(false);
  const [isCurtain, setIsCurtain] = useState(true);
  const [hasNo3d, setHasNo3d] = useState(false);
  const [baby, setBaby] = useState<BabyId>("monarch");
  const [trick, setTrick] = useState<TrickId>("shake");
  const [model, setModel] = useState<BugId>("ladybug");
  const [hat, setHat] = useState<HatId | null>(null);
  const [order, setOrder] = useState<BugId[] | null>(null);
  const [photo, setPhoto] = useState<{ url: string; title: string } | null>(
    null
  );
  const [raiseStep, setRaiseStep] = useState<RaiseStep>("egg");
  const [saved, setSaved] = useState(0);
  const [isAllSaved, setIsAllSaved] = useState(false);
  const [rescueAt, setRescueAt] = useState<RescuePlace>("pond");
  const [mystery, setMystery] = useState<Mystery | null>(null);
  const [clues, setClues] = useState(1);
  const [trail, setTrail] = useState<RareId | null>(null);
  const [hidden, setHidden] = useState<{ id: BugId; at: number } | null>(null);
  const [isDry, setIsDry] = useState(false);

  const { play, sing, say } = useBugAudio(
    (screen === "place" && place === "night") ||
      (look !== null && BUGS[look.id].place === "night")
  );

  const news = useNews(progress !== null && kindsMet(progress) > 0);

  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const stage = useRef<Stage | null>(null);
  const explore = useRef<Explore | null>(null);
  const inspect = useRef<Inspect | null>(null);
  const raise = useRef<Raise | null>(null);
  const race = useRef<Race | null>(null);
  const trickMode = useRef<TrickMode | null>(null);
  const ring = useRef<HTMLDivElement>(null);
  const arc = useRef<SVGCircleElement>(null);
  const spots = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const waitingCheers = useRef<CheerNews[]>([]);
  const heldAt = useRef(0);
  const asked = useRef<{ id: BugId; times: number } | null>(null);
  const captionTimer = useRef(0);
  const savedTimer = useRef(0);
  const lastCall = useRef<BugId[]>([]);
  const lastMysteries = useRef<BugId[]>([]);
  const hints = useRef(0);
  const waitingTitle = useRef("");
  const showing = useRef(0);

  /** Says it and shows it, for a while or until something else is said. */
  const tell = useCallback(
    (text: string, isLasting = false) => {
      say(text);
      setCaption(text);
      window.clearTimeout(captionTimer.current);
      if (!isLasting) {
        captionTimer.current = window.setTimeout(
          () => setCaption(""),
          captionMs(text)
        );
      }
    },
    [say]
  );

  const tellLook = (text: string, about: LookTool | number | null) => {
    setLookText(text);
    setActive(about);
    say(text);
  };

  /** Hides the swap: building a place takes a moment on an old iPad. */
  const behindCurtain = (work: () => void) => {
    setIsCurtain(true);
    window.setTimeout(() => {
      work();
      window.setTimeout(() => setIsCurtain(false), 90);
    }, 230);
  };

  const hideCounter = () => {
    if (counter.current) counter.current.style.visibility = "hidden";
  };

  const showSpots = (at: SpotOnScreen[]) => {
    const box = spots.current;
    if (!box) return;
    at.forEach((spot, i) => {
      const dot = box.children[i] as HTMLElement | undefined;
      if (!dot) return;
      dot.style.transform = `translate(${spot.x}px, ${spot.y}px) translate(-50%, -50%)`;
      dot.style.visibility = spot.isVisible ? "visible" : "hidden";
    });
  };

  const startLook = (next: Look, text: string, about: number | null) => {
    const e = engine.current;
    if (!e || !stage.current) return;
    setLook(next);
    setIsLeaving(false);
    setCaption("");
    hideCounter();
    stage.current.setMode(
      (s) =>
        (inspect.current = e.createInspect({
          bug: next.id,
          isRare: next.isRare,
          isReduced,
          events: {
            onSpots: showSpots,
            onCount: (n, x, y) => {
              say(String(n));
              play("star");
              const badge = counter.current;
              if (!badge) return;
              badge.textContent = String(n);
              badge.style.visibility = "visible";
              badge.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
            },
            onCounted: () => {
              hideCounter();
              latest.current.tellLook(
                LEG_WORDS_OF[next.id] ?? LEG_WORDS[BUGS[next.id].legs],
                "legs"
              );
            },
            onPoke: () => play("poke"),
            onGone: () => latest.current.endLook(),
          },
        })(s)),
      true
    );
    tellLook(text, about);
  };

  const onCatch = (
    id: BugId,
    { by, isRare = false }: { by?: TrickId; isRare?: boolean } = {}
  ) => {
    const before = { ...readProgress() };
    if (by)
      before.tricked = {
        ...before.tricked,
        [by]: (before.tricked[by] ?? 0) + 1,
      };
    const rareId = isRare && isRareId(id) ? id : null;
    const isFirstRare = rareId !== null && !before.rare[rareId];
    if (rareId)
      before.rare = {
        ...before.rare,
        [rareId]: (before.rare[rareId] ?? 0) + 1,
      };
    const {
      progress: after,
      isNew,
      secret,
      rank,
      place: opened,
    } = meet(before, id);
    const news: CheerNews[] = [];
    const home = BUGS[id].place;
    if (isNew && bugsIn(home).every((bug) => after.met[bug.id]))
      news.push({ kind: "all", place: home });
    if (rank) news.push({ kind: "rank", name: rank.name });
    const level = hideLevel(after.met[id] ?? 0);
    if (
      isSneaky(id) &&
      (level === 3 || level === 4) &&
      level > hideLevel(before.met[id] ?? 0)
    )
      news.push({ kind: "seeker", bug: id, level });
    const isSolved = mystery?.id === id && screen !== "seeking";
    if (isSolved) {
      setMystery(null);
      news.push({ kind: "solved", bug: id });
    }
    if (screen === "seeking") news.push({ kind: "found", bug: id });
    // A guess at the mystery that wasn't it: what gives it away.
    const isWrong = mystery !== null && !isSolved && screen === "place";
    if (opened) {
      after.seenPlaces = [...after.seenPlaces, opened];
      news.push({ kind: "place", place: opened });
    }
    waitingCheers.current = news;
    writeProgress(after);
    if (isNew) trackFound(id, kindsMet(after));
    play(isNew || rareId ? "new" : "again");
    const { name, secrets } = BUGS[id];
    const star = secret ?? Math.floor(Math.random() * secrets.length);
    startLook(
      { id, from: "catch", isNew: isNew || isFirstRare, isRare },
      rareId
        ? `Wow! ${withA(RARES[rareId].name)}! ${RARES[rareId].text}`
        : isWrong && secret === null
          ? `It's ${withA(name)}! ${whyNot(id, mystery.id)}`
          : isNew
            ? `You found ${withA(name)}! ${secrets[star]}`
            : secret === null
              ? `Hello again, ${name}! ${secrets[star]}`
              : `It's ${withA(name)}! Here's a new secret. ${secrets[star]}`,
      rareId || (isWrong && secret === null) ? null : star
    );
  };

  const endLook = () => {
    const from = look?.from;
    const id = look?.id;
    inspect.current = null;
    setLook(null);
    setIsLeaving(false);
    setActive(null);
    hideCounter();
    setCaption("");
    // The place kept waiting comes back; the map's book has none.
    if (!stage.current?.restore()) stage.current?.setMode(null);
    if (from === "book") {
      stage.current?.setPaused(true);
      return;
    }
    if (from === "catch" && id) {
      const news = waitingCheers.current;
      waitingCheers.current = [];
      if (waitingTitle.current) {
        news.unshift({ kind: "rank", name: waitingTitle.current });
        waitingTitle.current = "";
      }
      if (news.length) startCheers(news);
      else if (screen === "place" && kindsMet(readProgress()) < 4)
        tell(
          "Bye bye! Now slide the ground with your finger to find more bugs."
        );
    }
  };

  const startCheers = (news: CheerNews[]) => {
    setCheers(news);
    if (news.length === 0) return;
    play("cheer");
    say(cheerWords(news[0]));
  };

  const enter = (
    scene: PlaceId | "garden",
    isLive = true,
    extra: Pick<ExploreOptions, "rescues" | "trail" | "hiding"> = {}
  ) => {
    const e = engine.current;
    if (!e || !stage.current) return;
    const isGarden = scene === "garden";
    heldAt.current = 0;
    asked.current = null;
    const met = readProgress().met;
    stage.current.setMode(
      (s) =>
        (explore.current = e.createExplore({
          scene,
          bugs: ALL_BUGS.filter((bug) =>
            isGarden
              ? !isLive || met[bug.id]
              : bug.place === scene && !bug.trick
          ).map((bug) => bug.id),
          isGarden,
          timesOf: (id) => readProgress().met[id] ?? 0,
          isReduced,
          isLive,
          ...extra,
          events: {
            onCatch: (id, isRare) => {
              if (isGarden) {
                const known = starsOf(readProgress(), id);
                const star = Math.floor(Math.random() * Math.max(1, known));
                latest.current.startLook(
                  { id, from: "garden", isNew: false },
                  `Hello, ${BUGS[id].name}! ${BUGS[id].secrets[star]}`,
                  star
                );
              } else latest.current.onCatch(id, { isRare });
            },
            onHelp: (help) => latest.current.onHelp(help),
            onTrouble: (help) => {
              play("trouble");
              tell(help.ask);
            },
            onHold: (info) => latest.current.onHold(info),
            onPeek: (isFound) => {
              play("lift");
              if (!isFound) {
                play("empty");
                tell("Nobody home! Try another one.");
              }
            },
            onDodge: (id) => {
              heldAt.current = 0;
              play("boing");
              tell(
                id === "dragonfly"
                  ? "Whoosh! So fast! Try again."
                  : "Boing! It jumped! Try again."
              );
            },
            onGrab: () => play("grab"),
            onSwoop: () => play("swoop"),
          },
        })(s))
    );
  };

  const onHelp = (help: Help) => {
    const { id } = help;
    heldAt.current = 0;
    const p = readProgress();
    writeProgress({
      ...p,
      helped: { ...p.helped, [id]: (p.helped[id] ?? 0) + 1 },
    });
    play("help");
    tell(help.thanks);
    const helps = helpsDone(p) + 1;
    const title = helperTitle(helps);
    if (title && title !== helperTitle(helps - 1))
      waitingTitle.current = title.name;
    const now = saved + 1;
    if (screen === "rescue") {
      setSaved(now);
      if (now < RESCUE_COUNT) return;
      trackDone("rescue");
    } else if (!waitingTitle.current) return;
    // The last one goes home first, and its own words are heard.
    window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => {
      const name = waitingTitle.current;
      // Looking closely at somebody: it waits, and is told after a catch.
      if (name && inspect.current) return;
      if (screen === "rescue") {
        play("cheer");
        setIsAllSaved(true);
        tell(RESCUE_WORDS[rescueAt].done, true);
      }
      if (!name) return;
      waitingTitle.current = "";
      const title: CheerNews = { kind: "rank", name };
      // Never in place of the news that is on the screen.
      if (showing.current > 0) setCheers((now) => [...now, title]);
      else startCheers([title]);
    }, captionMs(help.thanks));
  };

  const onHold = (
    info: { x: number; y: number; progress: number; isHelp: boolean } | null
  ) => {
    const node = ring.current;
    if (!node || !arc.current) return;
    if (!info) {
      node.style.visibility = "hidden";
      const was = heldAt.current;
      heldAt.current = 0;
      // Let go too soon, and nobody caught yet: say how it's done.
      if (was > 0 && was < 0.9 && kindsMet(readProgress()) === 0 && !look)
        tell("Almost! Keep your finger there until the circle is full.");
      return;
    }
    heldAt.current = info.progress;
    node.style.visibility = "visible";
    node.style.transform = `translate(${info.x}px, ${info.y}px) translate(-50%, -50%)`;
    arc.current.style.strokeDashoffset = String(
      RING_LENGTH * (1 - info.progress)
    );
    arc.current.style.stroke = info.isHelp ? "#ff8398" : "#ffc83a";
  };

  const goPlace = (id: PlaceId, looking: RareId | null = null) => {
    trackOpen(id);
    window.clearTimeout(savedTimer.current);
    behindCurtain(() => {
      setPlace(id);
      setScreen("place");
      setTrail(null);
      stage.current?.setPaused(false);
      enter(id, true, { trail: looking });
      tell(
        looking
          ? `Look at every ${BUGS[looking].name} you see. One day soon, one will be a different colour!`
          : PLACES[id].hello
      );
    });
  };

  const sayClue = (text: string) => {
    play("tap");
    say(text);
  };

  /** The one being worked out, or a new one. */
  const goMystery = (isNew = false) => {
    const next =
      isNew || !mystery
        ? newMystery(readProgress(), lastMysteries.current)
        : mystery;
    if (!next) return;
    behindCurtain(() => {
      setScreen("mystery");
      setCaption("");
      explore.current = null;
      stage.current?.setMode(null);
      if (next === mystery) {
        say(next.clues[clues - 1]);
        return;
      }
      lastMysteries.current = [...lastMysteries.current, next.id].slice(-6);
      setMystery(next);
      setClues(1);
      say(`Who am I? ${next.clues[0]}`);
    });
  };

  const goHiders = () => {
    behindCurtain(() => {
      setScreen("hiders");
      setCaption("");
      setHidden(null);
      explore.current = null;
      stage.current?.setMode(null);
      say("Which one will you hide?");
    });
  };

  const goHiding = (id: BugId) => {
    behindCurtain(() => {
      setModel(id);
      setScreen("hiding");
      enter(BUGS[id].place, true, {
        hiding: { id, at: null, onSpot: () => play("poke") },
      });
      explore.current?.lookAt(id);
      tell(
        "Tap a yellow dot to hide it there. Slide to see more places!",
        true
      );
    });
  };

  const hideHere = () => {
    const at = explore.current?.spot() ?? -1;
    if (at < 0) return;
    play("new");
    behindCurtain(() => {
      setHidden({ id: model, at });
      setScreen("handover");
      setCaption("");
      explore.current = null;
      stage.current?.setMode(null);
      say("All hidden! Now give it to somebody else. No peeking!");
    });
  };

  const goSeeking = () => {
    if (!hidden) return;
    const { id, at } = hidden;
    hints.current = 0;
    play("tap");
    behindCurtain(() => {
      setScreen("seeking");
      enter(BUGS[id].place, true, { hiding: { id, at } });
      tell(
        `Somebody hid the ${BUGS[id].name}! Can you find it? Hold your finger on it.`,
        true
      );
    });
  };

  const hintHidden = () => {
    if (!hidden) return;
    play("tap");
    hints.current += 1;
    if (hints.current === 1) {
      tell(HIDEOUTS[hidden.id] ?? BUGS[hidden.id].clue, true);
      return;
    }
    explore.current?.lookAt(hidden.id);
    tell("You're getting warm! It's in front of you now. Look closely…", true);
  };

  const goRescue = (at: RescuePlace = "pond") => {
    trackOpen("rescue");
    window.clearTimeout(savedTimer.current);
    behindCurtain(() => {
      setScreen("rescue");
      setSaved(0);
      setIsAllSaved(false);
      setRescueAt(at);
      const rescues = callFor(at, lastCall.current);
      lastCall.current = rescues.map((help) => help.bug);
      enter(at, true, { rescues });
      play("trouble");
      tell(RESCUE_WORDS[at].hello, true);
    });
  };

  const goBabies = () => {
    behindCurtain(() => {
      setScreen("babies");
      setCaption("");
      raise.current = null;
      stage.current?.setMode(null);
      say("Who shall we raise?");
    });
  };

  const goGarden = () => {
    trackOpen("garden");
    behindCurtain(() => {
      setScreen("garden");
      enter("garden");
      tell(
        "This is your garden! Every bug you've met lives here. Tap one to say hello."
      );
    });
  };

  const goTricks = () => {
    trackOpen("tricks");
    behindCurtain(() => {
      setScreen("tricks");
      setCaption("");
      trickMode.current = null;
      stage.current?.setMode(null);
      say("Which trick shall we try?");
    });
  };

  const goTrick = (id: TrickId) => {
    const e = engine.current;
    if (!e) return;
    trackOpen(id);
    behindCurtain(() => {
      setTrick(id);
      setScreen("trick");
      stage.current?.setMode(
        (s) =>
          (trickMode.current = e.createTrick({
            trick: id,
            isReduced,
            starsOf: (bug) => starsOf(readProgress(), bug),
            times: readProgress().tricked[id] ?? 0,
            events: {
              onCatch: (bug) => latest.current.onCatch(bug, { by: id }),
              onSay: (text) => tell(text),
              onSound: play,
            },
          })(s))
      );
      tell(TRICKS[id].hello);
    });
  };

  /** Onto the stand in its hat. */
  const poseFor = (id: BugId, wear: HatId | null) => {
    const e = engine.current;
    if (!e) return;
    setModel(id);
    setHat(wear);
    stage.current?.setMode(
      (s) =>
        (inspect.current = e.createInspect({
          bug: id,
          isReduced,
          events: {
            onSpots: () => {},
            onCount: () => {},
            onCounted: () => {},
            onPoke: () => play("poke"),
            onGone: () => {},
          },
        })(s))
    );
    inspect.current?.wear(wear);
  };

  const goDress = () => {
    trackOpen("dress");
    behindCurtain(() => {
      const p = readProgress();
      const known = ALL_BUGS.filter((bug) => p.met[bug.id]);
      const { id } = known[Math.floor(Math.random() * known.length)];
      setScreen("dress");
      setCaption("");
      setPhoto(null);
      poseFor(id, HAT_IDS[Math.floor(Math.random() * HAT_IDS.length)]);
      say("Pick a bug, and pick a hat. Then say cheese!");
    });
  };

  const onHat = (id: HatId | null) => {
    setHat(id);
    inspect.current?.wear(id);
    play(id ? "boing" : "tap");
    if (id)
      say(
        `${HAT_NAMES[id]}! ${HAT_WORDS[HAT_IDS.indexOf(id) % HAT_WORDS.length]}`
      );
  };

  const snap = () => {
    const s = stage.current;
    const root = canvas.current;
    if (!s || !root) return;
    const { width, height } = s.size();
    const isWide = width > height * 1.1;
    const { name } = BUGS[model];
    const title = hat ? `${name}, looking fancy` : name;
    const card = polaroid(
      s.photo(),
      isWide ? { x: 0.32, y: 0.5 } : { x: 0.5, y: 0.33 },
      title,
      getComputedStyle(root).fontFamily
    );
    play("swoop");
    say("Say cheese! What a lovely photo.");
    setPhoto({ url: card.toDataURL("image/jpeg", 0.88), title });
  };

  const goRacers = () => {
    trackOpen("race");
    behindCurtain(() => {
      setScreen("racers");
      setCaption("");
      race.current = null;
      stage.current?.setMode(null);
      say(RACE_WORDS.pick);
    });
  };

  const goRace = (id: BugId) => {
    const e = engine.current;
    if (!e) return;
    const p = readProgress();
    const met = ALL_BUGS.map((bug) => bug.id).filter((one) => p.met[one]);
    // A first race still has somebody in every lane.
    const from = met.length >= 4 ? met : bugsIn("meadow").map((bug) => bug.id);
    const call = (line: string, one: BugId) =>
      tell(line.replace("{name}", BUGS[one].name));
    behindCurtain(() => {
      setModel(id);
      setOrder(null);
      setScreen("race");
      stage.current?.setMode(
        (s) =>
          (race.current = e.createRace({
            racers: [id, ...rivals(id, from)],
            isReduced,
            events: {
              onOff: () => {
                play("cheer");
                tell(RACE_WORDS.off);
              },
              onHalf: () => tell(RACE_WORDS.half),
              onDawdle: (one, what) => {
                const lines = RACE_WORDS.dawdle[what];
                play(
                  what === "snack"
                    ? "munch"
                    : what === "nap"
                      ? "night"
                      : "empty"
                );
                call(lines[Math.floor(Math.random() * lines.length)], one);
              },
              onSprint: (one) => {
                play("boing");
                call(RACE_WORDS.sprint, one);
              },
              onStep: () => {},
              onDone: (all) => {
                play("cheer");
                setCaption("");
                setOrder([...all]);
                say(
                  all[0] === id
                    ? `Hooray for ${BUGS[id].name}! And a ribbon for everybody!`
                    : `${BUGS[all[0]].name} is first, and there's a ribbon for everybody!`
                );
              },
            },
          })(s))
      );
      tell(RACE_WORDS.ready);
    });
  };

  const goMap = () => {
    window.clearTimeout(savedTimer.current);
    behindCurtain(() => {
      setScreen("map");
      setCaption("");
      explore.current = null;
      raise.current = null;
      trickMode.current = null;
      race.current = null;
      inspect.current = null;
      stage.current?.setMode(null);
      // A new version may have brought places that are open already.
      const p = readProgress();
      const opened = newPlace(p);
      if (opened) {
        writeProgress({ ...p, seenPlaces: [...p.seenPlaces, opened] });
        startCheers([{ kind: "place", place: opened }]);
      } else say("Where shall we go?");
    });
  };

  const goRaise = (id: BabyId) => {
    const e = engine.current;
    if (!e) return;
    const { words, eating, waiting, ready } = BABIES[id];
    trackOpen("raise");
    behindCurtain(() => {
      setScreen("raise");
      setBaby(id);
      setRaiseStep("egg");
      setIsDry(false);
      stage.current?.setMode(
        (s) =>
          (raise.current = e.createRaise({
            baby: id,
            isReduced,
            events: {
              onStep: (step) => {
                setRaiseStep(step);
                play(
                  step === "eat"
                    ? "hatch"
                    : step === "fly"
                      ? "free"
                      : step === "done"
                        ? "cheer"
                        : "again"
                );
                tell(words[step] ?? "", true);
                if (step !== "done") return;
                trackDone(id);
                const p = readProgress();
                writeProgress({ ...p, raised: p.raised + 1 });
              },
              onTick: (step, n) => {
                if (step === "open") {
                  setIsDry(true);
                  tell(ready, true);
                } else if (step === "eat" && n <= eating.length) {
                  tell(eating[n - 1], true);
                } else if (step === "wait" && n <= waiting.length) {
                  tell(waiting[n - 1], true);
                }
              },
            },
          })(s))
      );
      tell(words.egg, true);
    });
  };

  const act = () => {
    if (raiseStep === "eat") play("munch");
    if (raiseStep === "wait") play("night");
    raise.current?.act();
  };

  const openBook = (from: "map" | "place" | "garden") => {
    play("tap");
    trackOpen("book");
    setBookFrom(from);
    setTrail(null);
    setCaption("");
    setScreen("book");
    // The place waits under the book, asleep.
    stage.current?.setPaused(true);
    say("Your Bug Book!");
  };

  const closeBook = () => {
    play("tap");
    setCaption("");
    setScreen(bookFrom);
    stage.current?.setPaused(false);
  };

  const openPage = (id: BugId) => {
    setTrail(null);
    const p = readProgress();
    if (!starsOf(p, id)) {
      play("locked");
      const clue = BUGS[id].clue;
      tell(`Who am I? ${clue}`);
      return;
    }
    play("tap");
    stage.current?.setPaused(false);
    startLook(
      { id, from: "book", isNew: false },
      `${BUGS[id].name}. ${BUGS[id].secrets[0]}`,
      0
    );
  };

  const openRare = (id: RareId) => {
    const p = readProgress();
    const home = PLACES[BUGS[id].place].name;
    setTrail(null);
    if (!p.rare[id]) {
      if (!isReady(p, id)) {
        play("locked");
        tell(
          p.met[id]
            ? `A rare colour! Learn all three secrets of the ${BUGS[id].name} in the ${home} first.`
            : `A rare colour! It belongs to somebody in the ${home} you haven't met yet.`
        );
        return;
      }
      play("new");
      setTrail(id);
      tell(
        `A ${BUGS[id].name} in a rare colour is out there in the ${home}! Shall we look for it?`,
        true
      );
      return;
    }
    play("tap");
    stage.current?.setPaused(false);
    startLook(
      { id, from: "book", isNew: false, isRare: true },
      `${RARES[id].name}. ${RARES[id].text}`,
      null
    );
  };

  /**
   * A shadow in the tray: its clue first, then a look its way. One that hides
   * by matching tells where it likes to be before it gives itself away.
   */
  const askAbout = (id: BugId) => {
    play("tap");
    const { clue, name } = BUGS[id];
    const isMet = Boolean(readProgress().met[id]);
    const times = asked.current?.id === id ? asked.current.times + 1 : 1;
    asked.current = { id, times };
    const hideout = HIDEOUTS[id];
    if (hideout && times === 2) {
      tell(hideout);
      return;
    }
    if (times > (hideout ? 2 : 1)) explore.current?.lookAt(id);
    tell(
      hideout && times > 2
        ? "You're getting warm! It's in front of you now. Look closely…"
        : isMet
          ? `${name}. Can you find it again?`
          : `Who am I? ${clue}`
    );
  };

  const onStar = (i: number) => {
    if (!look) return;
    inspect.current?.focus(null);
    hideCounter();
    if (i < starsOf(readProgress(), look.id)) {
      play("tap");
      tellLook(BUGS[look.id].secrets[i], i);
    } else {
      play("locked");
      tellLook(
        `Shh, it's a secret! Catch another ${BUGS[look.id].name} to learn it.`,
        i
      );
    }
  };

  const onSpot = (i: number) => {
    if (!look) return;
    play("tap");
    hideCounter();
    inspect.current?.focus(i);
    const spot = BUGS[look.id].spots[i];
    tellLook(`${spot.label}. ${spot.text}`, null);
  };

  const onTool = (tool: LookTool) => {
    const bug = look && BUGS[look.id];
    const mode = inspect.current;
    if (!bug || !mode) return;
    play("tap");
    hideCounter();
    mode.focus(null);
    if (tool === "legs") {
      if (bug.legs === 0)
        tellLook(LEG_WORDS_OF[bug.id] ?? LEG_WORDS[0], "legs");
      else {
        tellLook("Let's count the legs together!", "legs");
        mode.countLegs();
      }
    } else if (tool === "move") {
      mode.show();
      tellLook("Watch how it moves!", "move");
    } else if (tool === "song") {
      sing(bug.id);
      mode.show();
      setLookText(`This is the sound ${withA(bug.name)} makes. Shh, listen!`);
      setActive("song");
    } else if (tool === "size") {
      tellLook(
        bug.isSpan
          ? `With its wings open, a real one is as wide as ${bug.sizeLike}.`
          : `A real one is about as big as ${bug.sizeLike}.`,
        "size"
      );
    } else tellLook(bug.outside, "outside");
  };

  const onLeave = () => {
    if (!look) return;
    if (look.from !== "catch") {
      play("tap");
      say("");
      endLook();
      return;
    }
    play("free");
    setIsLeaving(true);
    setActive(null);
    hideCounter();
    say(`Bye bye, ${BUGS[look.id].name}!`);
    inspect.current?.release();
  };

  const nextCheer = () => {
    play("tap");
    const left = cheers.slice(1);
    if (cheers[0]?.kind === "found") {
      setCheers(left);
      goMap();
      return;
    }
    if (left.length) startCheers(left);
    else setCheers([]);
  };

  // The engine outlives renders, so it always calls the latest of these.
  const latest = useRef({
    goRaise,
    goTrick,
    goRescue,
    onCatch,
    onHelp,
    onHold,
    startLook,
    tellLook,
    endLook,
  });
  useEffect(() => {
    showing.current = cheers.length;
    latest.current = {
      goRaise,
      goTrick,
      goRescue,
      onCatch,
      onHelp,
      onHold,
      startLook,
      tellLook,
      endLook,
    };
  });

  // The 3D part arrives after the page; the title's meadow is its first job.
  const start = useRef(enter);
  useEffect(() => {
    start.current = enter;
  });
  useEffect(() => {
    let isGone = false;
    let made: Stage | null = null;
    import("./engine")
      .then((loaded) => {
        if (isGone || !canvas.current) return;
        engine.current = loaded;
        made = loaded.createStage(canvas.current);
        stage.current = made;
        start.current("meadow", false);
        window.setTimeout(() => setIsCurtain(false), 120);
      })
      .catch(() => {
        if (!isGone) setHasNo3d(true);
      });
    return () => {
      isGone = true;
      made?.dispose();
      stage.current = null;
      explore.current = null;
      inspect.current = null;
      raise.current = null;
      trickMode.current = null;
    };
  }, []);

  useVisibilityPause({
    onHidden: () => stage.current?.setPaused(true),
    onVisible: () => stage.current?.setPaused(screen === "book" && !look),
  });

  useEffect(
    () =>
      createTestHooks("__bugSafari", {
        critters: () => explore.current?.critters() ?? [],
        lookAt: (id: BugId) => explore.current?.lookAt(id),
        openHides: () => explore.current?.openHides(),
        skip: (seconds: number) => stage.current?.skip(seconds),
        info: () => stage.current?.info(),
        legs: () => inspect.current?.legCount(),
        raiseStep: () => raise.current?.step(),
        act: () => raise.current?.act(),
        portrait: (
          id: BugId,
          size: number,
          turn?: number,
          tilt?: number,
          isRare?: boolean
        ) => {
          const e = engine.current;
          if (!e) return null;
          const shots = e.createPortraits(size);
          const url = shots.take(id, turn, tilt, isRare);
          shots.dispose();
          return url;
        },
        hatPicture: (id: HatId, size: number) => {
          const shots = engine.current?.createPortraits(size);
          const url = shots?.hat(id) ?? null;
          shots?.dispose();
          return url;
        },
        progress: readProgress,
        bugIds: BUG_IDS,
        visit: (scene: PlaceId | "garden") => start.current(scene, false),
        inspect: (id: BugId) =>
          latest.current.startLook({ id, from: "garden", isNew: false }, "", 0),
        raise: (id: BabyId = "monarch") => latest.current.goRaise(id),
        rescue: (at?: RescuePlace) => latest.current.goRescue(at),
        hiddenSpot: () => explore.current?.spot() ?? -1,
        trick: (id: TrickId) => latest.current.goTrick(id),
        targets: () => trickMode.current?.targets() ?? [],
        win: () => trickMode.current?.win(),
      }),
    []
  );

  const isWorld = screen === "place" || screen === "garden";
  const isPaper =
    (screen === "map" ||
      screen === "book" ||
      screen === "babies" ||
      screen === "racers" ||
      screen === "mystery" ||
      screen === "hiders" ||
      screen === "tricks") &&
    !look;

  return (
    <GameShell
      testId="bug-safari"
      className={`${bugDisplay.variable} ${bugHand.variable} bg-[#2c4a33] font-[family-name:var(--font-bug-hand),ui-rounded,system-ui,sans-serif] text-[#26331f] [font-synthesis:none]`}
    >
      <main
        className="relative h-full w-full"
        data-screen={screen}
        data-ready={!isCurtain && progress !== null}
      >
        <canvas
          ref={canvas}
          aria-label="The world of bugs"
          className="absolute inset-0 h-full w-full touch-none"
        />

        {!look && progress && (
          <>
            {screen === "title" && (
              <Title
                name={progress.name}
                hasNews={news.hasNews}
                onNews={() => {
                  play("tap");
                  setIsNewsOpen(true);
                  say(`What's new? ${CHANGELOG[0].title}`);
                }}
                onSettings={() => setIsSettingsOpen(true)}
                onPlay={() => {
                  play("cheer");
                  if (!progress.name && kindsMet(progress) === 0) {
                    setScreen("name");
                    say("What's your name, explorer?");
                  } else goMap();
                }}
              />
            )}
            {screen === "name" && (
              <NameAsk
                initial={progress.name}
                onDone={(name) => {
                  play("new");
                  writeProgress({ ...readProgress(), name });
                  // The very first time, straight out to the bugs.
                  if (kindsMet(progress) === 0) goPlace("meadow");
                  else goMap();
                }}
              />
            )}
            {screen === "map" && (
              <>
                <SafariMap
                  progress={progress}
                  onPlace={(id) => {
                    play("tap");
                    goPlace(id);
                  }}
                  onGarden={() => {
                    play("tap");
                    goGarden();
                  }}
                  onRaise={() => {
                    play("tap");
                    goBabies();
                  }}
                  onRescue={() => {
                    play("tap");
                    goRescue();
                  }}
                  onTricks={() => {
                    play("tap");
                    goTricks();
                  }}
                  onDress={() => {
                    play("tap");
                    goDress();
                  }}
                  onRace={() => {
                    play("tap");
                    goRacers();
                  }}
                  onMystery={() => {
                    play("tap");
                    goMystery();
                  }}
                  onHide={() => {
                    play("tap");
                    goHiders();
                  }}
                  onBook={() => openBook("map")}
                  onSettings={() => setIsSettingsOpen(true)}
                  onSay={(text) => {
                    play("locked");
                    say(text);
                  }}
                />
              </>
            )}
            {isWorld && (
              <ExploreHud
                place={screen === "place" ? place : null}
                progress={progress}
                caption={caption}
                onRepeat={() => say(caption)}
                onBack={() => {
                  play("tap");
                  goMap();
                }}
                onBook={() => openBook(screen)}
                onSettings={() => setIsSettingsOpen(true)}
                onAsk={askAbout}
                onClues={
                  mystery && screen === "place"
                    ? () => {
                        play("tap");
                        goMystery();
                      }
                    : undefined
                }
              />
            )}
            {screen === "mystery" && mystery && (
              <MysteryCard
                progress={progress}
                mystery={mystery}
                shown={clues}
                onSay={sayClue}
                onClue={() => {
                  sayClue(mystery.clues[clues]);
                  setClues(clues + 1);
                }}
                onPlace={(id) => {
                  play("tap");
                  goPlace(id);
                }}
                onOther={() => {
                  play("tap");
                  goMystery(true);
                }}
                onBack={() => {
                  play("tap");
                  goMap();
                }}
              />
            )}
            {screen === "hiders" && (
              <HiderPick
                progress={progress}
                onPick={(id) => {
                  play("tap");
                  goHiding(id);
                }}
                onBack={() => {
                  play("tap");
                  goMap();
                }}
              />
            )}
            {(screen === "hiding" || screen === "seeking") && (
              <HideHud
                isPicking={screen === "hiding"}
                caption={caption}
                onRepeat={() => say(caption)}
                onHide={hideHere}
                onHint={hintHidden}
                onBack={() => {
                  play("tap");
                  goMap();
                }}
              />
            )}
            {screen === "handover" && <HandOver onReady={goSeeking} />}
            {screen === "book" && (
              <BugBook
                progress={progress}
                caption={caption}
                onRepeat={() => say(caption)}
                onOpen={openPage}
                onRare={openRare}
                trail={trail}
                onTrail={(id) => {
                  play("tap");
                  goPlace(BUGS[id].place, id);
                }}
                onBack={closeBook}
              />
            )}
            {screen === "babies" && (
              <Babies
                onPick={(id) => {
                  play("tap");
                  goRaise(id);
                }}
                onBack={() => {
                  play("tap");
                  goMap();
                }}
              />
            )}
            {screen === "dress" && (
              <DressUp
                progress={progress}
                bug={model}
                hat={hat}
                onBug={(id) => {
                  play("again");
                  say(BUGS[id].name);
                  poseFor(id, hat);
                }}
                onHat={onHat}
                onSnap={snap}
                onBack={() => {
                  play("tap");
                  goMap();
                }}
              />
            )}
            {screen === "racers" && (
              <RacePick
                progress={progress}
                onPick={(id) => {
                  play("new");
                  goRace(id);
                }}
                onBack={() => {
                  play("tap");
                  goMap();
                }}
              />
            )}
            {screen === "race" && (
              <RaceHud
                mine={model}
                order={order}
                caption={caption}
                onRepeat={() => say(caption)}
                onCheer={() => {
                  play("star");
                  race.current?.cheer();
                }}
                onAgain={() => {
                  play("tap");
                  goRacers();
                }}
                onBack={() => {
                  play("tap");
                  goRacers();
                }}
              />
            )}
            {screen === "tricks" && (
              <Tricks
                progress={progress}
                onPick={(id) => {
                  play("tap");
                  goTrick(id);
                }}
                onLocked={(text) => {
                  play("locked");
                  say(text);
                }}
                onBack={() => {
                  play("tap");
                  goMap();
                }}
              />
            )}
            {screen === "trick" && (
              <TrickHud
                trick={trick}
                progress={progress}
                caption={caption}
                onRepeat={() => say(caption)}
                onReal={() => {
                  play("tap");
                  tell(TRICKS[trick].real);
                }}
                onAsk={(id) => {
                  play("tap");
                  tell(
                    progress.met[id]
                      ? `${BUGS[id].name}. It might turn up again!`
                      : `Who am I? ${BUGS[id].clue}`
                  );
                }}
                onBack={() => {
                  play("tap");
                  goTricks();
                }}
              />
            )}
            {screen === "rescue" && (
              <RescueHud
                saved={saved}
                total={RESCUE_COUNT}
                isDone={isAllSaved}
                caption={caption}
                onRepeat={() => say(caption)}
                onAgain={() =>
                  // Somebody else is calling, somewhere else.
                  goRescue(
                    RESCUE_PLACES[
                      (RESCUE_PLACES.indexOf(rescueAt) + 1) %
                        RESCUE_PLACES.length
                    ]
                  )
                }
                onBack={() => {
                  play("tap");
                  goMap();
                }}
              />
            )}
            {screen === "raise" && (
              <RaiseHud
                baby={baby}
                step={raiseStep}
                isDry={isDry}
                caption={caption}
                onRepeat={() => say(caption)}
                onAct={act}
                onAgain={goBabies}
                onBack={() => {
                  play("tap");
                  goMap();
                }}
              />
            )}
          </>
        )}

        <HoldRing ring={ring} arc={arc} />

        {look && progress && (
          <>
            <div
              ref={spots}
              key={look.id}
              className={isLeaving ? "hidden" : "contents"}
            >
              {BUGS[look.id].spots.map((spot, i) => (
                <button
                  key={spot.label}
                  type="button"
                  aria-label={spot.label}
                  data-testid={`spot-${i}`}
                  onClick={() => onSpot(i)}
                  className="invisible absolute top-0 left-0 flex size-16 cursor-pointer items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
                >
                  <span className="size-8 rounded-full border-[5px] border-white bg-[#ffc83a] shadow-[0_2px_8px_rgba(0,0,0,0.45)]" />
                </button>
              ))}
            </div>
            <span
              ref={counter}
              aria-hidden="true"
              className="pointer-events-none invisible absolute top-0 left-0 flex size-20 items-center justify-center rounded-full border-4 border-white bg-[#ffc83a] text-5xl font-bold text-[#4a3200] shadow-lg"
            />
            {look.isNew && !isLeaving && <Confetti />}
            <LookPanel
              bug={BUGS[look.id]}
              stars={starsOf(progress, look.id)}
              rareName={
                look.isRare && isRareId(look.id)
                  ? RARES[look.id].name
                  : undefined
              }
              isNew={look.isNew}
              text={lookText}
              active={active}
              leaveLabel={look.from === "catch" ? "Let it go" : "Back"}
              leaveIcon={look.from === "catch" ? "free" : "back"}
              isLeaving={isLeaving}
              onRepeat={() => say(lookText)}
              onStar={onStar}
              onTool={onTool}
              onZoom={(k) => {
                play("tap");
                inspect.current?.zoomBy(k);
              }}
              onLeave={onLeave}
            />
          </>
        )}

        {photo && screen === "dress" && (
          <DressPhoto
            picture={photo.url}
            title={photo.title}
            onKeep={() => {
              play("tap");
              void keepPicture(photo.url, "bug-safari");
            }}
            onClose={() => {
              play("tap");
              setPhoto(null);
            }}
          />
        )}

        {cheers.length > 0 && (
          <Cheer
            key={cheerWords(cheers[0])}
            news={cheers[0]}
            onNext={nextCheer}
            onGo={(id) => {
              play("tap");
              setCheers([]);
              goPlace(id);
            }}
            onMystery={() => {
              play("tap");
              setCheers(cheers.slice(1));
              goMystery(true);
            }}
            onHide={() => {
              play("tap");
              setCheers(cheers.slice(1));
              goHiders();
            }}
          />
        )}

        {isSettingsOpen && progress && (
          <Settings
            name={progress.name}
            onClose={() => {
              play("tap");
              setIsSettingsOpen(false);
            }}
            onNews={() => {
              play("tap");
              setIsSettingsOpen(false);
              setIsNewsOpen(true);
              say(`What's new? ${CHANGELOG[0].title}`);
            }}
            onName={() => {
              setIsSettingsOpen(false);
              setScreen("name");
            }}
          />
        )}

        {isNewsOpen && (
          <WhatsNew
            onClose={() => {
              play("tap");
              say("");
              news.read();
              setIsNewsOpen(false);
            }}
          />
        )}

        {hasNo3d && (
          <p className="absolute inset-0 z-10 flex items-center justify-center bg-[#7db254] p-8 text-center text-2xl font-semibold text-white">
            Bug Safari couldn&apos;t start. Check the internet and open it
            again.
          </p>
        )}
        <div
          aria-hidden="true"
          data-testid="curtain"
          className={`bs-canvas absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none ${
            isCurtain ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        />
      </main>
      {/* On the quiet map only, once there is something worth keeping. */}
      <CloudInvite
        game="bug-safari"
        isDue={
          screen === "map" &&
          !isCurtain &&
          !isSettingsOpen &&
          !isUpdateReady &&
          progress !== null &&
          kindsMet(progress) >= INVITE_AT
        }
        message="Grown-ups: sign in to keep these bugs safe on any device."
      />
      {isUpdateReady && isPaper && (
        <UpdatePill
          onUpdate={update}
          testId="bug-safari-update"
          title="Update ready"
          accentClassName="bg-[#5fae3a] text-white focus-visible:ring-lime-200"
        />
      )}
    </GameShell>
  );
}
