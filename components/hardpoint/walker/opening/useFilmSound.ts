"use client";

import { useEffect, useRef, useState } from "react";
import {
  NARRATOR_LINES,
  type OpeningBeatId,
} from "@/lib/hardpoint/walker/origin";
import { filmAudio, type Said } from "../../audio/filmAudio";
import { playSound } from "../../audio/sound";
import {
  AFTER_VOICE_MS,
  CARD_MS,
  FILM_CUES,
  openingBeat,
  readingBeatMs,
  SHOTS,
} from "./shots";

/** Leaving the film, its music fades this long. */
const LEAVE_FADE_S = 1.5;
/**
 * A line due this long ago that still isn't heard (it came too late, or
 * wouldn't decode) never will be: the beat goes back to reading time.
 */
export const UNHEARD_MS = 1300;
/** The least a beat has left when it goes back to reading time. */
const LEAST_MS = 300;

export interface FilmHits {
  /** Counts the flashes and the shakes so far: a new one plays each again. */
  flashes: number;
  shakes: number;
}

/**
 * The opening's sound, beat by beat: the narrator says each line (after its
 * card), the music follows the parts, and impacts land on their marks with
 * a flash or a shake (not with less motion). Leaving fades the music out.
 * `onSpoken`: how long the beat playing should now last, from now.
 */
export function useFilmSound(
  id: OpeningBeatId,
  isReduced: boolean,
  onSpoken: (id: OpeningBeatId, ms: number) => void
): FilmHits {
  const [hits, setHits] = useState<FilmHits>({ flashes: 0, shakes: 0 });
  const spoken = useRef(onSpoken);
  useEffect(() => {
    spoken.current = onSpoken;
  });

  useEffect(() => {
    const film = filmAudio();
    film.preload(FILM_CUES, NARRATOR_LINES);
    return () => {
      film.hush();
      film.music(null, LEAVE_FADE_S);
    };
  }, []);

  useEffect(() => {
    const beat = openingBeat(id);
    const film = filmAudio();
    const { music } = SHOTS[id];
    film.music(music.cue, music.fade, music.level);
    if (!beat.line) {
      film.hush();
      return;
    }
    const began = Date.now();
    const card = beat.card ? CARD_MS : 0;
    let isLive = true;
    let check: number | undefined;
    // The beat lasts as long as the voice, from when it is known to start;
    // a voice that never starts gives the beat back its reading time.
    const follow = (said: Said) => {
      if (!isLive) return;
      const due = Math.max(0, card - (Date.now() - began));
      spoken.current(id, due + said.seconds * 1000 + AFTER_VOICE_MS);
      window.clearTimeout(check);
      check = window.setTimeout(() => {
        if (said.heard() !== null) return;
        const left = readingBeatMs(beat) - (Date.now() - began);
        spoken.current(id, Math.max(LEAST_MS, left));
      }, due + UNHEARD_MS);
    };
    const said = film.narrate(beat.line, card / 1000, follow);
    if (said) follow(said);
    return () => {
      isLive = false;
      window.clearTimeout(check);
    };
  }, [id]);

  useEffect(() => {
    const timers = (SHOTS[id].impacts ?? []).map((impact) =>
      window.setTimeout(() => {
        playSound(impact.sound, { weight: impact.weight });
        if (isReduced || (!impact.isFlash && !impact.isShake)) return;
        setHits((was) => ({
          flashes: was.flashes + (impact.isFlash ? 1 : 0),
          shakes: was.shakes + (impact.isShake ? 1 : 0),
        }));
      }, impact.at)
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [id, isReduced]);

  return hits;
}
