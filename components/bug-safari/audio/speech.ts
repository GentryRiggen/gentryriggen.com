/**
 * Reads the game aloud with the device's own voice, so a child who can't
 * read yet can play alone. Works offline; where there is no voice the words
 * on the screen are enough.
 */

/** The friendliest voices first; any English voice will do. */
const FAVOURITES = [
  /ava.*(premium|enhanced)/i,
  /(zoe|evan|samantha|allison).*(premium|enhanced)/i,
  /^samantha/i,
  /google us english/i,
  /(aria|jenny).*natural/i,
  /^(ava|allison|karen)/i,
];
/** Voices made as jokes, which macOS lists beside the real ones. */
const JOKES =
  /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|rocko|eddy|flo|reed|sandy|shelley/i;

export function pickVoice(
  voices: readonly SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const english = voices.filter(
    (v) => /^en[-_]/i.test(v.lang) && !JOKES.test(v.name)
  );
  for (const wanted of FAVOURITES) {
    const found = english.find((v) => wanted.test(v.name));
    if (found) return found;
  }
  return english.find((v) => /^en[-_]us/i.test(v.lang)) ?? english[0] ?? null;
}

function synth(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window
    ? window.speechSynthesis
    : null;
}

let current = 0;

/** Says one thing, instead of whatever was being said. */
export function speak(text: string, onEnd?: () => void): void {
  const s = synth();
  if (!s || typeof SpeechSynthesisUtterance === "undefined") return;
  current += 1;
  const mine = current;
  try {
    s.cancel();
    const line = new SpeechSynthesisUtterance(text);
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

export function hush(): void {
  current += 1;
  try {
    synth()?.cancel();
  } catch {
    // Nothing was being said.
  }
}
