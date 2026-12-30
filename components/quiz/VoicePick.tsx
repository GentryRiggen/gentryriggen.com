"use client";

import { useState } from "react";
import { THIS_IS_ME } from "@/lib/quiz/client/notes";
import type { Voice } from "@/lib/quiz/client/speech";
import { saveVoiceFor, voiceFor } from "@/lib/quiz/client/voiceChoice";
import { CAST, VOICE_IDS, type VoiceId } from "@/lib/quiz/voice/cast";
import { SpeakerIcon, TickIcon } from "./icons";
import Drawn from "./ink/Drawn";
import { SLAB } from "./look";
import { useStray } from "./useStray";

interface VoicePickProps {
  kidId: string;
  voice: Voice;
}

/** Whose voice Dunno has for this child. A tap picks it and lets it speak. */
export default function VoicePick({ kidId, voice }: VoicePickProps) {
  const isStray = useStray();
  const [picked, setPicked] = useState(() => voiceFor(kidId));

  function pick(id: VoiceId) {
    saveVoiceFor(kidId, id);
    setPicked(id);
    voice.forKid?.(kidId);
    // Said inside the tap: iOS only lets a voice start from one.
    void voice.say(THIS_IS_ME);
  }

  return (
    <div
      role="group"
      aria-label="My voice"
      className="flex justify-center gap-3"
    >
      {VOICE_IDS.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === picked}
          onClick={() => {
            if (!isStray()) pick(id);
          }}
          className={`${SLAB} relative isolate flex min-h-15 items-center gap-1.5 px-3 text-base font-bold whitespace-nowrap sm:gap-2.5 sm:px-6 sm:text-2xl dunno-low:sm:text-lg ${
            id === picked ? "text-dunno-ink" : "text-dunno-line"
          }`}
        >
          {id === picked && (
            <Drawn fill="fill-dunno-page" pen={5} corner={20} />
          )}
          <SpeakerIcon className="size-6 shrink-0 sm:size-7" />
          {CAST[id].label}
          {id === picked && <TickIcon className="size-5 shrink-0" />}
        </button>
      ))}
    </div>
  );
}
