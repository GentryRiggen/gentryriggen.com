"use client";

import { useState } from "react";
import { Captions, RotateCcw, ShipWheel } from "lucide-react";
import GameMenuPanel from "@/components/game-kit/menu/GameMenuPanel";
import {
  useChannelSwitches,
  useVoiceSwitch,
} from "@/components/game-kit/menu/channelSwitches";
import { tideChannels } from "../audio/useTideSound";
import { captions, steeringHelp } from "../options";
import { TIDES_OUT_MENU } from "../menuLook";
import { useOfflineReady } from "../useOfflineReady";
import HomeScreenTip from "./HomeScreenTip";
import { Push } from "./kit";

interface SettingsProps {
  onStartOver: () => void;
  onClose: () => void;
}

/** The menu every game has, in this one's colours. */
export default function Settings({ onStartOver, onClose }: SettingsProps) {
  const [isAsking, setIsAsking] = useState(false);
  const channels = useChannelSwitches(tideChannels);
  const voice = useVoiceSwitch(tideChannels.voice, "Read out loud");
  const offline = useOfflineReady();
  const isHelped = steeringHelp.useValue();
  const hasCaptions = captions.useValue();
  return (
    <GameMenuPanel
      look={TIDES_OUT_MENU}
      switches={[...channels, voice]}
      options={[
        {
          id: "help",
          icon: ShipWheel,
          label: "Steering help",
          isOn: isHelped,
          onToggle: () => steeringHelp.set(!isHelped),
        },
        {
          id: "captions",
          icon: Captions,
          label: "Captions",
          isOn: hasCaptions,
          onToggle: () => captions.set(!hasCaptions),
        },
      ]}
      account="tides-out"
      danger={
        isAsking
          ? undefined
          : {
              id: "start-over",
              icon: RotateCcw,
              label: "Start over",
              detail: "Every flag, lost thing and paint job goes",
              onSelect: () => setIsAsking(true),
              testId: "start-over",
            }
      }
      onClose={onClose}
    >
      {isAsking && (
        <div className="border-y-4 border-[#12343b] bg-[#fffaf0] p-4">
          <p className="mb-3 text-xl font-bold">
            Really lose every flag, lost thing and paint job?
          </p>
          <div className="flex gap-3">
            <Push onClick={() => setIsAsking(false)} testId="start-over-no">
              Keep them
            </Push>
            <Push tone="sun" onClick={onStartOver} testId="start-over-yes">
              Start over
            </Push>
          </div>
        </div>
      )}
      <HomeScreenTip />
      {offline !== "off" && (
        <p
          data-testid="offline-line"
          className="px-4 text-center text-base leading-tight text-[#4a6469]"
        >
          {offline === "ready"
            ? "Saved on this device. It plays with no internet."
            : "Saving the game to play with no internet…"}
        </p>
      )}
    </GameMenuPanel>
  );
}
