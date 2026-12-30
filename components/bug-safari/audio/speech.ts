import { pickVoice } from "@/lib/game-kit/voice";

/**
 * Reads the game aloud with the device's own voice, so a child who can't
 * read yet can play alone. Works offline; where there is no voice the words
 * on the screen are enough.
 */

function synth(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window
    ? window.speechSynthesis
    : null;
}

let current = 0;
/** Held on to: some browsers drop a line nobody holds, half said. */
let line: SpeechSynthesisUtterance | null = null;

/** Says one thing, instead of whatever was being said. */
export function speak(text: string, onEnd?: () => void): void {
  const s = synth();
  if (!s || typeof SpeechSynthesisUtterance === "undefined") return;
  current += 1;
  const mine = current;
  try {
    // Safari can lose a line spoken straight after stopping nothing.
    if (s.speaking || s.pending) s.cancel();
    // Left paused by a phone call or the app switcher, it would stay silent.
    if (s.paused) s.resume();
    if (!text) return;
    line = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(s.getVoices());
    if (voice) line.voice = voice;
    line.lang = voice?.lang ?? "en-US";
    line.rate = 0.94;
    line.pitch = 1.08;
    line.onend = () => {
      if (mine === current) onEnd?.();
    };
    s.speak(line);
  } catch {
    // The words are on the screen too.
  }
}

/** Asks for the list early: an iPad only fills it in once it's asked. */
export function warmVoices(): void {
  try {
    synth()?.getVoices();
  } catch {
    // It will be asked again before the first line.
  }
}

export function hush(): void {
  current += 1;
  try {
    synth()?.cancel();
  } catch {
    // Nothing was being said.
  }
}
