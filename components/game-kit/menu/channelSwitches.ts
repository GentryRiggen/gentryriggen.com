"use client";

import { AudioWaveform, MessageCircle, Music2, Volume2 } from "lucide-react";
import type { ChannelSettings } from "@/components/game-audio/channels";
import type { MenuSwitch } from "./types";

/** The whole game's sound, for a game with one switch over the others. */
export const soundSwitch = (
  isOn: boolean,
  onToggle: () => void
): MenuSwitch => ({
  id: "sound",
  icon: Volume2,
  label: "Sound",
  isOn,
  onToggle,
});

/** Music, Sound effects and Voices, with the same words in every game. */
export function useChannelSwitches(settings: ChannelSettings): MenuSwitch[] {
  const isMusicOn = settings.music.useValue();
  const isEffectsOn = settings.effects.useValue();
  const switches: MenuSwitch[] = [
    {
      id: "music",
      icon: Music2,
      label: "Music",
      isOn: isMusicOn,
      onToggle: () => settings.music.set(!isMusicOn),
    },
    {
      id: "effects",
      icon: AudioWaveform,
      label: "Sound effects",
      isOn: isEffectsOn,
      onToggle: () => settings.effects.set(!isEffectsOn),
    },
  ];
  return switches;
}

/** A game that talks: its voice's switch too. */
export function useVoiceSwitch(
  voice: NonNullable<ChannelSettings["voice"]>,
  label = "Voices"
): MenuSwitch {
  const isOn = voice.useValue();
  return {
    id: "voice",
    icon: MessageCircle,
    label,
    isOn,
    onToggle: () => voice.set(!isOn),
  };
}
