"use client";

import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { bugChannels } from "../audio/useBugAudio";
import Icon, { type IconId } from "./icons";
import { PAPER, Push } from "./kit";

interface SettingsProps {
  name: string;
  onName: () => void;
  onClose: () => void;
}

export default function Settings({ name, onName, onClose }: SettingsProps) {
  const rows: {
    icon: IconId;
    label: string;
    setting: (typeof bugChannels)[keyof typeof bugChannels];
  }[] = [
    { icon: "speaker", label: "Read out loud", setting: bugChannels.voice },
    { icon: "song", label: "Sounds", setting: bugChannels.effects },
    { icon: "music", label: "Music and birds", setting: bugChannels.music },
  ];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sound and settings"
      className={`absolute inset-0 flex overflow-y-auto bg-[#1d3210]/60 ${SAFE_INSETS}`}
    >
      <div
        className={`bs-pop m-auto flex w-[min(100%,28rem)] flex-col gap-4 rounded-[2.5rem] p-6 shadow-2xl ${PAPER}`}
      >
        {rows.map((row) => (
          <SwitchRow key={row.label} {...row} />
        ))}
        <button
          type="button"
          onClick={onName}
          className="flex min-h-16 cursor-pointer items-center gap-4 rounded-3xl bg-[#f3ead0] px-5 text-left text-xl font-semibold focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
        >
          <Icon id="book" className="size-8 text-[#5fae3a]" />
          <span className="min-w-0 flex-1 truncate">
            {name ? `Name: ${name}` : "Add your name"}
          </span>
        </button>
        <Push
          label="Done"
          tone="sun"
          size="lg"
          onClick={onClose}
          testId="settings-done"
        />
      </div>
    </div>
  );
}

function SwitchRow({
  icon,
  label,
  setting,
}: {
  icon: IconId;
  label: string;
  setting: (typeof bugChannels)[keyof typeof bugChannels];
}) {
  const isOn = setting.useValue();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={() => setting.set(!isOn)}
      className="flex min-h-16 cursor-pointer items-center gap-4 rounded-3xl bg-[#f3ead0] px-5 text-left text-xl font-semibold focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
    >
      <Icon
        id={icon}
        className={`size-8 ${isOn ? "text-[#5fae3a]" : "text-[#b8ac84]"}`}
      />
      <span className="flex-1">{label}</span>
      <span
        aria-hidden="true"
        className={`flex h-9 w-16 items-center rounded-full p-1 transition-colors ${isOn ? "justify-end bg-[#5fae3a]" : "justify-start bg-[#cfc39a]"}`}
      >
        <span className="size-7 rounded-full bg-white shadow" />
      </span>
    </button>
  );
}
