"use client";

import { useCallback, useEffect, useRef } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { SALT_STORY, type SaltBeatId } from "@/lib/hardpoint/walker/origin";
import { paced } from "@/lib/hardpoint/voice/pace";
import { type SaltPlace, saltArt, saltHerArt } from "../art/art";
import Picture from "../art/Picture";
import { playSound } from "../audio/sound";
import { useBeats } from "../cinema/useBeats";
import { DISPLAY, SAFE_INSETS } from "../styles";

interface SaltStoryProps {
  /** You climbed in and her eye is lit (or, told again, it is over). */
  onDone: () => void;
}

/** How long each line has before the next comes, at the normal pace. */
const LINE_MS: Readonly<Record<SaltBeatId, number>> = {
  stall: 6200,
  plain: 6200,
  morning: 6400,
  rope: 4800,
  salt: 5000,
  walker: 5200,
  frames: 6600,
  climb: 0,
  lit: 0,
};
/** Climbing in, the lamp out, and her eye coming on. */
const LIT_MS = 3700;

const BEATS = SALT_STORY.map(({ id }) =>
  id === "climb"
    ? { id, isHeld: true }
    : id === "lit"
      ? { id, ms: LIT_MS }
      : { id, ms: paced(LINE_MS[id]), isLine: true }
);

type Air = "storm" | "rain" | "dust" | "lamp" | "glints";

interface Shot {
  place: SaltPlace;
  /** The slow camera move, a class in globals.css. */
  move: string;
  /** What is in the air over it. */
  air: readonly Air[];
}

/** Each beat's painting, how the camera drifts on it, and the weather. */
const SHOTS: Readonly<Record<Exclude<SaltBeatId, "climb" | "lit">, Shot>> = {
  stall: { place: "stall", move: "hp-salt-push", air: ["storm"] },
  plain: { place: "plain", move: "hp-salt-pan", air: ["storm", "rain"] },
  morning: { place: "morning", move: "hp-salt-sink", air: [] },
  rope: { place: "rope", move: "hp-salt-sink", air: ["dust"] },
  salt: {
    place: "salt",
    move: "hp-salt-push",
    air: ["lamp", "glints", "dust"],
  },
  walker: { place: "cavern", move: "hp-salt-push", air: ["lamp", "dust"] },
  frames: { place: "frames", move: "hp-salt-pan", air: ["glints", "dust"] },
};

/** Where the sweep of your lamp and the glints sit, by beat. */
const GLINTS = [
  "left-[18%] top-[72%] [--glint-d:-0.4s]",
  "left-[34%] top-[81%] [--glint-d:-1.6s]",
  "left-[52%] top-[76%] [--glint-d:-2.3s]",
  "left-[67%] top-[86%] [--glint-d:-0.9s]",
  "left-[79%] top-[70%] [--glint-d:-3.1s]",
  "left-[42%] top-[90%] [--glint-d:-2.8s]",
  "left-[24%] top-[88%] [--glint-d:-1.1s]",
] as const;
const MOTES = [
  "left-[14%] top-[64%] [--mote-d:-3s] [--mote-s:16s]",
  "left-[31%] top-[80%] [--mote-d:-9s] [--mote-s:19s]",
  "left-[49%] top-[70%] [--mote-d:-5s] [--mote-s:15s]",
  "left-[66%] top-[86%] [--mote-d:-12s] [--mote-s:21s]",
  "left-[82%] top-[74%] [--mote-d:-1s] [--mote-s:17s]",
] as const;

/**
 * Where your Walker came from (0.69.0; painted since 0.72.0): the plain,
 * the storm, the hole, the shaft and her in the salt, a line a beat. Each
 * beat is a painting with a slow camera drift and its air over it
 * (lightning, rain, dust in the lamp, salt catching the light); in the
 * cavern she is her own cut-out, kneeling, and her eye comes on in amber.
 * It ends on her, waiting: Climb in lights her eye. A tap shows a line
 * whole, the next moves on; Skip goes to her. With less motion it is
 * stills.
 */
export default function SaltStory({ onDone }: SaltStoryProps) {
  const scene = useRef<HTMLDivElement>(null);
  const isReduced = usePrefersReducedMotion();
  const beats = useBeats(BEATS, { onEnd: onDone, root: scene });
  const { shown, go, has } = beats;
  const id = beats.id as SaltBeatId;
  const isHeld = id === "climb";
  const isLit = id === "lit";
  const isHer = id === "walker" || isHeld || isLit;
  const isClose = isHeld || isLit;
  const line = SALT_STORY.find((b) => b.id === id)?.line ?? null;
  const air = isHer ? SHOTS.walker.air : SHOTS[id as keyof typeof SHOTS].air;

  // With less motion nothing fades in: each line is out as it comes.
  useEffect(() => {
    if (isReduced) shown(id);
  }, [id, isReduced, shown]);

  useEffect(() => {
    if (!isLit) return;
    const timer = window.setTimeout(() => playSound("powerUp"), 1050);
    return () => window.clearTimeout(timer);
  }, [isLit]);

  // Escape skips to her, waiting; it never climbs in for you.
  const skip = useCallback(() => go("climb"), [go]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat) return;
      event.preventDefault();
      skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [skip]);

  const fade =
    "transition-opacity duration-[1200ms] motion-reduce:transition-none";
  const drift = (move: string, isOn: boolean) =>
    isOn && !isReduced ? move : "";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Where your Walker came from"
      data-testid="hp-field"
      data-lit={isLit}
      data-beat-at={id}
      data-film={isReduced ? "stills" : "painted"}
      ref={scene}
      onClick={beats.onClick}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-black text-[#f2f0ea] ${SAFE_INSETS}`}
    >
      {/* safe-area-ok: the paintings run to the edges */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {(Object.keys(SHOTS) as (keyof typeof SHOTS)[])
          .filter((beat) => beat !== "walker")
          .map((beat) => {
            const shot = SHOTS[beat];
            return (
              <div
                key={beat}
                className={`absolute inset-0 overflow-hidden ${fade} ${
                  beat === id ? "" : "opacity-0"
                }`}
              >
                <Place
                  place={shot.place}
                  className={drift(shot.move, has(beat))}
                />
              </div>
            );
          })}

        {/* The cavern, and her in it: dark, then her eye lit. */}
        <div
          className={`absolute inset-0 overflow-hidden ${fade} ${
            isHer ? "" : "opacity-0"
          }`}
        >
          <div
            className={`absolute inset-0 origin-[50%_70%] transition-transform duration-[2400ms] ease-in-out motion-reduce:transition-none ${
              isClose ? "scale-[1.12]" : ""
            }`}
          >
            <Place
              place="cavern"
              className={drift("hp-salt-push", has("walker"))}
            />
            <div className="absolute bottom-[6%] left-1/2 aspect-square h-[min(64%,104vw)] -translate-x-1/2 landscape:bottom-[3%] landscape:h-[76%]">
              <span className="absolute bottom-[3%] left-1/2 h-[8%] w-[70%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(0,0,0,.7),transparent)]" />
              {/* Painted in brighter light than the cavern's: dimmed to it. */}
              <div className="absolute inset-0 [filter:brightness(.62)_saturate(.85)_sepia(.12)]">
                <Picture
                  src={saltHerArt(false)}
                  width={1040}
                  height={1040}
                  isLazy
                  className="absolute inset-0 h-full w-full object-contain object-bottom"
                />
                <Picture
                  src={saltHerArt(true)}
                  width={1040}
                  height={1040}
                  isLazy
                  className={`absolute inset-0 h-full w-full object-contain object-bottom ${
                    isLit ? "hp-salt-wake" : "opacity-0"
                  }`}
                />
              </div>
              {/* Her eye's light, spilling onto the salt. */}
              <span
                className={`absolute top-[2%] left-1/2 size-[90%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,166,77,.55),rgba(255,166,77,.12)_45%,transparent)] mix-blend-screen ${
                  isLit ? "hp-salt-wake" : "opacity-0"
                }`}
              />
            </div>
          </div>
        </div>

        {/* The air over it. */}
        {!isReduced && (
          <>
            <div
              className={`hp-salt-lightning absolute inset-0 bg-[#dfe8ff] mix-blend-screen ${
                air.includes("storm") ? "" : "hidden"
              }`}
            />
            <div
              className={`hp-salt-rain absolute inset-[-20%] bg-[repeating-linear-gradient(104deg,transparent_0_11px,rgba(220,230,255,.12)_11px_12px)] ${
                air.includes("rain") ? "" : "hidden"
              }`}
            />
            {/* Your lamp: a warm pool of light that wanders as you look. */}
            <div
              className={`absolute inset-0 overflow-hidden ${fade} ${
                air.includes("lamp") && !isLit ? "" : "opacity-0"
              }`}
            >
              <div className="hp-salt-lamp absolute top-[35%] left-[10%] -mt-[45vmax] -ml-[45vmax] size-[90vmax] rounded-full bg-[radial-gradient(closest-side,rgba(255,226,184,.28),rgba(255,226,184,.08)_55%,transparent)] mix-blend-screen" />
            </div>
            {air.includes("glints") &&
              GLINTS.map((place) => (
                <span
                  key={place}
                  className={`hp-salt-glint absolute size-1.5 rotate-45 bg-white shadow-[0_0_6px_2px_rgba(255,255,255,.7)] ${place}`}
                />
              ))}
            {air.includes("dust") &&
              MOTES.map((place) => (
                <span
                  key={place}
                  className={`hp-hangar-mote absolute size-1 rounded-full bg-[#fff1d6] shadow-[0_0_6px_1px_rgba(255,230,190,.5)] ${place}`}
                />
              ))}
          </>
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,.55))]" />
      </div>
      <div className="relative flex h-full flex-col justify-end gap-4 p-5 pb-6 hp-big:p-12">
        <button
          type="button"
          data-testid="hp-field-skip"
          onClick={skip}
          className={`absolute top-3 right-4 min-h-11 rounded-[4px] px-3 text-sm text-[#f2f0ea]/75 transition-opacity duration-500 hover:text-[#f2f0ea] focus-visible:ring-1 focus-visible:ring-white/70 focus-visible:outline-none hp-big:text-lg ${
            isHeld || isLit ? "pointer-events-none opacity-0" : ""
          }`}
        >
          Skip
        </button>
        <div className="mx-auto w-full max-w-xl" aria-live="polite">
          {line && (
            <p
              key={id}
              data-beat={id}
              data-testid="hp-field-line"
              onAnimationEnd={() => shown(id)}
              className="hp-field-line rounded-[6px] border border-white/10 bg-[#0b0d10]/45 px-4 py-3 text-lg leading-snug font-medium text-balance backdrop-blur-md hp-big:px-6 hp-big:py-4 hp-big:text-2xl"
            >
              {line}
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="hp-field-go"
          disabled={!isHeld}
          aria-hidden={!isHeld}
          tabIndex={isHeld ? 0 : -1}
          onClick={() => go("lit")}
          className={`${DISPLAY} mx-auto min-h-14 w-full max-w-md touch-manipulation rounded-[4px] bg-[#f4efe4] text-2xl font-semibold text-[#14171b] transition-opacity duration-500 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none active:opacity-80 hp-big:min-h-16 hp-big:text-3xl ${
            isHeld ? "" : "pointer-events-none opacity-0"
          }`}
        >
          Climb in
        </button>
      </div>
    </div>
  );
}

interface PlaceProps {
  place: SaltPlace;
  className?: string;
}

/** One painted place, tall or wide by the screen. */
function Place({ place, className = "" }: PlaceProps) {
  return (
    <>
      <Picture
        src={saltArt(place, false)}
        width={1080}
        height={1920}
        isLazy
        className={`absolute inset-0 h-full w-full object-cover landscape:hidden ${className}`}
      />
      <Picture
        src={saltArt(place, true)}
        width={1920}
        height={1080}
        isLazy
        className={`absolute inset-0 h-full w-full object-cover portrait:hidden ${className}`}
      />
    </>
  );
}
