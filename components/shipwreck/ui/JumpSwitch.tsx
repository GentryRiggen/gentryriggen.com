"use client";

import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import Icon from "./Icon";
import { FOCUS } from "./styles";

interface JumpSwitchProps {
  mode: PeopleMode;
  onMode: (mode: PeopleMode) => void;
}

/**
 * "Everybody jumps", on or off, in plain sight on every ship's start screen
 * (1.86). Off is only the people in her lifeboats; the other choices are
 * the grown-ups' (`PeopleChoice`).
 */
export default function JumpSwitch({ mode, onMode }: JumpSwitchProps) {
  const isOn = mode === "everyone";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label="Everybody jumps in the water"
      data-testid="shipwreck-jump-switch"
      onClick={() => onMode(isOn ? "boats" : "everyone")}
      className={`pointer-events-auto flex min-h-12 whitespace-nowrap touch-manipulation items-center gap-2 rounded-full border px-4 text-sm font-semibold active:scale-95 motion-reduce:active:scale-100 ${
        isOn
          ? "border-sky-300 bg-sky-600 text-white"
          : "border-white/40 bg-slate-950/80 text-slate-50 hover:bg-slate-800"
      } ${FOCUS}`}
    >
      <Icon name="jump" className="size-6" />
      {/* (Fewer words on a narrow or low screen: Paint her is beside it.) */}
      <span className="max-sm:hidden [@media(max-height:46rem)]:hidden">
        Everybody jumps:
      </span>
      <span className="sm:hidden [@media(max-height:46rem)]:inline">
        Jumping:
      </span>
      {isOn ? "on" : "off"}
    </button>
  );
}
