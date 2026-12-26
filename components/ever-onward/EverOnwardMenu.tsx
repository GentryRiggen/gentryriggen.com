"use client";

import GameMenu from "@/components/game-kit/menu/GameMenu";
import { useChannelSwitches } from "@/components/game-kit/menu/channelSwitches";
import { everOnwardChannels } from "./audio/soundSettings";
import { EVER_ONWARD_MENU } from "./menuLook";

interface EverOnwardMenuProps {
  className?: string;
}

/** The site's menu, on the start screen and the hub. */
export default function EverOnwardMenu({ className }: EverOnwardMenuProps) {
  const switches = useChannelSwitches(everOnwardChannels);
  return (
    <GameMenu
      look={EVER_ONWARD_MENU}
      account="ever-onward"
      switches={switches}
      className={className}
    />
  );
}
