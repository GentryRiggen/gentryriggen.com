"use client";

import { Bone, Captions, RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  useChannelSwitches,
  useVoiceSwitch,
} from "@/components/game-kit/menu/channelSwitches";
import GameMenuPanel from "@/components/game-kit/menu/GameMenuPanel";
import { floodChannels } from "../audio/useFloodSound";
import { FIND_IDS } from "@/lib/floodgate/types";
import { FLOODGATE_MENU } from "../menuLook";
import { captions } from "../options";
import { Press } from "./hud/kit";

interface SettingsProps {
  found: number;
  onFinds: () => void;
  onStartOver: () => void;
  onClose: () => void;
}

/** The menu every game has, in this one's glass. */
export default function Settings({
  found,
  onFinds,
  onStartOver,
  onClose,
}: SettingsProps) {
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
      actions={[
        {
          id: "finds",
          icon: Bone,
          label: "Finds",
          value: `${found} of ${FIND_IDS.length}`,
          onSelect: onFinds,
        },
      ]}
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
        <div className="rounded-2xl bg-[#f4eee0]/[.06] p-4">
          <p className="pb-3 leading-snug">
            Every find, every drop, every best and all your digging: gone.
          </p>
          <div className="flex gap-2">
            <Press
              tone="loud"
              onClick={() => setIsAsking(false)}
              testId="start-over-no"
            >
              Keep it all
            </Press>
            <Press
              onClick={onStartOver}
              testId="start-over-yes"
              className="!text-[#f0a48f]"
            >
              Start over
            </Press>
          </div>
        </div>
      )}
    </GameMenuPanel>
  );
}
