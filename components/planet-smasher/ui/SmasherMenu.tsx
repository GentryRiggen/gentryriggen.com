"use client";

import GameMenu from "@/components/game-kit/menu/GameMenu";
import { soundSwitch } from "@/components/game-kit/menu/channelSwitches";
import { disableSfx, enableSfx, isAudioSupported, playCue } from "../audio/sfx";
import { soundSetting, useSoundEnabled } from "../audio/soundSetting";
import { PLANET_SMASHER_MENU } from "../menuLook";

/**
 * The game's menu. Sound is on by default and remembered; a browser only
 * starts audio from a tap, so turning it on starts the engine in the click.
 */
export default function SmasherMenu() {
  const isOn = useSoundEnabled();

  function toggleSound() {
    if (isOn) {
      disableSfx();
      soundSetting.set(false);
      return;
    }
    const started = enableSfx();
    soundSetting.set(started);
    if (started) playCue("uiTap");
  }

  return (
    <GameMenu
      look={PLANET_SMASHER_MENU}
      account="planet-smasher"
      switches={isAudioSupported() ? [soundSwitch(isOn, toggleSound)] : []}
    />
  );
}
