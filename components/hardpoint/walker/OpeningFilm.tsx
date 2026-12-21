"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import {
  OPENING,
  type OpeningBeatId,
  type OpeningPart,
  type OpeningPlace,
} from "@/lib/hardpoint/walker/origin";
import { filmAudio, narratorSetting } from "../audio/filmAudio";
import { useBeats } from "../cinema/useBeats";
import { DISPLAY, SAFE_INSETS } from "../styles";
import Air from "./opening/Air";
import Cavern from "./opening/Cavern";
import Place from "./opening/Place";
import { filmBeats, openingBeat, SHOTS } from "./opening/shots";
import { useFilmSound } from "./opening/useFilmSound";

interface OpeningFilmProps {
  /** You climbed in and her eye is lit (or, watched again, it is over). */
  onDone: () => void;
}

/** How a part goes from shot to shot: hard cuts in the war, slow dissolves after. */
const CUTS: Readonly<Record<OpeningPart, string>> = {
  war: "",
  stall: "transition-opacity duration-[900ms] motion-reduce:transition-none",
  salt: "transition-opacity duration-[1200ms] motion-reduce:transition-none",
};

/** Every painted place but the cavern (her and you are drawn into that). */
const PLACES: readonly OpeningPlace[] = OPENING.flatMap(({ place }) =>
  place && place !== "cavern" ? [place] : []
).filter((place, i, all) => all.indexOf(place) === i);

/** The first beat a place is in: its drift starts there and keeps going. */
const FIRST_IN = (place: OpeningPlace): OpeningBeatId =>
  OPENING.find((beat) => beat.place === place)?.id ?? "step";

/**
 * The opening (0.87.0, retold on Teller's late show in 0.88.0: docs/
 * superpowers/specs/2026-12-20-hardpoint-opening-design.md): the war from a
 * child's height in hard cuts, the night every Walker stopped, twenty years
 * on, and the salt in slow dissolves, where his signal dies, ending on her,
 * waiting: Climb in lights her eye. It waits on black for Tune in, the
 * tap that lets iOS play sound. Teller says every line and the words are
 * always on screen; the speaker button turns the voice off and on. A tap
 * shows a line whole, the next moves on; Skip (or Escape) goes to her. With less motion it is stills:
 * no shakes, flashes or wipes.
 */
export default function OpeningFilm({ onDone }: OpeningFilmProps) {
  const scene = useRef<HTMLDivElement>(null);
  const isReduced = usePrefersReducedMotion();
  const isNarratorOn = narratorSetting.useValue();
  /** How long each line said so far takes as heard, with its pause after. */
  const [spoken, setSpoken] = useState<Partial<Record<OpeningBeatId, number>>>(
    {}
  );
  const list = useMemo(() => filmBeats(spoken), [spoken]);
  const beats = useBeats(list, { onEnd: onDone, root: scene });
  const { shown, go, has, index } = beats;
  const id = beats.id as OpeningBeatId;
  const noteSpoken = useCallback(
    (said: OpeningBeatId, ms: number) =>
      setSpoken((was) => ({ ...was, [said]: ms })),
    []
  );
  const sound = useFilmSound(id, isReduced, noteSpoken);
  const beat = openingBeat(id);
  const shot = SHOTS[id];
  const isTune = id === "tune";
  const isHeld = id === "climb";
  const isLit = id === "lit";
  const cut = CUTS[beat.part];

  // Keyboard focus comes into the film, off the page behind it, and goes
  // back to whatever had it when the film closes.
  useEffect(() => {
    const before =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    scene.current?.focus({ preventScroll: true });
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);

  // With less motion nothing fades in: each line is out as it comes.
  useEffect(() => {
    if (isReduced) shown(id);
  }, [id, isReduced, shown]);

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

  const toggleNarrator = () => {
    if (isNarratorOn) filmAudio().hush();
    narratorSetting.set(!isNarratorOn);
  };

  // Only the shots either side of this one are on the page.
  const near = new Set(
    OPENING.slice(Math.max(0, index - 1), index + 3).map((b) => b.place)
  );
  if (near.has("march-dark")) near.add("march");
  const isOnScreen = (place: OpeningPlace) =>
    place === beat.place || (place === "march" && id === "dark");
  const drift = (place: OpeningPlace) =>
    !isReduced && has(FIRST_IN(place)) ? SHOTS[FIRST_IN(place)].move : "";
  const shake =
    sound.shakes > 0
      ? `hp-op-shake ${sound.shakes % 2 ? "" : "hp-op-shake-again"}`
      : "";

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
      tabIndex={-1}
      onClick={beats.onClick}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-black outline-none text-[#f2f0ea] ${SAFE_INSETS}`}
    >
      {/* safe-area-ok: the paintings and the letterbox run to the edges */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className={`absolute inset-0 ${shake}`}>
          {PLACES.filter((place) => near.has(place)).map((place) => (
            <div
              key={place}
              className={`absolute inset-0 overflow-hidden ${cut} ${
                isOnScreen(place) ? "" : "opacity-0"
              }`}
            >
              <div
                className={`absolute inset-0 origin-[50%_45%] transition-transform duration-[9000ms] ease-out motion-reduce:transition-none ${
                  place === "knelt" && id === "nobody" ? "scale-[1.16]" : ""
                } ${
                  place === "march-dark" && id === "dark" && !isReduced
                    ? "hp-op-lightsout"
                    : ""
                }`}
              >
                <Place place={place} className={drift(place)} />
              </div>
            </div>
          ))}
          {near.has("cavern") && (
            <Cavern
              id={id}
              isShown={beat.place === "cavern"}
              move={drift("cavern")}
              fade={cut}
            />
          )}
        </div>

        {!isReduced && (
          <Air air={shot.air} isLampOut={isLit} fade={CUTS.salt} />
        )}
        {sound.flashes > 0 && (
          <div
            key={sound.flashes}
            className="hp-op-flash absolute inset-0 bg-[#fff8ec]"
          />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,.55))]" />
        {/* The letterbox. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[6%] bg-black landscape:h-[9%]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[6%] bg-black landscape:h-[9%]" />
        {beat.stamp && (
          <div
            key={`${id}-stamp`}
            data-testid="hp-film-stamp"
            className="hp-op-line absolute inset-x-0 bottom-[22%] flex justify-center"
          >
            <p
              className={`${DISPLAY} pl-[0.5em] text-xl tracking-[0.5em] text-[#f2f0ea]/80 uppercase [text-shadow:0_1px_2px_rgba(0,0,0,.95),0_0_18px_rgba(0,0,0,.9)] hp-big:text-3xl`}
            >
              {beat.stamp}
            </p>
          </div>
        )}
        {beat.card && (
          <div
            key={id}
            data-beat={id}
            data-testid="hp-film-card"
            className="hp-op-card absolute inset-0 flex items-center justify-center bg-black"
          >
            <p
              className={`${DISPLAY} pl-[0.4em] text-2xl tracking-[0.4em] text-[#f2f0ea]/90 uppercase hp-big:text-4xl`}
            >
              {beat.card}
            </p>
          </div>
        )}
      </div>

      <div className="relative flex h-full flex-col justify-end gap-4 px-5 pb-3 hp-big:px-12 hp-big:pb-8">
        <button
          type="button"
          data-testid="hp-film-voice"
          aria-label="Narrator"
          aria-pressed={isNarratorOn}
          onClick={toggleNarrator}
          className={`absolute top-3 left-4 flex size-11 items-center justify-center rounded-[4px] text-[#f2f0ea]/75 transition-opacity duration-500 hover:text-[#f2f0ea] focus-visible:ring-1 focus-visible:ring-white/70 focus-visible:outline-none ${
            isLit ? "pointer-events-none opacity-0" : ""
          }`}
        >
          <SpeakerIcon isOn={isNarratorOn} />
        </button>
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
        {isTune && (
          <p
            className={`${DISPLAY} absolute inset-x-0 top-1/2 -translate-y-1/2 pl-[0.4em] text-center text-2xl tracking-[0.4em] text-[#f2f0ea]/85 uppercase hp-big:text-4xl`}
          >
            The late show
          </p>
        )}
        <div className="mx-auto w-full max-w-2xl" aria-live="polite">
          {beat.line && (
            <p
              key={id}
              data-beat={id}
              data-testid="hp-field-line"
              onAnimationEnd={() => shown(id)}
              className={`hp-op-line text-center text-lg leading-snug font-medium text-balance [text-shadow:0_1px_2px_rgba(0,0,0,.95),0_0_16px_rgba(0,0,0,.85)] hp-big:text-2xl ${
                beat.card ? "hp-op-line-late" : ""
              }`}
            >
              {beat.line}
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="hp-film-tune"
          disabled={!isTune}
          aria-hidden={!isTune}
          tabIndex={isTune ? 0 : -1}
          onClick={() => go("step")}
          className={`${DISPLAY} mx-auto min-h-14 w-full max-w-md touch-manipulation rounded-[4px] bg-[#f4efe4] text-2xl font-semibold text-[#14171b] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none active:opacity-80 hp-big:min-h-16 hp-big:text-3xl ${
            isTune ? "" : "pointer-events-none hidden"
          }`}
        >
          Tune in
        </button>
        <button
          type="button"
          data-testid="hp-field-go"
          disabled={!isHeld}
          aria-hidden={!isHeld}
          tabIndex={isHeld ? 0 : -1}
          onClick={() => go("lit")}
          className={`${DISPLAY} mx-auto min-h-14 w-full max-w-md touch-manipulation rounded-[4px] bg-[#f4efe4] text-2xl font-semibold text-[#14171b] transition-opacity duration-500 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none active:opacity-80 hp-big:min-h-16 hp-big:text-3xl ${
            isHeld ? "" : "pointer-events-none hidden opacity-0"
          }`}
        >
          Climb in
        </button>
      </div>
    </div>
  );
}

interface SpeakerIconProps {
  isOn: boolean;
}

/** A speaker, with its sound or struck through. */
function SpeakerIcon({ isOn }: SpeakerIconProps) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5" fill="none">
      <path
        d="M3 7.5h3l4-3.5v12l-4-3.5H3z"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {isOn ? (
        <path
          d="M13 7c1 .8 1.5 1.8 1.5 3s-.5 2.2-1.5 3M15.2 5c1.7 1.3 2.6 3 2.6 5s-.9 3.7-2.6 5"
          stroke="currentColor"
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M13 7.5l5 5M18 7.5l-5 5"
          stroke="currentColor"
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
