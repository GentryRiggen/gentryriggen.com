"use client";

import { BellOff, Captions, NotebookPen, RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  useChannelSwitches,
  useVoiceSwitch,
} from "@/components/game-kit/menu/channelSwitches";
import GameMenuPanel from "@/components/game-kit/menu/GameMenuPanel";
import { canPlayOnSilent, onSilent, setOnSilent } from "../audio/onSilent";
import { tattleChannels } from "../audio/useTattleSound";
import { TATTLETALE_MENU } from "../menuLook";
import { captions } from "../options";
import { DoorGlyph } from "./Glyphs";
import { FOCUS } from "./style";

interface SettingsProps {
  /** A round is on, or has just been. */
  isOut: boolean;
  onNotebook: () => void;
  onLeave: () => void;
  onStartOver: () => void;
  onClose: () => void;
}

/** The menu every game has, as the night outside. */
export default function Settings({
  isOut,
  onNotebook,
  onLeave,
  onStartOver,
  onClose,
}: SettingsProps) {
  const [isAsking, setIsAsking] = useState(false);
  const channels = useChannelSwitches(tattleChannels);
  const voice = useVoiceSwitch(tattleChannels.voice);
  const hasCaptions = captions.useValue();
  const isOnSilent = onSilent.useValue();
  const ask = `min-h-12 cursor-pointer px-3 ${FOCUS}`;
  return (
    <GameMenuPanel
      look={TATTLETALE_MENU}
      lead={
        isOut
          ? {
              id: "leave",
              icon: DoorGlyph,
              label: "Leave this game",
              onSelect: onLeave,
              testId: "menu-leave",
            }
          : undefined
      }
      switches={[...channels, voice]}
      options={[
        {
          id: "captions",
          icon: Captions,
          label: "Captions",
          isOn: hasCaptions,
          onToggle: () => captions.set(!hasCaptions),
        },
        ...(canPlayOnSilent()
          ? [
              {
                id: "silent",
                icon: BellOff,
                label: "Play on silent",
                isOn: isOnSilent,
                onToggle: () => setOnSilent(!isOnSilent),
              },
            ]
          : []),
      ]}
      account="tattletale"
      actions={[
        {
          id: "notebook",
          icon: NotebookPen,
          label: "Gran's notebook",
          onSelect: onNotebook,
          testId: "menu-notebook",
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
        <div className="rounded-2xl bg-[#fbf0d9]/[.06] p-4">
          <p className="pb-2 leading-snug">
            Every mark, and everything Gran knows about you: gone.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="start-over-no"
              onClick={() => setIsAsking(false)}
              className={ask}
            >
              Keep it all
            </button>
            <button
              type="button"
              data-testid="start-over-yes"
              onClick={onStartOver}
              className={`text-[#ffa48c] ${ask}`}
            >
              Start over
            </button>
          </div>
        </div>
      )}
    </GameMenuPanel>
  );
}
