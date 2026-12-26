"use client";

import { AudioWaveform, MessageCircle, Music2, PenLine } from "lucide-react";
import GameMenuPanel from "@/components/game-kit/menu/GameMenuPanel";
import type { MenuSwitch } from "@/components/game-kit/menu/types";
import { bugChannels } from "../audio/useBugAudio";
import { BUG_SAFARI_MENU } from "../menuLook";
import { useOfflineReady } from "../useOfflineReady";
import HomeScreenTip from "./HomeScreenTip";

interface SettingsProps {
  name: string;
  onName: () => void;
  onNews: () => void;
  onClose: () => void;
}

/** The menu every game has, as a page of the notebook. */
export default function Settings({
  name,
  onName,
  onNews,
  onClose,
}: SettingsProps) {
  const isVoiceOn = bugChannels.voice.useValue();
  const isMusicOn = bugChannels.music.useValue();
  const isEffectsOn = bugChannels.effects.useValue();
  const offline = useOfflineReady();
  const switches: MenuSwitch[] = [
    {
      id: "voice",
      icon: MessageCircle,
      label: "Read out loud",
      isOn: isVoiceOn,
      onToggle: () => bugChannels.voice.set(!isVoiceOn),
    },
    {
      id: "music",
      icon: Music2,
      label: "Music and birds",
      isOn: isMusicOn,
      onToggle: () => bugChannels.music.set(!isMusicOn),
    },
    {
      id: "effects",
      icon: AudioWaveform,
      label: "Sound effects",
      isOn: isEffectsOn,
      onToggle: () => bugChannels.effects.set(!isEffectsOn),
    },
  ];
  return (
    <GameMenuPanel
      look={BUG_SAFARI_MENU}
      switches={switches}
      account="bug-safari"
      actions={[
        {
          id: "name",
          icon: PenLine,
          label: name ? "Your name" : "Add your name",
          detail: name || undefined,
          onSelect: onName,
        },
      ]}
      onNews={onNews}
      onClose={onClose}
    >
      <HomeScreenTip />
      {offline !== "off" && (
        <p
          data-testid="offline-line"
          className="text-center text-lg leading-tight text-[#6b6a4c]"
        >
          {offline === "ready"
            ? "Saved on this device. It plays with no internet."
            : "Saving the game to play with no internet…"}
        </p>
      )}
    </GameMenuPanel>
  );
}
