"use client";

import { useEffect, useRef, useState } from "react";
import {
  NARRATOR_LINES,
  type OpeningBeatId,
} from "@/lib/hardpoint/walker/origin";
import { filmAudio } from "../../audio/filmAudio";
import { playSound } from "../../audio/sound";
import {
  AFTER_VOICE_MS,
  CARD_MS,
  FILM_CUES,
  openingBeat,
  SHOTS,
} from "./shots";

/** Leaving the film, its music fades this long. */
const LEAVE_FADE_S = 1.5;

export interface FilmHits {
  /** Counts the flashes and the shakes so far: a new one plays each again. */
  flashes: number;
  shakes: number;
}

/**
 * The opening's sound, beat by beat: the narrator says each line (after its
 * card), the music follows the parts, and impacts land on their marks with
 * a flash or a shake (not with less motion). Leaving fades the music out.
 * `onSpoken`: a line is being said, and lasts this long as heard, with its
 * pause after.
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
    const said = film.narrate(beat.line, beat.card ? CARD_MS / 1000 : 0);
    // The beat's clock starts again as long as the voice: it has only begun.
    if (said) spoken.current(id, said.seconds * 1000 + AFTER_VOICE_MS);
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
