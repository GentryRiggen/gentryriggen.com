"use client";

import { Moon } from "lucide-react";
import GameMenu from "@/components/game-kit/menu/GameMenu";
import {
  soundSwitch,
  useChannelSwitches,
  useVoiceSwitch,
} from "@/components/game-kit/menu/channelSwitches";
import { useTheme } from "@/components/ThemeProvider";
import { shipChannels } from "../audio/channelSettings";
import { soundSetting, useSoundEnabled } from "../audio/soundSetting";
import { isAudioSupported, trialSynth } from "../audio/synth";
import { SHIP_BUILDER_MENU } from "../menuLook";

/** The game's menu. Turning sound on starts the audio engine in the tap. */
export default function ShipMenu() {
  const isOn = useSoundEnabled();
  const channels = useChannelSwitches(shipChannels);
  const voice = useVoiceSwitch(shipChannels.voice);
  const { theme, toggleTheme } = useTheme();

  function toggleSound() {
    if (isOn) {
      trialSynth.disable();
      soundSetting.set(false);
      return;
    }
    soundSetting.set(trialSynth.enable());
  }

  return (
    <GameMenu
      look={SHIP_BUILDER_MENU}
      account="ship-builder"
      switches={
        isAudioSupported()
          ? [
              soundSwitch(isOn, toggleSound),
              ...(isOn ? [...channels, voice] : []),
            ]
          : []
      }
      options={[
        {
          id: "dark",
          icon: Moon,
          label: "Dark mode",
          isOn: theme === "dark",
          onToggle: toggleTheme,
        },
      ]}
    />
  );
}
