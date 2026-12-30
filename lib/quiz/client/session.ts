import {
  applyAudioSession,
  type SessionType,
} from "@/components/game-audio/audioSession";

// The iPad's one audio session, which Dunno's voice and the microphone take in
// turns. To be heard with the sound switched to silent the voice needs
// "playback", and Safari opens no microphone in that. (Safari 16.4 and later.
// Before that there is nothing to set, and nothing to go wrong.)

let isWithMic = false;

export const sessionNow = (): SessionType => (isWithMic ? "auto" : "playback");

/** Before the microphone is asked for. */
export function micTakes(): void {
  isWithMic = true;
  applyAudioSession("auto");
}

/** The voice takes it back when it next has something to say. */
export function micGives(): void {
  isWithMic = false;
}
