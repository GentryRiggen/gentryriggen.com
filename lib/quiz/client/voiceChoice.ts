import { DEFAULT_VOICE, isVoiceId, type VoiceId } from "../voice/cast";

// Which of the two voices each child likes. Kept on the iPad, by the child's
// id: nobody else has any use for it.

const keyOf = (kidId: string) => `dunno:voice:${kidId}`;

export function voiceFor(kidId: string): VoiceId {
  try {
    const kept = localStorage.getItem(keyOf(kidId));
    return isVoiceId(kept) ? kept : DEFAULT_VOICE;
  } catch {
    return DEFAULT_VOICE;
  }
}

export function saveVoiceFor(kidId: string, voice: VoiceId): void {
  try {
    localStorage.setItem(keyOf(kidId), voice);
  } catch {
    // Then it is the usual one again next time.
  }
}
