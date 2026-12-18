"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { SALT_STORY, type SaltBeatId } from "@/lib/hardpoint/walker/origin";
import { paced } from "@/lib/hardpoint/voice/pace";
import { saltArt } from "../art/art";
import Picture from "../art/Picture";
import { playSound } from "../audio/sound";
import type { SaltFilm } from "../cinema/salt/film";
import { useBeats } from "../cinema/useBeats";
import { pilotBody } from "../pilot";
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
/** A device that can't get the film up in this long sees the stills. */
const PATIENCE_MS = 6000;

const BEATS = SALT_STORY.map(({ id }) =>
  id === "climb"
    ? { id, isHeld: true }
    : id === "lit"
      ? { id, ms: LIT_MS }
      : { id, ms: paced(LINE_MS[id]), isLine: true }
);

/**
 * Where your Walker came from (0.69.0, in place of the field of 0.29.0):
 * the plain, the storm, the hole, the shaft and her in the salt, a line a
 * beat, played in the game's own 3D. It ends on her, waiting: Climb in
 * lights her eye. A tap shows a line whole, the next moves on; Skip goes
 * to her. With less motion asked for it is stills; with no WebGL, the
 * same stills as pictures.
 */
export default function SaltStory({ onDone }: SaltStoryProps) {
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const film = useRef<SaltFilm | null>(null);
  const isReduced = usePrefersReducedMotion();
  const [isLive, setIsLive] = useState(false);
  const [isLost, setIsLost] = useState(
    () => typeof WebGL2RenderingContext === "undefined"
  );
  const isWaiting = !isLost && !isLive;
  // Nothing moves on while the film is still loading.
  const beats = useBeats(BEATS, {
    onEnd: onDone,
    root: scene,
    isOn: !isWaiting,
  });
  const { shown, go } = beats;
  const id = beats.id as SaltBeatId;
  const isHeld = id === "climb";
  const isLit = id === "lit";
  const line = SALT_STORY.find((b) => b.id === id)?.line ?? null;

  useEffect(() => {
    const el = canvas.current;
    if (isLost || !el) return;
    let isGone = false;
    const lose = () => {
      if (isGone) return;
      film.current?.close();
      film.current = null;
      setIsLost(true);
    };
    const patience = window.setTimeout(lose, PATIENCE_MS);
    import("../cinema/salt/film")
      .then(({ openSaltFilm }) => {
        if (isGone) return;
        film.current = openSaltFilm({
          canvas: el,
          body: pilotBody() === "her" ? "her" : "you",
          isStill: isReduced,
          onLive: () => {
            window.clearTimeout(patience);
            setIsLive(true);
          },
          onLost: lose,
        });
      })
      .catch(lose);
    return () => {
      isGone = true;
      window.clearTimeout(patience);
      film.current?.close();
      film.current = null;
    };
    // The film is made once: less motion asked for mid-story keeps it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLost]);

  // The film follows the beats.
  useEffect(() => {
    if (isLive) film.current?.play(id);
  }, [id, isLive]);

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Where your Walker came from"
      data-testid="hp-field"
      data-lit={isLit}
      data-beat-at={id}
      data-film={isLost ? "stills" : isLive ? "live" : "loading"}
      ref={scene}
      onClick={beats.onClick}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-black text-[#f2f0ea] ${SAFE_INSETS}`}
    >
      {/* safe-area-ok: the film and its stills run to the edges */}
      <div aria-hidden="true" className="absolute inset-0">
        {isLost ? (
          SALT_STORY.map((beat) => (
            <div
              key={beat.id}
              className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${
                beat.id === id ? "" : "opacity-0"
              }`}
            >
              <Picture
                src={saltArt(beat.id, false)}
                width={780}
                height={1688}
                isLazy
                className="absolute inset-0 h-full w-full object-cover landscape:hidden"
              />
              <Picture
                src={saltArt(beat.id, true)}
                width={1600}
                height={1200}
                isLazy
                className="absolute inset-0 h-full w-full object-cover portrait:hidden"
              />
            </div>
          ))
        ) : (
          <canvas
            ref={canvas}
            className={`absolute inset-0 h-full w-full transition-opacity duration-1000 motion-reduce:transition-none ${
              isLive ? "" : "opacity-0"
            }`}
          />
        )}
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
          {line && !isWaiting && (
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
