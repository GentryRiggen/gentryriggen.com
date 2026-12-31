"use client";

import { Captions, RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  useChannelSwitches,
  useVoiceSwitch,
} from "@/components/game-kit/menu/channelSwitches";
import GameMenuPanel from "@/components/game-kit/menu/GameMenuPanel";
import { floodChannels } from "../audio/useFloodSound";
import { FLOODGATE_MENU } from "../menuLook";
import { captions } from "../options";
import { Push } from "./kit";

interface SettingsProps {
  onStartOver: () => void;
  onClose: () => void;
}

/** The menu every game has, in this one's enamel. */
export default function Settings({ onStartOver, onClose }: SettingsProps) {
  const [isAsking, setIsAsking] = useState(false);
  const channels = useChannelSwitches(floodChannels);
  const voice = useVoiceSwitch(floodChannels.voice);
  const hasCaptions = captions.useValue();
  return (
    <GameMenuPanel
      look={FLOODGATE_MENU}
      switches={[...channels, voice]}
      options={[
        {
          id: "captions",
          icon: Captions,
          label: "Captions",
          isOn: hasCaptions,
          onToggle: () => captions.set(!hasCaptions),
        },
      ]}
      account="floodgate"
      danger={
        isAsking
          ? undefined
          : {
              id: "start-over",
              icon: RotateCcw,
              label: "Start over",
              onSelect: () => setIsAsking(true),
              testId: "start-over",
            }
      }
      onClose={onClose}
    >
      {isAsking && (
        <div className="rounded-[10px] border-2 border-[#ffb3a3] bg-[#071a3d]/70 p-4">
          <p className="mb-3 leading-tight">
            Lose every find, every best and all your digging?
          </p>
          <div className="flex gap-3">
            <Push
              tone="white"
              onClick={() => setIsAsking(false)}
              testId="start-over-no"
            >
              Keep it
            </Push>
            <Push tone="red" onClick={onStartOver} testId="start-over-yes">
              Start over
            </Push>
          </div>
        </div>
      )}
    </GameMenuPanel>
  );
}
