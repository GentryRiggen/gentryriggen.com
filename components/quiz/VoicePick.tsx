"use client";

import { useState } from "react";
import { THIS_IS_ME } from "@/lib/quiz/client/notes";
import type { Voice } from "@/lib/quiz/client/speech";
import { saveVoiceFor, voiceFor } from "@/lib/quiz/client/voiceChoice";
import { CAST, VOICE_IDS, type VoiceId } from "@/lib/quiz/voice/cast";
import { SpeakerIcon } from "./icons";
import { SLAB } from "./look";

interface VoicePickProps {
  kidId: string;
  voice: Voice;
}

/** Whose voice Dunno has for this child. A tap picks it and lets it speak. */
export default function VoicePick({ kidId, voice }: VoicePickProps) {
  const [picked, setPicked] = useState(() => voiceFor(kidId));

  function pick(id: VoiceId) {
    saveVoiceFor(kidId, id);
    setPicked(id);
    voice.forKid?.(kidId);
    // Said inside the tap: iOS only lets a voice start from one.
    void voice.say(THIS_IS_ME);
  }

  return (
    <div role="group" aria-label="Pick my voice" className="flex gap-3">
      {VOICE_IDS.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === picked}
          onClick={() => pick(id)}
          className={`${SLAB} inline-flex min-h-14 items-center gap-2.5 rounded-full border-[3px] border-dunno-ink px-5 text-xl font-semibold ${
            id === picked
              ? "bg-dunno-ink text-white"
              : "bg-dunno-page text-dunno-ink"
          }`}
        >
          <SpeakerIcon className="size-7" />
          {CAST[id].label}
        </button>
      ))}
    </div>
  );
}
