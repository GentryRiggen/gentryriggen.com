"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import GameShell from "@/components/game-kit/GameShell";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { CONSOLE_GAMES } from "@/lib/games-console/catalog";
import type { ShelfGame } from "@/lib/games-console/shelf";
import Backdrop from "./Backdrop";
import { TITLE_FONTS } from "./fonts";
import Hero from "./Hero";
import Hints from "./Hints";
import Launch from "./Launch";
import Library from "./Library";
import Motes from "./Motes";
import Rail from "./Rail";
import Stats from "./Stats";
import TopBar, { TABS, type TabId } from "./TopBar";
import { useConsoleSounds } from "./useConsoleSounds";
import { useFigures } from "./useFigures";
import { useFreshConsole } from "./useFreshConsole";
import { useGamepad, type PadPress } from "./useGamepad";
import { useReleases } from "./useReleases";
import { useShelf } from "./useShelf";

interface GamesConsoleProps {
  shelf: readonly ShelfGame[];
}

/** Nobody has touched it: it shows its games off, one after another. */
const SHOW_OFF_MS = 6500;
/** Surprise me: the steps of the wheel, slowing down. */
const SPIN_MS = [55, 60, 65, 75, 85, 100, 120, 150, 190, 250, 330];
const SWIPE_PX = 50;

const isTab = (v: string): v is TabId => TABS.some((t) => t.id === v);

/**
 * The home screen of every game on the site. It reads the shelf built from
 * the games' own lists (lib/games-console), so a release or a new game shows
 * up here without touching this.
 */
export default function GamesConsole({ shelf }: GamesConsoleProps) {
  const { entries, hasPlayed } = useShelf(shelf);
  const isStill = usePrefersReducedMotion();
  const [tab, setTab] = useState<TabId>("home");
  const [picked, setPicked] = useState<string | null>(null);
  const [isKeyed, setIsKeyed] = useState(false);
  const [isTouched, setIsTouched] = useState(false);
  const [launching, setLaunching] = useState<ShelfGame | null>(null);
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [hasPad, setHasPad] = useState(false);
  /** The wheel is turning: the picture waits, and the goal's is fetched. */
  const [spinning, setSpinning] = useState<{
    from: string;
    goal: string;
  } | null>(null);
  const spin = useRef(0);
  const page = useRef<HTMLDivElement>(null);
  const { play, setSoundOn } = useConsoleSounds();

  const found = entries.findIndex((e) => e.game.id === picked);
  const index = found === -1 ? 0 : found;
  const { game, isPlayed } = entries[index];
  const nearbyAt = (by: number) =>
    entries[(index + by + entries.length) % entries.length].game.id;
  const figures = useFigures(game.id, isPlayed);
  const releases = useReleases(tab !== "home");
  useFreshConsole(launching !== null || query !== "");

  const stopSpin = () => {
    window.clearTimeout(spin.current);
    setSpinning(null);
  };
  const select = (id: string, keyed = false) => {
    stopSpin();
    setIsKeyed(keyed);
    setPicked(id);
    play(
      "move",
      entries.findIndex((e) => e.game.id === id)
    );
  };
  const step = (by: number) =>
    select(
      entries[(index + by + entries.length) % entries.length].game.id,
      true
    );
  const launch = (id: string) => {
    const next = entries.find((e) => e.game.id === id)?.game;
    if (!next || launching) return;
    stopSpin();
    setPicked(id);
    play("launch");
    if (isStill) window.location.assign(next.href);
    else setLaunching(next);
  };
  const openTab = (next: TabId, search = false) => {
    stopSpin();
    setIsSearching(search);
    if (next === tab) return;
    setTab(next);
    setIsKeyed(false);
    play("tab");
    window.history.replaceState(
      window.history.state,
      "",
      next === "home" ? window.location.pathname : `#${next}`
    );
  };

  /** Runs along the shelf, slower and slower, and stops on another game. */
  const surprise = () => {
    window.clearTimeout(spin.current);
    setIsKeyed(false);
    const offset = 1 + Math.floor(Math.random() * (entries.length - 1));
    const goal = (index + offset) % entries.length;
    const idAt = (i: number) =>
      entries[((i % entries.length) + entries.length) % entries.length].game.id;
    if (isStill) {
      setPicked(idAt(goal));
      play("land");
      return;
    }
    setSpinning({ from: game.id, goal: idAt(goal) });
    const turn = (n: number) => {
      const isLast = n === SPIN_MS.length;
      const place = goal - (SPIN_MS.length - n);
      setPicked(idAt(place));
      play(
        isLast ? "land" : "move",
        (place + entries.length * 2) % entries.length
      );
      if (isLast) setSpinning(null);
      else spin.current = window.setTimeout(() => turn(n + 1), SPIN_MS[n]);
    };
    turn(0);
  };
  useEffect(() => () => window.clearTimeout(spin.current), []);

  // A link to a tab (/games#stats) opens it.
  const followHash = useEffectEvent(() => {
    const id = window.location.hash.slice(1);
    setTab(isTab(id) ? id : "home");
  });
  useEffect(() => {
    const frame = requestAnimationFrame(() => followHash());
    const onHash = () => followHash();
    window.addEventListener("hashchange", onHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  // Back from a game: the page may be just as it was left, curtain closed.
  useEffect(() => {
    const open = () => setLaunching(null);
    window.addEventListener("pageshow", open);
    return () => window.removeEventListener("pageshow", open);
  }, []);
  const giveUp = useCallback(() => setLaunching(null), []);

  const isShowingOff =
    tab === "home" && !isTouched && !hasPlayed && !isStill && !launching;
  const showNext = useEffectEvent(() => {
    if (document.visibilityState === "visible") setPicked(nearbyAt(1));
  });
  useEffect(() => {
    if (!isShowingOff) return;
    const timer = window.setInterval(() => showNext(), SHOW_OFF_MS);
    return () => window.clearInterval(timer);
  }, [isShowingOff]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    setIsTouched(true);
    if (launching || event.metaKey || event.ctrlKey || event.altKey) return;
    const at = event.target instanceof HTMLElement ? event.target : null;
    if (at?.tagName === "INPUT") {
      if (event.key === "Escape") {
        if (query) setQuery("");
        else at.blur();
      }
      return;
    }
    const isOnControl = at?.closest("a, button") !== null && at !== null;
    if (event.key === "/") {
      event.preventDefault();
      openTab("all", true);
    } else if (event.key === "Escape" && tab !== "home") openTab("home");
    else if (tab !== "home") return;
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.key === "Enter" && !isOnControl) launch(game.id);
    else if (event.key.toLowerCase() === "r") surprise();
  });
  useEffect(() => {
    const down = (event: KeyboardEvent) => onKey(event);
    const touch = () => setIsTouched(true);
    window.addEventListener("keydown", down);
    window.addEventListener("pointerdown", touch);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("pointerdown", touch);
    };
  }, []);

  useGamepad((press: PadPress) => {
    setHasPad(true);
    setIsTouched(true);
    if (launching) return;
    const tabAt = TABS.findIndex((t) => t.id === tab);
    if (press === "lb" || press === "rb") {
      const by = press === "lb" ? TABS.length - 1 : 1;
      openTab(TABS[(tabAt + by) % TABS.length].id);
    } else if (tab !== "home") {
      if (press === "b") openTab("home");
      if (press === "up" || press === "down")
        page.current?.scrollBy({
          top: press === "up" ? -260 : 260,
          behavior: isStill ? "auto" : "smooth",
        });
    } else if (press === "left") step(-1);
    else if (press === "right") step(1);
    else if (press === "a") launch(game.id);
    else if (press === "y") surprise();
  });

  const swipe = useRef<{ x: number; y: number } | null>(null);

  return (
    <GameShell
      allowZoom
      testId="games-console"
      className={`gc bg-[#07090c] font-sans text-white ${TITLE_FONTS} ${CONSOLE_GAMES[game.id]?.tint ?? "[--tint:#ffffff]"}`}
    >
      <Backdrop
        selected={spinning?.from ?? game.id}
        nearby={
          spinning
            ? [spinning.from, spinning.goal]
            : [nearbyAt(-1), game.id, nearbyAt(1)]
        }
        isDimmed={tab !== "home"}
        isStill={isStill}
      />
      <Motes
        spec={CONSOLE_GAMES[game.id]?.motes ?? CONSOLE_GAMES.shipwreck.motes}
        isMoving={tab === "home" && !isStill}
      />
      <div className={`relative flex h-full flex-col ${SAFE_INSETS}`}>
        <TopBar
          tab={tab}
          onTab={(next) => openTab(next)}
          onSound={setSoundOn}
        />
        {tab === "home" ? (
          <main className="flex min-h-0 flex-1 flex-col">
            <div
              className="flex min-h-0 flex-1 touch-pan-y flex-col justify-end"
              onTouchStart={(event) => {
                const t = event.touches[0];
                swipe.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={(event) => {
                const from = swipe.current;
                const t = event.changedTouches[0];
                swipe.current = null;
                if (!from) return;
                const dx = t.clientX - from.x;
                if (
                  Math.abs(dx) > SWIPE_PX &&
                  Math.abs(dx) > 1.5 * Math.abs(t.clientY - from.y)
                )
                  select(nearbyAt(dx > 0 ? -1 : 1));
              }}
            >
              <Hero
                game={game}
                isPlayed={isPlayed}
                figures={figures}
                onPlay={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  launch(game.id);
                }}
                onSurprise={surprise}
                isSpoken={isTouched && !spinning}
                isSpinning={spinning !== null}
              />
            </div>
            <Rail
              entries={entries}
              selected={game.id}
              isKeyed={isKeyed}
              isStill={isStill}
              onSelect={(id) => select(id)}
              onLaunch={launch}
            />
            <Hints hasPad={hasPad} />
          </main>
        ) : (
          <main
            ref={page}
            // Runs on under the home bar (PAGE pads its end), and what scrolls away
            // fades out below the tabs.
            className="-mb-[env(safe-area-inset-bottom)] min-h-0 flex-1 overflow-y-auto overscroll-contain [-webkit-mask-image:linear-gradient(to_bottom,transparent,#000_.9rem)] [mask-image:linear-gradient(to_bottom,transparent,#000_.9rem)]"
          >
            {tab === "all" ? (
              <Library
                entries={entries}
                releases={releases}
                query={query}
                onQuery={setQuery}
                isSearching={isSearching}
                onLaunch={launch}
              />
            ) : (
              <Stats entries={entries} releases={releases} />
            )}
          </main>
        )}
      </div>
      {launching && <Launch game={launching} onGiveUp={giveUp} />}
    </GameShell>
  );
}
