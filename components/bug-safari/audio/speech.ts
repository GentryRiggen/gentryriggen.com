/**
 * Reads the game aloud with the device's own voice, so a child who can't
 * read yet can play alone. Works offline; where there is no voice the words
 * on the screen are enough.
 */

/** Friendly voices, the best first. */
const FAVOURITES = [
  "ava",
  "zoe",
  "allison",
  "samantha",
  "evan",
  "susan",
  "joelle",
  "aria",
  "jenny",
  "google us english",
  "karen",
  "serena",
];
/** Voices made as jokes, or robotic, which Apple lists beside the real ones. */
const JOKES =
  /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|rocko|eddy|flo\b|reed|sandy|shelley|eloquence/i;

/**
 * How pleasant a voice is to listen to, by what it says about itself. Apple
 * puts the quality in the name on a Mac ("Ava (Premium)") but often only in
 * the address on an iPad (com.apple.voice.premium.en-US.Ava). A better kind
 * of voice always beats a favourite name.
 */
function score(voice: SpeechSynthesisVoice): number {
  const all = `${voice.name} ${voice.voiceURI ?? ""}`.toLowerCase();
  let points = 0;
  if (all.includes("premium")) points += 300;
  else if (all.includes("enhanced")) points += 200;
  else if (/natural|neural/.test(all)) points += 200;
  if (/^en[-_]us/i.test(voice.lang)) points += 60;
  const name = voice.name.toLowerCase();
  const place = FAVOURITES.findIndex((one) => name.startsWith(one));
  if (place >= 0) points += 40 - place;
  // One kept on the device also reads with no internet.
  if (voice.localService) points += 5;
  return points;
}

export function pickVoice(
  voices: readonly SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  for (const voice of voices) {
    if (!/^en([-_]|$)/i.test(voice.lang)) continue;
    if (JOKES.test(`${voice.name} ${voice.voiceURI ?? ""}`)) continue;
    if (!best || score(voice) > score(best)) best = voice;
  }
  return best;
}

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
