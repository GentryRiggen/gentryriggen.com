// The nicest English voice the device has, for games that read aloud.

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

interface PickOptions {
  /** Never one that sends the words to a company to be read. */
  isOnDevice?: boolean;
}

export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  { isOnDevice = false }: PickOptions = {}
): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  for (const voice of voices) {
    if (isOnDevice && !voice.localService) continue;
    if (!/^en([-_]|$)/i.test(voice.lang)) continue;
    if (JOKES.test(`${voice.name} ${voice.voiceURI ?? ""}`)) continue;
    if (!best || score(voice) > score(best)) best = voice;
  }
  return best;
}
