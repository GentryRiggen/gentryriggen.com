"use client";

import AccountButton from "@/components/account/AccountButton";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { bugChannels } from "../audio/useBugAudio";
import { useOfflineReady } from "../useOfflineReady";
import HomeScreenTip from "./HomeScreenTip";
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
  const offline = useOfflineReady();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sound and settings"
      className={`absolute inset-0 flex overflow-y-auto bg-[#1d3210]/60 ${SAFE_INSETS}`}
    >
      <div
        className={`bs-pop m-auto flex w-[min(100%,28rem)] flex-col gap-4 rounded-[2.5rem] p-6 shadow-2xl short:grid short:w-full short:max-w-3xl short:grid-cols-2 short:gap-3 short:p-4 ${PAPER}`}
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
        <div className="flex min-h-16 items-center gap-4 rounded-3xl bg-[#f3ead0] py-2 pr-2 pl-5 text-lg leading-tight font-semibold">
          <span className="min-w-0 flex-1">
            Grown-ups: keep the bugs on any device
          </span>
          <AccountButton
            game="bug-safari"
            className="shrink-0 cursor-pointer bg-white text-[#2f3d1c]"
          />
        </div>
        <HomeScreenTip />
        {offline !== "off" && (
          <p
            data-testid="offline-line"
            className="flex items-center justify-center gap-2 text-center text-base font-medium text-[#6b6a4c] short:col-span-2"
          >
            {offline === "ready"
              ? "Saved on this device. It plays with no internet."
              : "Saving the game to play with no internet…"}
          </p>
        )}
        <Push
          label="Done"
          tone="sun"
          size="lg"
          onClick={onClose}
          testId="settings-done"
          className="short:col-span-2 short:min-h-16"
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
