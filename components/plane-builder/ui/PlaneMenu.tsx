"use client";

import { Ghost } from "lucide-react";
import GameMenu from "@/components/game-kit/menu/GameMenu";
import {
  soundSwitch,
  useChannelSwitches,
} from "@/components/game-kit/menu/channelSwitches";
import { planeChannels } from "../audio/channelSettings";
import { isAudioSupported, planeSynth } from "../audio/planeSynth";
import { soundSetting, useSoundEnabled } from "../audio/soundSetting";
import { PLANE_BUILDER_MENU } from "../menuLook";
import { ghostSetting, useGhostEnabled } from "./ghostSetting";

/** The game's menu. Turning sound on starts the audio engine in the tap. */
export default function PlaneMenu() {
  const isOn = useSoundEnabled();
  const channels = useChannelSwitches(planeChannels);
  const isGhostOn = useGhostEnabled();

  function toggleSound() {
    if (isOn) {
      planeSynth.disable();
      soundSetting.set(false);
      return;
    }
    soundSetting.set(planeSynth.enable());
  }

  return (
    <GameMenu
      look={PLANE_BUILDER_MENU}
      account="plane-builder"
      switches={
        isAudioSupported()
          ? [soundSwitch(isOn, toggleSound), ...(isOn ? channels : [])]
          : []
      }
      options={[
        {
          id: "ghost",
          icon: Ghost,
          label: "Ghost plane",
          isOn: isGhostOn,
          onToggle: () => ghostSetting.set(!isGhostOn),
        },
      ]}
    />
  );
}
