"use client";

import {
  AudioWaveform,
  BellOff,
  CircleHelp,
  CircleUserRound,
  Clapperboard,
  Dumbbell,
  FastForward,
  MessageCircle,
  Music2,
} from "lucide-react";
import GameMenuPanel from "@/components/game-kit/menu/GameMenuPanel";
import type { MenuAction, MenuSwitch } from "@/components/game-kit/menu/types";
import type { CardFaction } from "@/lib/hardpoint/battle/types";
import {
  canPlayOnSilent,
  hardpointOnSilent,
  setHardpointOnSilent,
} from "../audio/onSilent";
import { hardpointChannels } from "../audio/sound";
import { NEON_VAR } from "../faction/factionStyle";
import { HARDPOINT_MENU } from "../menuLook";
import OfflineLine from "../offline/OfflineLine";
import { MUTED } from "./look";

interface SettingsSheetProps {
  isQuickEnemy: boolean;
  /** Commanders talk in battle. */
  isChatterOn: boolean;
  onToggleQuick: () => void;
  onToggleChatter: () => void;
  onHowTo: () => void;
  /** Your account (0.54.0): the email signed in with, or null. */
  email: string | null;
  onAccount: () => void;
  /** Plays the opening again (0.87.0), from anywhere, any time. */
  onOpening: () => void;
  /** Opens the training screen (0.49.0), while you are in training. */
  onTraining?: () => void;
  /**
   * Asks first (the caller's confirm), then wipes the save. Left out while
   * the save can't be written (Start over wouldn't stick).
   */
  onStartOver?: () => void;
  /** Your faction: its light is the menu's. */
  faction?: CardFaction;
  onClose: () => void;
}

/**
 * The menu (0.24.0; the one every game shares since 1.0): the sound, the
 * battle's switches, your account, How to play, Training while you are in
 * it, Watch the opening (0.87.0), What's new, offline play (0.85.0), and
 * Start over apart in red. Tapping outside closes it.
 */
export default function SettingsSheet({
  isQuickEnemy,
  isChatterOn,
  onToggleQuick,
  onToggleChatter,
  onHowTo,
  email,
  onAccount,
  onOpening,
  onTraining,
  onStartOver,
  faction = "neutral",
  onClose,
}: SettingsSheetProps) {
  const isSoundOn = hardpointChannels.effects.useValue();
  const isMusicOn = hardpointChannels.music.useValue();
  const isOnSilent = hardpointOnSilent.useValue();
  const hasSilent = (isSoundOn || isMusicOn) && canPlayOnSilent();

  const switches: MenuSwitch[] = [
    {
      id: "music",
      icon: Music2,
      label: "Music",
      isOn: isMusicOn,
      testId: "hp-music",
      onToggle: () => hardpointChannels.music.set(!isMusicOn),
    },
    {
      id: "effects",
      icon: AudioWaveform,
      label: "Sound effects",
      isOn: isSoundOn,
      testId: "hp-sound",
      onToggle: () => hardpointChannels.effects.set(!isSoundOn),
    },
    {
      id: "chatter",
      icon: MessageCircle,
      label: "Commander chatter",
      isOn: isChatterOn,
      testId: "hp-chatter",
      onToggle: onToggleChatter,
    },
  ];
  if (hasSilent)
    switches.push({
      id: "silent",
      icon: BellOff,
      label: "Play on silent",
      isOn: isOnSilent,
      testId: "hp-on-silent",
      onToggle: () => setHardpointOnSilent(!isOnSilent),
    });

  const actions: MenuAction[] = [
    {
      id: "account",
      icon: CircleUserRound,
      label: email ? "Your account" : "Sign in",
      detail: email ?? "Keep your game on any device",
      testId: "hp-account-open",
      onSelect: onAccount,
    },
    {
      id: "howto",
      icon: CircleHelp,
      label: "How to play",
      testId: "hp-howto-open",
      onSelect: onHowTo,
    },
  ];
  if (onTraining)
    actions.push({
      id: "training",
      icon: Dumbbell,
      label: "Training",
      testId: "hp-training-open",
      onSelect: onTraining,
    });
  actions.push({
    id: "opening",
    icon: Clapperboard,
    label: "Watch the opening",
    testId: "hp-settings-opening",
    onSelect: onOpening,
  });

  return (
    <GameMenuPanel
      look={{
        ...HARDPOINT_MENU,
        fonts: `${HARDPOINT_MENU.fonts} ${NEON_VAR[faction]}`,
      }}
      testId="hp-settings"
      newsTestId="hp-whats-new"
      switches={switches}
      soundNote={
        hasSilent && (
          <p
            data-testid="hp-on-silent-hint"
            className={`-mt-3 text-sm leading-snug ${MUTED}`}
          >
            {isOnSilent
              ? "On: sound plays even with your iPhone on silent, and pauses your music. Turn it off to let the silent switch mute the game."
              : "Off: the silent switch mutes the game, and your music keeps playing."}
          </p>
        )
      }
      options={[
        {
          id: "quick",
          icon: FastForward,
          label: "Quick enemy turns",
          isOn: isQuickEnemy,
          testId: "hp-quick",
          onToggle: onToggleQuick,
        },
      ]}
      actions={actions}
      danger={
        onStartOver && {
          id: "start-over",
          icon: CircleHelp,
          label: "Start over",
          testId: "hp-start-over",
          onSelect: onStartOver,
        }
      }
      onClose={onClose}
    >
      <OfflineLine />
    </GameMenuPanel>
  );
}
