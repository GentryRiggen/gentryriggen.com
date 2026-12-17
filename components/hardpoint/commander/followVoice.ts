import { lettersAt } from "@/lib/hardpoint/voice/reveal";
import { LATE_MS, type Spoken } from "../audio/commanderVoice";

/** Past this, a voice that hasn't been heard isn't coming. */
const GIVE_UP_MS = LATE_MS + 300;

interface Follower {
  /** This many letters of the line have been said. */
  onLetters: (count: number) => void;
  /** It has all been said (or was cut off part way). */
  onEnd: () => void;
  /** It never started: show the words some other way. */
  onSilence: () => void;
}

/** Keeps up with `voice` saying `text`, a frame at a time. Returns a stop. */
export function followVoice(
  voice: Spoken,
  text: string,
  { onLetters, onEnd, onSilence }: Follower
): () => void {
  const since = performance.now();
  let hasStarted = false;
  let frame = 0;
  const tick = () => {
    const at = voice.heard();
    if (at === null) {
      if (hasStarted) return onEnd();
      if (performance.now() - since > GIVE_UP_MS) return onSilence();
    } else {
      hasStarted = true;
      onLetters(lettersAt(text, voice.starts, at));
      if (at >= voice.seconds) return onEnd();
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
