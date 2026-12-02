import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { DecorId } from "@/lib/flamelings/catalog";
import {
  COMET,
  createComet,
  fireworksFor,
  boopPoint,
  makeSky,
  moonY,
  screenY,
  skipToBoom,
  smoothstep,
  stepComet,
  unitOf,
  type CometEvent,
  type CometPhase,
  type CometState,
  type CometThing,
  type CometView,
} from "@/lib/flamelings/comet";
import { setCometFinisher, playTuning } from "@/lib/flamelings/playTuning";
import { stageFor } from "@/lib/flamelings/progress";
import { playSound } from "@/lib/flamelings/sound";
import type { FormId, Look, Worn } from "@/lib/flamelings/types";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import Blob from "./Blob";
import {
  FireflyArt,
  Fireworks,
  MoonArt,
  PuffCloud,
  RainCloud,
  SparkArt,
  StarArt,
  StarField,
  TrailDot,
  type MoonMood,
} from "./CometArt";
import { burstConfetti } from "./confetti";
import FlIcon from "./FlIcon";
import Glade from "./Glade";
import {
  DISPLAY,
  PRIMARY_BUTTON_BASE,
  SCORE_CHIP,
  STICKER_BUTTON,
} from "./styles";

/** Who is flying home, or cheering: what a pet or a Memory Grove entry has. */
export interface CometPet {
  id: string;
  name: string;
  look: Look;
  worn: Worn;
  form: FormId | null;
  level: number;
}

interface CometHomeProps {
  hero: CometPet;
  /** Other flamelings on the shelf: up to three cheer from the treeline. */
  friends?: readonly CometPet[];
  /** The hero's glade decor (the campfire scene is their own glade). */
  decor?: readonly DecorId[];
  /** The comet landed and the player tapped "welcome home": stars collected. */
  onDone: (stars: number) => void;
  /** The X: leave without relighting (once it has landed, this finishes instead). */
  onClose: () => void;
}

/** The glade is always drawn at evening, with its stars out. */
const EVENING = new Date(2026, 0, 1, 20).getTime();
const TRAIL = 14;
const TRAIL_EVERY_S = 0.03;
const POPS = 5;
/** The longest step the rules take at once, so a fast run still collides fairly. */
const MAX_STEP_S = 1 / 30;
/** Where the shelf friends peek out of the glade. */
const FRIEND_SPOTS = [
  "left-[3%] bottom-[22%] sm:left-[8%]",
  "right-[3%] bottom-[22%] sm:right-[8%]",
  "left-[16%] bottom-[10%] sm:left-[22%]",
];
const FRIEND_CHEER = ["🙌", "💛", "⭐"];
/** The spark floats a little above the finger, so the finger never hides it. */
const FINGER_LIFT = 0.09;

/** The sky's things: drawn once; the game moves them by their refs. */
const SkyThings = memo(function SkyThings({
  sky,
  setRef,
}: {
  sky: readonly CometThing[];
  setRef: (index: number, el: HTMLDivElement | null) => void;
}) {
  return (
    <>
      {sky.map((thing, i) => (
        <div
          key={i}
          ref={(el) => setRef(i, el)}
          data-kind={thing.kind}
          className="invisible absolute left-0 top-0 size-0"
        >
          {thing.kind === "star" ? (
            <StarArt />
          ) : thing.kind === "cloud" ? (
            <PuffCloud />
          ) : thing.kind === "rain" ? (
            <RainCloud />
          ) : (
            <FireflyArt />
          )}
        </div>
      ))}
    </>
  );
});

/** Restarts a one-shot CSS animation class on `el`. */
function replay(el: Element | null | undefined, className: string) {
  if (!el) return;
  el.classList.remove(className);
  // Reading layout here makes the browser notice the removal first.
  void (el as HTMLElement).offsetWidth;
  el.classList.add(className);
}

/**
 * Comet Home: a spark of life floats up out of the fire, collects stars,
 * bounces off puffy clouds, gets booped into a comet by a sleepy moon and
 * dives back into the campfire. KABOOM: the flameling pops out. About 45
 * seconds, no timer, no way to lose.
 */
export default function CometHome({
  hero,
  friends = [],
  decor = [],
  onDone,
  onClose,
}: CometHomeProps) {
  const reduced = usePrefersReducedMotion();
  const [sky] = useState(() => makeSky());
  const [phase, setPhase] = useState<CometPhase>("intro");
  const [moon, setMoon] = useState<MoonMood>("sleep");
  const [stars, setStars] = useState(0);
  const [isComet, setIsComet] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [hasTouched, setHasTouched] = useState(false);
  const [boomStars, setBoomStars] = useState(0);
  const [flashAt, setFlashAt] = useState<{ x: number; y: number } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const groundRef = useRef<HTMLDivElement>(null);
  const hearthRef = useRef<HTMLDivElement>(null);
  const nightRef = useRef<HTMLDivElement>(null);
  const farRef = useRef<HTMLDivElement>(null);
  const nearRef = useRef<HTMLDivElement>(null);
  const moonRef = useRef<HTMLDivElement>(null);
  const sparkRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<(HTMLDivElement | null)[]>([]);
  const flyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const popRefs = useRef<(HTMLDivElement | null)[]>([]);
  const steamRef = useRef<HTMLDivElement>(null);
  const thingRefs = useRef<(HTMLDivElement | null)[]>([]);

  const game = useRef<CometState | null>(null);
  const input = useRef<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });
  const view = useRef<CometView & { left: number; top: number }>({
    w: 1024,
    h: 768,
    left: 0,
    top: 0,
  });
  const trail = useRef<{ x: number; alt: number }[]>([]);
  const trailClock = useRef(0);
  const flyPos = useRef<{ x: number; y: number }[]>([]);
  const nextPop = useRef(0);
  const frame = useRef(0);
  const lastTs = useRef<number | null>(null);
  const paused = useRef(false);
  const done = useRef(false);
  const reducedRef = useRef(reduced);
  const isCometRef = useRef(false);
  const controls = useRef<{
    start(): void;
    stop(): void;
    skip(): void;
  } | null>(null);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    reducedRef.current = reduced;
    onDoneRef.current = onDone;
    isCometRef.current = isComet;
  });

  const setThingRef = useCallback((i: number, el: HTMLDivElement | null) => {
    thingRefs.current[i] = el;
  }, []);

  const finish = useCallback(() => {
    const state = game.current;
    if (done.current || !state || state.phase !== "boom") return;
    done.current = true;
    onDoneRef.current(state.stars);
  }, []);

  useEffect(() => {
    /** Reads the screen size and where the campfire is (never per frame). */
    function measure() {
      const root = rootRef.current;
      if (!root) return;
      const box = root.getBoundingClientRect();
      const w = box.width || 1024;
      const h = box.height || 768;
      view.current = { w, h, left: box.left, top: box.top };
      const hearth = hearthRef.current?.getBoundingClientRect();
      const state = game.current;
      if (!state) return;
      if (hearth && hearth.width > 0) {
        const shift = Math.min(state.cam, 1.6) * h;
        state.hearth = {
          x: (hearth.left + hearth.width / 2 - box.left) / w,
          y: (hearth.top + hearth.height * 0.7 - box.top - shift) / h,
        };
      }
    }

    function popAt(x: number, y: number) {
      const el = popRefs.current[nextPop.current % POPS];
      nextPop.current += 1;
      if (!el) return;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${unitOf(view.current)})`;
      replay(el, "fl-cmt-pop-go");
    }

    function handle(events: CometEvent[]) {
      const state = game.current;
      if (!state) return;
      const { w, h } = view.current;
      for (const event of events) {
        switch (event.type) {
          case "phase":
            setPhase(event.phase);
            if (event.phase === "rise" || event.phase === "dive") {
              playSound("whoosh");
            }
            if (event.phase === "boom") {
              setBoomStars(state.stars);
              setIsComet(true);
              playSound("boom");
              if (!reducedRef.current) {
                void burstConfetti({
                  particleCount: Math.min(200, 70 + state.stars * 4),
                  originY: 0.7,
                });
              }
            }
            break;
          case "star": {
            const thing = state.things[event.index];
            setStars(state.stars);
            playSound("twinkle");
            replay(thingRefs.current[event.index], "fl-cmt-got");
            popAt(thing.x * w, screenY(thing.alt, state.cam) * h);
            break;
          }
          case "bounce":
            playSound("boing");
            replay(
              thingRefs.current[event.index]?.querySelector(".fl-cmt-cloud"),
              "fl-cmt-squish"
            );
            break;
          case "rain": {
            playSound("fizz");
            thingRefs.current[event.index]?.classList.add("fl-cmt-rained");
            const steam = steamRef.current;
            if (steam) {
              steam.style.transform = `translate3d(${state.x * w}px, ${state.y * h}px, 0) scale(${unitOf(view.current)})`;
              replay(steam, "fl-cmt-steam-go");
            }
            break;
          }
          case "fly": {
            const thing = state.things[event.index];
            playSound("pip");
            thingRefs.current[event.index]?.classList.add("fl-cmt-joined");
            flyPos.current[state.flies - 1] = {
              x: thing.x * w,
              y: screenY(thing.alt, state.cam) * h,
            };
            break;
          }
          case "wake":
            setMoon("awake");
            playSound("giggle");
            break;
          case "boop":
            setMoon("boop");
            setFlashAt(boopPoint(view.current));
            setIsComet(true);
            playSound("moon");
            break;
          case "ready":
            setIsReady(true);
            break;
        }
      }
    }

    function draw() {
      const state = game.current;
      if (!state) return;
      const { w, h } = view.current;
      const unit = unitOf(view.current);
      const { cam } = state;
      const calm = reducedRef.current;

      const ground = groundRef.current;
      if (ground) {
        ground.style.transform = `translate3d(0, ${Math.min(cam, 1.6) * h}px, 0)`;
        ground.style.visibility = cam > 1.55 ? "hidden" : "visible";
      }
      if (nightRef.current) {
        nightRef.current.style.opacity = String(
          smoothstep(0.2, COMET.climb * 0.8, cam)
        );
      }
      const drift = (el: HTMLDivElement | null, speed: number) => {
        if (el) {
          const y = (cam * h * speed) % h;
          el.style.transform = `translate3d(0, ${y}px, 0)`;
        }
      };
      drift(farRef.current, calm ? 0.05 : 0.12);
      drift(nearRef.current, calm ? 0.12 : 0.32);

      const moonEl = moonRef.current;
      if (moonEl) {
        const my = moonY(cam);
        moonEl.style.visibility = my > 1.4 ? "hidden" : "visible";
        moonEl.style.transform = `translate3d(${w / 2}px, ${my * h}px, 0) scale(${unit})`;
      }

      state.things.forEach((thing, i) => {
        const el = thingRefs.current[i];
        if (!el) return;
        const ty = screenY(thing.alt, cam);
        const shown = ty > -0.25 && ty < 1.25;
        el.style.visibility = shown ? "visible" : "hidden";
        if (shown) {
          el.style.transform = `translate3d(${thing.x * w}px, ${ty * h}px, 0) scale(${unit})`;
        }
      });

      const sx = state.x * w;
      const sy = state.y * h;
      const spark = sparkRef.current;
      if (spark) {
        spark.style.transform = `translate3d(${sx}px, ${sy}px, 0) scale(${state.size * unit})`;
        spark.style.visibility = state.phase === "boom" ? "hidden" : "visible";
      }

      // The trail streams behind in the sky (world) so it follows the climb.
      const dots = trailRefs.current;
      const long = state.phase === "dive" || state.phase === "moon";
      const count = calm
        ? 5
        : long && isCometRef.current
          ? TRAIL
          : Math.min(TRAIL, 4 + Math.floor(state.stars / 3));
      for (let i = 0; i < TRAIL; i++) {
        const el = dots[i];
        const at = trail.current[i];
        if (!el) continue;
        if (!at || i >= count || state.phase === "boom") {
          el.style.opacity = "0";
          continue;
        }
        const fade = 1 - i / count;
        const ty = screenY(at.alt, cam) * h;
        // As a comet the tail is drawn by the spark; the dots become glitter.
        const glitter = isCometRef.current;
        const wobble = glitter ? Math.sin(state.clock * 9 + i * 1.7) * 14 : 0;
        const grow = glitter ? 0.25 + 0.6 * fade : 0.4 + 1.6 * fade;
        el.style.opacity = String((glitter ? 0.7 : 0.85) * fade);
        el.style.transform = `translate3d(${at.x + wobble * unit}px, ${ty}px, 0) scale(${grow * state.size * unit})`;
      }

      // Fireflies that joined swirl around the spark.
      const flies = flyRefs.current;
      for (let i = 0; i < COMET.maxFlies; i++) {
        const el = flies[i];
        if (!el) continue;
        if (i >= state.flies || state.phase === "boom") {
          el.style.opacity = "0";
          continue;
        }
        const angle = state.clock * 2.4 + (i * Math.PI * 2) / state.flies;
        const r = (46 + (i % 2) * 14) * unit * Math.max(1, state.size * 0.8);
        const goal = {
          x: sx + Math.cos(angle) * r,
          y: sy + Math.sin(angle) * r * 0.7,
        };
        const at = flyPos.current[i] ?? goal;
        at.x += (goal.x - at.x) * 0.12;
        at.y += (goal.y - at.y) * 0.12;
        flyPos.current[i] = at;
        el.style.opacity = "1";
        el.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) scale(${unit})`;
      }
    }

    function step(dt: number) {
      const state = game.current;
      if (!state) return;
      let left = dt;
      while (left > 0) {
        const slice = Math.min(MAX_STEP_S, left);
        left -= slice;
        handle(stepComet(state, input.current, slice, view.current));
      }
      trailClock.current += dt;
      if (trailClock.current >= TRAIL_EVERY_S) {
        trailClock.current = 0;
        trail.current.unshift({
          x: state.x * view.current.w,
          alt: state.cam + (1 - state.y),
        });
        trail.current.length = Math.min(trail.current.length, TRAIL);
      }
    }

    function tick(ts: number) {
      frame.current = 0;
      if (paused.current) return;
      const state = game.current;
      if (!state) return;
      const last = lastTs.current;
      lastTs.current = ts;
      const dt = last === null ? 0 : Math.min(0.05, (ts - last) / 1000);
      step(dt * playTuning.comet);
      draw();
      // Once the finale has settled, CSS does the rest: stop the loop.
      if (state.phase === "boom" && state.t > COMET.readyS) return;
      frame.current = window.requestAnimationFrame(tick);
    }

    function start() {
      if (frame.current) return;
      lastTs.current = null;
      frame.current = window.requestAnimationFrame(tick);
    }

    game.current = createComet({ x: 0.5, y: 0.82 }, Math.random, sky);
    measure();
    const state = game.current;
    state.x = state.hearth.x;
    state.y = state.hearth.y;
    state.freeX = state.hearth.x;
    draw();
    start();
    controls.current = {
      start,
      stop() {
        window.cancelAnimationFrame(frame.current);
        frame.current = 0;
      },
      skip() {
        const current = game.current;
        if (!current) return;
        handle(skipToBoom(current));
        draw();
        // A hidden page stays paused; showing it again starts the loop.
        if (!paused.current) start();
      },
    };

    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.cancelAnimationFrame(frame.current);
      frame.current = 0;
      controls.current = null;
    };
  }, [sky]);

  useEffect(() => setCometFinisher(() => controls.current?.skip()), []);

  useVisibilityPause({
    onHidden: () => {
      paused.current = true;
      controls.current?.stop();
    },
    onVisible: () => {
      paused.current = false;
      controls.current?.start();
    },
    // Landed already? Then it counts, even if the page goes away now.
    onPersist: finish,
  });

  function steer(e: ReactPointerEvent) {
    const { w, h, left, top } = view.current;
    input.current = {
      x: (e.clientX - left) / w,
      y: (e.clientY - top) / h - FINGER_LIFT,
    };
    if (!hasTouched) setHasTouched(true);
  }

  const boom = phase === "boom";
  const heroStage = stageFor(hero.level).id;
  const cheering = friends.slice(0, 3);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Comet Home"
      data-testid="comet-home"
      data-phase={phase}
      className={`fixed inset-0 z-30 touch-none select-none overflow-hidden overscroll-none bg-[#141238] ${SAFE_INSETS}`}
      onPointerDown={steer}
      onPointerMove={steer}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-0 ${boom && !reduced ? "fl-cmt-shake" : ""}`}
      >
        {/* The sky: dusk at the glade, deep night with a milky way up high. */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#141238_0%,#1d1a4a_100%)]" />
        <div
          ref={nightRef}
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,#3a2a7a_0%,#141238_50%,#070616_100%)] opacity-0"
        >
          <div className="absolute -inset-x-1/4 top-[18%] h-[34%] -rotate-12 bg-[linear-gradient(180deg,rgba(180,160,255,0)_0%,rgba(180,160,255,.16)_40%,rgba(255,200,230,.12)_60%,rgba(255,200,230,0)_100%)]" />
        </div>
        <div ref={farRef} className="absolute inset-x-0 -top-full h-[200%]">
          <StarField />
        </div>
        <div ref={nearRef} className="absolute inset-x-0 -top-full h-[200%]">
          <StarField near />
        </div>

        {/* The glade with its campfire: it drops away as the spark climbs. */}
        <div ref={groundRef} className="fl-stage absolute inset-0">
          <div className="absolute inset-x-0 bottom-full h-full bg-[linear-gradient(180deg,rgba(29,26,74,0)_0%,#1d1a4a_100%)]" />
          <div className="absolute inset-0 overflow-hidden">
            <Glade nowMs={EVENING} decor={decor} />
          </div>
          {cheering.map((friend, i) => (
            <div
              key={friend.id}
              data-testid="comet-friend"
              className={`absolute ${FRIEND_SPOTS[i]} ${boom ? "fl-cmt-jump" : "fl-cmt-cheer"}`}
            >
              <span className="absolute -top-10 left-1/2 grid size-12 -translate-x-1/2 place-items-center rounded-full bg-[#fff6e6] text-2xl shadow-[0_4px_0_#e7c9a3,0_8px_16px_rgba(30,10,40,.35)] sm:-top-12 sm:size-14 sm:text-3xl">
                {boom ? "🎉" : FRIEND_CHEER[i]}
              </span>
              <Blob
                look={friend.look}
                worn={friend.worn}
                form={friend.form}
                mood={boom ? "excited" : "happy"}
                stage={stageFor(friend.level).id}
                fit
                className="size-28 sm:size-36"
              />
            </div>
          ))}
          <div ref={hearthRef} className="fl-hearth-anchor absolute left-1/2">
            <div className="fl-hearth-pet relative">
              {boom && (
                <>
                  <span className="fl-cmt-blaze absolute -inset-[30%] rounded-full bg-[radial-gradient(circle_at_50%_60%,rgba(255,240,170,.95)_0%,rgba(255,160,60,.6)_35%,rgba(255,110,60,0)_70%)]" />
                  <span className="fl-cmt-ring absolute inset-[10%] rounded-full border-[10px] border-[#ffe08a]" />
                </>
              )}
              <div
                key={boom ? "home" : "ember"}
                className={`size-full ${boom ? "fl-cmt-popout" : ""}`}
              >
                <Blob
                  look={hero.look}
                  worn={hero.worn}
                  form={hero.form}
                  mood={boom ? "excited" : "ember"}
                  stage={heroStage}
                  className="size-full"
                />
              </div>
            </div>
          </div>
        </div>

        <div
          ref={moonRef}
          className="invisible absolute left-0 top-0 size-0 will-change-transform"
        >
          <MoonArt mood={moon} />
        </div>

        <SkyThings sky={sky} setRef={setThingRef} />

        {Array.from({ length: TRAIL }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              trailRefs.current[i] = el;
            }}
            className="absolute left-0 top-0 size-0 opacity-0"
          >
            <TrailDot />
          </div>
        ))}
        {Array.from({ length: COMET.maxFlies }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              flyRefs.current[i] = el;
            }}
            className="absolute left-0 top-0 size-0 opacity-0"
          >
            <FireflyArt />
          </div>
        ))}
        <div
          ref={sparkRef}
          data-comet={isComet ? "" : undefined}
          data-dive={phase === "dive" ? "" : undefined}
          className="absolute left-0 top-0 size-0 will-change-transform"
        >
          <SparkArt />
        </div>

        {Array.from({ length: POPS }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              popRefs.current[i] = el;
            }}
            className="fl-cmt-pop absolute left-0 top-0 size-0"
          >
            <span className="absolute -left-10 -top-10 size-20 rounded-full border-4 border-[#fff3b0]" />
            <span className="absolute -left-1 -top-9 h-6 w-2 rounded-full bg-[#ffe27a]" />
            <span className="absolute -left-1 top-3 h-6 w-2 rounded-full bg-[#ffe27a]" />
            <span className="absolute -left-9 -top-1 h-2 w-6 rounded-full bg-[#ffe27a]" />
            <span className="absolute -top-1 left-3 h-2 w-6 rounded-full bg-[#ffe27a]" />
          </div>
        ))}
        <div
          ref={steamRef}
          className="fl-cmt-steam absolute left-0 top-0 size-0"
        >
          <span className="absolute -left-8 -top-12 size-12 rounded-full bg-white/70" />
          <span className="absolute -top-16 left-0 size-9 rounded-full bg-white/60" />
          <span className="absolute -left-12 -top-6 size-8 rounded-full bg-white/50" />
        </div>

        {flashAt && moon === "boop" && phase === "moon" && (
          // Centred where the moon's boop meets the spark.
          <div
            style={{ left: flashAt.x, top: flashAt.y }}
            className="fl-cmt-flash pointer-events-none absolute size-[160vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#fffef2_0%,rgba(255,250,220,.7)_12%,rgba(255,240,200,0)_32%)]"
          />
        )}
        {boom && (
          <>
            <div className="fl-cmt-flash pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_75%,#fff6d8_0%,rgba(255,200,120,.75)_40%,rgba(255,160,80,0)_80%)]" />
            <Fireworks count={fireworksFor(boomStars, reduced)} />
          </>
        )}
      </div>

      {/* The HUD: leave, and the stars so far (a count, never a pass mark). */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 px-[max(1rem,env(safe-area-inset-left))] pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button
          type="button"
          aria-label={boom ? "Finish" : "Stop and go back"}
          data-testid="comet-close"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => (boom ? finish() : onClose())}
          className={`${STICKER_BUTTON} pointer-events-auto size-16`}
        >
          <FlIcon name="close" className="size-8" />
        </button>
        <p className={SCORE_CHIP}>
          <span aria-hidden="true">⭐</span>
          <span data-testid="comet-stars" className="tabular-nums">
            {stars}
          </span>
        </p>
      </div>

      {!hasTouched && (phase === "intro" || phase === "rise") && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[40%] flex justify-center"
        >
          <span className="fl-cmt-hint grid size-24 place-items-center rounded-full bg-[#fff6e6]/90 text-5xl shadow-[0_6px_0_#e7c9a3,0_12px_24px_rgba(30,10,40,.4)]">
            👆
          </span>
        </div>
      )}

      {isReady && (
        <div className="absolute inset-x-0 bottom-0 flex justify-center px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            data-testid="comet-done"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={finish}
            className={`${PRIMARY_BUTTON_BASE} fl-pop-in flex items-center gap-3 px-7 py-4 text-2xl sm:text-3xl`}
          >
            <FlIcon name="home" className="size-9" />
            <span className={DISPLAY}>Welcome home, {hero.name}!</span>
          </button>
        </div>
      )}
    </div>
  );
}
